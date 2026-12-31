import {CausalDecoder} from "../model/trainable/decoder.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {training,validation,batchFor} from "./contrast.js";
import {Lexicon,context,size} from "./prose.js";
import {checkpointHash} from "./checkpoint.js";

export const trials=[11,23,37].flatMap(seed=>[2,4].flatMap(blocks=>
  (["absolute","rope"] as const).map(position=>({seed,blocks,position}))));
export function build(trial:typeof trials[number],lex:Lexicon){
  const config={...trial,width:48,heads:4,feedForward:192,context};
  const model=new CausalDecoder(config,size);
  const optimizer=new AdamW(model.parameters(),{...DEFAULT_ADAM,learningRate:0.001});
  const batches=training.map(pair=>batchFor(pair,lex));
  const dev=validation.map(pair=>batchFor(pair,lex));
  const common=checkpointHash({version:1,training,validation,words:lex.words,options:optimizer.options,passes:2});
  const identity=checkpointHash({common,config});
  return {model,optimizer,training:batches,validation:dev,lex,identity,common,best:Infinity,anchor:Infinity,stale:0};
}
