import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { spawnSync } from "node:child_process";
import { execute, initialize } from "../dist/security/custody.js";

const grant = { case:"A", purpose:"synthetic-review", revision:1, from:1, until:Number.MAX_SAFE_INTEGER,
  revoked:false, allow:["read","import","export","reference"], exclude:[] };
const raw = '{"case":"A","build":"Red"}';
test("pilot dependency graph excludes outbound, search, child and analytics clients", () => {
  const modules = ["security/scope","security/files","security/custody","security/intake","security/review","app/cases","app/public-fixture"];
  for (const name of modules) {
    const code = readFileSync(resolve("src/"+name+".ts"),"utf8");
    for (const [,dependency] of code.matchAll(/from "([^"]+)"/g)) {
      assert.ok(["node:crypto","node:fs","node:path","node:sqlite","./scope.js","./files.js",
        "./intake.js","./review.js","../security/files.js","../security/custody.js","../security/review.js"].includes(dependency!));
      if (name==="app/public-fixture") assert.ok(!dependency!.includes("custody"));
    }
    assert.doesNotMatch(code,/\b(fetch|WebSocket|require|eval|import)\s*\(|process\.env/);
  }
});
function fixture(t: TestContext) {
  const cwd = mkdtempSync(join(realpathSync(tmpdir()), "pilot-"));
  t.after(() => rmSync(cwd, {recursive:true, force:true}));
  const root = join(cwd, ".jc-cases");
  initialize(root);
  const path = (name:string) => join(root,name);
  const write = (name:string, data:string) => writeFileSync(path(name),data,{mode:0o600});
  const policy = (changes:object = {}) => write("A.grant.json", JSON.stringify({...grant,...changes}));
  const run = (action:string, revision="1", clock=Date.now) => execute(root,[action,"A",revision],clock);
  const cli = (app:string,...args:string[]) => spawnSync(process.execPath,[
    "--permission","--allow-fs-read="+resolve("dist"),"--allow-fs-read=.jc-public",
    ...(app==="cases" ? ["--allow-fs-read=.jc-cases","--allow-fs-write=.jc-cases"] :
      ["--allow-fs-write=.jc-public","--allow-fs-read=.jc-public/*","--allow-fs-write=.jc-public/*"]),
    resolve("dist/app/"+app+".js"),...args],{cwd,env:{},encoding:"utf8"});
  const sql = (query:string) => {
    using db = new DatabaseSync(path("cases.sqlite"));
    return db.prepare(query).all();
  };
  write("A.json",raw);
  return {path,write,policy,run,cli,sql,root};
}

test("all scope failures audit at entry and before export release", t => {
  const f = fixture(t);
  f.policy();
  f.run("import");
  const failures = [null,{until:2},{revoked:true},{case:"B"},{allow:["read"]},{exclude:["export"]},{purpose:"other"}];
  for (const failure of failures) {
    const change = () => failure ? f.policy(failure) : unlinkSync(f.path("A.grant.json"));
    let count = 0;
    f.policy();
    assert.throws(() => f.run("export","1",()=>{ if (++count===2) change(); return Date.now(); }), /denied/);
    assert.equal(count,2);
    assert.throws(() => f.run("export"), /denied/);
  }
  assert.throws(()=>statSync(f.path("A-1.export.json")));
  assert.equal(f.sql("SELECT * FROM events WHERE json_extract(detail,'$.result') != 'allowed'").length, failures.length*2);
});

test("case revisions, duplicate delivery and exclusive private exports", t => {
  const f = fixture(t);
  f.policy();
  f.run("import"); f.run("import");
  assert.equal(f.sql("SELECT * FROM evidence").length,1);
  assert.equal(f.run("read"),raw);
  assert.throws(()=>execute(f.root,["read","B","1"]));
  f.run("export");
  const dest = f.path("A-1.export.json");
  assert.equal(statSync(dest).mode & 0o777,0o600);
  assert.equal(readFileSync(dest,"utf8"),raw);
  assert.throws(()=>f.run("export"));
  f.write("A.json",raw.replace("Red","Blue"));
  assert.throws(()=>f.run("import"));
  f.policy({revision:2});
  f.run("import","2");
  f.policy();
  assert.throws(()=>f.run("read"));
});

test("only a registered offline reference is published and scoped", t => {
  const f = fixture(t);
  assert.equal(f.cli("public-fixture","../key").status,1);
  assert.equal(f.cli("public-fixture","fixture-v1").status,0);
  assert.equal(f.cli("public-fixture","fixture-v1").status,1);
  assert.throws(()=>f.run("reference"));
  f.policy();
  assert.match(f.run("reference"),/Green/);
  assert.equal(f.cli("cases","reference","A","1").status,0);
  f.write("../.jc-public/fixture-v1.json","unregistered");
  assert.throws(()=>f.run("reference"));
});

test("reject unsafe input and suppress synthetic markers in diagnostics and history", t => {
  const f = fixture(t);
  f.policy();
  const marker = "SYNTHETIC_" + "CANARY";
  for (const body of [marker,raw+" ".repeat(129),raw.replace("Red",marker),raw.replace("A","B")]) {
    f.write("A.json",body);
    const result = f.cli("cases","import","A","1");
    assert.equal(result.status,1);
    assert.equal(result.stdout,"");
    assert.match(result.stderr,/Operation denied/);
    assert.ok(!result.stderr.includes(marker));
  }
  assert.ok(!JSON.stringify(f.sql("SELECT * FROM events")).includes(marker));
  assert.equal(f.sql("SELECT * FROM evidence").length,0);
  f.write("A.json",raw);
  chmodSync(f.path("A.json"),0o644);
  assert.throws(()=>f.run("import"));
  unlinkSync(f.path("A.json"));
  symlinkSync(f.path("key"),f.path("A.json"));
  assert.throws(()=>f.run("import"));
});

test("exit during import rolls back and redelivery stores exactly once", t => {
  const f = fixture(t);
  f.policy();
  const script = `import {execute} from "./dist/security/custody.js";
    let n=0; execute(process.argv[1],["import","A","1"],()=>++n===2?process.exit(71):Date.now())`;
  assert.equal(spawnSync(process.execPath,["--input-type=module","-e",script,f.root],{env:{}}).status,71);
  assert.equal(f.sql("SELECT * FROM evidence").length,0);
  f.run("import"); f.run("import");
  assert.equal(f.sql("SELECT * FROM evidence").length,1);
  assert.equal(f.run("read"),raw);
});

for (const change of ["DELETE FROM events","UPDATE events SET detail='{}'","UPDATE evidence SET payload='{}'","missing"]) {
  test("blocks release on "+change,t=>{
    const f = fixture(t);
    f.policy(); f.run("import");
    if (change==="missing") unlinkSync(f.path("audit.sqlite"));
    else f.sql(change);
    assert.throws(()=>f.run("read"));
    assert.throws(()=>f.run("export"));
    assert.throws(()=>statSync(f.path("A-1.export.json")));
  });
}

function finding(ruleId="JC-1", build:string|null="Red", component:string|null="ui", backport=false) {
  return {ruleId,level:"warning",message:{text:"Synthetic observation"},properties:{component,build,backport}};
}

test("manifest transitions are scoped, transactional and reproducible until withdrawal",t=>{
  const f=review(t);
  f.allow.push("activate","rollback","impact");
  f.ingest(1,report(finding()));
  const first=f.run("draft");
  f.write("B.grant.json",JSON.stringify({...grant,case:"B",allow:f.allow}));
  f.write("B.json",report(finding()).replace('"case":"A"','"case":"B"'));
  const other=(action:string)=>execute(f.root,[action,"B","1"]);
  other("import");
  const otherDraft=other("draft");
  const activate=()=>execute(f.root,["activate","A","1","manual-2"]);
  const rollback=()=>execute(f.root,["rollback","A","1","manual-1"]);
  assert.throws(rollback);
  assert.throws(()=>execute(f.root,["activate","A","1","unregistered"]));
  f.sql("CREATE TRIGGER fail_pointer BEFORE INSERT ON events BEGIN SELECT RAISE(ABORT,'fault'); END");
  assert.throws(activate);
  f.sql("DROP TRIGGER fail_pointer");
  assert.equal(f.run("draft"),first);
  activate();
  const candidate=JSON.parse(f.run("draft"));
  assert.equal(other("draft"),otherDraft);
  assert.equal(candidate.report.reviewQueue.length,1);
  assert.equal(candidate.report.manifest.training,false);
  assert.notEqual(candidate.digest,JSON.parse(first).digest);
  assert.throws(()=>execute(f.root,["approve","A","1",JSON.parse(first).digest]));
  rollback();
  assert.equal(f.run("draft"),first);
  activate();
  assert.equal(f.cli("public-fixture","revoke-catalog-v1").status,0);
  assert.throws(rollback);
  assert.throws(()=>f.run("draft"));
  assert.throws(()=>execute(f.root,["approve","A","1",candidate.digest]));
  const impact=JSON.parse(f.run("impact"));
  assert.equal(impact.eligible,false);
  assert.equal(impact.active,"manual-2");
  assert.deepEqual(impact.reports.map((r:{release:string})=>r.release),["manual-1","manual-2"]);
  assert.equal(impact.releases.length,2);
  assert.throws(()=>other("draft"));
  const otherImpact=JSON.parse(other("impact"));
  assert.equal(otherImpact.reports.length,1);
  assert.equal(otherImpact.reports[0].digest,JSON.parse(otherDraft).digest);
});
function report(...results:ReturnType<typeof finding>[]) {
  return JSON.stringify({version:"2.1.0",runs:[{tool:{driver:{name:"Fixture"}},properties:{case:"A"},results}]});
}
function review(t:TestContext) {
  const f = fixture(t);
  assert.equal(f.cli("public-fixture","catalog-v1").status,0);
  const allow = [...grant.allow,"draft","approve"];
  const ingest = (revision:number,raw:string)=>{
    f.policy({revision,allow});
    f.write("A.json",raw);
    f.run("import",String(revision));
  };
  return {...f,allow,ingest};
}

test("30 synthetic case replays preserve exact payloads, source pointers and ambiguity",t=>{
  const f = review(t);
  for (let i=0;i<30;i++) {
    const row = finding(["JC-1","JC-2","JC-3","JC-4","JC-10"][i%5],
      ["Red",null,"Green"][Math.floor(i/5)%3],i<15?"ui":"store");
    const raw = report(row,row,finding("JC-1",null,null),finding("JC-1",null,null));
    const version = String(i+1);
    f.ingest(i+1,raw);
    f.run("import",version);
    assert.equal(f.run("read",version),raw);
    const first = f.run("draft",version);
    assert.equal(first,f.run("draft",version));
    const rows = JSON.parse(first).report.observations;
    assert.equal(rows.length,3*(i+1));
    assert.deepEqual(rows.at(-3).spans,["/runs/0/results/0","/runs/0/results/1"]);
    assert.notEqual(rows.at(-2).identity,rows.at(-1).identity);
    assert.equal(rows.at(-1).retestOf,null);
  }
  assert.equal(f.sql("SELECT * FROM evidence").length,30);
  assert.equal(f.sql("SELECT * FROM events WHERE json_extract(detail,'$.action')='import'").length,60);
});

test("exact catalog matching separates severity, uncertainty and conflicting evidence",t=>{
  const f = review(t);
  f.ingest(1,report(finding(),finding("JC-2"),finding("JC-3"),finding("JC-4"),
    finding("JC-10"),finding("JC-1",null,"store",true)));
  const rows = JSON.parse(f.run("draft")).report.observations;
  assert.equal(rows[0].scannerSeverity,"warning");
  assert.equal(rows[0].advisory.severity,"moderate");
  assert.equal(rows[0].advisory.independentSources,1);
  assert.equal(rows[4].advisory,null);
  assert.deepEqual(rows.slice(1).map((r:{issues:string[]})=>r.issues),
    [["stale"],["superseded"],["disputed"],["unknown advisory"],["missing version","backport requires verification"]]);
  f.ingest(2,report(finding(),finding("JC-1","Green")));
  const conflict = JSON.parse(f.run("draft","2")).report.observations.slice(-2);
  assert.notEqual(conflict[0].identity,conflict[1].identity);
  assert.equal(conflict[0].assessment,"unresolved");
  f.write("../.jc-public/catalog-v1.json","{}");
  assert.throws(()=>f.run("draft","2"));
});

test("draft review binds the exact evidence and links a correction without closing",t=>{
  const f = review(t);
  f.ingest(1,report(finding()));
  const draft = JSON.parse(f.cli("cases","draft","A","1").stdout);
  assert.equal(f.cli("cases","approve","A","1",draft.digest).status,0);
  assert.equal(JSON.parse(f.run("draft")).approved,true);
  const changed = report(finding("JC-1","Green"));
  f.write("A.json",changed);
  assert.throws(()=>f.run("draft"));
  f.write("A.json",report(finding()));
  assert.equal(JSON.parse(f.run("draft")).approved,false);
  f.ingest(2,changed);
  assert.equal(f.cli("cases","approve","A","2",draft.digest).status,1);
  const next = JSON.parse(f.run("draft","2"));
  assert.equal(next.approved,false);
  assert.equal(next.report.state,"open");
  assert.equal(next.report.observations[1].retestOf,draft.report.observations[0].observation);
});

test("quarantine rejects unsupported SARIF and draft grants require read and reference",t=>{
  const f = review(t);
  f.policy({allow:f.allow});
  for (const raw of [report(),report(finding()).replace("Fixture","Unknown"),"{",report(finding()).replace('"A"','"B"')]) {
    f.write("A.json",raw);
    assert.throws(()=>f.run("import"));
    assert.throws(()=>statSync(f.path("A.json")));
  }
  assert.equal(readdirSync(f.root).filter(n=>n.endsWith(".quarantine")).length,4);
  assert.equal(f.sql("SELECT * FROM evidence").length,0);
  f.policy({allow:["import","draft","read"]});
  f.write("A.json",report(finding()));
  f.run("import");
  assert.throws(()=>f.run("draft"));
});

test("summary requires a current draft grant and tracks regression without closure",t=>{
  const f=review(t);
  const summary=(revision:string)=>{
    const result=f.cli("cases","summary","A",revision);
    assert.equal(result.status,0,result.stderr);
    return JSON.parse(result.stdout);
  };
  f.ingest(1,report(finding(),finding("JC-1","Green","store")));
  const first=summary("1");
  assert.equal(first.findings[0].regression,"no comparable prior revision");
  assert.equal(first.counts.differing,1);
  assert.equal(first.draftDigest,JSON.parse(f.run("draft")).digest);
  assert.match(first.findings[0].next,/Green/);
  f.ingest(2,report(finding("JC-1","Green"),finding("JC-1","Red","store")));
  assert.equal(f.cli("cases","summary","A","1").status,1);
  const second=summary("2");
  assert.equal(second.findings[0].regression,"now matches");
  assert.equal(second.findings[1].regression,"regressed");
  assert.equal(second.counts.regressed,1);
  assert.equal(second.state,"open");
  assert.deepEqual(second.findings[1].evidence.spans,["/runs/0/results/1"]);
  f.ingest(3,report(finding("JC-1","Green","ui",true)));
  const third=summary("3");
  assert.equal(third.unmatchedPriorObservations.length,1);
  assert.equal(third.findings[0].regression,"inconclusive");
  assert.equal(third.findings[0].required,null);
  f.policy({revision:3});
  assert.equal(f.cli("cases","summary","A","3").status,1);
});
test("summary withholds remedies for ambiguous, stale, disputed and unknown observations",t=>{
  const f=review(t);
  f.ingest(1,report(finding(),finding("JC-1","Blue"),finding("JC-2"),finding("JC-3"),finding("JC-4"),finding("JC-10")));
  const output=JSON.parse(f.cli("cases","summary","A","1").stdout);
  assert.equal(output.counts.uncertain,6);
  for(const item of output.findings){
    assert.equal(item.required,null);
    assert.match(item.next,/Resolve/);
    assert.ok(item.issues.length);
  }
});
