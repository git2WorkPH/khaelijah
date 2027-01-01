import {generate} from "../evaluation/code-generate.js";
import {functionReference} from "../evaluation/code-reference.js";
import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {build} from "../training/functions.js";
import {loadApple} from "../training/apple-state.js";
import {evaluateLoss} from "../training/trainer.js";
import {tasks,digest,budget} from "../evaluation/function-tasks.js";
import {score} from "../evaluation/function-grade.js";

const args=process.argv.slice(2);
async function benchmark(model:string,step:number|null,predict:(q:string,index:number)=>string|null|Promise<string|null>){
  const results=[];
  for(const [i,t] of tasks.entries()){
    const answer=await predict(t.prompt,i);
    results.push(score(t,answer));
  }
  console.log(JSON.stringify({model,step,digest,budget,passed:results.filter(r=>r.status==="pass").length,results}));
}
async function run(){
  const [first,replay,parent,root]=args;
  if(first==="reference"&&args.length===1)return benchmark("qwen2.5:7b",null,(_,i)=>functionReference(i));
  if(!first||!replay||!parent||!root||args.length!==4||!/^data\/functions-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error();
  await enableAccelerate();
  const s=build(first,replay,parent);
  await benchmark("jc-parent",0,q=>generate(s,q,budget));
  loadApple(root,s,"best");
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error();
  await benchmark("jc-trained",s.optimizer.step,q=>generate(s,q,budget));
}
try{await run();}catch{console.error("Benchmark incomplete. Check local checkpoint lineage or pinned offline runtime.");process.exitCode=1;}
