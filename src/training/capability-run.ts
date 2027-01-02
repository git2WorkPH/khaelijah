import {curriculum,validationRows} from "./capabilities.js";
import {readFileSync,lstatSync} from "node:fs";
import {balanced} from "./balanced.js";
import {order,aligned} from "./range.js";
import {practical,multi,mix} from "./mixed-code.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {checkpointHash} from "./checkpoint.js";
import {loadApple} from "./apple-state.js";

export async function prepare(seed:number,prior:string|undefined,args:string[]){
  if(!prior||!/^data\/mixedcode-[a-zA-Z0-9]{6}$/.test(prior)||!lstatSync(prior).isDirectory())throw new Error("Invalid prior");
  await enableAccelerate();
  const s=balanced(args,seed);
  const previous=order(seed,s.probes);
  const options={...DEFAULT_ADAM,learningRate:0.000015};
  const base=checkpointHash({base:s.identity,rows:previous,options,version:34});

  const priorRows=mix(seed,s.probes);
  const key=checkpointHash({base,rows:priorRows,options:{...options,learningRate:0.000012},dev:[multi("dev"),practical("dev")],version:35});
  loadApple(prior,{...s,identity:key},"best");
  if(s.optimizer.step!==2*priorRows.length)throw new Error("Unexpected parent step");
  const rows=curriculum(seed,s.probes);
  const optimizer=new AdamW(s.model.parameters(),{...options,learningRate:0.000010});
  const parent=readFileSync(prior+"/best.bin").subarray(0,32).toString("hex");
  const identity=checkpointHash({key,parent,rows,options:optimizer.options,validationRows,version:36});
  return {...s,identity,optimizer,training:rows.map(r=>aligned(r,s.lex))};
}
