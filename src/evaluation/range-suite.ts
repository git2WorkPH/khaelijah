import {signature} from "../training/ground-data.js";
import type {Task} from "./code-tasks.js";
import {specialist} from "./balanced.js";
import {score} from "./function-grade.js";
import {checkpointHash} from "../training/checkpoint.js";

function item(group:string,text:string,points:number[],fn:(x:number)=>boolean|number){
  const values=new Set([-100,-1,0,1,1000,...points.flatMap(n=>[n-1,n,n+1]),...Array.from({length:101},(_,i)=>i)]);
  const task:Task={id:text,prompt:signature+text+".",output:typeof fn(0)==="boolean"?"boolean":"number",
    cases:[...values].map(x=>[x,fn(x)])};
  return {group,task};
}
export const suite=[
  ...[[12,49],[23,67],[35,83],[41,97],[100,199],[200,299]].flatMap(([a,b])=>{
    const lo=a!,hi=b!;
    return [
      item("range","accept page size ("+lo+" through "+hi+" inclusive)",[lo,hi],x=>x>=lo&&x<=hi),
      item("plainRange","is batch size between "+lo+" and "+hi+" inclusive",[lo,hi],x=>x>=lo&&x<=hi),
      item("pair","match version ("+lo+" or "+hi+")",[lo,hi],x=>[lo,hi].includes(x)),
      item("triple","accept status ("+lo+", "+(lo+3)+" or "+hi+")",[lo,lo+3,hi],x=>[lo,lo+3,hi].includes(x)),
    ];
  }),
  ...[27,53,88,211,432,765].flatMap(n=>[
    item("cap","cap queue length at "+n,[n],x=>Math.min(n,x)),
    item("offset","add "+n+" to the item count x",[n],x=>x+n),
    item("threshold","test if queue depth x exceeds "+n,[n],x=>x>n),
    item("compound","subtract "+n+" from stock x then clamp at zero",[n],x=>Math.max(0,x-n))
  ])
];
export const suiteKey=checkpointHash(suite);
export function narrow(prompt:string){
  if(!prompt.startsWith(signature))return false;
  const q=prompt.slice(signature.length);
  return /\(\d+(?: through \d+ inclusive|(?:, \d+)* or \d+)\)\.$/.test(q)
    || /\bbetween \d+ and \d+ inclusive\.$/.test(q);
}
export function compare(parent:(string|null)[],candidate:(string|null)[]){
  if(parent.length!==suite.length||candidate.length!==suite.length)throw new Error("Incomplete predictions");
  const result:Record<string,number[]>={};
  for(const [i,{group,task}] of suite.entries()){
    const a=Number(score(task,parent[i]!).status==="pass"),b=Number(score(task,candidate[i]!).status==="pass");
    const counts=result[group]??=[0,0,0,0];
    [a,b,specialist(task.prompt)?b:a,narrow(task.prompt)?b:a].forEach((n,j)=>counts[j]=counts[j]!+n);
  }
  return result;
}
