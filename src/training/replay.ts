import {lstatSync,readFileSync} from "node:fs";
import {build,train,schedule,dev,trials as parents} from "./composition.js";
import {forms,rephrase} from "./paraphrases.js";
import {checkpointHash} from "./checkpoint.js";
import {loadApple} from "./apple-state.js";
import {batchFor} from "./contrast.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {evaluateLoss} from "./trainer.js";
import {complete} from "../evaluation/prose-score.js";
import {score} from "../evaluation/composition.js";
import type {State} from "./prose-state.js";

export const variants=[...forms.slice(1),'Was "X" the initial event?'];
export const novel=variants.flatMap(f=>rephrase(train,f));
export const validation=rephrase(dev,'Did "X" take place first?');
export const trials=parents.flatMap((p,index)=>p.strategy==="hybrid"?
  (["original","novel","mixed"] as const).map(arm=>({seed:p.seed,index,arm})):[]);
type Trial=typeof trials[number];
export function plan(arm:Trial["arm"]){
  return schedule.map((id,i)=>{
    const pass=Math.floor(i/train.length),group=Math.floor(id/2);
    if(arm==="original"||arm==="mixed"&&(pass+group)%2===0)return id;
    const form=(pass+Math.floor(group/2))%variants.length;
    return id+(1+form)*train.length;
  });
}
export function prepare(root:string,trial:Trial){
  const dir=root+"/"+trial.index;
  if(!/^data\/composition-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory()||!lstatSync(dir).isDirectory())
    throw new Error("Expected local Phase 16 directory");
  const s=build(parents[trial.index]!);
  loadApple(dir,s,"latest");
  const loss=evaluateLoss(s.model,s.validation);
  if(s.optimizer.step!==schedule.length||!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Invalid parent");
  const source=readFileSync(dir+"/latest.bin").subarray(0,32).toString("hex");
  const order=plan(trial.arm);
  const training=[...train,...novel].map(p=>batchFor(p,s.lex));
  s.optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:0.00025});
  s.identity=checkpointHash({version:1,base:s.identity,source,trial,novel,validation,order,options:s.optimizer.options});
  return {...s,training,order};
}
export function assess(s:State){
  const predict=(q:string)=>complete(s,q);
  const familiar=score(dev,predict),transfer=score(validation,predict);
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss))throw new Error("Invalid validation loss");
  return {familiar,transfer,loss};
}
type Metrics=ReturnType<typeof assess>;
export function prefer(next:Metrics,best:Metrics,base:Metrics){
  if(next.familiar.hits<base.familiar.hits||next.familiar.complete<base.familiar.complete||
    next.transfer.hits<base.transfer.hits)return false;
  for(const delta of [next.transfer.complete-best.transfer.complete,next.transfer.hits-best.transfer.hits,
    next.familiar.complete-best.familiar.complete,next.familiar.hits-best.familiar.hits,best.loss-next.loss]){
    if(delta!==0)return delta>0;
  }
  return false;
}
