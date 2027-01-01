import {SeededRandom} from "../model/trainable/parameters.js";
import {setup,variants} from "./compiler-run.js";
import {training} from "./ground-data.js";
import {row} from "./copy-data.js";
import {align} from "./copy.js";
import {batch} from "./diverse.js";
import {checkpointHash} from "./checkpoint.js";
import type {Example} from "./diverse-data.js";

export function family(rule:string){
  if(/^\d+$/.test(rule))return "equal";
  if(rule.includes(" through "))return "range";
  if(rule.includes(" or "))return "alternative";
  throw new Error("Unknown predicate");
}
export const groups=["equal","range","alternative"] as const;
type Entry=Example & {name?:string,n?:number};
export function plan(rows:(Example & {rule:string,label:string})[],seed:number){
  if(seed!==33&&seed!==34)throw new Error("Unsupported seed");
  const order:Entry[]=training.filter((_,i)=>i%2===Math.floor(i/46)%2).map(({prompt,answer})=>({prompt,answer}));
  for(const group of groups){
    const pool=rows.filter(r=>family(r.rule)===group);
    if(!pool.length)throw new Error("Missing predicate family");
    for(let i=0;i<28;i++){
      const r=pool[i%pool.length]!;
      for(const prompt of variants(r.label,r.rule))order.push({prompt,answer:r.answer});
    }
  }
  const names=["x","zu","dax","vimo","ralup"];
  for(let i=0;i<600;i++){
    const name=names[(Math.floor(i/10)+i)%5]!;
    order.push(row(i%10,100+(i*137)%797,name,Math.floor(i/50)%4-1));
  }
  const random=new SeededRandom(seed);
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(random.next()*(i+1));
    [order[i],order[j]]=[order[j]!,order[i]!];
  }
  return order;
}
export function balanced(args:string[],seed:number){
  if(!args[14]?.startsWith("data/panel-"))throw new Error("Expected reviewed panel");
  const s=setup(args,true);
  const order=plan(s.probes,seed);
  const batches=order.map(r=>{
    if(!r.name||!r.n)return batch(r,s.lex);
    const b=align({...r,name:r.name,n:r.n},s.lex);
    if(b.copyPairs.some(([q,k])=>b.targets[q]!==b.inputs[k]))throw new Error("Copy token mismatch");
    return b;
  });
  return {...s,training:batches,identity:checkpointHash({base:s.identity,seed,order,version:33})};
}
