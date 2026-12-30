import test from "node:test";
import assert from "node:assert/strict";
import {training,held,validation,shifted,fresh,polarityRows} from "../dist/training/polarity.js";
import {setup} from "../dist/training/prose-state.js";

test("polarity probes are disjoint and balanced over order",()=>{
  const all=[...training,...validation,...held,...shifted,...fresh];
  assert.equal(new Set(all.map(r=>r.q)).size,all.length);
  for(const group of [held,shifted,fresh]){
    assert.equal(group.length,80);
    assert.equal(group.filter(r=>r.a).length,32);
  }
});
test("negative and unrelated paths differ from supported paths",()=>{
  const s=setup({train:["a b"],validation:["a"]},32);
  const features=(q:string)=>polarityRows(s,q).find(r=>r.text==="red")!.x.slice(-6);
  assert.deepEqual(features("box holds coin. coin is red. Shade in box?"),[1,0,0,0,1,0]);
  assert.deepEqual(features("box never keeps coin. coin is red. Shade in box?"),[1,1,0,0,0,0]);
  assert.deepEqual(features("box holds coin. coin likes red. Shade in box?"),[1,0,0,1,0,0]);
});
