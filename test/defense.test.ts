import test from "node:test";
import assert from "node:assert/strict";
import { defenseDataset } from "../dist/training/defense.js";
import { expandedDataset } from "../dist/training/defense-v2.js";
import { questions } from "../dist/evaluation/defense.js";
import { batches } from "../dist/training/dataset.js";
import { dataIdentity } from "../dist/training/checkpoint.js";

test("defensive review exercise has disjoint families and deterministic full batches",()=>{
  const dataset=defenseDataset();
  const families=(split:string)=>new Set(dataset.documents.filter(d=>d.split===split).map(d=>d.source));
  const training=families("train");
  for (const family of families("validation")) assert.ok(!training.has(family));
  assert.equal(training.size,6);
  assert.equal(families("validation").size,2);
  assert.equal(dataset.documents.length,30);
  assert.deepEqual(dataIdentity(dataset,64,4),dataIdentity(defenseDataset(),64,4));
  assert.equal(batches(dataset,"train",64,4).length,6);
  assert.equal(batches(dataset,"test",64,4).length,0);
});

test("expanded defense keeps validation fixed and evaluation prompts out of all training windows",()=>{
  const dataset=expandedDataset();
  const train=dataset.documents.filter(d=>d.split==="train");
  const valid=dataset.documents.filter(d=>d.split==="validation");
  assert.deepEqual(valid,defenseDataset().documents.filter(d=>d.split==="validation"));
  assert.equal(train.length,120);
  assert.equal(new Set(train.map(d=>d.sha256)).size,120);
  assert.equal(batches(dataset,"train",64,4).length,30);
  assert.ok(train.every(d=>!valid.some(v=>v.source===d.source)));
  assert.equal(new Set(questions.map(([,q])=>q)).size,16);
  for (const [group,q,answer] of questions) {
    assert.ok(!dataset.documents.some(d=>d.text.toLowerCase().includes(q.toLowerCase())));
    assert.equal(train.some(d=>d.text.endsWith(answer)),group!=="new-topic");
  }
});
