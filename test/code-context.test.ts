import test from "node:test";
import assert from "node:assert/strict";
import {Lexicon} from "../dist/training/prose.js";
import {CodeLexicon,extend} from "../dist/training/code-context.js";
import {CausalDecoder,DEFAULT_DECODER_CONFIG} from "../dist/model/trainable/decoder.js";
import {longTasks,longDigest} from "../dist/evaluation/context-tasks.js";

test("code words preserve prior IDs and round trip unfamiliar identifiers",()=>{
  const base=new Lexicon(["some known words return"]),lex=new CodeLexicon(base);
  assert.deepEqual(lex.words.slice(0,base.words.length),base.words);
  assert.equal(lex.encode("function f(x:number){return x+1;}").length,16);
  for(const op of ["===","!==","<=",">=","&&","||","=>"])assert.equal(lex.encode(op).length,1);
  const text="function return_2($foo:number){return $foo!==0 && $foo<=33;}";
  assert.equal(lex.encode(text).map(id=>lex.piece(id)).join(""),text);
  assert.deepEqual(lex.encode("return_2"),[..."return_2"].map(c=>c.charCodeAt(0)));
  assert.throws(()=>lex.encode("\n"));
});
test("rotary expansion preserves shared weights including strided output columns",()=>{
  const base=new CausalDecoder({...DEFAULT_DECODER_CONFIG,context:96,position:"rope"},300);
  const wide=extend(base,192,312);
  assert.equal(wide.config.context,192);
  for(const p of base.parameters()){
    const out=wide.parameters().find(v=>v.name===p.name)!;
    for(let i=0;i<p.shape[0]!;i++){
      const a=i*p.shape[1]!,b=i*out.shape[1]!;
      assert.deepEqual(out.values.slice(b,b+p.shape[1]!),p.values.slice(a,a+p.shape[1]!));
    }
  }
  assert.throws(()=>extend(base,192,299));
});
test("controlled padding removes all task information from the small window at generation start",()=>{
  assert.equal(longDigest,"7ad45afb45c7fb0724cc2020bb2102e3c491a6d85b738e8b1198965bfe3d831f");
  for(const lex of [new Lexicon([]),new CodeLexicon(new Lexicon([]))]){
    for(const t of longTasks){
      const ids=lex.encode(t.prompt);
      assert.ok(ids.length+1<=192);
      assert.deepEqual(ids.slice(-96),Array(96).fill(32));
    }
  }
});
