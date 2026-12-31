import test from "node:test";
import assert from "node:assert/strict";
import {build,trials,diagnostics,recall,transfer,backward} from "../dist/training/memorization.js";
import {switched} from "../dist/evaluation/memorization.js";

test("tiny trials share labels and initial weights without learning transfer vocabulary",()=>{
  assert.equal(new Set(trials.map(t=>JSON.stringify(t))).size,12);
  const variants=trials.slice(3,6).map(t=>build(t,["rain fell"]));
  for(const s of variants){
    assert.deepEqual(s.lex.encode("yes no"),[259,32,260]);
    assert.ok(!s.lex.words.includes("bells"));
    assert.deepEqual(s.model.parameters(),variants[0]!.model.parameters());
    assert.equal(s.training.length,8);
    for(const b of s.training){
      assert.equal(b.targets[b.decision],259);
      assert.equal(b.targets[b.decision+b.sequenceLength],260);
    }
  }
  assert.equal(new Set(variants.map(s=>s.training[0]!.decision)).size,3);
});
test("switch the queried event while keeping facts and reversing labels",()=>{
  const seen=recall.flat(),other=recall.map(switched).flat();
  assert.equal(new Set([...seen,...other,...transfer.flat()]).size,48);
  for(const [i,q] of other.entries()){
    assert.equal(q.split(". Was ")[0],seen[i^1]!.split(". Was ")[0]);
    assert.equal(q.split('"')[1]===q.slice(6,q.indexOf(".")),i%2===0);
  }
});
test("probes report both blocks and do not change the next update",()=>{
  const a=build(trials[2]!,[]),b=build(trials[2]!,[]);
  const p=diagnostics(a);
  assert.equal(p.layers.length,2);
  for(const layer of p.layers)for(const v of [layer.facts,layer.entropy])assert.ok(v>0&&v<=1);
  for(const name of ["token","block.0","block.1","vocabulary.weight"])assert.ok(p.norms[name]!>0&&Number.isFinite(p.norms[name]));
  for(const run of [a,b]){backward(run,0);run.optimizer.update();}
  assert.deepEqual(a.model.parameters(),b.model.parameters());
});
