import test from "node:test";
import assert from "node:assert/strict";
import {common,expanded,order,tests,forms,trials,build} from "../dist/training/paraphrases.js";
import {schedule,train,suite,build as baseline} from "../dist/training/composition.js";
import {measure,summarize} from "../dist/evaluation/paraphrases.js";

test("paraphrases preserve pair order, target and answer balance",()=>{
  assert.equal(common,"b6b33c7b6a8b0604f34ec6bb17e9d1c1d49182cb027a7fa7db4c1f640d2be433");
  assert.deepEqual(order.map(i=>i%train.length),schedule);
  assert.equal(new Set(order).size,expanded.length);
  assert.equal(new Set(expanded.flat()).size,1536);
  for(const [i,pair] of expanded.entries()){
    for(const [j,q] of pair.entries()){
      const original=train[i%train.length]![j]!;
      assert.equal(q.split(". ").slice(0,2).join("."),original.split(". ").slice(0,2).join("."));
      assert.equal(q.split('"')[1],original.split('"')[1]);
    }
  }
  for(let i=0;i<order.length;i+=train.length){
    const pass=order.slice(i,i+train.length);
    for(let j=0;j<forms.length;j++)
      assert.equal(pass.filter(k=>Math.floor(k/train.length)===j).length,12);
  }
});
test("reserved forms isolate wording from unseen unordered combinations",()=>{
  const key=(q:string)=>q.split(". ").slice(0,2).map(x=>x.split(" ").slice(1).join(" ")).sort().join("/");
  const seen=new Set(expanded.flat().map(key));
  const prompts=new Set(expanded.flat());
  assert.deepEqual(tests.families[0]!.joint,suite.joint);
  for(const {wording,joint} of tests.families){
    for(const q of wording.flat())assert.ok(seen.has(key(q)));
    for(const q of joint.flat())assert.ok(!seen.has(key(q)));
    for(const q of [...wording,...joint].flat()){
      assert.ok(!prompts.has(q));prompts.add(q);
    }
  }
});
test("training-only vocabulary keeps matched output labels and initialization",()=>{
  for(const trial of trials.slice(0,2)){
    const a=build(trial),b=baseline(trial);
    assert.deepEqual(a.model.parameters(),b.model.parameters());
    assert.deepEqual(a.lex.encode("yes no"),[259,32,260]);
    for(const word of ["happen","precede","opening"])assert.ok(!a.lex.words.includes(word));
  }
});
test("require all seeds and all wording families",()=>{
  const rows=trials.map(trial=>({trial,scores:measure(()=>"yes")}));
  const totals=summarize(rows);
  assert.equal(totals.length,3);
  for(const {byTokenizer} of totals)for(const {totals:t} of byTokenizer){
    assert.equal(t.joint.hits,72);assert.equal(t.joint.complete,0);
  }
  assert.throws(()=>summarize(rows.slice(1)));
  rows[0]!.scores.families.pop();
  assert.throws(()=>summarize(rows));
});
