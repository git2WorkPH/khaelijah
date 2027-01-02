import test from "node:test";
import assert from "node:assert/strict";
import {grammar,decode} from "../dist/evaluation/constrained.js";
import {unfamiliar,frozen} from "../dist/evaluation/unfamiliar.js";
import {examples} from "../dist/training/syntax.js";
import {curriculum} from "../dist/training/capabilities.js";
import {split} from "../dist/training/quality.js";
import {compile} from "../dist/evaluation/function-grade.js";
import {behavior} from "../dist/evaluation/practical.js";
import {EOS} from "../dist/model/trainable/tokenizer.js";

test("frozen prompts exclude training and each has correct and incorrect grammatical alternatives",()=>{
  assert.equal(frozen,"91caa187707d13e378af968f2fc297d4cb9b650acc161db27511739d16e212f9");
  const train=new Set([...curriculum(33,split().pool),...examples()].map(r=>r.prompt));
  assert.equal(new Set(unfamiliar.map(r=>r.prompt)).size,36);
  for(const r of unfamiliar){
    assert.ok(!train.has(r.prompt));
    const paths=grammar(r.prompt);
    assert.ok(paths.includes(r.answer));
    assert.ok(behavior(r,r.answer));
    assert.ok(paths.some(p=>!behavior(r,p)));
  }
});
test("grammar uses type and literal only and refuses ambiguous requests",()=>{
  for(const type of ["string","number[]","{value:number}"]){
    const start="TS function f(x:"+type+"). ";
    const paths=grammar(start+"anything 15.");
    assert.ok(paths.length>1);
    assert.deepEqual(paths,grammar(start+"different operation 15."));
    for(const p of paths)assert.ok(compile(p,true));
    for(const q of ["none.","use 15 or 17.","use -5.","use 1.5.","use 0.","use x5."])assert.deepEqual(grammar(start+q),[]);
  }
  assert.deepEqual(grammar("TS function f(x:number). add 4."),[]);
});
test("masked decoding respects model preferences, forced tokens, EOS and budget",()=>{
  const scores=new Float64Array(515);
  scores[99]=100;
  scores[66]=1;
  const paths=[[65,66],[65,67],[65,67,68]];
  assert.deepEqual(decode(paths,3,p=>{assert.deepEqual(p,[65]);return scores;}),[65,66]);
  scores[67]=2;scores[EOS]=1;
  assert.deepEqual(decode(paths,3,()=>scores),[65,67]);
  scores[68]=3;
  assert.equal(decode(paths,3,()=>scores),null);
  assert.deepEqual(decode(paths,4,()=>scores),[65,67,68]);
  scores[67]=NaN;
  assert.throws(()=>decode(paths,4,()=>scores));
  assert.equal(decode([],96,()=>assert.fail()),null);
});
