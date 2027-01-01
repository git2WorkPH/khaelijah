import test from "node:test";
import assert from "node:assert/strict";
import {tasks,digest} from "../dist/evaluation/function-tasks.js";
import {score} from "../dist/evaluation/function-grade.js";
import {functionReference} from "../dist/evaluation/code-reference.js";

test("frozen full functions pass all 360 checks",()=>{
  assert.equal(digest,"5ba5b0d5eb46f89a7728d84fc0aa904a4643381e6918099750f41e9b436ea1dd");
  const solutions=[
    "x<2?2:x>9?9:x","x<7?7-x:x-7","Math.ceil(Math.max(0,x)/4)",
    "x<=5?3:2*x-7","!(x<3||x>12)","x%2 !== 0","x-5*Math.floor(x/5)",
    "x<25?x:x*4/5","!(x>=-3&&x<=8)","-5*Math.floor(-x/5)","x > 0;","Math.abs(x)"
  ];
  for(const [i,t] of tasks.entries())assert.equal(score(t,"function f(x:number){return "+solutions[i]+"}").hits,30);
});
test("distinguish formatting, compilation, contract and behavior",()=>{
  const check=(answer:string|null)=>score(tasks[0]!,answer);
  const block="```ts\nfunction f(x:number){return Math.min(9,Math.max(2,x))}\n```";
  assert.equal(check(block).status,"pass");
  assert.equal(check("Solution\n"+block).format,"mixed");
  assert.equal(check(block+block).status,"format");
  assert.equal(check(null).status,"truncated");
  assert.equal(check("function f(x:number):boolean{return x}").status,"compile");
  assert.equal(check("function f(x:number){return x++;}").status,"unsupported");
  assert.equal(check("function f(x:number){return x}").status,"wrong");
  assert.equal(check("function f(x:number){return true}").status,"type");
  assert.equal(check("function f(x:number){return x} f(1)").status,"shape");
});
test("reference only accepts fixed tasks and rejects a mismatched model",async()=>{
  let calls=0;
  const send=async()=>{calls++;return Response.json({models:[]});};
  await assert.rejects(functionReference(-1,send));
  assert.equal(calls,0);
  await assert.rejects(functionReference(0,send));
  assert.equal(calls,1);
});
