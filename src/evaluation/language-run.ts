import { readFileSync,lstatSync } from "node:fs";
import { join } from "node:path";
import { CausalDecoder,DEFAULT_DECODER_CONFIG } from "../model/trainable/decoder.js";
import { BOS,EOS,BYTE_VOCABULARY_SIZE } from "../model/trainable/tokenizer.js";
import { checkpointHash } from "../training/checkpoint.js";
import { english,prepare,makeBatches } from "../training/language.js";
import { evaluateLoss } from "../training/trainer.js";
import { eligible,probes } from "./language.js";

export function select(root:string) {
  if(!/^data\/language-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory()) throw new Error("Invalid run");
  const {tokenizer,train:docs,validation}=prepare();
  const candidates=[32,40].map(width=>{
    const file=join(root,width+".json");
    const stat=lstatSync(file);
    if(!stat.isFile()||stat.size>8_000_000) throw new Error("Invalid checkpoint");
    const {payload,checksum}=JSON.parse(readFileSync(file,"utf8"));
    const config={...DEFAULT_DECODER_CONFIG,width};
    if(checkpointHash(payload)!==checksum || payload.version!=="ascii-bpe-v1" ||
       checkpointHash(config)!==checkpointHash(payload.config) ||
       checkpointHash(payload.merges)!==checkpointHash(tokenizer.merges) ||
       payload.corpus!==checkpointHash({english,docs,validation})) throw new Error("Checkpoint mismatch");
    const model=new CausalDecoder(config);
    if(payload.weights.length!==model.parameters().length) throw new Error("Parameter count");
    model.parameters().forEach((p,i)=>{
      const values=payload.weights[i];
      if(!Array.isArray(values)||values.length!==p.values.length||!values.every(Number.isFinite))
        throw new Error("Invalid parameter");
      p.values.set(values);
    });
    const loss=evaluateLoss(model,makeBatches(validation,tokenizer,true));
    if(!Number.isFinite(loss)) throw new Error("Invalid loss");
    return {width,loss,model};
  });
  const {width,model,loss}=candidates.sort((a,b)=>a.loss-b.loss)[0]!;
  function decode(prompt:string) {
    const ids=[BOS,...tokenizer.encode(prompt)],out:number[]=[];
    for(let step=0;step<40&&ids.length<=model.config.context;step++) {
      const n=ids.length;
      const last=model.forward({inputs:Int32Array.from(ids),targets:new Int32Array(n),
        targetMask:new Uint8Array(n),batchSize:1,sequenceLength:n},false).logits.slice(-BYTE_VOCABULARY_SIZE);
      if(!last.every(Number.isFinite)) throw new Error("Invalid logits");
      let best=EOS;
      for(let i=32;i<128+tokenizer.merges.length;i++) if(i!==127&&last[i]!>last[best]!) best=i;
      if(best===EOS) return {answer:tokenizer.decode(out).trim(),complete:true};
      out.push(best);ids.push(best);
    }
    return {answer:tokenizer.decode(out).trim(),complete:false};
  }
  const score=(rows:readonly (readonly [string,string])[])=>rows.map(([prompt,expected])=>{
    const {answer,complete}=decode(prompt);
    return {prompt,expected,answer,complete,exact:complete&&answer===expected};
  });
  const answers={unfamiliar:score(probes.unfamiliar),reasoning:score(probes.reasoning),familiar:score(probes.familiar)};
  const scores={unfamiliar:answers.unfamiliar.filter(a=>a.exact).length,
    reasoning:answers.reasoning.filter(a=>a.exact).length,familiar:answers.familiar.filter(a=>a.exact).length};
  const generate=(prompt:string)=>{
    const result=decode(prompt);
    return result.complete ? result.answer : "";
  };
  return {generate,report:{width,loss,answers,scores,eligible:eligible(scores)}};
}
