import {lstatSync,readFileSync} from "node:fs";
import {setup as parent,batch} from "./diverse.js";
import {rows,devRows} from "./copy-data.js";
import {evaluateLoss} from "./trainer.js";
import {loadApple} from "./apple-state.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {checkpointHash} from "./checkpoint.js";
import type {Lexicon} from "./prose.js";
import {SeededRandom} from "../model/trainable/parameters.js";

export function align(r:typeof rows[number],lex:Lexicon){
  const b=batch(r,lex),copyPairs:[number,number][]=[];
  for(const piece of [r.name,String(r.n)]){
    const re=new RegExp("\\b"+piece+"\\b","g");
    const start=r.prompt.search(re);
    if(start<0)throw new Error("Missing source");
    const source=1+lex.encode(r.prompt.slice(0,start)).length;
    for(const m of r.answer.matchAll(re)){
      const q=lex.encode(r.prompt).length+lex.encode(r.answer.slice(0,m.index)).length;
      for(let j=0;j<lex.encode(piece).length;j++)copyPairs.push([q+j,source+j]);
    }
  }
  return {...b,copyPairs};
}
export function setup(args:string[]){
  const root=args[5];
  if(args.length!==6||!root||!/^data\/diverse-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Expected Phase 24 root");
  const s=parent(args.slice(0,5));
  loadApple(root,s,"best");
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Checkpoint mismatch");
  const rng=new SeededRandom(25),order=rows.slice();
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(rng.next()*(i+1));
    [order[i],order[j]]=[order[j]!,order[i]!];
  }
  const source=readFileSync(root+"/best.bin").subarray(0,32).toString("hex");
  const optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:0.0003});
  const identity=checkpointHash({source,base:s.identity,order,devRows,attention:0.2,options:optimizer.options});
  return {...s,optimizer,identity,training:order.map(r=>align(r,s.lex)),validation:devRows.map(r=>align(r,s.lex)),
    best:Infinity,anchor:Infinity,stale:0};
}
