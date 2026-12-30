import test from "node:test";
import assert from "node:assert/strict";
import {tasks,original} from "../dist/training/broad.js";
import {Routes,route,gate,policy,assess} from "../dist/evaluation/routing.js";

const c={parent:"parent",prior:"prior",run:"first",hash:"a"};
const answers=new Map(gate("order").map(([,q,a])=>[q,a]));
const perfect=(q:string)=>answers.get(q)!;

test("qualification is frozen, balanced and distinct from authored training",()=>{
  assert.equal(policy,"1e69e2ae71d51b80254ec2b4c0cf62c5416ccfccc865b84752d930b6df328148");
  const seen=new Set(original.map(([,q])=>q));
  for(const t of tasks){
    const rows=gate(t);
    assert.equal(new Set(rows.map(([,q])=>q)).size,24);
    assert.ok(rows.every(([k,q])=>t===k&&!seen.has(q)));
    const labels=new Set(rows.map(r=>r[2]));assert.equal(labels.size,2);
    for(const label of labels)assert.equal(rows.filter(r=>r[2]===label).length,12);
  }
});
test("promotion binds task, score and checkpoint and preserves one rollback",()=>{
  using db=new Routes(":memory:");
  const token=assess("order",c,perfect).approval;
  const bad=()=> "yes";
  const next={...c,hash:"b"};
  assert.throws(()=>db.promote("order",c,assess("order",c,bad).approval,bad));
  assert.throws(()=>db.promote("state",c,token,()=> "open"));
  assert.throws(()=>db.promote("order",next,token,perfect));
  assert.equal(db.active("order"),undefined);
  db.promote("order",c,token,perfect);
  db.promote("order",next,assess("order",next,perfect).approval,perfect);
  assert.equal(db.active("state"),undefined);
  assert.deepEqual(db.active("order"),next);
  assert.throws(()=>db.promote("order",next,assess("order",next,perfect).approval,perfect));
  db.rollback("order");
  assert.deepEqual(db.active("order"),c);
  db.rollback("order");
  assert.equal(db.active("order"),undefined);
  assert.throws(()=>db.rollback("order"));
});
test("prefer valid promoted output and abstain when both local paths fail",async()=>{
  const fail=()=>{throw new Error()};
  const local=async()=> "No.";
  assert.deepEqual(await route("order",()=>c,()=> "Yes.",fail),{model:"jc",answer:"yes"});
  for(const current of [fail,()=>undefined,()=>c]){
    assert.equal((await route("order",current,()=> "open",local)).answer,"no");
    assert.equal((await route("order",current,fail,fail)).model,"none");
  }
  assert.equal((await route("order",()=>c,fail,async()=> "maybe")).model,"none");
});
