import test from "node:test";
import assert from "node:assert/strict";
import {rank} from "../dist/training/transfer.js";
import {examples,groups,recovery} from "../dist/training/transfer-data.js";
import {training,validation} from "../dist/training/diverse-data.js";
import {rows,devRows} from "../dist/training/copy-data.js";
import {paired,combinations} from "../dist/evaluation/diverse-tasks.js";
import {probes} from "../dist/evaluation/copy-tasks.js";
import {compile} from "../dist/evaluation/function-grade.js";
import {checkpointHash} from "../dist/training/checkpoint.js";
import {parse} from "../dist/evaluation/code-grade.js";

test("generation selection and prior benchmark prompts remain isolated",()=>{
  assert.equal(checkpointHash(groups),"c2a480d246323d5b104eca7dfdcd30a658edda4c17484defd7a9a244f2c44e1a");
  const held=Object.values(groups).flat();
  const seen=[...training,...validation,...rows,...devRows,...examples,...recovery];
  const frozen=new Set([...paired.flatMap(t=>[t.known,t.novel]),...combinations.map(t=>t.task.prompt),
    ...probes.flatMap(p=>Object.values(p).map(r=>r.prompt))]);
  assert.equal(recovery.length,2060);
  assert.equal(frozen.size,120);
  assert.equal(new Set(examples.map(r=>r.prompt)).size,1920);
  assert.equal(new Set(held.map(r=>r.prompt)).size,58);
  for(const r of held)assert.ok(!seen.some(t=>t.prompt===r.prompt||t.answer===r.answer));
  for(const r of [...examples,...recovery,...held])assert.ok(!frozen.has(r.prompt));
});
test("all references compile and composed operations handle boundaries",()=>{
  const all=[...examples,...Object.values(groups).flat()];
  for(let i=0;i<all.length;i+=100){
    assert.ok(compile(all.slice(i,i+100).map((r,j)=>"namespace T"+j+"{"+r.answer+"}").join("\n"),true));
  }
  groups.sequence.forEach(({n,answer},i)=>{
    const expr=parse(answer.split("return ")[1]!.split(";")[0]!);
    for(const x of [-9,0,1,2,n-1,n,n+1]){
      assert.equal(expr.read(x),[3*x+3*n,n*x+6,(x-n)**2,1<x&&x<n][i%4]);
    }
  });
});
test("prior accuracy veto precedes exact matches and loss only breaks ties",()=>{
  assert.equal(rank([18,20,10,8],19,0.001),Infinity);
  assert.ok(rank([19,1,0,0],19,90)<rank([19,0,0,0],19,0.001));
  assert.ok(rank([19,1,0,0],19,0.1)<rank([19,1,0,0],19,0.2));
  assert.throws(()=>rank([20,21,0,0],19,0.1));
  assert.throws(()=>rank([20,1,0,0],19,NaN));
});

import {classify} from "../dist/evaluation/digit-errors.js";
test("digit diagnostics separate omissions and repeats without changing the answer",()=>{
  assert.equal(classify("return 971;","971"),"present");
  assert.equal(classify("return 91;","971"),"deleted");
  assert.equal(classify("return 9771;","971"),"repeated");
  assert.equal(classify("return name971;","971"),"absent");
  assert.equal(classify("return 123;","971"),"other");
  assert.equal(classify(null,"971"),"truncated");
});
