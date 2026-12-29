import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync,rmSync,writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { books,chapters } from "../dist/training/books.js";
import { setup } from "../dist/training/prose-state.js";
import { loadApple,saveApple } from "../dist/training/apple-state.js";
import { train,DEFAULT_TRAINING } from "../dist/training/trainer.js";
import { Matrix,matmul } from "../dist/model/trainable/operations.js";
import { enableAccelerate } from "../dist/model/trainable/accelerate.js";

test("book revisions are pinned and model exceeds one million parameters",()=>{
  for(const book of books)assert.throws(()=>chapters(book,"changed"),/Edition/);
  const state=setup({train:["A short tale."],validation:["A second tale."]},192);
  assert.equal(state.model.parameters().reduce((n,p)=>n+p.values.length,0),1106819);
});
test("binary optimizer state resumes identically and detects truncation",async t=>{
  const root=mkdtempSync(join(tmpdir(),"jc-state-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const data={train:["Two boats.","A river."],validation:["A boat."]};
  const s=setup(data,32);
  const advance=(x:typeof s)=>train(x.model,x.training,x.optimizer,{...DEFAULT_TRAINING,maxSteps:1});
  await advance(s);
  s.best=s.anchor=1;
  saveApple(root,s,"latest");
  const copy=loadApple(root,setup(data,32),"latest");
  await advance(s);await advance(copy);
  assert.deepEqual(s.optimizer.moments,copy.optimizer.moments);
  assert.deepEqual(s.model.parameters().map(p=>p.values),copy.model.parameters().map(p=>p.values));
  assert.throws(()=>loadApple(root,setup(data,48),"latest"),/mismatch/);
  writeFileSync(join(root,"latest.bin"),"invalid");
  assert.throws(()=>loadApple(root,setup(data,32),"latest"),/Checksum/);
});
test("portable kernel remains available without native opt-in",async()=>{
  const a=new Matrix(2,3,[1,2,3,4,5,6]),b=new Matrix(3,1,[1,2,3]);
  const calculate=()=>{
    const result=matmul(a,b);
    return [result.output,...result.backward(new Matrix(2,1,[2,3]))].map(x=>[...x.data]);
  };
  const expected=[[14,32],[2,4,6,3,6,9],[14,19,24]];
  assert.deepEqual(calculate(),expected);
  if(process.execArgv.includes("--experimental-ffi")){
    await enableAccelerate();
    assert.deepEqual(calculate(),expected);
  }
});
