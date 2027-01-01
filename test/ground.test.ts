import test from "node:test";
import assert from "node:assert/strict";
import {session} from "../dist/agent/jc-session.js";
import {held,training,validation} from "../dist/training/ground-data.js";
import {application,evaluate} from "../dist/evaluation/ground-suite.js";
import {compile,score} from "../dist/evaluation/function-grade.js";
import {rank} from "../dist/training/ground-run.js";

test("one retry must pass all retained checks, with no generated instructions",async()=>{
  const prompts:string[]=[];
  const turn=session(q=>{
    prompts.push(q);
    return prompts.length===1?"function f(x:number){return 0;}":"function f(x:number){return x*2;}";
  },async()=>assert.fail());
  await turn("double x");
  await turn("/check 0=0");
  const fixed=await turn("/check 2=4");
  assert.match(fixed[1]!,/Corrected/);
  assert.equal(prompts[1],"Fix 0=0 2=4. TS function f(x:number). double x.");
  assert.match((await turn("/check 3=6"))[0]!,/3\/3/);
  assert.match((await turn("/check 0=4"))[0]!,/Conflicting/);
  assert.equal(prompts.length,2);
});
test("partial repair never overwrites a draft or loops",async()=>{
  let calls=0;
  const turn=session(()=>++calls===1?"function f(x:number){return x;}":"function f(x:number){return 4;}",async()=>assert.fail());
  await turn("double x");
  assert.match((await turn("/check 0=0 2=4"))[1]!,/retained/);
  assert.equal(calls,2);
  assert.match((await turn("/check 1=1"))[0]!,/2\/3/);
});
test("withdrawal during retry discards a matching candidate",async()=>{
  let pin="first";
  const turn=session(q=>{
    if(q.startsWith("Fix")){pin="changed";return "function f(x:number){return x+2;}";}
    return "function f(x:number){return x;}";
  },async(id,query)=>({id,query,text:"add 2",version:1,pin}));
  await turn("/find abc local");await turn("/use");await turn("apply rule");
  assert.match((await turn("/check 0=2 1=3"))[0]!,/discarded/);
});
test("target a single constant and undo edits in order",async()=>{
  const prompts:string[]=[];
  const turn=session(q=>{prompts.push(q);return null;},async()=>assert.fail());
  await turn("multiply x by 9");await turn("then subtract 4");await turn("replace 9 with 12");
  assert.match(prompts[2]!,/12 then subtract 4/);
  await turn("/undo");await turn("/undo");
  assert.equal(prompts[3],prompts[1]);assert.equal(prompts[4],prompts[0]);
  await turn("/reset");assert.match((await turn("/undo"))[0]!,/No earlier/);
});
test("held tasks stay separate and references pass all cases including project boundaries",()=>{
  const seen=new Set([...training,...validation.flatMap(g=>Object.values(g).flat())].map(t=>t.prompt));
  const refs=new Map(held.flatMap(g=>Object.values(g).flat()).map(t=>[t.prompt,t.answer]));
  for(const q of refs.keys())assert.ok(!seen.has(q));
  for(let i=0;i<training.length;i+=100)assert.ok(compile(training.slice(i,i+100).map((r,j)=>"namespace T"+j+"{"+r.answer+"}").join("\n"),true));
  const r=evaluate(q=>refs.get(q)??null);
  assert.deepEqual([r.grounded,r.without,r.turns],[16,0,16]);
  assert.equal(score(application[0]!,"function f(x:number){return x>=60&&x<=31536000;}").status,"pass");
  assert.equal(score(application[1]!,"function f(x:number){return x>=1073741824+256;}").status,"pass");
  assert.equal(rank([20,17,20,8,8,16,6],0.1),Infinity);
});
test("literal fallback is disclosed and only used when every check passes",async()=>{
  const turn=session(()=>"function f(x:number){return x+12;}",async()=>assert.fail());
  await turn("add 123 to x");
  const result=await turn("/check 0=123 2=125");
  assert.match(result[1]!,/literal/);
  assert.match(result[2]!,/123/);
  await turn("add 123 to x");
  assert.match((await turn("/check 0=123 2=126"))[1]!,/retained/);
});
