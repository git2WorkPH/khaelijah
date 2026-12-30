import test from "node:test";
import assert from "node:assert/strict";
import {batchFor,contrast,better,training,validation,fresh,frozen} from "../dist/training/contrast.js";
import {Lexicon,size} from "../dist/training/prose.js";
import {rows,holdout} from "../dist/training/temporal.js";
import {PAD} from "../dist/model/trainable/tokenizer.js";

test("fresh comparison is fixed and disjoint from previous exercises and selection",()=>{
  assert.equal(frozen,"4fa331d9c0e98ab2d362fa0ead41d908963cd5bc018b3e5a42db2174d56d7200");
  assert.equal(training.length,208);
  assert.equal(validation.length,18);
  const seen=new Set([...rows.map(r=>r.split("?")[0]+"?"),...Object.values(holdout).flat(2),...training.flat()]);
  for(const q of [...validation.flat(),...Object.values(fresh).flat(2)]){
    assert.ok(!seen.has(q));
    seen.add(q);
  }
});
test("paired batches mask padding and contrast only the first differing answer token",()=>{
  const lex=new Lexicon([]);
  const b=batchFor(["a b?","b a?"],lex);
  assert.equal(b.targets[b.decision],121);
  assert.equal(b.targets[b.decision+b.sequenceLength],110);
  assert.equal(b.targets.at(-1),PAD);
  assert.equal(b.targetMask.at(-1),0);
  assert.equal(b.targetMask[b.decision-2],0);
  assert.throws(()=>batchFor(["a?","long?"],lex));
  assert.throws(()=>batchFor(["x".repeat(100),"y".repeat(100)],lex));
});
test("contrastive gradient agrees with central differences on both sequences",()=>{
  const b=batchFor(["a b?","b a?"],new Lexicon(["yes no"]));
  const logits=new Float64Array(b.inputs.length*size);
  const result=contrast(logits,b,size);
  const eps=1e-5;
  for(const i of [b.decision,b.decision+b.sequenceLength]){
    for(const id of [259,260]){
      const k=i*size+id;
      logits[k]=eps;
      const plus=contrast(logits,b,size).loss;
      logits[k]=-eps;
      const minus=contrast(logits,b,size).loss;
      logits[k]=0;
      assert.ok(Math.abs((plus-minus)/(2*eps)-result.gradient[k]!)<1e-7);
      assert.equal(result.gradient[k]!<0,b.targets[i]===id);
    }
  }
});
test("complete reversals take priority over token loss",()=>{
  assert.ok(better(4,0.3,3,0.1));
  assert.ok(!better(2,0.01,3,0.1));
  assert.ok(better(3,0.09,3,0.1));
  assert.ok(!better(3,0.1,3,0.1));
});
