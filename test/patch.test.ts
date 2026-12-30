import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,readFileSync,writeFileSync,symlinkSync,linkSync,readdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {patch} from "../dist/agent/patch.js";
import {trainHops,testHops,hopRows} from "../dist/training/hops.js";
import {setup} from "../dist/training/prose-state.js";

const original="export function valid(text: string): boolean { return text.length > 0; }\n";
function fixture(t:import("node:test").TestContext){
  const dir=mkdtempSync(join(tmpdir(),"jc-edit-")),file=join(dir,"notes.ts");
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  writeFileSync(file,original);
  return {dir,file};
}
test("CLI diff, explicit approval, isolated check and separately approved restore",t=>{
  const {dir,file}=fixture(t);
  const run=(action:string,...args:string[])=>spawnSync(process.execPath,["dist/app/patch.js",action,dir,"notes.ts","trim",...args],{encoding:"utf8"});
  const preview=JSON.parse(run("preview").stdout);
  assert.match(preview.diff,/trim\(\)/);
  assert.equal(run("apply").status,1);
  assert.equal(run("apply","wrong").status,1);
  assert.equal(readFileSync(file,"utf8"),original);
  assert.equal(run("apply",preview.approval).status,0);
  assert.match(readFileSync(file,"utf8"),/trim\(\)/);
  assert.equal(run("restore",preview.approval).status,1);
  const undo=JSON.parse(run("preview-restore").stdout);
  assert.equal(run("restore",undo.approval).status,0);
  assert.equal(readFileSync(file,"utf8"),original);
  assert.deepEqual(readdirSync(dir),["notes.ts"]);
});
test("failed post-check rolls back exactly once",t=>{
  const {dir,file}=fixture(t);
  const pin=patch(dir,"notes.ts","trim").approval!;
  let calls=0;
  assert.throws(()=>patch(dir,"notes.ts","trim",pin,false,()=>{
    calls++;assert.match(readFileSync(file,"utf8"),/trim\(\)/);return false;
  }),/rolled back/);
  assert.equal(calls,1);
  assert.equal(readFileSync(file,"utf8"),original);
  assert.deepEqual(readdirSync(dir),["notes.ts"]);
});
test("stale approval, unrelated code, traversal and links fail closed",t=>{
  const {dir,file}=fixture(t);
  const pin=patch(dir,"notes.ts","trim").approval!;
  writeFileSync(file,original.trim());
  assert.throws(()=>patch(dir,"notes.ts","trim",pin),/mismatch/);
  writeFileSync(file,original+"throw Error()");
  assert.throws(()=>patch(dir,"notes.ts","trim"));
  assert.throws(()=>patch(dir,"../notes.ts","trim"));
  writeFileSync(file,original);
  symlinkSync(file,join(dir,"link.ts"));
  assert.throws(()=>patch(dir,"link.ts","trim"));
  linkSync(file,join(dir,"hard.ts"));
  assert.throws(()=>patch(dir,"notes.ts","trim"));
});
test("queue patch corrects the boundary",t=>{
  const {dir,file}=fixture(t);
  writeFileSync(file,"export function fits(count: number): boolean { return count <= 32; }");
  const pin=patch(dir,"notes.ts","queue").approval!;
  assert.equal(patch(dir,"notes.ts","queue",pin).status,"applied");
  assert.match(readFileSync(file,"utf8"),/count < 32/);
});
test("held-out two-hop examples are disjoint and missing links do not mark an answer",()=>{
  const state=setup({train:["a b"],validation:["a"]},32);
  assert.equal(testHops.length,32);
  for(const {q,a} of testHops){
    assert.ok(!trainHops.some(row=>row.q===q));
    const rows=hopRows(state,q);
    assert.deepEqual(rows.filter(r=>r.x[323]).map(r=>r.text),a?[a]:[]);
  }
});
