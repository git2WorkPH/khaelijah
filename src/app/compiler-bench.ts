import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {benchmark} from "../evaluation/copy-suite.js";
import {generate} from "../evaluation/code-generate.js";
import {evaluate} from "../evaluation/ground-suite.js";
import {score} from "../evaluation/function-grade.js";
import {split} from "../training/quality.js";
import {material} from "../training/compiler-material.js";
import {setup,assess,rank} from "../training/compiler-run.js";
import {loadApple} from "../training/apple-state.js";

const args=process.argv.slice(2),root=args.pop();
if(!root||!/^data\/compiler-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid run");
await enableAccelerate();
const expanded=args[14]?.startsWith("data/panel-");
const s=setup(args,expanded);
const predict=(q:string)=>generate(s,q,96);
function report(){
  const rows=expanded?split().pool:material(),accepted=new Set(s.probes.map(r=>r.id));
  function measure(group:typeof rows){
    const results=group.map(r=>score(r.task,predict(r.prompt)));
    return {total:results.length,compiled:results.filter(r=>r.compiled).length,passed:results.filter(r=>r.status==="pass").length,
      statuses:results.map(r=>r.status)};
  }
  const held=expanded?split().held:rows.slice(8);
  return {seen:measure(rows.filter(r=>accepted.has(r.id))),newWording:measure(s.probes.map(r=>({...r,
    prompt:"TS function f(x:number). classify x as "+r.label+" if "+r.rule+"."}))),held:measure(held),
    unseenCodes:expanded?measure(held.slice(2)):undefined,
    fresh:expanded?measure(s.probes.map(r=>({...r,prompt:"TS function f(x:number). determine if x denotes "+r.label+" ("+r.rule+")."}))):undefined};
}
const weights=s.model.parameters().map(p=>p.values);
const baseline=weights.map(w=>w.slice());
const parentReport=report();
loadApple(root,s,"best");
const {loss,counts}=assess(s);
if(Math.abs(rank(counts,loss,expanded?s.probes.length:8)-s.best)>1e-7||Math.abs(loss-s.anchor)>1e-7)throw new Error("Checkpoint mismatch");
// Select the blend on validation before scoring any trained candidate on final tests.
let fraction=0,minimum=s.best;
function blend(amount:number){
  loadApple(root!,s,"latest");
  weights.forEach((w,i)=>{
    for(let j=0;j<w.length;j++)w[j]=baseline[i]![j]!*(1-amount)+w[j]!*amount;
  });
}
if(expanded){
  for(const amount of [0.25,0.5,0.75]){
    blend(amount);
    const metrics=assess(s);
    const value=rank(metrics.counts,metrics.loss,s.probes.length);
    console.log(JSON.stringify({amount,metrics,eligible:Number.isFinite(value)}));
    if(value<minimum){minimum=value;fraction=amount;}
  }
  loadApple(root,s,"best");
}
console.log(JSON.stringify({parent:parentReport}));
console.log(JSON.stringify({step:s.optimizer.step,counts,result:report()}));
console.log(JSON.stringify(evaluate(predict)));
benchmark(s,false);
if(expanded){
  const selected=s.optimizer.step;
  loadApple(root,s,"latest");
  if(s.optimizer.step!==selected){
    const metrics=assess(s);
    console.log(JSON.stringify({diagnosticOnly:true,step:s.optimizer.step,metrics,
      eligible:Number.isFinite(rank(metrics.counts,metrics.loss,s.probes.length)),result:report()}));
    console.log(JSON.stringify(evaluate(predict)));
    benchmark(s,false);
  }
}

if(fraction){
  blend(fraction);
  console.log(JSON.stringify({fraction,sourceStep:s.optimizer.step,result:report()}));
  console.log(JSON.stringify(evaluate(predict)));
  benchmark(s,false);
}
