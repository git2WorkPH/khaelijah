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

import {accepted,panel,panelKey,split,challenger} from "../dist/training/quality.js";
import {variants} from "../dist/training/compiler-run.js";

test("expanded training excludes validation, held functions and broken controls",()=>{
  const {pool,held}=split();
  assert.equal(pool.length,24);
  assert.equal(held.length,4);
  assert.equal(new Set([...pool,...held].map(r=>r.answer)).size,28);
  const prompts=new Set<string>();
  for(const r of pool){
    assert.equal(score(r.task,r.answer).hits,174);
    const examples=variants(r.label,r.rule);
    assert.equal(examples[0],r.prompt);
    for(const p of examples){
      assert.doesNotMatch(p,/test whether|classify x|determine if/);
      prompts.add(p);
    }
  }
  assert.equal(prompts.size,144);
  const controls=panel().slice(pool.length);
  assert.equal(controls.length,8);
  for(const r of controls)assert.equal(score(r.task,r.answer).status,"wrong");
});
test("only primary decisions authorize rows and a retention loss blocks selection",()=>{
  mkdirSync("data",{recursive:true});
  const root=mkdtempSync("data/panel-");
  try{
    const decisions=Array(32).fill("PASS");
    decisions[0]="REJECT";
    function save(key:string){
      writeFileSync(root+"/review.json",JSON.stringify({key,decisions,digest:checkpointHash({key,decisions})}));
    }
    save(panelKey(true));
    assert.throws(()=>accepted(root));
    save(panelKey());
    const {rows}=accepted(root);
    assert.equal(rows.length,23);
    assert.ok(rows.every(r=>r.id!=="isAnyDirectorySeparator"&&!r.id.startsWith("fault-")));
    decisions.length=30;
    save(panelKey());
    assert.throws(()=>accepted(root));
  }finally{rmSync(root,{recursive:true,force:true});}
  assert.equal(rank([20,19,20,8,8,24],0.01,24),Infinity);
  assert.equal(rank([20,20,20,8,7,24],0.01,24),Infinity);
  assert.ok(rank([20,20,20,8,8,1],1,24)<rank([20,20,20,8,8,0],0.1,24));
});
test("challenger receives identical examples and must match its own pin",async()=>{
  const wrong:typeof fetch=async()=>Response.json({models:[{name:challenger,digest:pin}]});
  await assert.rejects(review(0,wrong,"second"),/Wrong reviewer/);
  const send:typeof fetch=async(url,init)=>{
    if(String(url).endsWith("tags"))return Response.json({models:[{name:challenger,digest:"6488c96fa5faab64bb65cbd30d4289e20e6130ef535a93ef9a49f42eda893ea7"}]});
    const body=JSON.parse(String(init?.body));
    assert.equal(body.model,challenger);
    assert.equal(body.think,false);
    assert.ok(body.prompt.endsWith(panel()[31]!.answer));
    return Response.json({model:challenger,done:true,done_reason:"stop",response:'{"decision":"REJECT"}'});
  };
  assert.equal(await review(31,send,"second"),"REJECT");
});
