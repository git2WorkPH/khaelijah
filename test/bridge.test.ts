import assert from "node:assert/strict";
import test from "node:test";
import { decodeRanking,rankLocal } from "../dist/knowledge/go-ranker.js";
import { copying,novel } from "../dist/training/reading.js";

test("reject malformed, duplicate, out-of-range or reordered hits",()=>{
  const a={index:0,score:1},b={index:1,score:1};
  for(const hits of [[a,a],[b,a],[{index:2,score:1}],[a,{index:1,score:2}],[{index:1,score:0}]]){
    assert.throws(()=>decodeRanking(JSON.stringify({version:1,hits}),2));
  }
  assert.throws(()=>decodeRanking('{"version":2,"hits":[]}',2));
  assert.throws(()=>rankLocal("example",["x".repeat(4097)]),/Invalid ranking request/);
});
test("copy exercise isolates novel nouns",()=>{
  assert.equal(novel.length,24);
  assert.equal(copying.train.length,2304);
  assert.ok(copying.train.every(([q])=>! /\b(desk|drill|mug|cake|chair|lamp|bed|bell)\b/.test(q)));
});
