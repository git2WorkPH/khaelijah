import test from "node:test";
import assert from "node:assert/strict";
import {rows,devRows} from "../dist/training/copy-data.js";
import {align} from "../dist/training/copy.js";
import {probes,digest} from "../dist/evaluation/copy-tasks.js";
import {compile} from "../dist/evaluation/function-grade.js";
import {CodeLexicon} from "../dist/training/code-context.js";
import {Lexicon} from "../dist/training/prose.js";
import {CausalDecoder,DEFAULT_DECODER_CONFIG} from "../dist/model/trainable/decoder.js";

test("frozen probes reserve names, numbers and paraphrases",()=>{
  assert.equal(digest,"f213cfb7fd0d0ecc653cff0c4a56b7f61f8d727a104a5301636b2107a0690bc1");
  const all=[...rows,...devRows];
  assert.equal(rows.length,2400);
  assert.equal(devRows.length,60);
  assert.ok(all.every(r=>r.n!==71));
  for(const {number,joint,semantic} of probes){
    assert.ok(!all.some(r=>r.n===number.n||r.name===joint.name));
    assert.notEqual(joint.prompt,semantic.prompt);
    assert.equal(joint.answer,semantic.answer);
  }
  for(let i=0;i<all.length;i+=100){
    assert.ok(compile(all.slice(i,i+100).map((r,j)=>"namespace T"+j+"{"+r.answer+"}").join("\n"),true));
  }
});
test("copy supervision points back into the prompt with matching target tokens",()=>{
  const lex=new CodeLexicon(new Lexicon([]));
  for(const r of [...rows,...devRows]){
    const b=align(r,lex);
    assert.ok(b.copyPairs.length>=2*lex.encode(r.name).length+String(r.n).length);
    for(const [q,s] of b.copyPairs){
      assert.ok(s<b.targetMask.indexOf(1));
      assert.equal(b.targetMask[q],1);
      assert.equal(b.inputs[s],b.targets[q]);
    }
  }
});
test("copy gradient matches finite differences without changing inference",()=>{
  const model=new CausalDecoder({...DEFAULT_DECODER_CONFIG,blocks:1,heads:1,width:8,feedForward:16});
  const b={batchSize:1,sequenceLength:3,inputs:Int32Array.of(65,66,67),targets:Int32Array.of(66,67,65),targetMask:Uint8Array.of(0,0,1)};
  const aligned={...b,copyPairs:[[2,0]] as const};
  assert.deepEqual(model.forward(aligned,false).logits,model.forward(b,false).logits);
  assert.throws(()=>model.forward({...b,copyPairs:[[2,1]]}));
  const out=model.forward(aligned);
  model.backward(out.cache,new Float64Array(out.logits.length));
  const p=model.parameters().find(x=>x.name==="block.0.q.weight")!;
  const index=p.gradients.reduce((best,g,i)=>Math.abs(g)>Math.abs(p.gradients[best]!)?i:best,0);
  const value=p.values[index]!;
  function loss(delta:number){
    p.values[index]=value+delta;
    let mass=0;
    model.forward(b,false,w=>mass=w[0]!);
    return -0.2*Math.log(mass);
  }
  const numeric=(loss(1e-5)-loss(-1e-5))/2e-5;
  assert.ok(Math.abs(numeric)>1e-6);
  assert.ok(Math.abs(numeric-p.gradients[index]!)<1e-6);
});

import {bind} from "../dist/evaluation/copy-bind.js";
test("assistance preserves model operations and refuses ambiguous numbers",()=>{
  const q="TS function f(qexi:number). add 971 to qexi.";
  assert.equal(bind(q,p=>{
    assert.equal(p,"TS function f(x:number). add 971 to x.");
    return "function f(x:number){return x - 123;}";
  }),"function f(qexi:number){return qexi - 971;}");
  assert.equal(bind(q+" Add 2.",()=>assert.fail()),null);
  assert.equal(bind(q,()=>"function f(x:number){return x + 3 + 5;}"),null);
  assert.equal(bind(q,()=>null),null);
});
