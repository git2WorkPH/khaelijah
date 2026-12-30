import test from "node:test";
import assert from "node:assert/strict";
import {training,corpus,benchmark,probes} from "../dist/training/scale.js";
import {reference,summarize} from "../dist/evaluation/scale.js";

test("scaled synthetic corpus is distinct, answer masked format and evaluation frozen",()=>{
  const train=[...training.attributes,...training.relations];
  const held=corpus(["can","rug","rock","brush"]);
  assert.equal(training.attributes.length,5472);
  assert.equal(training.relations.length,27072);
  assert.equal(new Set([...train,...held.attributes,...held.relations]).size,train.length+held.attributes.length+held.relations.length);
  assert.ok(train.every(t=>/^[a-zA-Z .]+\? [a-z]+\.$/.test(t)&&! /\b(vase|flute|drill|crown|ladder|shelf|gate)\b/.test(t)));
  assert.equal(benchmark,"f119e9594d1e227a7f9cdad0cd79bcc36e8e4b4193b9b0a07addcf3c0c1eebde");
  assert.equal(new Set(probes.map(([,q])=>q)).size,36);
  assert.equal(summarize(probes.map(([, ,a])=>" "+a.toUpperCase()+".")).hits,36);
  assert.equal(summarize(probes.map(([, ,a])=>a+" extra")).hits,0);
  assert.throws(()=>summarize([]));
});
test("reference pins identity and only submits frozen prompts to loopback",async()=>{
  let index=0;
  const model="qwen2.5:7b";
  const digest="845dbda0ea48ed749caafd9e6037047aa19acfcfd82e704d7ca97d631a0b697e";
  await assert.rejects(reference(async()=>Response.json({models:[{name:model,digest:"unknown"}]})),/available/);
  const result=await reference(async(url,init)=>{
    assert.equal(init?.redirect,"error");
    if(url==="http://127.0.0.1:11593/api/tags")return Response.json({models:[{name:model,digest}]});
    assert.equal(url,"http://127.0.0.1:11593/api/generate");
    const body=JSON.parse(String(init?.body));
    const [,q,a]=probes[index++]!;
    assert.equal(body.prompt,q);
    assert.equal(body.model,model);
    assert.equal(body.keep_alive,index===36?0:"1m");
    return Response.json({model,response:a,done:true,done_reason:"stop"});
  });
  assert.equal(result.hits,36);
  assert.equal(index,36);
});
