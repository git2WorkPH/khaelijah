import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { spawnSync } from "node:child_process";
import { execute, initialize } from "../dist/security/custody.js";

const grant = { case:"A", purpose:"synthetic-review", revision:1, from:1, until:Number.MAX_SAFE_INTEGER,
  revoked:false, allow:["read","import","export","reference"], exclude:[] };
const raw = '{"case":"A","build":"Red"}';
test("pilot dependency graph excludes outbound, search, child and analytics clients", () => {
  const modules = ["security/scope","security/files","security/custody","app/cases","app/public-fixture"];
  for (const name of modules) {
    const code = readFileSync(resolve("src/"+name+".ts"),"utf8");
    for (const [,dependency] of code.matchAll(/from "([^"]+)"/g)) {
      assert.ok(["node:crypto","node:fs","node:path","node:sqlite","./scope.js","./files.js",
        "../security/files.js","../security/custody.js"].includes(dependency!));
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
