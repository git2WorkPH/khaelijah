import {mkdtempSync,lstatSync} from "node:fs";
import {balanced} from "../training/balanced.js";
import {order,aligned} from "../training/range.js";
import {practical,multi,mix,utility} from "../training/mixed-code.js";
import {AdamW,DEFAULT_ADAM} from "../training/optimizer.js";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {checkpointHash} from "../training/checkpoint.js";
import {train,DEFAULT_TRAINING} from "../training/trainer.js";
import {loadApple,saveApple} from "../training/apple-state.js";
import {assess} from "../training/compiler-run.js";
import {generate} from "../evaluation/code-generate.js";
import {suite} from "../evaluation/range-suite.js";
import {match} from "../evaluation/diverse-grade.js";
import {paired,combinations} from "../evaluation/diverse-tasks.js";
import {score} from "../evaluation/function-grade.js";
import {split} from "../training/quality.js";

const start=performance.now(),seed=Number(process.argv[2]),prior=process.argv[3];
if(!prior||!/^data\/range-[a-zA-Z0-9]{6}$/.test(prior)||!lstatSync(prior).isDirectory())throw new Error("Invalid prior");
await enableAccelerate();
const args=process.argv.slice(4),resume=args.length===16?args.pop():undefined;
const s=balanced(args,seed);
const previous=order(seed,s.probes);
const options={...DEFAULT_ADAM,learningRate:0.000015};
const base=checkpointHash({base:s.identity,rows:previous,options,version:34});
loadApple(prior,{...s,identity:base},"latest");
if(s.optimizer.step!==previous.length*2)throw new Error("Incomplete prior");
const rows=mix(seed,s.probes);
const optimizer=new AdamW(s.model.parameters(),{...options,learningRate:0.000012});
const identity=checkpointHash({base,rows,options:optimizer.options,dev:[multi("dev"),practical("dev")],version:35});
const state={...s,identity,optimizer,training:rows.map(r=>aligned(r,s.lex))};
const root=resume??mkdtempSync("data/mixedcode-");
if(!/^data\/mixedcode-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid run");
console.log(root,seed,rows.length);
const predict=(q:string)=>generate(state,q,96);
function tasks(part:"dev"|"test"){
  const cases=multi(part);
  const counts=[0,1].map(j=>cases.filter(({task},i)=>i%2===j&&score(task,predict(task.prompt)).status==="pass").length);
  const practicalHits=[0,0,0];
  practical(part).forEach((r,i)=>{
    const k=Math.floor((i%6)/2);
    if(match(predict(r.prompt),r.answer)==="match")practicalHits[k]=practicalHits[k]!+1;
  });
  return {counts,practicalHits};
}
function validate(){
  const {counts,loss}=assess(state);
  const dev=tasks("dev");
  counts.push(...dev.counts,dev.practicalHits.reduce((a,b)=>a+b,0));
  return {counts,loss,value:utility(counts,loss)};
}
function report(){
  const {pool,held}=split();
  const compiler=pool.filter(r=>score(r.task,predict("TS function f(x:number). identify "+r.label+" using ("+r.rule+").")).status==="pass").length;
  const unseen=held.filter(r=>score(r.task,predict(r.prompt)).status==="pass").length;
  const priorGroups=["range","plainRange","pair","triple"].map(g=>suite.filter(({group,task})=>group===g&&score(task,predict(task.prompt)).status==="pass").length);
  const known=paired.filter(r=>match(predict(r.known),r.answer)==="match").length;
  const novel=paired.filter(r=>match(predict(r.novel),r.answer)==="match").length;
  const combined=combinations.filter(({task})=>score(task,predict(task.prompt)).status==="pass").length;
  return {...tasks("test"),compiler,unseen,priorGroups,known,novel,combined};
}
if(!resume){
  let best=0;
  for(let epoch=0;epoch<=2;epoch++){
    if(epoch){
      const maxMilliseconds=7140000-(performance.now()-start);
      if(maxMilliseconds<=0)throw new Error("Time limit");
      const result=await train(state.model,state.training,optimizer,{...DEFAULT_TRAINING,maxSteps:rows.length,maxMilliseconds});
      if(result.stopReason!=="max_steps")throw new Error(result.stopReason);
    }
    const metrics=validate();
    if(metrics.value>best){
      state.best=best=metrics.value;
      state.anchor=metrics.loss;
      saveApple(root,state,"best");
    }
    if(!best)throw new Error("Ineligible baseline");
    saveApple(root,state,"latest");
    console.log(JSON.stringify({seed,epoch,metrics,best,seconds:(performance.now()-start)/1000,peakMiB:process.resourceUsage().maxRSS/1024}));
  }
}
loadApple(root,state,"latest");
if(optimizer.step!==rows.length*2)throw new Error("Incomplete run");
loadApple(root,state,"best");
const check=validate();
if(Math.abs(check.value-state.best)>1e-7||Math.abs(check.loss-state.anchor)>1e-7)throw new Error("Selection mismatch");
console.log(JSON.stringify({seed,selected:optimizer.step,result:report()}));
if(optimizer.step!==0){
  loadApple(prior,{...s,identity:base},"latest");
  console.log(JSON.stringify({seed,parent:report()}));
}
if(state.optimizer.step!==rows.length*2){
  loadApple(root,state,"latest");
  console.log(JSON.stringify({seed,diagnosticOnly:true,latest:report()}));
}
