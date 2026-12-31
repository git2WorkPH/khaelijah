import {readFileSync,lstatSync} from "node:fs";
import {prepare,trials} from "./replay.js";
import {loadApple} from "./apple-state.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {windows,context} from "./prose.js";
import {checkpointHash} from "./checkpoint.js";
import {evaluateLoss} from "./trainer.js";
import {prompt,tasks} from "../evaluation/code-tasks.js";

function examples(constants:number[]){
  return constants.flatMap(n=>[
    ["Add "+n+" to x","x + "+n],["Subtract "+n+" from x","x - "+n],
    ["Multiply x by "+n,"x * "+n],["Divide x by "+n,"x / "+n],
    ["Is x at most "+n,"x <= "+n],["Is x greater than "+n,"x > "+n],
    ["Larger of x and "+n,"Math.max(x, "+n+")"],["Smaller of x and "+n,"Math.min(x, "+n+")"],
    ["Is x divisible by "+n,"x % "+n+" === 0"],["Return "+n+" if x is zero else x","x === 0 ? "+n+" : x"]
  ].map(([q,a])=>prompt(q!)+" "+a));
}
export const corpus=examples(Array.from({length:32},(_,i)=>i+1));
export const dev=examples([34,39]);
export function build(first:string,replay:string){
  const dir=replay+"/2";
  if(!/^data\/replay-[a-zA-Z0-9]{6}$/.test(replay)||!lstatSync(replay).isDirectory()||!lstatSync(dir).isDirectory())throw new Error("Invalid replay root");
  const s=prepare(first,trials[2]!);
  loadApple(dir,s,"best");
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Invalid parent");
  if(tasks.some(t=>s.lex.encode(t.prompt).length+1>=context||[...corpus,...dev].some(line=>line.startsWith(t.prompt+" "))))throw new Error("Invalid holdout");
  const training=windows(corpus,s.lex,true),validation=windows(dev,s.lex,true);
  if(training.length!==corpus.length||validation.length!==dev.length)throw new Error("Split example");
  const optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:0.0006});
  const source=readFileSync(dir+"/best.bin").subarray(0,32).toString("hex");
  const identity=checkpointHash({source,base:s.identity,corpus,dev,options:optimizer.options});
  return {...s,identity,training,validation,optimizer,best:Infinity,anchor:Infinity,stale:0};
}
