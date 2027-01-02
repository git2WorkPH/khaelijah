import {lstatSync,mkdtempSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {balanced} from "../training/balanced.js";
import {order,aligned} from "../training/range.js";
import {checkpointHash} from "../training/checkpoint.js";
import {assess} from "../training/compiler-run.js";
import {train,DEFAULT_TRAINING} from "../training/trainer.js";
import {AdamW,DEFAULT_ADAM} from "../training/optimizer.js";
import {loadApple,saveApple} from "../training/apple-state.js";
import {generate} from "../evaluation/code-generate.js";
import {compare,suite,suiteKey} from "../evaluation/range-suite.js";
import {paired,combinations} from "../evaluation/diverse-tasks.js";
import {match} from "../evaluation/diverse-grade.js";
import {score} from "../evaluation/function-grade.js";

const start=performance.now(),seed=Number(process.argv[2]),prior=process.argv[3];
if(!prior||!/^data\/balanced-[a-zA-Z0-9]{6}$/.test(prior)||!lstatSync(prior).isDirectory())throw new Error("Missing prior");
if(suiteKey!=="a22cfa1e2ee16275982a910811e39b42abc65729a2a33c645f02dfdd8152141f")throw new Error("Changed evaluation");
await enableAccelerate();
const args=process.argv.slice(4),resume=args.length===16?args.pop():undefined;
const s=balanced(args,seed);
const rows=order(seed,s.probes);
if(rows.some(r=>suite.some(t=>t.task.prompt===r.prompt)))throw new Error("Overlap");
const optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:0.000015});
const identity=checkpointHash({base:s.identity,rows,options:optimizer.options,version:34});
const state={...s,identity,optimizer,training:rows.map(r=>aligned(r,s.lex))};
const weights=s.model.parameters().map(p=>p.values),parent=weights.map(w=>w.slice());
const root=resume??mkdtempSync("data/range-");
if(!/^data\/range-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid root");
console.log(root,seed,rows.length);
if(!resume){
  for(let epoch=1;epoch<=2;epoch++){
    const maxMilliseconds=7140000-(performance.now()-start);
    if(maxMilliseconds<=0)throw new Error("Budget exhausted");
    const result=await train(state.model,state.training,optimizer,{...DEFAULT_TRAINING,maxSteps:rows.length,maxMilliseconds});
    if(result.stopReason!=="max_steps")throw new Error(result.stopReason);
    state.best=Number.MAX_VALUE;
    state.anchor=result.metrics.at(-1)!.loss;
    saveApple(root,state,"latest");
    console.log(JSON.stringify({epoch,seed,step:optimizer.step,seconds:(performance.now()-start)/1000,peakMiB:process.resourceUsage().maxRSS/1024}));
  }
}
const predict=(q:string)=>generate(s,q,96);
const outputs=()=>suite.map(({task})=>predict(task.prompt));
function retention(){
  return {known:paired.filter(r=>match(predict(r.known),r.answer)==="match").length,
    novel:paired.filter(r=>match(predict(r.novel),r.answer)==="match").length,
    combined:combinations.filter(({task})=>score(task,predict(task.prompt)).status==="pass").length};
}
weights.forEach((w,i)=>w.set(parent[i]!));
const base=outputs();
console.log(JSON.stringify({seed,parent:retention()}));
loadApple(prior,s,"latest");
if(s.optimizer.step!==2*s.training.length)throw new Error("Incomplete prior");
console.log(JSON.stringify({seed,phase33:compare(base,outputs())}));
loadApple(root,state,"latest");
if(optimizer.step!==2*rows.length)throw new Error("Incomplete trial");
console.log(JSON.stringify({seed,validation:assess(state),retention:retention(),phase34:compare(base,outputs())}));
