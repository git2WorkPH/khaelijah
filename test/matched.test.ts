import test from "node:test";
import assert from "node:assert/strict";
import {suite,digest,shifted} from "../dist/evaluation/matched.js";
import {accept,gradient} from "../dist/training/matched.js";
import {training,validation,fresh,batchFor,contrast} from "../dist/training/contrast.js";
import {rows,holdout} from "../dist/training/temporal.js";
import {Lexicon,size} from "../dist/training/prose.js";
import {maskedCrossEntropy} from "../dist/training/loss.js";

test("matched experiment changes only the gradient objective",()=>{
  const b=batchFor(["a b?","b a?"],new Lexicon([]));
  const before=structuredClone(b),logits=new Float64Array(b.inputs.length*size);
  const plain=gradient("conventional",logits,b,size),ranked=gradient("contrastive",logits,b,size);
  assert.deepEqual(plain,maskedCrossEntropy(logits,b.targets,b.targetMask,size).gradient);
  assert.deepEqual(ranked,contrast(logits,b,size).gradient);
  assert.equal(plain.filter((x,i)=>x!==ranked[i]).length,4);
  assert.deepEqual(b,before);
});
test("selection rejects fewer correct answers and excessive loss even with more pairs",()=>{
  const base={hits:18,both:2,loss:0.1};
  assert.ok(!accept({...base,both:3,hits:17},base,base));
  assert.ok(!accept({...base,both:3,loss:0.12},base,base));
  assert.ok(accept({...base,both:3,loss:0.109},base,base));
  assert.ok(accept({...base,loss:0.09},base,base));
});
test("position intervention restores parameters on success and failure",()=>{
  const t=Float64Array.of(1,2,3,4,5,6),before=t.slice();
  assert.deepEqual(shifted(t,2,()=>Array.from(t.slice(0,4))),[3,4,5,6]);
  assert.deepEqual(t,before);
  assert.throws(()=>shifted(t,2,()=>{throw new Error()}));
  assert.deepEqual(t,before);
});
test("fixed comparison questions exclude prior prompts and preserve premise swaps",()=>{
  assert.equal(digest,"8c111432d43449f3e2708b8254073181ec77edd5859f814bd4319ffa5b374f12");
  const seen=new Set([...training.flat(),...validation.flat(),...Object.values(fresh).flat(2),
    ...Object.values(holdout).flat(2),...rows.map(r=>r.split("?")[0]+"?")]);
  const prompts=Object.values(suite).flat(2);
  assert.equal(prompts.length,160);
  for(const q of prompts){assert.ok(!seen.has(q));seen.add(q);}
  const chain=suite.chain.flat();
  for(let i=0;i<chain.length;i+=4)for(const j of [i,i+1]){
    const [first,second,question]=chain[j]!.split(". ");
    assert.equal(chain[j+2],[second,first,question].join(". "));
  }
});
