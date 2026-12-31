import {tasks,training,trials as parents,prepare,dev} from "./multitask.js";
import {checkpointHash} from "./checkpoint.js";
import {train} from "./composition.js";
import {novel} from "./replay.js";
import {batchFor} from "./contrast.js";
import {evaluateLoss} from "./trainer.js";
import type {State} from "./prose-state.js";

export const modes=[...tasks,"mixed","progressive"] as const;
export type Mode=typeof modes[number];
export const trials=parents.flatMap((parent,rotation)=>modes.map(mode=>({parent,rotation,mode})));
const offset=train.length+novel.length;
const count=training[0]!.length;
export function schedule(mixed:number[],mode:Mode,rotation:number){
  const streams=tasks.map((_,i)=>mixed.filter(id=>id>=offset+i*count&&id<offset+(i+1)*count));
  const replay=mixed.filter(id=>id<offset);
  if([replay,...streams].some(ids=>ids.length!==count))throw new Error("Unbalanced schedule");
  if(mode==="mixed")return mixed;
  if(mode!=="progressive")return streams[tasks.indexOf(mode)]!;
  // Introduce one new task per stage. Earlier tasks taper as later ones enter.
  const stages=[[192,0,0],[96,192,0],[96,192,384]];
  const order:number[]=[];
  for(const weights of stages){
    const stage=weights.flatMap((n,i)=>streams[(i+rotation)%3]!.splice(0,n).map((id,j)=>({id,at:(j+0.5)/n})));
    stage.sort((a,b)=>a.at-b.at);
    for(const {id} of stage){
      if(order.length%4===0)order.push(replay.shift()!);
      order.push(id);
    }
  }
  return order;
}
export function build(first:string,root:string,t:typeof trials[number]){
  const s=prepare(first,root,t.parent);
  const order=schedule(s.order,t.mode,t.rotation);
  const identity=checkpointHash({version:1,base:s.identity,t,order});
  return {...s,identity,order};
}
export function probe(s:State){
  const loss=(pairs:typeof dev[number])=>evaluateLoss(s.model,pairs.map(p=>batchFor(p,s.lex)));
  return [evaluateLoss(s.model,s.validation),...dev.map(rows=>loss(rows.slice(0,8)))];
}
