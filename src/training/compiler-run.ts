import {lstatSync,readFileSync} from "node:fs";
import {setup as parent,assess as check,rank as priorRank} from "./ground-run.js";
import {training,validation,signature} from "./ground-data.js";
import {familiar} from "./consistency.js";
import {batch} from "./diverse.js";
import {loadApple} from "./apple-state.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {checkpointHash} from "./checkpoint.js";
import {SeededRandom} from "../model/trainable/parameters.js";
import {generate} from "../evaluation/code-generate.js";
import {match} from "../evaluation/diverse-grade.js";
import {score} from "../evaluation/function-grade.js";
import {evaluateLoss} from "./trainer.js";
import {approved,accepted} from "./quality.js";

export function variants(label:string,rule:string){
  return ["is x a "+label+" ("+rule+")","return true for "+label+" ("+rule+")",
    "check x for "+label+" ("+rule+")","does x represent "+label+" ("+rule+")",
    "match x against "+label+" ("+rule+")","accept x only for "+label+" ("+rule+")"]
    .map(p=>signature+p+".");
}
export function setup(args:string[],expanded=false){
  const root=args[13],review=args[14];
  if(args.length!==15||!review||!root||!/^data\/grounded-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Expected Phase 30 and review roots");
  const {rows,digest}=expanded?accepted(review):approved(review);
  const s=parent(args.slice(0,13));
  loadApple(root,s,"best");
  const {counts,loss}=check(s);
  if(Math.abs(priorRank(counts,loss)-s.best)>1e-7||Math.abs(loss-s.anchor)>1e-7)throw new Error("Invalid parent");
  const order=training.filter((_,i)=>i%2===Math.floor(i/46)%2).map(({prompt,answer})=>({prompt,answer}));
  if(expanded){
    for(let i=0;i<4;i++)for(const r of rows)for(const prompt of variants(r.label,r.rule))order.push({prompt,answer:r.answer});
  }else for(let repeat=0;repeat<40;repeat++)for(const {prompt,answer} of rows)order.push({prompt,answer});
  const rng=new SeededRandom(31);
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(rng.next()*(i+1));
    [order[i],order[j]]=[order[j]!,order[i]!];
  }
  const source=readFileSync(root+"/best.bin").subarray(0,32).toString("hex");
  const optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:expanded?0.000025:0.00005});
  const probes=rows.map(r=>({...r,prompt:signature+"test whether x is a "+r.label+" ("+r.rule+")."}));
  const identity=checkpointHash({source,base:s.identity,order,probes,digest,version:expanded?2:1,options:optimizer.options});
  return {...s,probes,optimizer,identity,training:order.map(r=>batch(r,s.lex)),
    validation:probes.map(r=>batch(r,s.lex)),best:Infinity,anchor:Infinity,stale:0};
}
export function rank(counts:number[],loss:number,size=8){
  const sizes=[20,20,20,8,8,size];
  if(size!==8&&(!Number.isInteger(size)||size<12||size>24))throw new Error("Invalid pool");
  if(counts.length!==sizes.length||counts.some((n,i)=>!Number.isInteger(n)||n<0||n>sizes[i]!)||!Number.isFinite(loss)||loss<=0)throw new Error("Invalid metrics");
  if(size!==8&&counts.slice(0,5).some((n,i)=>n<sizes[i]!))return Infinity;
  if(Math.min(...counts.slice(0,3))<18||counts[3]!<6||counts[4]!<6)return Infinity;
  return sizes.reduce((sum,n,i)=>sum+n-counts[i]!,0)+loss/(1+loss);
}
export function assess(s:ReturnType<typeof setup>){
  const predict=(q:string)=>generate(s,q,96);
  const groups=[...familiar,validation.flatMap(t=>t.evidence),validation.flatMap(t=>t.turns)];
  const counts=groups.map(g=>g.filter(r=>match(predict(r.prompt),r.answer)==="match").length);
  counts.push(s.probes.filter(r=>score(r.task,predict(r.prompt)).status==="pass").length);
  return {counts,loss:evaluateLoss(s.model,s.validation)};
}
