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
console.log(JSON.stringify({parent:report()}));
loadApple(root,s,"best");
const {loss,counts}=assess(s);
if(Math.abs(rank(counts,loss,expanded?s.probes.length:8)-s.best)>1e-7||Math.abs(loss-s.anchor)>1e-7)throw new Error("Checkpoint mismatch");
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
