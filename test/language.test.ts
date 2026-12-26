import test from "node:test";
import assert from "node:assert/strict";
import { english,prepare,makeBatches } from "../dist/training/language.js";
import { Subword } from "../dist/model/trainable/subword.js";
import { probes,eligible } from "../dist/evaluation/language.js";
import { languagePlan } from "../dist/rag/language.js";

test("BPE is deterministic, reversible and fitted only on training rows",()=>{
  const {tokenizer,train,validation}=prepare();
  assert.deepEqual(tokenizer.merges,Subword.fit([...english,...train]).merges);
  assert.ok(tokenizer.encode(train[0]!).length<train[0]!.length);
  for(const text of [...english,...train,...validation]) assert.equal(tokenizer.decode(tokenizer.encode(text)),text);
  assert.throws(()=>tokenizer.encode("λ"));
  assert.throws(()=>new Subword([[128,1]]));
  for(const [q] of [...probes.unfamiliar,...probes.reasoning])
    assert.ok(![...english,...train,...validation].some(t=>t.includes(q)));
  assert.equal(makeBatches(train,tokenizer,true).length,30);
  const batch=makeBatches(["A? B"],tokenizer,true)[0]!;
  assert.equal(batch.targetMask.indexOf(1),tokenizer.encode("A?").length);
  assert.equal(batch.targetMask.at(-1),1);
});

test("retrieval blocks failed models and suppresses unsupported completions",async()=>{
  const scores={unfamiliar:10,reasoning:4,familiar:4};
  assert.ok(!eligible({...scores,reasoning:3}));
  const task="Missing proof?";
  const failed=await languagePlan(task,{report:{scores:{...scores,unfamiliar:9}},generate(){throw new Error();}});
  assert.equal(failed.response.status,"grounded");
  assert.equal(failed.modelUsed,false);
  const wrong=await languagePlan(task,{report:{scores},generate:()=>"unsupported"});
  assert.equal(wrong.modelUsed,false);
  const exact=await languagePlan(task,{report:{scores},generate:()=>"Mark the claim unresolved."});
  assert.equal(exact.modelUsed,true);
  const none=await languagePlan("xyzxyz",{report:{scores},generate(){throw new Error();}});
  assert.equal(none.response.status,"insufficient_evidence");
});
