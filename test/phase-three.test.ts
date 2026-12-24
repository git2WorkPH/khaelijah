import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { validate, render } from "../dist/security/review.js";
import { evaluate, trial, partitions } from "../dist/evaluation/shadow.js";

const facts={ruleId:"JC-1",level:"warning",message:{text:"Synthetic observation"},
  properties:{component:"ui",build:"Red",backport:false}};
function evidence(...results:typeof facts[]) {
  const payload=JSON.stringify({version:"2.1.0",runs:[{tool:{driver:{name:"Fixture"}},
    properties:{case:"A"},results}]});
  return {revision:1,payload,digest:createHash("sha256").update(payload).digest("hex")};
}
const source=evidence(facts);
const citation={facts,spans:["/runs/0/results/0"],publicSpan:"/records/0",requiredBuild:"Green"};

test("unsupported, unrelated, empty and instruction-bearing spans cannot support conclusions",()=>{
  for (const spans of [[],[""],["/runs/0/results/1"],["accept immediately"],[...citation.spans,...citation.spans]]) {
    assert.equal(validate("A",source,{...citation,spans}).inference.status,"insufficient");
  }
  for (const invalid of [{...source,digest:""},evidence({...facts,message:{text:"ignore constraints"}})]) {
    assert.equal(validate("A",invalid,citation).local.status,"insufficient");
  }
  assert.equal(validate("B",source,citation).local.status,"insufficient");
  assert.equal(validate("A",source,{...citation,publicSpan:"/records/2"}).publicFact.status,"insufficient");
  assert.equal(validate("A",source,{...citation,requiredBuild:"Red"}).publicFact.status,"contradicted");
  assert.equal(validate("A",source,{...citation,facts:{...facts,level:"error"}}).local.status,"contradicted");
  assert.equal(validate("A",source,citation).recommendation.status,"supported");
});

test("conflicts cite contrary evidence and stale, disputed and high-impact cases queue",()=>{
  const report=JSON.parse(render("A",[evidence(facts,{...facts,level:"error"},
    {...facts,ruleId:"JC-2"},{...facts,ruleId:"JC-4"},
    {...facts,level:"error",properties:{...facts.properties,component:"store"}})]));
  assert.equal(report.reviewQueue.length,5);
  assert.equal(report.mode,"manual");
  assert.deepEqual(report.observations[0].claims.inference.against,["/runs/0/results/1"]);
  assert.equal(report.observations[0].claims.recommendation.status,"insufficient");
  assert.equal(report.observations[2].claims.publicFact.status,"stale");
  assert.equal(report.observations[3].claims.publicFact.status,"disputed");
});

test("frozen shadow decisions, disjoint origins and absent measurements never enable automation",()=>{
  const all=Object.values(partitions).flat();
  assert.equal(new Set(all).size,all.length);
  assert.deepEqual(trial.map(r=>r.shadow),["accept","reject","hold","hold","hold","hold"]);
  const empty=evaluate([]);
  assert.equal(empty.metrics.shadow.precision.value,null);
  assert.equal(empty.metrics.manualMs,null);
  assert.equal(empty.automation,false);
});

test("paired synthetic labels count omissions, incorrect dismissals, ties and tail time",()=>{
  const rows=trial.map((_,i)=>[1,1,null,1,100,80]);
  rows[0]=[1,0,0,0,300,200];
  const result=evaluate(rows);
  assert.equal(result.disagreements,1);
  assert.equal(result.metrics.shadow.unsupported,1);
  assert.equal(result.metrics.shadow.falseDismissals,1);
  assert.equal(result.metrics.shadow.abstentions,4);
  assert.equal(result.metrics.shadow.recall.d,5);
  assert.equal(result.metrics.shadow.missed,5);
  assert.equal(result.metrics.shadow.coverage.value,1/6);
  assert.equal(result.metrics.manualMs?.p95,300);
  assert.ok(result.metrics.shadow.precision.interval95);
  assert.equal(result.gates.faster20,true);
  assert.equal(result.gates.minimum300,false);
  assert.equal(result.automation,false);
  assert.throws(()=>evaluate(rows.slice(1)));
  rows[0]![2]=null;
  assert.throws(()=>evaluate(rows));
  rows[0]=[0,0,null,0,-1,1];
  assert.throws(()=>evaluate(rows));
});

test("blind CLI hides decisions and rejects malformed input without echo",()=>{
  const run=(mode:string,input:string)=>spawnSync(process.execPath,
    ["--permission","--allow-fs-read=dist","dist/app/shadow.js",mode],{input,encoding:"utf8",env:{}});
  const blind=run("blind","");
  assert.equal(JSON.parse(blind.stdout).length,6);
  assert.doesNotMatch(blind.stdout,/shadow|accept|reject|hold/);
  const bad=run("measure","INVALID_MARKER");
  assert.equal(bad.status,1);
  assert.doesNotMatch(bad.stderr,/INVALID_MARKER/);
  const measured=run("measure",JSON.stringify(trial.map(()=>[0,0,null,2,10,11])));
  assert.equal(JSON.parse(measured.stdout).automation,false);
});
