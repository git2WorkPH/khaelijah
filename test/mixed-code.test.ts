import test from "node:test";
import assert from "node:assert/strict";
import {practical,multi,mix,utility} from "../dist/training/mixed-code.js";
import {split} from "../dist/training/quality.js";
import {match} from "../dist/evaluation/diverse-grade.js";
import {score} from "../dist/evaluation/function-grade.js";
import {suite} from "../dist/evaluation/range-suite.js";

test("mixed selection rejects regressions, balances capabilities and breaks ties only on loss",()=>{
  const counts=[20,20,20,8,8,2,1,2,3];
  const base=utility(counts,1);
  for(let i=0;i<5;i++)assert.equal(utility(counts.map((n,j)=>i===j?n-1:n),0.01),0);
  for(const i of [5,6,7,8]){
    const higher=counts.map((n,j)=>i===j?n+(i===5?2:1):n);
    assert.equal(utility(higher,1),base+2);
    assert.ok(utility(higher,100)>utility(counts,0.01));
  }
  assert.ok(utility(counts,0.25)>base);
  assert.throws(()=>utility(counts,NaN));
  assert.throws(()=>utility([...counts,0],1));
  assert.throws(()=>utility([...counts.slice(0,8),13],1));
});
test("both seeds use the same data without validation or independent prompts",()=>{
  const {pool}=split();
  const a=mix(33,pool),b=mix(34,pool);
  assert.equal(a.length,4570);
  assert.notDeepEqual(a,b);
  const keys=(rows:typeof a)=>rows.map(r=>JSON.stringify(r)).sort();
  assert.deepEqual(keys(a),keys(b));
  const prompts=new Set(a.map(r=>r.prompt));
  for(const r of [...multi("dev"),...multi("test"),...practical("dev"),...practical("test"),...suite.map(r=>r.task)]){
    assert.ok(!prompts.has(r.prompt));
    prompts.add(r.prompt);
  }
  assert.throws(()=>mix(33,pool.slice(1)));
});
test("unseen membership probes include every operand and reject omitted middle values",()=>{
  for(const r of [...multi("dev"),...multi("test")]){
    assert.equal(score(r.task,r.answer).status,"pass");
    const missing=r.answer.replace(/x === \d+ \|\| x === \d+ \|\| /,"");
    if(missing!==r.answer)assert.equal(score(r.task,missing).status,"wrong");
  }
});
test("string, array and object references typecheck and preserve the requested operator",()=>{
  for(const r of [...practical("dev"),...practical("test")]){
    assert.equal(match(r.answer,r.answer),"match");
    assert.equal(match(r.answer.replace(/\d+/,"999"),r.answer),"different");
  }
});
