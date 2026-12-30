import test from "node:test";
import assert from "node:assert/strict";
import {frozen,holdout,lines,rows,validation,pairs} from "../dist/training/temporal.js";
import {paired} from "../dist/evaluation/temporal.js";
import {original,line} from "../dist/training/broad.js";

test("freeze temporal questions and separate all splits by prompt",()=>{
  assert.equal(frozen,"39955c7045b5db0b4ec64eab07b1273d68acd387d4fcb1a62df12a919fdef8b5");
  const prompts=new Map<string,string>();
  for(const row of [...rows,...original.map(line)]){
    const [q,a]=row.split("?");
    if(prompts.has(q!))assert.equal(prompts.get(q!),a);
    prompts.set(q!,a!);
  }
  for(const row of [...lines(validation),...lines(holdout)]){
    const [q,a]=row.split("?");
    assert.ok(!prompts.has(q!));
    prompts.set(q!,a!);
  }
  for(const wording of ["come first?","the first event?"]){
    assert.ok([...rows,...lines(validation)].every(r=>!r.includes(wording)));
    assert.ok(holdout.questions.some(([q])=>q.includes(wording)));
  }
});
test("reversal pairs keep the same question and reverse temporal facts",()=>{
  const {order,chain}=pairs(["rain fell","wind rose","ice broke"]);
  assert.deepEqual(order[1],['Before wind rose, rain fell. Was "rain fell" first?','Before rain fell, wind rose. Was "rain fell" first?']);
  assert.deepEqual(chain[3],['ice broke after rain fell. wind rose after ice broke. Was "rain fell" first?','ice broke after wind rose. rain fell after ice broke. Was "rain fell" first?']);
  for(const [yes,no] of Object.values(holdout).flat()){
    assert.notEqual(yes,no);
    assert.equal(yes.slice(yes.indexOf("?")-5),no.slice(no.indexOf("?")-5));
    assert.equal(yes.split(". ").pop(),no.split(". ").pop());
  }
});
test("constant answers cannot pass reversal pairs",()=>{
  const group=holdout.order;
  assert.deepEqual(paired(group,()=> " Yes."),{hits:24,total:48,both:0,pairs:24,invalid:0});
  assert.equal(paired(group,()=> "unknown").invalid,48);
  const positives=new Set(group.map(([q])=>q));
  assert.equal(paired(group,q=>positives.has(q)?"yes":"no").both,24);
});
