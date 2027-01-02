import {lstatSync,mkdtempSync} from "node:fs";
import {prepare} from "../training/capability-run.js";
import {loadApple,saveApple} from "../training/apple-state.js";
import {assess} from "../training/compiler-run.js";
import {generate} from "../evaluation/code-generate.js";
import {independent,measure,select} from "../evaluation/capabilities.js";

const args=process.argv.slice(4),root=args.pop(),seed=Number(process.argv[2]);
if(!root||!/^data\/capability-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid trial");
for(const pass of [1,2]){
  const path=root+"/"+pass;
  if(!lstatSync(path).isDirectory()||!lstatSync(path+"/latest.bin").isFile())throw new Error("Incomplete training");
}
const state=await prepare(seed,process.argv[3],args);
const predict=(prompt:string)=>generate(state,prompt,96);
function metrics(){
  const {counts,loss}=assess(state);
  const extra=measure(predict,"dev");
  return {counts:[...counts,...extra.membership,...extra.predicates,...extra.practicalHits],loss};
}
function restore(pass:number){
  const path=root+"/"+pass;
  if(!lstatSync(path).isDirectory())throw new Error("Missing pass");
  loadApple(path,state,"latest");
  if(state.optimizer.step!==pass*state.training.length)throw new Error("Incomplete pass");
}
const chosen=mkdtempSync(root+"/selection-");
const base=state.model.parameters().map(p=>p.values.slice());
const results=[metrics()];
console.log(JSON.stringify({seed,pass:0,...results[0]}));
state.best=1;state.anchor=results[0]!.loss;
saveApple(chosen,state,"best");
for(const pass of [1,2]){
  restore(pass);
  const result=metrics();
  results.push(result);
  console.log(JSON.stringify({seed,pass,...result}));
  if(select(results.map(r=>r.counts))===pass){
    state.best=pass+1;state.anchor=result.loss;
    saveApple(chosen,state,"best");
  }
}
const selected=select(results.map(r=>r.counts));
loadApple(chosen,state,"best");
const check=metrics();
if(state.optimizer.step!==selected*state.training.length||Math.abs(check.loss-state.anchor)>1e-7||
  check.counts.some((n,i)=>n!==results[selected]!.counts[i]))throw new Error("Selection mismatch");
console.log(JSON.stringify({seed,selected,chosen,result:independent(predict)}));
if(selected!==2){
  restore(2);
  console.log(JSON.stringify({seed,diagnosticOnly:true,latest:independent(predict)}));
}

if(selected!==0){
  state.model.parameters().forEach((p,i)=>p.values.set(base[i]!));
  console.log(JSON.stringify({seed,parent:independent(predict)}));
}
