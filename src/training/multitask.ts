import {lstatSync,readFileSync} from "node:fs";
import {prepare as parent,trials as previous,assess as retention} from "./replay.js";
import {checkpointHash} from "./checkpoint.js";
import {loadApple} from "./apple-state.js";
import {batchFor} from "./contrast.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {complete} from "../evaluation/prose-score.js";
import {score} from "../evaluation/composition.js";
import {SeededRandom} from "../model/trainable/parameters.js";
import type {Pair} from "./temporal.js";
import type {State} from "./prose-state.js";

export const tasks=["spatial","causal","comparative"] as const;
export type Task=typeof tasks[number];
export const trials=previous.flatMap((p,i)=>p.arm==="mixed"?[{seed:p.seed,index:i}]:[]);
const labels="amber blue coral gold green ivory jade lilac mint pink red silver".split(" ");
const unseen="black brown cyan gray lime navy olive orange peach plum violet white".split(" ");
const patterns={
  spatial:["is above","is below","higher","lower","upper","lower","on top","underneath"],
  causal:["caused","was caused by","the cause","the effect","the trigger","the result","the source","the outcome"],
  comparative:["is heavier than","is lighter than","heavier","lighter","the heavier one","the lighter one","greater in weight","less in weight"]
};
export function examples(task:Task,split:"train"|"dev"|"test"|"labels",novel=false){
  const names=split==="labels"?unseen:labels;
  const rows:Pair[]=[];
  const noun=task==="causal"?"signal":"box";
  const p=patterns[task];
  for(const distance of split==="train"?[1,2,3,4]:[split==="dev"?6:5]){
    for(let i=0;i<(distance===6?6:12);i++){
      const a=names[i]!,b=names[(i+distance)%12]!;
      for(const inverse of [0,1])for(const ask of [0,1]){
        const predicate=p[novel?6+ask:2+ask+2*(i%2)]!;
        const fact=(x:string,y:string)=>`The ${x} ${noun} ${p[inverse]} the ${y} ${noun}.`;
        for(const target of [a,b]){
          const left=target===a?b:a;
          const q=` ${task==="causal"?"Was":"Is"} the ${target} ${noun} ${predicate}?`;
          const yes=fact(target,left)+q,no=fact(left,target)+q;
          rows.push(inverse===ask?[yes,no]:[no,yes]);
        }
      }
    }
  }
  return rows;
}
export const training=tasks.map(t=>examples(t,"train"));
export const dev=tasks.map(t=>examples(t,"dev"));
const rng=new SeededRandom(19);
function shuffle(ids:number[]){
  for(let i=ids.length-1;i>0;i--){
    const j=Math.floor(rng.next()*(i+1));
    [ids[i],ids[j]]=[ids[j]!,ids[i]!];
  }
  return ids;
}
const permutations=training.map(rows=>shuffle(rows.map((_,i)=>i)));
export function mix(replay:number[],offset:number){
  const random=new SeededRandom(190);
  return permutations[0]!.flatMap((_,i)=>{
    const ids=[replay[i]!,...permutations.map((p,k)=>offset+k*p.length+p[i]!)];
    for(let j=3;j>0;j--){
      const k=Math.floor(random.next()*(j+1));
      [ids[j],ids[k]]=[ids[k]!,ids[j]!];
    }
    return ids;
  });
}
export function prepare(first:string,root:string,trial:typeof trials[number]){
  const dir=root+"/"+trial.index;
  if(!/^data\/replay-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory()||!lstatSync(dir).isDirectory())throw new Error("Invalid replay directory");
  const s=parent(first,previous[trial.index]!);
  loadApple(dir,s,"best");
  const check=retention(s);
  if(Math.abs(check.loss-s.best)>1e-7)throw new Error("Invalid replay checkpoint");
  const source=readFileSync(dir+"/best.bin").subarray(0,32).toString("hex");
  const order=mix(s.order,s.training.length);
  const batches=[...s.training,...training.flat().map(pair=>batchFor(pair,s.lex))];
  s.optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:0.00025});
  s.identity=checkpointHash({version:1,base:s.identity,source,trial,training,dev,order,options:s.optimizer.options});
  return {...s,training:batches,order};
}
export function assess(s:State){
  const old=retention(s);
  const scores=dev.map(rows=>score(rows,q=>complete(s,q)));
  return {...old,scores};
}
type Metrics=ReturnType<typeof assess>;
export function prefer(next:Metrics,best:Metrics,base:Metrics){
  if(next.familiar.hits<base.familiar.hits||next.familiar.complete<base.familiar.complete||
    next.transfer.hits<base.transfer.hits||next.scores.some((r,i)=>r.hits<base.scores[i]!.hits))return false;
  const rank=(m:Metrics)=>[Math.min(...m.scores.map(r=>r.hits)),m.scores.reduce((n,r)=>n+r.complete,0),
    m.scores.reduce((n,r)=>n+r.hits,0),m.transfer.hits,m.familiar.hits,-m.loss];
  const prior=rank(best);
  for(const [i,v] of rank(next).entries())if(v!==prior[i])return v>prior[i]!;
  return false;
}
