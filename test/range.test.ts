import test from "node:test";
import assert from "node:assert/strict";
import {ranges,aligned,order} from "../dist/training/range.js";
import {suite,suiteKey,narrow,compare} from "../dist/evaluation/range-suite.js";
import {specialist} from "../dist/evaluation/balanced.js";
import {Lexicon} from "../dist/training/prose.js";
import {split} from "../dist/training/quality.js";
import {familiar} from "../dist/training/consistency.js";
import {validation} from "../dist/training/ground-data.js";
import {paired,combinations} from "../dist/evaluation/diverse-tasks.js";
import {score} from "../dist/evaluation/function-grade.js";

test("frozen mixed tasks are disjoint from both shuffled training sets",()=>{
  assert.equal(suiteKey,"a22cfa1e2ee16275982a910811e39b42abc65729a2a33c645f02dfdd8152141f");
  assert.equal(new Set(suite.map(r=>r.task.prompt)).size,48);
  const {pool}=split();
  const a=order(33,pool),b=order(34,pool);
  assert.equal(a.length,3394);
  assert.notDeepEqual(a,b);
  const keys=(items:typeof a)=>items.map(r=>JSON.stringify(r)).sort();
  assert.deepEqual(keys(a),keys(b));
  const prompts=new Set(a.map(r=>r.prompt));
  for(const r of suite)assert.ok(!prompts.has(r.task.prompt));
  assert.throws(()=>order(35,pool));
  assert.throws(()=>order(33,pool.slice(1)));
});
test("each generated operand maps to its own prompt digits",()=>{
  const lex=new Lexicon(["number function return"]);
  const rows=ranges();
  assert.equal(new Set(rows.map(r=>r.prompt)).size,360);
  for(const r of rows){
    const b=aligned(r,lex);
    assert.ok("copyPairs" in b&&b.copyPairs);
    const pairs=b.copyPairs!;
    assert.equal(pairs.length,r.answer.match(/\d/g)!.length);
    assert.equal(new Set(pairs.map(p=>p[1])).size,pairs.length);
    for(const [q,k] of pairs){
      assert.equal(b.inputs[k],b.targets[q]);
      assert.ok(k<=lex.encode(r.prompt).length);
    }
  }
});
test("routing preserves legacy prompts and distinguishes ranges from arithmetic",()=>{
  for(const r of [...familiar.flat(),...validation.flatMap(t=>[...t.evidence,...t.turns])])assert.equal(narrow(r.prompt),false);
  for(const p of [...paired.flatMap(r=>[r.known,r.novel]),...combinations.map(r=>r.task.prompt)])assert.equal(narrow(p),false);
  for(const {task,group} of suite)assert.equal(narrow(task.prompt),["range","plainRange","pair","triple"].includes(group));
  assert.ok(suite.some(({task})=>specialist(task.prompt)&&!narrow(task.prompt)));
  assert.ok(suite.some(({task})=>!specialist(task.prompt)&&narrow(task.prompt)));
  assert.throws(()=>compare([],[]));
});
test("integer oracle rejects off-by-one bounds and missing middle values",()=>{
  const [range,,,triple]=suite;
  const f=(s:string)=>"function f(x:number){return "+s+";}";
  assert.equal(score(range!.task,f("x>=12 && x<=49")).status,"pass");
  assert.equal(score(range!.task,f("x>12 && x<=49")).status,"wrong");
  assert.equal(score(triple!.task,f("x===12 || x===49")).status,"wrong");
  assert.equal(score(triple!.task,f("x===12 || x===15 || x===49")).status,"pass");
});
