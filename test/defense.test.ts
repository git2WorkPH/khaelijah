import test from "node:test";
import assert from "node:assert/strict";
import { defenseDataset } from "../dist/training/defense.js";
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
