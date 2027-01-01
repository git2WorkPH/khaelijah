import test from "node:test";
import assert from "node:assert/strict";
import {pointer} from "../dist/model/trainable/pointer.js";
import {Matrix} from "../dist/model/trainable/operations.js";
import {CausalDecoder,DEFAULT_DECODER_CONFIG} from "../dist/model/trainable/decoder.js";
import {retention} from "../dist/training/pointer-generator.js";

test("pointer combines duplicate tokens and never copies future positions",()=>{
  const a=new Matrix(3,3,[1,0,0,0.4,0.6,0,0.1,0.2,0.7]);
  const y=pointer(new Matrix(3,2),new Matrix(3,1),a,Int32Array.of(0,0,1)).output.data;
  const expected=[0.75,0.25,0.75,0.25,0.4,0.6];
  expected.forEach((v,i)=>assert.ok(Math.abs(Math.exp(y[i]!)-v)<1e-10));
});
test("mixture gradients match finite differences for gate, vocabulary and attention",()=>{
  const x=new Matrix(2,3,[1,2,3,-1,0,2]),g=new Matrix(2,1,[-2,1]),a=new Matrix(2,2,[1,0,0.3,0.7]);
  const upstream=new Matrix(2,3,[1,-1,0,0,1,-1]);
  const run=()=>pointer(x,g,a,Int32Array.of(1,2));
  const gradients=run().backward(upstream);
  const objective=()=>run().output.data.reduce((v,u,i)=>v+u*upstream.data[i]!,0);
  [x,g,a].forEach((m,j)=>m.data.forEach((v,i)=>{
    m.data[i]=v+1e-6;
    const plus=objective();
    m.data[i]=v-1e-6;
    const minus=objective();
    m.data[i]=v;
    assert.ok(Math.abs((plus-minus)/2e-6-gradients[j]!.data[i]!)<1e-6);
  }));
});
test("gate learns from generation loss without copy labels",()=>{
  const model=new CausalDecoder({...DEFAULT_DECODER_CONFIG,pointer:true});
  const b={inputs:Int32Array.of(65,66),targets:Int32Array.of(66,65),targetMask:Uint8Array.of(1,1),batchSize:1,sequenceLength:2};
  const result=model.forward(b);
  const grad=new Float64Array(result.logits.length);
  grad[65]=-1;
  model.backward(result.cache,grad);
  assert.ok(model.parameters().find(p=>p.name==="gate.bias")!.gradients[0]!<0);
  const changed=model.forward({...b,inputs:Int32Array.of(65,67)},false);
  assert.deepEqual(changed.logits.slice(0,model.vocabularySize),result.logits.slice(0,model.vocabularySize));
});
test("retention vetoes regressions even when copy loss improves",()=>{
  assert.equal(retention(0.01,1.051,1),Infinity);
  assert.equal(retention(0.5,1.05,1),0.775);
  assert.ok(retention(0.2,1,1)<retention(0.4,1,1));
  assert.throws(()=>retention(NaN,1,1));
});
