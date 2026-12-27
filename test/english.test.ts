import assert from "node:assert/strict";
import test from "node:test";
import { corpus,englishTokenizer } from "../dist/training/english.js";
import { prompts } from "../dist/evaluation/english.js";
import { transfer } from "../dist/evaluation/english-transfer.js";
import { completeEnglish,verifyEnglish } from "../dist/evaluation/english-run.js";
import { Subword } from "../dist/model/trainable/subword.js";
import { CausalDecoder,DEFAULT_DECODER_CONFIG } from "../dist/model/trainable/decoder.js";
import { makeBatches } from "../dist/training/language.js";
import { evaluateLoss } from "../dist/training/trainer.js";
import { checkpointHash } from "../dist/training/checkpoint.js";

test("English trial freezes disjoint passages and distinguishes seen prefixes",()=>{
  const data=corpus();
  assert.deepEqual(data,corpus());
  assert.equal(data.train.length,5424);
  assert.equal(data.validation.length,96);
  assert.equal(new Set([...data.train,...data.validation]).size,5520);
  for(const prompt of prompts.within) assert.ok(data.train.some(t=>t.startsWith(prompt)));
  for(const prompt of prompts.outside) assert.ok(!data.train.some(t=>t.startsWith(prompt)));
  for(const prompt of transfer) assert.ok(![...data.train,...data.validation].some(t=>t.startsWith(prompt)));
  const tokenizer=Subword.fit(data.train);
  assert.equal(makeBatches(data.train,tokenizer,false).length,1356);
  for(const line of data.validation) assert.equal(tokenizer.decode(tokenizer.encode(line)),line);
});

test("word-bounded merges preserve every familiar probe prefix",()=>{
  const {train,validation}=corpus();
  const tokenizer=englishTokenizer(train,"english-v2");
  for(const prompt of prompts.within) {
    const prefix=tokenizer.encode(prompt);
    for(const row of train.filter(t=>t.startsWith(prompt)))
      assert.deepEqual(tokenizer.encode(row).slice(0,prefix.length),prefix);
  }
  for(const text of validation) assert.equal(tokenizer.decode(tokenizer.encode(text)),text);
  assert.throws(()=>englishTokenizer(train,"unknown"));
});

test("English weights round trip and changed content fails validation",()=>{
  const data=corpus(), tokenizer=Subword.fit(data.train);
  const model=new CausalDecoder(DEFAULT_DECODER_CONFIG);
  const loss=evaluateLoss(model,makeBatches(data.validation,tokenizer,false));
  const payload={version:"english-v1",identity:checkpointHash(data),step:0,loss,
    config:model.config,merges:tokenizer.merges,weights:model.parameters().map(p=>Array.from(p.values))};
  const envelope={payload,checksum:checkpointHash(payload)};
  const run=verifyEnglish(envelope);
  assert.equal(run.loss,loss);
  const generated=completeEnglish(run,"A test");
  assert.equal(generated.text,"A test"+generated.continuation);
  assert.deepEqual(completeEnglish(run,"A test"),generated);
  assert.throws(()=>completeEnglish(run,"λ"));
  assert.throws(()=>verifyEnglish({...envelope,checksum:"invalid"}));
  payload.loss+=1;
  assert.throws(()=>verifyEnglish({payload,checksum:checkpointHash(payload)}),/Loss mismatch/);
});
