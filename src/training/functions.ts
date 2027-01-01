import {lstatSync,readFileSync} from "node:fs";
import {build as parent,corpus,dev} from "./codebench.js";
import {request,tasks} from "../evaluation/function-tasks.js";
import {loadApple} from "./apple-state.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {context} from "./prose.js";
import {checkpointHash} from "./checkpoint.js";
import {evaluateLoss} from "./trainer.js";
import {BOS,EOS} from "../model/trainable/tokenizer.js";
import {SeededRandom} from "../model/trainable/parameters.js";

export function build(first:string,replay:string,root:string){
  if(!/^data\/codebench-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid parent directory");
  const s=parent(first,replay);
  loadApple(root,s,"best");
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Invalid parent");
  return prepare(s,root,context);
}

export function prepare(s:ReturnType<typeof parent>,root:string,context:number){
  const held=new Set(tasks.map(t=>t.prompt));
  for(const q of held)if(s.lex.encode(q).length+1>=context)throw new Error("Long prompt");
  function batches(lines:string[]){
    const result=lines.map(line=>{
      const cut=line.indexOf("? ")+1,q=request(line.slice(0,cut));
      if(!cut||held.has(q))throw new Error("Invalid split");
      const answer=[...s.lex.encode(" function f(x:number){return "+line.slice(cut+1)+";}"),EOS];
      if(answer.length>=context)throw new Error("Long answer");
      // Keep every supervised target together, dropping only leading prompt tokens.
      const ids=[BOS,...s.lex.encode(q),...answer].slice(-context-1),n=ids.length-1;
      return {inputs:Int32Array.from(ids.slice(0,n)),targets:Int32Array.from(ids.slice(1)),
        targetMask:new Uint8Array(n).fill(1,n-answer.length),batchSize:1,sequenceLength:n};
    });
    const rng=new SeededRandom(11);
    for(let i=result.length-1;i>0;i--){
      const j=Math.floor(rng.next()*(i+1));
      [result[i],result[j]]=[result[j]!,result[i]!];
    }
    return result;
  }
  const training=batches(corpus),validation=batches(dev);
  const optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:0.0005});
  const source=readFileSync(root+"/best.bin").subarray(0,32).toString("hex");
  const identity=checkpointHash({source,base:s.identity,examples:[...training,...validation].map(b=>[[...b.inputs],[...b.targets],[...b.targetMask]]),split:training.length,options:optimizer.options});
  return {...s,identity,training,validation,optimizer,best:Infinity,anchor:Infinity,stale:0};
}
