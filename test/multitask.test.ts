import test from "node:test";
import assert from "node:assert/strict";
import {dev,training,tasks,mix,prefer} from "../dist/training/multitask.js";
import {plan} from "../dist/training/replay.js";
import {digest,sets,measure,summarize} from "../dist/evaluation/multitask.js";
import {checkpointHash} from "../dist/training/checkpoint.js";

test("balanced replay alternates all four tasks and consumes every new reversal once",()=>{
  const ids=plan("mixed"),offset=864,order=mix(ids,offset);
  assert.equal(order.length,1536);
  assert.deepEqual(order.filter(i=>i<offset),ids.slice(0,384));
  assert.equal(new Set(order.filter(i=>i>=offset)).size,1152);
  for(let i=0;i<order.length;i+=4){
    const group=order.slice(i,i+4).map(id=>id<offset?-1:Math.floor((id-offset)/384));
    assert.deepEqual(group.sort(),[-1,0,1,2]);
  }
});
test("freeze disjoint unordered pairs, labels and question wording",()=>{
  assert.equal(checkpointHash({training,dev}),"6c07b0ea98fccbcbeefa423686c359346582f5975a76ada0062b20facdcd091e");
  assert.equal(digest,"0a6b8b1d32cd021cc1fd8082e602848e1da5876241abd212de61ef36022246b9");
  const labels=(q:string)=>[...q.split(".")[0]!.matchAll(/(?:The|the) (\w+) (?:box|signal)/g)].map(m=>m[1]!).sort();
  const keys=(qs:string[])=>new Set(qs.map(q=>labels(q).join("/")));
  for(const [i,t] of sets.entries()){
    const train=training[i]!.flat(),validation=dev[i]!.flat();
    assert.equal(new Set(train).size,768);
    assert.equal(keys(train).size,48);
    assert.equal(keys(validation).size,6);
    assert.equal(keys([...train,...validation,...t.pairs.flat()]).size,58);
    const familiar=new Set(train.flatMap(labels));
    assert.ok(t.labels.flat().flatMap(labels).every(l=>!familiar.has(l)));
    const suffix=(q:string)=>q.split(/(?:signal|box) /).at(-1);
    const seen=new Set([...train,...validation].map(suffix));
    assert.ok(t.wording.flat().every(q=>!seen.has(suffix(q))));
    assert.ok(t.joint.flat().every(q=>q.length<94));
  }
});
test("ground truth changes with predicate, subject and direction",()=>{
  for(const [i,task] of tasks.entries()){
    const rows=training[i]!;
    assert.equal(rows.length,384);
    for(const [j,[yes,no]] of rows.entries()){
      const first=yes.split(" ")[1],target=yes.split(". ")[1]!.split(" ")[2];
      assert.equal(yes.split(". ")[1],no.split(". ")[1]);
      assert.notEqual(first,no.split(" ")[1]);
      const inverse=/is below|was caused by|is lighter/.test(yes);
      const second=/lower|effect|result|lighter/.test(yes.split(". ")[1]!);
      assert.equal(first===target,inverse===second,task+" "+j);
    }
  }
});
test("reject forgetting and prioritize the weakest new task",()=>{
  const r={hits:50,complete:3,reversals:5,switches:7,invalid:0};
  const base={familiar:r,transfer:r,scores:[r,r,r],loss:0.1};
  const better={...base,scores:base.scores.map(s=>({...s,hits:55}))};
  assert.ok(prefer(better,base,base));
  assert.ok(!prefer({...better,familiar:{...r,complete:2}},base,base));
  assert.ok(!prefer({...better,transfer:{...r,hits:49}},base,base));
  assert.ok(!prefer({...better,scores:[r,r,{...r,hits:90}]},better,base));
  assert.ok(!prefer({...better,scores:[r,r,{...r,hits:49}]},base,base));
});
test("summary requires every seed and slot",()=>{
  const rows=[11,23,37].flatMap(seed=>["base","latest","best"].map(slot=>({seed,slot,scores:measure(()=>"yes")})));
  assert.equal(summarize(rows)[0]!.relations[0]!.pairs.hits,96);
  assert.throws(()=>summarize(rows.slice(1)));
});
