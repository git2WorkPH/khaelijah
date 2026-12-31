import test from "node:test";
import assert from "node:assert/strict";
import {build,common,train,dev,suite,schedule,trials,passes} from "../dist/training/composition.js";
import {score,measure,summarize} from "../dist/evaluation/composition.js";
import type {Pair} from "../dist/training/temporal.js";

function combinations(rows:Pair[]){
  const keys=new Set<string>();
  const labels=new Map<string,Set<number>>();
  for(const pair of rows)for(const [i,q] of pair.entries()){
    const [,a,b,target]=/^First (.+)\. Then (.+)\. (?:Was|Did) "(.+)" /.exec(q)!;
    assert.equal(target,i===0?a:b);
    keys.add([a,b].sort().join("/"));
    const facts=a+"/"+b;
    const set=labels.get(facts)??new Set<number>();
    set.add(i);labels.set(facts,set);
  }
  assert.equal(labels.size,rows.length);
  assert.ok([...labels.values()].every(set=>set.size===2));
  return keys;
}
test("freeze balanced splits including both fact orders and query targets",()=>{
  assert.equal(common,"9078aa93e9f8d98fcca4d71c559923388ed4c1b92e2de0ec52839f13e91c0542");
  const a=combinations(train),b=combinations(dev),c=combinations(suite.recombined);
  assert.deepEqual([a.size,b.size,c.size],[48,6,12]);
  assert.equal(new Set([...a,...b,...c]).size,66);
  assert.deepEqual(combinations(suite.joint),c);
  assert.deepEqual(combinations(suite.wording),combinations(suite.recall));
  assert.ok(suite.recall.flat().every(q=>train.flat().includes(q)));
  assert.ok(train.flat().every(q=>!q.includes("happen")));
  assert.equal(new Set([...train,...dev,...suite.recombined,...suite.wording,...suite.joint].flat()).size,360);
});
test("both strategies share initialization, labels and balanced passes",()=>{
  const a=build(trials[0]!),b=build(trials[1]!);
  assert.deepEqual(a.model.parameters(),b.model.parameters());
  assert.notEqual(a.identity,b.identity);
  assert.ok(!b.lex.words.includes("happen"));
  assert.ok(b.lex.words.includes("rain"));
  assert.equal(a.lex.encode("rain").length,4);
  assert.deepEqual(a.lex.encode("yes no"),b.lex.encode("yes no"));
  for(let i=0;i<passes;i++){
    const ids=schedule.slice(i*train.length,(i+1)*train.length);
    assert.deepEqual(ids.sort((x,y)=>x-y),train.map((_,j)=>j));
  }
});
test("ignoring the queried target cannot solve an entire combination",()=>{
  const rows=suite.recall.slice(0,2);
  const fixed=rows[0]![0].split(". Was")[0]!;
  const r=score(rows,q=>q.startsWith(fixed)?"yes":"no");
  assert.deepEqual(r,{hits:2,invalid:0,reversals:1,switches:0,complete:0});
  const answers=new Set(rows.map(([q])=>q));
  assert.equal(score(rows,q=>answers.has(q)?"Yes.":"no").complete,1);
  assert.throws(()=>score(rows.slice(1),()=>"no"));
});
test("aggregation rejects missing seeds and preserves invalid answers",()=>{
  const rows=trials.map(trial=>({trial,scores:measure(()=>"unknown")}));
  assert.equal(summarize(rows)[0]!.totals.joint.invalid,144);
  assert.throws(()=>summarize([...rows.slice(1),rows[1]!]));
});
