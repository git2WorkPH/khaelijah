import {lstatSync,readFileSync} from "node:fs";
import {setup as parent,assess as check,rank as verify} from "./transfer.js";
import {groups} from "./transfer-data.js";
import {corpus,suite} from "./length-data.js";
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
export function setup(args:string[]){
  const root=args[10];
  if(args.length!==11||!root||!/^data\/transfer-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Expected replay checkpoint");
  const s=parent(args.slice(0,10));
  loadApple(root,s,"best");
  const {counts,loss}=check(s);
  if(Math.abs(verify(counts,0,loss)-s.best)>1e-7||Math.abs(loss-s.anchor)>1e-7)throw new Error("Invalid parent");
  const rng=new SeededRandom(28),order=corpus.slice();
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(rng.next()*(i+1));
    [order[i],order[j]]=[order[j]!,order[i]!];
  }
  const source=readFileSync(root+"/best.bin").subarray(0,32).toString("hex");
  const optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:0.00008});
  const identity=checkpointHash({source,base:s.identity,order,dev,version:1,options:optimizer.options});
  return {...s,optimizer,identity,training:order.map(r=>align(r,s.lex)),
    validation:[...groups.familiar,...dev.copy,...dev.semantic,...dev.operations].map(r=>align(r,s.lex)),
    best:Infinity,anchor:Infinity,stale:0};
}
export function rank(counts:number[],loss:number){
  const sizes=[20,25,10,6];
  if(counts.length!==4||counts.some((n,i)=>!Number.isInteger(n)||n<0||n>sizes[i]!)||!Number.isFinite(loss)||loss<=0)throw new Error("Invalid metrics");
  if(counts[0]!<19||counts[3]===0)return Infinity;
  return sizes.reduce((sum,n,i)=>sum+n-counts[i]!,0)+loss/(1+loss);
}
export function assess(s:Parameters<typeof generate>[0]){
  const predict=(q:string)=>generate(s,q,96);
  const counts=[groups.familiar,dev.copy,dev.semantic].map(g=>g.filter(r=>match(predict(r.prompt),r.answer)==="match").length);
  counts.push(dev.operations.filter(r=>score(r.task,predict(r.prompt)).status==="pass").length);
  return {counts,loss:evaluateLoss(s.model,s.validation)};
}
