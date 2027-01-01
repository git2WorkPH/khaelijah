import {lstatSync,readFileSync} from "node:fs";
import {setup as parent,retention} from "./pointer-generator.js";
import {align} from "./copy.js";
import {examples,groups,recovery} from "./transfer-data.js";
import {evaluateLoss} from "./trainer.js";
import {loadApple} from "./apple-state.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {checkpointHash} from "./checkpoint.js";
import {SeededRandom} from "../model/trainable/parameters.js";
import {generate} from "../evaluation/code-generate.js";
import {match} from "../evaluation/diverse-grade.js";

export function setup(args:string[]){
  const root=args[8],replay=args[9]==="replay";
  if(args.length!==(replay?10:9)||!root||!/^data\/pointer-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Expected Phase 26 run");
  const s=parent(args.slice(0,8));
  loadApple(root,s,"best");
  const loss=evaluateLoss(s.model,s.validation),prior=evaluateLoss(s.model,s.prior);
  if(Math.abs(retention(loss,prior,s.baseline)-s.best)>1e-7||Math.abs(loss-s.anchor)>1e-7)throw new Error("Parent mismatch");
  const order=(replay?recovery:examples).slice(),rng=new SeededRandom(27);
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(rng.next()*(i+1));
    [order[i],order[j]]=[order[j]!,order[i]!];
  }
  const source=readFileSync(root+"/best.bin").subarray(0,32).toString("hex");
  const optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:replay?0.00005:0.00015});
  const identity=checkpointHash({source,base:s.identity,order,groups,version:1,options:optimizer.options});
  return {...s,optimizer,identity,training:order.map(r=>align(r,s.lex)),
    validation:Object.values(groups).flat().map(r=>align(r,s.lex)),best:Infinity,anchor:Infinity,stale:0};
}

export function rank(counts:number[],floor:number,loss:number){
  const sizes=Object.values(groups).map(g=>g.length);
  if(counts.length!==sizes.length||counts.some((n,i)=>!Number.isInteger(n)||n<0||n>sizes[i]!)||
    !Number.isInteger(floor)||floor<0||floor>sizes[0]!||!Number.isFinite(loss)||loss<=0)throw new Error("Invalid metrics");
  if(counts[0]!<floor)return Infinity;
  return sizes.reduce((sum,n,i)=>sum+n-counts[i]!,0)+loss/(1+loss);
}
export function assess(s:ReturnType<typeof setup>){
  const counts=Object.values(groups).map(group=>group.filter(r=>match(generate(s,r.prompt,96),r.answer)==="match").length);
  return {counts,loss:evaluateLoss(s.model,s.validation)};
}
