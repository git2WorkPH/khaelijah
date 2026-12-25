import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readFileSync, realpathSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { execute, initialize } from "../dist/security/custody.js";
import { publish, directory, createPrivate } from "../dist/security/files.js";
import { recover } from "../dist/security/recovery.js";

function fixture(t:TestContext) {
  const cwd=mkdtempSync(join(realpathSync(tmpdir()),"pilot-ops-"));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  const root=join(cwd,".jc-cases"), pub=directory(join(cwd,".jc-public"),true);
  initialize(root);
  publish(pub,"catalog-v1");
  const grant={case:"A",purpose:"synthetic-review",revision:1,from:1,until:Number.MAX_SAFE_INTEGER,
    revoked:false,allow:["import","draft","reference","read","backup","activate"],exclude:[]};
  createPrivate(join(root,"A.grant.json"),JSON.stringify(grant));
  const row={ruleId:"JC-1",level:"warning",message:{text:"Synthetic observation"},
    properties:{component:"ui",build:"Red",backport:false}};
  createPrivate(join(root,"A.json"),JSON.stringify({version:"2.1.0",runs:[{tool:{driver:{name:"Fixture"}},
    properties:{case:"A"},results:[row]}]}));
  execute(root,["import","A","1"]);
  execute(root,["activate","A","1","manual-2"]);
  const run=(action:string)=>recover(cwd,[action,"A","1"]);
  const cli=(action:string)=>{
    const script=JSON.parse(readFileSync("package.json","utf8")).scripts.recovery;
    const flags=script.split(" ").slice(1,-1).map((s:string)=>s.replaceAll("'","").replace("=dist","="+resolve("dist")));
    return spawnSync(process.execPath,[...flags,resolve("dist/app/recovery.js"),action,"A","1"],{cwd,env:{},encoding:"utf8"});
  };
  return {root,cwd,pub,run,cli};
}

test("isolated recovery replays the selected draft, records aggregate load and refuses overwrite",t=>{
  const {root,cli}=fixture(t);
  const samples:number[]=[];
  for (let i=0;i<100;i++) {
    const start=performance.now();
    execute(root,["draft","A","1"]);
    samples.push(performance.now()-start);
  }
  samples.sort((a,b)=>a-b);
  const saved=cli("backup");
  assert.equal(saved.status,0,saved.stderr);
  const backup=JSON.parse(saved.stdout);
  const restored=cli("restore");
  assert.equal(restored.status,0,restored.stderr);
  const metrics=JSON.parse(restored.stdout);
  assert.equal(metrics.replay,true);
  assert.equal(metrics.lostCapturedRecords,0);
  assert.deepEqual(metrics.counts,backup.counts);
  assert.equal(metrics.counts.events,104);
  assert.equal(metrics.counts.evidence,1);
  t.diagnostic(JSON.stringify({drafts:samples.length,p95Ms:samples[94],backupMs:backup.elapsedMs,...metrics}));
  assert.equal(cli("restore").status,1);
});

for (const fault of ["grant","withdrawal","manifest","audit","permissions","unknown","database"]) {
  test("local recovery alert fails closed on "+fault,t=>{
    const {root,cwd,pub,run,cli}=fixture(t);
    const snapshot=join(cwd,".jc-recovery","snapshot");
    const before=["audit","permissions","unknown"].includes(fault);
    if (!before) run("backup");
    if (fault==="grant") unlinkSync(join(root,"A.grant.json"));
    if (fault==="withdrawal") publish(pub,"revoke-catalog-v1");
    if (fault==="manifest") writeFileSync(join(snapshot,"manifest"),"SYNTHETIC_MARKER");
    if (fault==="audit") unlinkSync(join(root,"audit.sqlite"));
    if (fault==="permissions") chmodSync(join(root,"key"),0o644);
    if (fault==="unknown") createPrivate(join(root,"SYNTHETIC_MARKER"),"unknown");
    if (fault==="database") writeFileSync(join(snapshot,".jc-cases","cases.sqlite"),"invalid");
    const result=cli(before?"backup":"restore");
    assert.equal(result.status,1);
    assert.equal(result.stdout,"");
    assert.match(result.stderr,/ALERT recovery_failed/);
    assert.doesNotMatch(result.stderr,/SYNTHETIC_MARKER/);
  });
}
