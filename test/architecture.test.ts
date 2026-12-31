import test from "node:test";
import assert from "node:assert/strict";
import {Matrix,rotary} from "../dist/model/trainable/operations.js";
import {CausalDecoder,DEFAULT_DECODER_CONFIG} from "../dist/model/trainable/decoder.js";
import {trials} from "../dist/training/architecture.js";

test("rotary uses adjacent pairs and the inverse rotation for gradients",()=>{
  const x=new Matrix(2,4,[1,2,3,4,1,0,1,0]);
  const r=rotary(x);
  assert.deepEqual([...r.output.data.slice(0,4)],[1,2,3,4]);
  assert.equal(r.output.data[5],Math.sin(1));
  assert.equal(r.output.data[7],Math.sin(0.01));
  const g=new Matrix(2,4,[1,3,-4,2,-1,2,5,-3]);
  const dx=rotary(x,5).backward(g)[0]!.data;
  function value(){
    return rotary(x,5).output.data.reduce((s,v,i)=>s+v*g.data[i]!,0);
  }
  for(const [i,v] of x.data.entries()){
    x.data[i]=v+1e-5;const plus=value();
    x.data[i]=v-1e-5;const minus=value();
    x.data[i]=v;
    assert.ok(Math.abs(dx[i]!-(plus-minus)/2e-5)<1e-7);
  }
  assert.throws(()=>rotary(new Matrix(2,3)));
});

const sample={inputs:Int32Array.of(11,22,33,44,55,66),targets:new Int32Array(6),targetMask:new Uint8Array(6),batchSize:2,sequenceLength:3};
test("RoPE preserves logits across offsets, isolates samples and backpropagates",()=>{
  const model=new CausalDecoder({...DEFAULT_DECODER_CONFIG,position:"rope",blocks:4});
  const {logits,cache}=model.forward(sample);
  const shifted=model.forward(sample,false,undefined,undefined,4).logits;
  assert.ok(logits.every((v,i)=>Math.abs(v-shifted[i]!)<1e-10));
  const altered=model.forward({...sample,inputs:Int32Array.of(11,22,88,99,77,66)},false).logits;
  assert.deepEqual(logits.slice(0,518),altered.slice(0,518));
  const grad=new Float64Array(logits.length);
  grad[grad.length-1]=1;
  model.backward(cache,grad);
  for(const p of model.parameters().filter(p=>/\.(q|k)\.weight$/.test(p.name)))
    assert.ok(p.gradients.some(v=>v!==0));
  assert.throws(()=>model.forward(sample,false,undefined,undefined,62));
  assert.throws(()=>new CausalDecoder({...DEFAULT_DECODER_CONFIG,width:12,position:"rope"}));
});
test("legacy defaults remain absolute and shared initialization matches across schemes",()=>{
  assert.equal(trials.length,12);
  assert.equal(new Set(trials.map(t=>JSON.stringify(t))).size,12);
  const legacy=new CausalDecoder();
  const absolute=new CausalDecoder({...DEFAULT_DECODER_CONFIG,position:"absolute"});
  const rope=new CausalDecoder({...DEFAULT_DECODER_CONFIG,position:"rope"});
  assert.deepEqual(legacy.forward(sample,false).logits,absolute.forward(sample,false).logits);
  assert.notDeepEqual(absolute.forward(sample,false).logits,absolute.forward(sample,false,undefined,undefined,1).logits);
  assert.deepEqual(legacy.parameters().filter(p=>p.name!=="position"),rope.parameters());
});

import {summarize} from "../dist/evaluation/architecture.js";
import {digest} from "../dist/evaluation/matched.js";
test("architecture comparison requires all three seeds and one training identity",()=>{
  const scores={hits:24,both:3,total:48,pairs:24,invalid:0};
  const rows=trials.map(trial=>({trial,common:"same",digest,loss:1,order:scores,questions:scores,
    chain:{...scores,total:64,pairs:32},changed:0,reordered:4}));
  const summary=summarize(rows);
  assert.equal(summary.length,4);
  assert.ok(summary.every(g=>g.correct===216&&g.pairs===27&&g.reordered===12));
  assert.throws(()=>summarize(rows.slice(1)));
  assert.throws(()=>summarize([...rows.slice(1),rows[1]!]));
  assert.throws(()=>summarize([{...rows[0]!,common:"different"},...rows.slice(1)]));
});
