import { readFileSync,lstatSync } from "node:fs";
import { join } from "node:path";
import { CausalDecoder,DEFAULT_DECODER_CONFIG } from "../model/trainable/decoder.js";
import { BOS,EOS,BYTE_VOCABULARY_SIZE } from "../model/trainable/tokenizer.js";
import { checkpointHash } from "../training/checkpoint.js";
import { makeBatches } from "../training/language.js";
import { evaluateLoss } from "../training/trainer.js";
import { corpus,englishTokenizer } from "../training/english.js";
import { prompts } from "./english.js";
import { transfer } from "./english-transfer.js";

export function loadEnglish(root:string) {
  if(!/^data\/english-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory()) throw new Error("Invalid run");
  const path=join(root,"best.json");
  const stat=lstatSync(path);
  if(!stat.isFile()||stat.size>8_000_000) throw new Error("Invalid file");
  return verifyEnglish(JSON.parse(readFileSync(path,"utf8")));
}

export function verifyEnglish(envelope:{payload:unknown,checksum:string}) {
  const {payload,checksum}=envelope;
  if(checkpointHash(payload)!==checksum) throw new Error("Checkpoint checksum mismatch");
  const saved=payload as {version:string,step:number,loss:number,identity:string,config:unknown,merges:unknown,weights:number[][]};
  const data=corpus();
  const tokenizer=englishTokenizer(data.train,saved.version);
  if(saved.identity!==checkpointHash(data)||
    !Number.isSafeInteger(saved.step)||saved.step<0||
    checkpointHash(saved.config)!==checkpointHash(DEFAULT_DECODER_CONFIG)||
    checkpointHash(saved.merges)!==checkpointHash(tokenizer.merges)) throw new Error("Checkpoint mismatch");
  const model=new CausalDecoder(DEFAULT_DECODER_CONFIG);
  if(saved.weights.length!==model.parameters().length) throw new Error("Parameter count");
  model.parameters().forEach((p,i)=>{
    const values=saved.weights[i];
    if(!Array.isArray(values)||values.length!==p.values.length||!values.every(Number.isFinite))
      throw new Error("Invalid parameter");
    p.values.set(values);
  });
  const loss=evaluateLoss(model,makeBatches(data.validation,tokenizer,false));
  if(!Number.isFinite(loss)||!Number.isFinite(saved.loss)||Math.abs(saved.loss-loss)>1e-7)
    throw new Error("Loss mismatch");
  return {step:saved.step,loss,model,tokenizer,data};
}

export function completeEnglish(run:ReturnType<typeof loadEnglish>,prompt:string) {
  const {model,tokenizer,data}=run;
  if(!prompt.trim()||prompt.length>128) throw new Error("Use a short fictional prompt");
  const ids=[BOS,...tokenizer.encode(prompt)];
  if(ids.length>=model.config.context) throw new Error("Prompt exceeds context");
  const out:number[]=[];
  let ended=false;
  while(ids.length<=model.config.context) {
    const n=ids.length;
    const logits=model.forward({inputs:Int32Array.from(ids),targets:new Int32Array(n),
      targetMask:new Uint8Array(n),batchSize:1,sequenceLength:n},false).logits.slice(-BYTE_VOCABULARY_SIZE);
    if(!logits.every(Number.isFinite)) throw new Error("Invalid logits");
    let best=EOS;
    for(let i=32;i<128+tokenizer.merges.length;i++)
      if(i!==127&&logits[i]!>logits[best]!) best=i;
    if(best===EOS) {ended=true;break;}
    out.push(best);ids.push(best);
  }
  const continuation=tokenizer.decode(out);
  const text=prompt+continuation;
  return {prompt,continuation,text,ended,seenInTraining:data.train.includes(text),
    seenInValidation:data.validation.includes(text)};
}

export function evaluateEnglish(run:ReturnType<typeof loadEnglish>) {
  const answer=(p:string)=>completeEnglish(run,p);
  return {step:run.step,loss:run.loss,within:prompts.within.map(answer),outside:prompts.outside.map(answer),
    transfer:transfer.map(answer)};
}
