import {prepare,validation,contrast,better} from "./contrast.js";
import {checkpointHash} from "./checkpoint.js";
import {maskedCrossEntropy} from "./loss.js";
import {evaluateLoss} from "./trainer.js";
import {paired} from "../evaluation/temporal.js";
import {complete} from "../evaluation/prose-score.js";
import type {State} from "./prose-state.js";

export type Mode="conventional"|"contrastive";
export function setupTrial(mode:Mode,paths:string[]){
  const {s,batches}=prepare(paths);
  const common=checkpointHash({version:1,identity:s.identity,passes:2,limit:1.1});
  s.identity=checkpointHash({common,mode});
  return {s,batches,common,steps:2*batches.length};
}
export function gradient(mode:Mode,logits:Float64Array,b:ReturnType<typeof prepare>["batches"][number],size:number){
  return mode==="contrastive"?contrast(logits,b,size).gradient:maskedCrossEntropy(logits,b.targets,b.targetMask,size).gradient;
}
export function score(s:State){
  const {hits,both}=paired(validation,q=>complete(s,q));
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss))throw new Error("Invalid loss");
  return {hits,both,loss};
}
type Score=ReturnType<typeof score>;
export function accept(current:Score,best:Score,base:Score){
  return current.hits>=base.hits&&current.loss<=base.loss*1.1&&better(current.both,current.loss,best.both,best.loss);
}
