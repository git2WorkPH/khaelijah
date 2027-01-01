import test from "node:test";
import assert from "node:assert/strict";
import {balanced,corpus,suite} from "../dist/training/length-data.js";
import {rank} from "../dist/training/length.js";
import {measure} from "../dist/evaluation/length-suite.js";
import {compile,score} from "../dist/evaluation/function-grade.js";
import {training,validation} from "../dist/training/diverse-data.js";
import {rows,devRows} from "../dist/training/copy-data.js";
import {examples,recovery,groups} from "../dist/training/transfer-data.js";
import {paired,combinations} from "../dist/evaluation/diverse-tasks.js";
import {probes} from "../dist/evaluation/copy-tasks.js";

test("copy curriculum balances every width and name length",()=>{
  assert.equal(corpus.length,2800);
  for(let i=1;i<=5;i++)for(let j=1;j<=5;j++)
    assert.equal(balanced.filter(r=>String(r.n).length===i&&r.name.length===j).length,40);
});
test("exclude both benchmarks from training and selection",()=>{
  const seen=new Set([...training,...validation,...rows,...devRows,...examples,...recovery,
    ...Object.values(groups).flat(),...corpus].map(r=>r.prompt));
  for(const r of Object.values(suite(false)).flat()){
    assert.ok(!seen.has(r.prompt));
    seen.add(r.prompt);
  }
  for(const r of Object.values(suite(true)).flat())assert.ok(!seen.has(r.prompt));
  const frozen=[...paired.flatMap(t=>[t.known,t.novel]),...combinations.map(t=>t.task.prompt),
    ...probes.flatMap(p=>Object.values(p).map(r=>r.prompt))];
  for(const r of [...corpus,...Object.values(suite(false)).flat()])assert.ok(!frozen.includes(r.prompt));
});
test("synthetic TypeScript references compile and independent oracles agree",()=>{
  const all=[...corpus,...Object.values(suite(false)).flat(),...Object.values(suite(true)).flat()];
  for(let i=0;i<all.length;i+=100){
    assert.ok(compile(all.slice(i,i+100).map((r,j)=>"namespace T"+j+"{"+r.answer+"}").join("\n"),true));
  }
  for(const r of suite(false).operations)assert.equal(score(r.task,r.answer).status,"pass");
  const refs=new Map(all.map(r=>[r.prompt,r.answer]));
  const out=measure(q=>refs.get(q)??null);
  assert.equal(out.digest,"6b5f4d3e6544ae3587142762029aa21997b8fd31eb04ef0c62bec95bc1990f4b");
  assert.deepEqual(out.byWidth,[5,5,5,5,5]);
  assert.deepEqual(out.byName,[5,5,5,5,5]);
  assert.deepEqual([out.exact,out.semantic,out.solved,out.hits],[25,10,6,72]);
});
test("a complete operation and familiar retention are both required",()=>{
  assert.equal(rank([20,25,10,0],0.01),Infinity);
  assert.equal(rank([18,25,10,6],0.01),Infinity);
  assert.ok(Number.isFinite(rank([19,0,0,1],1)));
  assert.ok(rank([19,1,0,1],8)<rank([19,0,0,1],0.01));
  assert.throws(()=>rank([20,26,10,6],1));
});

import {draft} from "../dist/evaluation/local-draft.js";
test("local drafting preserves raw mistakes, distinguishes compilation and truncation",()=>{
  const wrong="function f(x:number){return x-5;}";
  const result=draft("add 5 to x",q=>{
    assert.equal(q,"TS function f(x:number). add 5 to x.");
    return wrong;
  });
  assert.equal(result.answer,wrong);
  assert.match(result.status,/unverified/);
  assert.equal(draft("test",()=>"function f(").status,"Compilation failed");
  assert.equal(draft("test",()=>null).answer,null);
  assert.throws(()=>draft("\n",()=>assert.fail()));
});
