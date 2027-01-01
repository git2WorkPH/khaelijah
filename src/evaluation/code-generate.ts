import {BOS,EOS} from "../model/trainable/tokenizer.js";
import {build} from "../training/codebench.js";
export function generate(s:ReturnType<typeof build>,prompt:string,limit=64,slidePrompt=false){
  const {context}=s.model.config,size=s.model.vocabularySize;
  const ids=[BOS,...s.lex.encode(prompt)];
  if(!slidePrompt&&ids.length>=context)throw new Error("Prompt exceeds context");
  let answer="";
  for(let i=0;i<limit;i++){
    const inputs=Int32Array.from(ids.slice(-context)),n=inputs.length;
    const logits=s.model.forward({inputs,targets:new Int32Array(n),targetMask:new Uint8Array(n),batchSize:1,sequenceLength:n},false).logits.slice(-size);
    if(!logits.every(Number.isFinite))throw new Error();
    let best=EOS;
    for(let j=32;j<size;j++)if((j<=126||j>=259&&j<259+s.lex.words.length)&&logits[j]!>logits[best]!)best=j;
    if(best===EOS)return answer;
    answer+=s.lex.piece(best);
    ids.push(best);
  }
  return null;
}
