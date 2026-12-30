import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,existsSync,statSync,symlinkSync,rmSync} from "node:fs";
import {change,recall} from "../dist/agent/project-memory.js";
import {trainRelations,probability,inflections,unseenRoots} from "../dist/training/semantic.js";

function project(t:import("node:test").TestContext){
  const root=mkdtempSync(join(tmpdir(),"jc-memory-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  mkdirSync(join(root,".git"),{mode:0o700});
  writeFileSync(join(root,"sample.ts"),"export function build(){}");
  return {root,path:join(root,".git","jc-decisions-v1.json")};
}
function cli(app:string,...args:string[]){
  return spawnSync(process.execPath,["dist/app/"+app+".js",...args],{encoding:"utf8",env:{}});
}
test("only explicitly requested plans use approved decisions across sessions",t=>{
  const {root,path}=project(t),other=project(t);
  assert.equal(cli("memory","save",root,"typing","strict","30").status,0);
  assert.equal(statSync(path).mode&0o777,0o600);
  const before=readFileSync(path,"utf8");
  assert.deepEqual(recall(other.root),[]);
  assert.equal(JSON.parse(cli("plan",root,"Review build").stdout).projectDecisions,undefined);
  const result=JSON.parse(cli("plan","--memory",root,"Review build").stdout);
  assert.equal(result.projectDecisions[0].value,"strict");
  assert.match(result.steps[0].action,/strict TypeScript/);
  assert.equal(readFileSync(path,"utf8"),before);
  assert.equal(cli("memory","forget",root,"typing").status,0);
  assert.equal(existsSync(path),false);
});
test("expiry is exclusive, replacement is scoped and clear removes storage",t=>{
  const {root,path}=project(t);
  change(root,["save","workflow","review-first","1"],0);
  change(root,["save","workflow","test-first","1"],0);
  assert.equal(recall(root,86399999)[0]?.value,"test-first");
  assert.deepEqual(recall(root,86400000),[]);
  change(root,["save","testing","vitest","1"],86400000);
  assert.doesNotMatch(readFileSync(path,"utf8"),/workflow/);
  change(root,["clear"]);
  assert.equal(existsSync(path),false);
});
test("unknown data is refused without echoing or persisting it",t=>{
  const {root,path}=project(t);
  for(const value of ["SYNTHETIC_PRIVATE_MARKER","constructor","__proto__"]){
    const result=cli("memory","save",root,"testing",value,"10");
    assert.equal(result.status,1);
    assert.ok(!(result.stdout+result.stderr).includes(value));
  }
  assert.throws(()=>change(root,["save","typing","strict","91"]));
  assert.equal(existsSync(path),false);
  writeFileSync(path,'[{"key":"typing","value":"strict","expires":1,"extra":"fixture"}]',{mode:0o600});
  assert.throws(()=>recall(root));
  change(root,["clear"]);
  symlinkSync(join(root,"sample.ts"),path);
  assert.throws(()=>recall(root));
  assert.throws(()=>change(root,["clear"]));
});
test("relation learner separates supervised roots and handles inflections",()=>{
  const w=trainRelations();
  for(const word of ["hold","carry","carries","stores"])assert.ok(probability(word,w)>0.5);
  for(const word of ["see","lack","lacks","watches"])assert.ok(probability(word,w)<0.5);
  assert.equal(inflections.length,240);
  assert.equal(unseenRoots.length,160);
});
