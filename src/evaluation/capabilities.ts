import {drills} from "../training/capabilities.js";
import {practical,multi} from "../training/mixed-code.js";
import {behavior} from "./practical.js";
import {score} from "./function-grade.js";
import {match} from "./diverse-grade.js";
import {suite} from "./range-suite.js";
import {paired,combinations} from "./diverse-tasks.js";
import {split} from "../training/quality.js";

type Predict=(prompt:string)=>string|null;
export function measure(predict:Predict,part:"dev"|"test"){
  const items=multi(part),extra=drills(part);
  const membership=[0,1].map(j=>items.filter(({task},i)=>i%2===j&&score(task,predict(task.prompt)).status==="pass").length);
  const predicates=["range","plain","triple"].map(g=>extra.filter(({task,group})=>group===g&&score(task,predict(task.prompt)).status==="pass").length);
  const syntax=[0,0,0],practicalHits=[0,0,0];
  practical(part).forEach((r,i)=>{
    const k=Math.floor((i%6)/2),answer=predict(r.prompt);
    if(match(answer,r.answer)==="match")syntax[k]=syntax[k]!+1;
    if(behavior(r,answer))practicalHits[k]=practicalHits[k]!+1;
  });
  return {membership,predicates,syntax,practicalHits};
}
export function independent(predict:Predict){
  const {pool,held}=split();
  const compiler=pool.filter(r=>score(r.task,predict("TS function f(x:number). identify "+r.label+" using ("+r.rule+").")).status==="pass").length;
  const unseen=held.filter(r=>score(r.task,predict(r.prompt)).status==="pass").length;
  const priorGroups=["range","plainRange","pair","triple"].map(g=>suite.filter(({group,task})=>group===g&&score(task,predict(task.prompt)).status==="pass").length);
  const known=paired.filter(r=>match(predict(r.known),r.answer)==="match").length;
  const novel=paired.filter(r=>match(predict(r.novel),r.answer)==="match").length;
  const combined=combinations.filter(({task})=>score(task,predict(task.prompt)).status==="pass").length;
  return {...measure(predict,"test"),compiler,unseen,priorGroups,known,novel,combined};
}
const limits=[20,20,20,8,8,24,6,6,6,6,6,4,4,4];
export function select(candidates:number[][]){
  if(!candidates.length||candidates.some(c=>c.length!==limits.length||
    c.some((n,i)=>!Number.isInteger(n)||n<0||n>limits[i]!)))throw new Error("Invalid counts");
  const baseline=candidates[0]!;
  if(baseline.slice(0,5).some((n,i)=>n!==limits[i]))throw new Error("Retention baseline failed");
  let best=0,points=0;
  candidates.forEach((counts,index)=>{
    if(counts.some((n,i)=>n<baseline[i]!))return;
    const gain=counts.reduce((sum,n,i)=>sum+(n-baseline[i]!)*24/limits[i]!,0);
    if(gain>points){best=index;points=gain;}
  });
  return best;
}
