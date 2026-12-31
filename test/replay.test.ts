import test from "node:test";
import assert from "node:assert/strict";
import {plan,prefer,trials,validation,novel,variants} from "../dist/training/replay.js";
import {schedule,train,dev} from "../dist/training/composition.js";
import {digest,families,measure,summarize} from "../dist/evaluation/replay.js";

test("same fact order, balanced replay per combination and variant",()=>{
  for(const arm of ["original","mixed","novel"] as const){
    const order=plan(arm);
    assert.deepEqual(order.map(i=>i%train.length),schedule);
    const original=order.filter(i=>i<train.length);
    for(let i=0;i<train.length;i++)assert.equal(original.filter(x=>x===i).length,arm==="original"?8:arm==="mixed"?4:0);
    for(let j=1;j<=variants.length;j++)
      assert.equal(order.filter(i=>Math.floor(i/train.length)===j).length,arm==="original"?0:arm==="mixed"?48:96);
    assert.equal(new Set(order.filter(i=>i>=train.length)).size,order.length-original.length);
  }
});
test("selection rejects forgetting and prefers complete transfer combinations",()=>{
  const familiar={hits:20,complete:4,switches:8,reversals:8,invalid:0};
  const base={familiar,transfer:{...familiar,hits:12,complete:1},loss:0.1};
  const next={...base,transfer:{...base.transfer,hits:14,complete:2}};
  assert.ok(prefer(next,base,base));
  assert.ok(!prefer({...next,familiar:{...familiar,hits:19}},base,base));
  assert.ok(!prefer({...next,familiar:{...familiar,complete:3}},base,base));
  assert.ok(!prefer({...next,transfer:{...next.transfer,hits:11}},base,base));
  assert.ok(!prefer({...base,loss:0.01},next,base));
  assert.ok(!prefer(base,base,base));
});
test("frozen wording never enters replay or checkpoint selection",()=>{
  assert.equal(digest,"552960ada38daf18e1f4ac55c890c28d2a0346897976dbb18981e968c6e67a75");
  const key=(q:string)=>q.split(". ").slice(0,2).map(x=>x.split(" ").slice(1).join(" ")).sort().join("/");
  const used=new Set([...train,...novel,...dev,...validation].flat().map(key));
  const forms=new Set([...train,...novel,...dev,...validation].flat().map(q=>q.split(". ")[2]!.replace(/".+?"/,'"X"')));
  for(const f of families){
    assert.ok(!forms.has(f.form));
    assert.ok(f.joint.flat().every(q=>!used.has(key(q))));
  }
});
test("summary needs both slots for every trial and three original parents",()=>{
  const rows=trials.flatMap(trial=>(["base","latest","best"] as const)
    .filter(slot=>slot!=="base"||trial.arm==="original")
    .map(slot=>({trial,slot,scores:measure(()=>"yes")})));
  assert.equal(summarize(rows).length,7);
  assert.ok(summarize(rows).every(g=>g.joint===216&&g.complete===0));
  assert.throws(()=>summarize(rows.slice(1)));
  assert.throws(()=>summarize([...rows.slice(1),rows[1]!]));
});
