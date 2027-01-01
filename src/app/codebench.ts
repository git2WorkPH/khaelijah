import {generate} from "../evaluation/code-generate.js";
import {reference} from "../evaluation/code-reference.js";
import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {build} from "../training/codebench.js";
import {loadApple} from "../training/apple-state.js";
import {evaluateLoss} from "../training/trainer.js";
import {tasks,digest,formatTasks,formatDigest} from "../evaluation/code-tasks.js";
import {grade} from "../evaluation/code-grade.js";

const args=process.argv.slice(2);
const format=args[0]==="--format-check";
if(format)args.shift();
async function benchmark(model:string,step:number|null,predict:(q:string,index:number)=>string|null|Promise<string|null>){
  const results=[];
  for(const [i,t] of (format?formatTasks:tasks).entries()){
    const answer=await predict(t.prompt,i);
    results.push(answer===null?{id:t.id,status:"truncated",hits:0}:grade(t,answer));
  }
  console.log(JSON.stringify({model,step,digest:format?formatDigest:digest,passed:results.filter(r=>r.status==="pass").length,results}));
}
async function run(){
  const [first,replay,root]=args;
  if(first==="reference"&&args.length===1)return benchmark("qwen2.5:7b",null,(_,i)=>reference(i,fetch,format));
  if(!first||!replay||!root||args.length!==3||!/^data\/codebench-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error();
  await enableAccelerate();
  const s=build(first,replay);
  await benchmark("jc-parent",0,q=>generate(s,q));
  loadApple(root,s,"best");
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error();
  await benchmark("jc-trained",s.optimizer.step,q=>generate(s,q));
}
try{await run();}catch{console.error("Benchmark incomplete. Check local checkpoint lineage or pinned offline runtime.");process.exitCode=1;}
