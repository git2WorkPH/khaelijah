import {lstatSync,readFileSync} from "node:fs";
import {setup as parent,assess as check,rank as verify} from "./length.js";
import {row} from "./copy-data.js";
import {balanced,sequence,single,suite} from "./length-data.js";
import {align} from "./copy.js";
import {loadApple} from "./apple-state.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {checkpointHash} from "./checkpoint.js";
import {SeededRandom} from "../model/trainable/parameters.js";
import {generate} from "../evaluation/code-generate.js";
import {match} from "../evaluation/diverse-grade.js";
import {score} from "../evaluation/function-grade.js";
import {evaluateLoss} from "./trainer.js";

const dev=suite(false);
export const values=[72,87,98];
export const familiar=values.map(n=>Array.from({length:20},(_,i)=>row(i,n,"x",-1)));
const constants=Array.from({length:89},(_,i)=>10+i).filter(n=>![65,66,67,68,71,72,73,76,84,87,89,93,95,98].includes(n));
export const corpus=constants.flatMap((n,k)=>[
  ...Array.from({length:20},(_,i)=>row(i,n,"x",-1)),
  ...Array.from({length:6},(_,i)=>sequence(i,n,(i+k)%2)),
  ...Array.from({length:10},(_,i)=>single(i,n,"x",k%2))
]).concat(balanced.filter((_,i)=>i%3===0));

export function setup(args:string[]){
  const root=args[11];
  if(args.length!==12||!root||!/^data\/length-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Expected Phase 28 root");
  const s=parent(args.slice(0,11));
  loadApple(root,s,"best");
  const {counts,loss}=check(s);
  if(Math.abs(verify(counts,loss)-s.best)>1e-7||Math.abs(loss-s.anchor)>1e-7)throw new Error("Invalid parent");
  const order=corpus.slice(),rng=new SeededRandom(29);
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(rng.next()*(i+1));
    [order[i],order[j]]=[order[j]!,order[i]!];
  }
  const source=readFileSync(root+"/best.bin").subarray(0,32).toString("hex");
  const optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:0.00004});
  const identity=checkpointHash({source,base:s.identity,order,dev,familiar,version:1,options:optimizer.options});
  return {...s,optimizer,identity,training:order.map(r=>align(r,s.lex)),
    validation:[...familiar.flat(),...dev.copy,...dev.semantic,...dev.operations].map(r=>align(r,s.lex)),
    best:Infinity,anchor:Infinity,stale:0};
}
export function rank(counts:number[],loss:number){
  const sizes=[20,20,20,25,10,6];
  if(counts.length!==sizes.length||counts.some((n,i)=>!Number.isInteger(n)||n<0||n>sizes[i]!)||!Number.isFinite(loss)||loss<=0)throw new Error("Invalid metrics");
  const worst=Math.min(...counts.slice(0,3));
  if(worst<18||counts[5]===0)return Infinity;
  return 2*(20-worst)+sizes.reduce((sum,n,i)=>sum+n-counts[i]!,0)+loss/(1+loss);
}
export function assess(s:Parameters<typeof generate>[0]){
  const predict=(q:string)=>generate(s,q,96);
  const counts=[...familiar,dev.copy,dev.semantic].map(g=>g.filter(r=>match(predict(r.prompt),r.answer)==="match").length);
  counts.push(dev.operations.filter(r=>score(r.task,predict(r.prompt)).status==="pass").length);
  return {counts,loss:evaluateLoss(s.model,s.validation)};
}
