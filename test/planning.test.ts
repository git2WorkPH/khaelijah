import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {mkdtempSync,writeFileSync,readFileSync,readdirSync,rmSync} from "node:fs";
import {developmentPlan} from "../dist/agent/development-plan.js";
import {contrasts} from "../dist/training/relations.js";
import {varied} from "../dist/training/reading.js";

test("CLI resolves a scoped refactor with local evidence without executing repository code",t=>{
  const root=mkdtempSync(join(tmpdir(),"jc-plan-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const files={"auth.ts":'import {check} from "./check.js";\nexport class AuthService{}',
    "check.ts":"export function check(){}","main.ts":'import {AuthService} from "./auth.js"; throw Error();'};
  for(const [file,source] of Object.entries(files))writeFileSync(join(root,file),source);
  const cli=spawnSync(process.execPath,["dist/app/plan.js",root,
    "Review the application architecture, identify the authentication components and propose a refactoring plan."],{encoding:"utf8"});
  assert.equal(cli.status,0);
  const plan=JSON.parse(cli.stdout);
  assert.equal(plan.intent,"refactor");
  assert.deepEqual(plan.scope,{file:"auth.ts",symbol:"AuthService",line:2});
  assert.deepEqual(plan.steps.flatMap((step:{evidence:string[]})=>step.evidence),["auth.ts:2","check.ts","auth.ts:2","main.ts"]);
  assert.deepEqual(readdirSync(root).sort(),Object.keys(files).sort());
  for(const [file,source] of Object.entries(files))assert.equal(readFileSync(join(root,file),"utf8"),source);
});
test("ambiguous, missing and action requests clarify before planning",async()=>{
  const files=["a.ts","b.ts"].map(file=>({file,symbols:[{line:1,name:"build",kind:"function"}],dependencies:[]}));
  for(const request of ["Review build","Review missing","Review build in missing.ts","Improve it","Run tests and deploy build","Refactor and test build"])
    assert.equal((await developmentPlan(files,request)).status,"clarify");
  const plan=await developmentPlan(files,"Plan tests for build in a.ts");
  assert.equal(plan.status,"plan");
  assert.equal(plan.intent,"test");
});
test("relation pairs change the target without changing object order",()=>{
  assert.equal(contrasts.length,24);
  for(const [i,[q,a]] of contrasts.entries()){
    assert.ok(!varied.train.some(([p])=>p===q));
    if(i%2)assert.notEqual(a,contrasts[i-1]![1]);
  }
});
