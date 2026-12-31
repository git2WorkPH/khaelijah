import test from "node:test";
import assert from "node:assert/strict";
import {training,tasks,mix} from "../dist/training/multitask.js";
import {plan} from "../dist/training/replay.js";
import {trials,schedule} from "../dist/training/interference.js";
import {digest,measure,summarize,probes} from "../dist/evaluation/interference.js";

const mixed=mix(plan("mixed"),864);
const stream=(id:number)=>id<864?-1:Math.floor((id-864)/384);
test("isolation and curriculum preserve exact within-task order and exposure",()=>{
  assert.equal(trials.length,15);
  for(const {mode,rotation} of trials){
    const order=schedule(mixed,mode,rotation);
    if(mode==="mixed")assert.deepEqual(order,mixed);
    else if(mode==="progressive"){
      assert.equal(order.length,1536);
      for(const task of [-1,0,1,2]){
        const include=(id:number)=>stream(id)===task;
        assert.deepEqual(order.filter(include),mixed.filter(include));
      }
      for(const [end,count] of [[256,1],[640,2],[1536,3]] as const){
        const ids=order.slice(0,end).map(stream);
        assert.equal(ids.filter(n=>n===-1).length,end/4);
        assert.deepEqual([...new Set(ids.filter(n=>n>=0))],Array.from({length:count},(_,i)=>(i+rotation)%3));
      }
    }else assert.deepEqual(order,mixed.filter(id=>tasks[stream(id)]===mode));
  }
  assert.throws(()=>schedule(mixed.slice(1),"mixed",0));
});
test("memorization includes both directions and test prompts are separate",()=>{
  assert.equal(digest,"361328b95e01a59940c2ad680238f61822f09a846b0f0801945aa62e305216eb");
  for(const [i,p] of probes.entries()){
    const seen=new Set(training[i]!.flat());
    assert.ok(p.seen.flat().every(q=>seen.has(q)));
    assert.ok([...p.pairs,...p.wording,...p.joint].flat().every(q=>!seen.has(q)));
    assert.equal(p.seen.length,16);
    for(let j=0;j<16;j+=8)assert.equal(new Set(p.seen.slice(j,j+8).flat()).size,16);
  }
});
test("pool only matching isolated models and reject missing trials",()=>{
  const rows=trials.map(({mode},i)=>({i,scores:measure(mode,()=>"yes")}));
  const result=summarize(rows);
  assert.deepEqual(result.map(r=>r.relations.length),[1,1,1,3,3]);
  for(const row of result){
    assert.equal(row.temporal,72);
    assert.ok(row.relations.every(t=>t.pairs===96&&t.complete===0));
  }
  assert.throws(()=>summarize(rows.slice(1)));
  assert.throws(()=>summarize([...rows.slice(1),rows[1]!]));
});
