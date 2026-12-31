import {lstatSync,readFileSync} from "node:fs";
import {BOS,EOS,PAD} from "../model/trainable/tokenizer.js";
import {SeededRandom} from "../model/trainable/parameters.js";
import {pairs,temporal,type Pair} from "./temporal.js";
import {loadApple} from "./apple-state.js";
import {checkpointHash} from "./checkpoint.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {maskedCrossEntropy} from "./loss.js";
import {context,type Lexicon} from "./prose.js";
import {complete} from "../evaluation/prose-score.js";
import {paired} from "../evaluation/temporal.js";
import type {State} from "./prose-state.js";

const train=pairs(["rain fell","a bell rang","ice broke","a dog ran","fog lifted","a boat sank","wind rose","a cat ran","a door shut","a leaf fell","birds sang","a fire died","snow fell","a bird flew","night fell","a star fell"]);
export const training=Object.values(train).flat();
const rng=new SeededRandom(12);
for(let i=training.length-1;i>0;i--){
  const j=Math.floor(rng.next()*(i+1));
  [training[i],training[j]]=[training[j]!,training[i]!];
}
const dev=pairs(["a hen ran","a log sank","a cup fell","a bat flew"]);
export const validation=Object.values(dev).flatMap(group=>Array.from({length:6},(_,i)=>group[Math.floor(i*group.length/6)]!));
export const fresh=pairs(["a goat ran","a rock sank","a flag fell","a crow flew","a cart broke","a rat hid","a boat left","a deer ate"],true);
fresh.questions=fresh.questions.map(([y,n])=>{
  const rewrite=(q:string)=>q.replace("come first?","occur first?").replace("the first event?","first in time?");
  return [rewrite(y),rewrite(n)];
});
export const frozen=checkpointHash(fresh);

export function batchFor([yes,no]:Pair,lex:Lexicon){
  const a=lex.encode(yes+" "),b=lex.encode(no+" ");
  const left=[BOS,...a,...lex.encode("yes."),EOS],right=[BOS,...b,...lex.encode("no."),EOS];
  const t=Math.max(left.length,right.length)-1;
  if(t>context||a.length!==b.length||left[a.length+1]===right[b.length+1])throw new Error("Invalid pair alignment");
  const inputs=new Int32Array(2*t).fill(PAD),targets=new Int32Array(2*t).fill(PAD),targetMask=new Uint8Array(2*t);
  for(const [i,ids] of [left,right].entries()){
    inputs.set(ids.slice(0,-1),i*t);
    targets.set(ids.slice(1),i*t);
    targetMask.fill(1,i*t+a.length-1,i*t+ids.length-1);
  }
  return {inputs,targets,targetMask,batchSize:2,sequenceLength:t,decision:a.length};
}

// Rank the yes-vs-no logit gap higher for the positive member of a reversal.
export function contrast(logits:Float64Array,b:ReturnType<typeof batchFor>,size:number){
  const {gradient,loss}=maskedCrossEntropy(logits,b.targets,b.targetMask,size);
  const i=b.decision,j=i+b.sequenceLength,y=b.targets[i]!,n=b.targets[j]!;
  const ids=[i*size+y,i*size+n,j*size+y,j*size+n];
  const signs=[1,-1,-1,1];
  const gap=ids.reduce((s,k,p)=>s+signs[p]!*logits[k]!,0);
  const z=2-gap;
  const penalty=Math.max(z,0)+Math.log1p(Math.exp(-Math.abs(z)));
  const slope=-0.25/(1+Math.exp(-z));
  ids.forEach((k,p)=>gradient[k]=gradient[k]!+slope*signs[p]!);
  if(!Number.isFinite(penalty))throw new Error("Invalid margin");
  return {gradient,loss:loss+0.25*penalty};
}
export function parent(paths:string[]){
  const [a,b,c,d]=paths;
  if(paths.length!==4||!a||!b||!c||!d||!/^data\/temporal-[a-zA-Z0-9]{6}$/.test(d)||!lstatSync(d).isDirectory())throw new Error("Expected temporal lineage");
  return loadApple(d,temporal(a,b,c),"best");
}
export function prepare(paths:string[]){
  const s=parent(paths);
  const batches=training.map(pair=>batchFor(pair,s.lex));
  s.training=batches;
  s.validation=validation.map(pair=>batchFor(pair,s.lex));
  s.optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:0.00005});
  s.identity=checkpointHash({version:1,base:s.identity,source:readFileSync(paths[3]+"/best.bin").subarray(0,32).toString("hex"),training,validation,frozen,options:s.optimizer.options});
  s.best=s.anchor=Infinity;s.stale=0;
  return {s,batches};
}
export function quality(s:State){
  return paired(validation,q=>complete(s,q)).both;
}
export function better(both:number,loss:number,best:number,previous:number){
  return both>best||(both===best&&loss<previous);
}
