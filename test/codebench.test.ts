import test from "node:test";
import assert from "node:assert/strict";
import {tasks,digest,formatTasks,formatDigest} from "../dist/evaluation/code-tasks.js";
import {grade,parse} from "../dist/evaluation/code-grade.js";
import {corpus,dev} from "../dist/training/codebench.js";

test("fixed task prompts and checks stay outside training",()=>{
  assert.equal(digest,"7b1073178fa65f9cb8db207926cf4d56aa52a5bdf9d8a2a0610361aebc4f6bea");
  assert.equal(new Set([...corpus,...dev]).size,340);
  assert.equal(new Set(tasks.map(t=>t.id)).size,12);
  for(const t of tasks){
    assert.equal(t.cases.length,30);
    assert.ok(![...corpus,...dev].some(line=>line.startsWith(t.prompt+" ")));
  }
});
test("all 360 checks pass for independent reference expressions",()=>{
  const solutions=[
    "x<2?2:x>9?9:x","x<7?7-x:x-7","Math.ceil(Math.max(0,x)/4)",
    "x<=5?3:2*x-7","!(x<3||x>12)","x%2 !== 0","x-5*Math.floor(x/5)",
    "x<25?x:x*4/5","!(x>=-3&&x<=8)","-5*Math.floor(-x/5)","x > 0;","Math.abs(x)"
  ];
  for(const [i,t] of tasks.entries())assert.deepEqual(grade(t,solutions[i]!),{id:t.id,status:"pass",hits:30});
});
test("catch boundary mistakes, wrong types and ignored refactoring constraints",()=>{
  for(const [i,text] of [[4,"x>3&&x<12"],[5,"x%2===1"],[6,"x%5"]] as const)
    assert.equal(grade(tasks[i]!,text).status,"wrong");
  assert.equal(grade(tasks[0]!,"true").status,"type");
  assert.equal(grade(tasks[10]!,"x>0?true:false").status,"structure");
  assert.equal(grade(tasks[11]!,"x<0?-x:x").status,"structure");
});
test("reject statements, effects, malformed text and unbounded syntax",()=>{
  for(const text of ["","x +","x; x","x=1","x++","x as any","Math.random()","Math.abs(x,x)",
    "Math.constructor(x)","Math.abs.constructor(x)","globalThis","(() => x)()","x/*test*/","x".repeat(257),
    "(".repeat(70)+"x"+")".repeat(70),"x && true","x+false","x?1:0","true?x:false"])
    assert.throws(()=>parse(text),text);
});

import {reference} from "../dist/evaluation/code-reference.js";
test("loopback adapter sends only fixed prompts and rejects missing weights or wrong identity",async()=>{
  const model="qwen2.5:7b";
  const tags={models:[{name:model,digest:"845dbda0ea48ed749caafd9e6037047aa19acfcfd82e704d7ca97d631a0b697e"}]};
  let calls=0;
  const send:typeof fetch=async(url,init)=>{
    calls++;
    assert.equal(init?.redirect,"error");
    if(url==="http://127.0.0.1:11593/api/tags")return Response.json(tags);
    assert.equal(url,"http://127.0.0.1:11593/api/generate");
    const body=JSON.parse(String(init?.body));
    assert.equal(body.prompt,tasks[0]!.prompt);
    assert.equal(body.model,model);
    assert.ok(!("cases" in body));
    return Response.json({model,done:true,done_reason:"stop",response:"x"});
  };
  assert.equal(await reference(0,send),"x");
  assert.equal(calls,2);
  await assert.rejects(reference(0,async url=>String(url).endsWith("tags")?Response.json(tags):new Response(null,{status:400})));
  await assert.rejects(reference(0,async()=>Response.json({models:[]})));
  await assert.rejects(reference(12,send));
});

test("diagnostic changes only the instruction and reports truncation separately",async()=>{
  assert.equal(formatDigest,"092ccc647818eb2a29df5d6177c92ed5459a99f45222779074619f7cb41cebb7");
  for(const [i,t] of formatTasks.entries()){
    assert.equal(t.prompt.split("x:number. ")[1],tasks[i]!.prompt.split("x: number. ")[1]);
    assert.deepEqual(t.cases,tasks[i]!.cases);
  }
  const model="qwen2.5:7b";
  const answer=await reference(0,async(url,init)=>{
    if(String(url).endsWith("tags"))return Response.json({models:[{name:model,digest:"845dbda0ea48ed749caafd9e6037047aa19acfcfd82e704d7ca97d631a0b697e"}]});
    assert.equal(JSON.parse(String(init?.body)).prompt,formatTasks[0]!.prompt);
    return Response.json({model,done:true,done_reason:"length",response:"x"});
  },true);
  assert.equal(answer,null);
});
