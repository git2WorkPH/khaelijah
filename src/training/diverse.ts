import {lstatSync,readFileSync} from "node:fs";
import {trial} from "./code-context.js";
import {training,validation,type Example} from "./diverse-data.js";
import {BOS,EOS} from "../model/trainable/tokenizer.js";
import {SeededRandom} from "../model/trainable/parameters.js";
import {evaluateLoss} from "./trainer.js";
import {loadApple} from "./apple-state.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {checkpointHash} from "./checkpoint.js";
import type {Lexicon} from "./prose.js";

export function batch(row:Example,lex:Lexicon){
  const prefix=[BOS,...lex.encode(row.prompt)];
  const ids=[...prefix,...lex.encode(row.answer),EOS],n=ids.length-1;
  if(n>192)throw new Error("Example exceeds context");
  return {inputs:Int32Array.from(ids.slice(0,n)),targets:Int32Array.from(ids.slice(1)),
    targetMask:new Uint8Array(n).fill(1,prefix.length-1),batchSize:1,sequenceLength:n};
}
export function setup(args:string[]){
  const [first,replay,parent,base,root]=args;
  if(args.length!==5||!first||!replay||!parent||!base||!root||!/^data\/context-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Expected five checkpoint roots");
  const s=trial(first,replay,parent,base,true,192);
  loadApple(root,s,"best");
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Checkpoint mismatch");
  const rng=new SeededRandom(24),rows=training.slice();
  for(let i=rows.length-1;i>0;i--){
    const j=Math.floor(rng.next()*(i+1));
    [rows[i],rows[j]]=[rows[j]!,rows[i]!];
  }
  const source=readFileSync(root+"/best.bin").subarray(0,32).toString("hex");
  const optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:0.0004});
  const identity=checkpointHash({source,base:s.identity,rows,validation,options:optimizer.options});
  return {...s,optimizer,identity,training:rows.map(r=>batch(r,s.lex)),validation:validation.map(r=>batch(r,s.lex)),
    best:Infinity,anchor:Infinity,stale:0};
}
