import { readFileSync,writeFileSync,renameSync,lstatSync } from "node:fs";
import { join } from "node:path";
import { CausalDecoder,DEFAULT_DECODER_CONFIG } from "../model/trainable/decoder.js";
import { AdamW } from "./optimizer.js";
import { checkpointHash } from "./checkpoint.js";
import { context,size,Lexicon,windows } from "./prose.js";

export function setup(data:{train:string[],validation:string[]},width:number) {
  if(width!==32&&width!==48&&width!==192) throw new Error("Unknown trial");
  const lex=new Lexicon(data.train);
  const config={...DEFAULT_DECODER_CONFIG,width,context,feedForward:width===192?768:128};
  const model=new CausalDecoder(config,size);
  const optimizer=new AdamW(model.parameters());
  const training=windows(data.train,lex);
  const validation=windows(data.validation,lex).slice(0,16);
  const identity=checkpointHash({version:1,config,size,words:lex.words,train:data.train,
    held:data.validation,runtime:process.version,options:optimizer.options,
    order:training.map(b=>[...b.inputs])});
  return {model,optimizer,training,validation,identity,lex,best:Infinity,anchor:Infinity,stale:0};
}
export type State=ReturnType<typeof setup>;
export function save(root:string,name:string,s:State) {
  const {model,optimizer,identity,best,anchor,stale}=s;
  const payload={identity,step:optimizer.step,best,anchor,stale,random:model.registry.random.state,
    layers:model.parameters().map((p,i)=>[[...p.values],[...optimizer.moments[i]!.first],[...optimizer.moments[i]!.second]])};
  const tmp=join(root,name+".tmp");
  writeFileSync(tmp,JSON.stringify({payload,checksum:checkpointHash(payload)}),{flag:"wx",mode:0o600});
  renameSync(tmp,join(root,name+".json"));
}
export function restore(root:string,name:string,s:State) {
  const file=join(root,name+".json"),stat=lstatSync(file);
  if(!stat.isFile()||stat.size>16000000) throw new Error("Invalid checkpoint");
  const {payload:p,checksum}=JSON.parse(readFileSync(file,"utf8"));
  if(checkpointHash(p)!==checksum || p.identity!==s.identity || !Number.isSafeInteger(p.step)||p.step<0||
    !Number.isInteger(p.stale)||p.stale<0||![p.best,p.anchor].every(x=>Number.isFinite(x)&&x>0)||
    p.layers.length!==s.model.parameters().length) throw new Error("Checkpoint mismatch");
  s.model.parameters().forEach((param,i)=>{
    const m=s.optimizer.moments[i]!;
    [param.values,m.first,m.second].forEach((array,j)=>{
      const values=p.layers[i][j];
      if(!Array.isArray(values)||values.length!==array.length||!values.every(Number.isFinite)||
        (j===2&&values.some(n=>n<0))) throw new Error("Invalid weights");
      array.set(values);
    });
  });
  s.model.registry.random.restore(p.random);
  s.optimizer.step=p.step;s.best=p.best;s.anchor=p.anchor;s.stale=p.stale;
  return s;
}
