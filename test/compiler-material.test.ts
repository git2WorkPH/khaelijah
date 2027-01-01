import test from "node:test";
import assert from "node:assert/strict";
import {mkdirSync,mkdtempSync,writeFileSync,rmSync} from "node:fs";
import {checkRights,material,permit} from "../dist/training/compiler-material.js";
import {approved,candidates,identity,model,pin,review} from "../dist/training/quality.js";
import {score} from "../dist/evaluation/function-grade.js";
import {checkpointHash} from "../dist/training/checkpoint.js";
import {rank} from "../dist/training/compiler-run.js";

test("source, version, license evidence and permission are mandatory",()=>{
  checkRights(permit);
  for(const field of Object.keys(permit))assert.throws(()=>checkRights({...permit,[field]:false}));
  const rows=material();
  assert.equal(rows.length,10);
  for(const r of rows)assert.equal(score(r.task,r.answer).hits,174);
  const bad=candidates().slice(8);
  for(const [i,j] of [[0,2],[1,5]] as const)assert.equal(score(rows[j]!.task,bad[i]!.answer).status,"wrong");
});
test("local reviewer uses fixed loopback prompts and rejects incomplete decisions",async()=>{
  const send=(digest:string,decision:string):typeof fetch=>async(url,init)=>{
    assert.equal(init?.redirect,"error");
    if(url==="http://127.0.0.1:11593/api/tags")return Response.json({models:[{name:model,digest}]});
    assert.equal(url,"http://127.0.0.1:11593/api/generate");
    assert.ok(JSON.parse(String(init?.body)).prompt.includes(candidates()[0]!.answer));
    return Response.json({model,done:true,done_reason:"stop",response:JSON.stringify({decision})});
  };
  await assert.rejects(review(10,async()=>assert.fail()));
  await assert.rejects(review(0,send("other","PASS")));
  await assert.rejects(review(0,send(pin,"maybe")));
  assert.equal(await review(0,send(pin,"PASS")),"PASS");
});
test("review receipts exclude controls, declined rows and changed inputs",()=>{
  mkdirSync("data",{recursive:true});const root=mkdtempSync("data/quality-");
  try{
    const key=identity(),decisions=Array(10).fill("PASS");
    decisions[1]="REJECT";
    const digest=checkpointHash({key,decisions});
    const path=root+"/review.json";
    writeFileSync(path,JSON.stringify({key,decisions,digest}));
    assert.equal(approved(root).rows.length,7);
    decisions[1]="PASS";
    writeFileSync(path,JSON.stringify({key,decisions,digest}));
    assert.throws(()=>approved(root));
  }finally{rmSync(root,{recursive:true,force:true});}
  assert.equal(rank([19,19,19,5,8,8],0.1),Infinity);
});
