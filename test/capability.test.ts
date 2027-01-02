import test from "node:test";
import assert from "node:assert/strict";
import {curriculum,drills} from "../dist/training/capabilities.js";
import {practical,multi} from "../dist/training/mixed-code.js";
import {split} from "../dist/training/quality.js";
import {select} from "../dist/evaluation/capabilities.js";
import {behavior} from "../dist/evaluation/practical.js";
import {score} from "../dist/evaluation/function-grade.js";

test("all validation groups have independent floors and ties retain the earlier checkpoint",()=>{
  const base=[20,20,20,8,8,17,6,2,3,3,3,1,1,1];
  const top=[20,20,20,8,8,24,6,6,6,6,6,4,4,4];
  for(let i=0;i<base.length;i++){
    const worse=top.map((n,k)=>k===i?base[k]!-1:n);
    assert.equal(select([base,worse]),0);
  }
  assert.equal(select([base,top,top]),1);
  assert.throws(()=>select([]));
  assert.throws(()=>select([base,[NaN]]));
});
test("practical interpreter accepts equivalent expressions and rejects mistakes and unsafe code",()=>{
  for(const r of [...practical("dev"),...practical("test")]){
    assert.ok(behavior(r,r.answer),r.prompt);
    assert.equal(behavior(r,r.answer.replace(/\d+/,"1")),false);
  }
  const object=practical("test")[4]!;
  assert.ok(behavior(object,object.answer.replace("Math.min(x.value, 74)","x.value < 74 ? x.value : 74")));
  assert.equal(behavior(object,object.answer.replace("x.value","eval('0')")),false);
  assert.equal(behavior(object,object.answer+" f({value:0});"),false);
  assert.equal(behavior(object,null),false);
});
test("identical seed corpora exclude validation and final prompts",()=>{
  const {pool}=split();
  const a=curriculum(33,pool),b=curriculum(34,pool);
  assert.equal(a.length,6190);
  const sorted=(rows:typeof a)=>rows.map(r=>JSON.stringify(r)).sort();
  assert.deepEqual(sorted(a),sorted(b));
  const seen=new Set(a.map(r=>r.prompt));
  for(const part of ["dev","test"] as const){
    for(const r of [...practical(part),...multi(part),...drills(part)]){
      assert.ok(!seen.has(r.prompt),r.prompt);
      seen.add(r.prompt);
    }
    for(const r of drills(part))assert.equal(score(r.task,r.answer).status,"pass");
  }
});
