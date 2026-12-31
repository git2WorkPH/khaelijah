import {CausalDecoder} from "../model/trainable/decoder.js";
import {BOS} from "../model/trainable/tokenizer.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {batchFor,contrast} from "./contrast.js";
import {Lexicon,context,size} from "./prose.js";
import {checkpointHash} from "./checkpoint.js";
import type {Pair} from "./temporal.js";

export function examples(events:string[]):Pair[]{
  return events.map((a,i)=>{
    const b=events[(i+1)%events.length]!;
    const ask=(x:string,y:string)=>`First ${x}. Then ${y}. Was "${a}" first?`;
    return [ask(a,b),ask(b,a)];
  });
}
export const recall=examples(["rain fell","birds sang","ice broke","fog lifted","wind rose","snow fell","water rose","night fell"]);
export const transfer=examples(["bells rang","stars faded","cats ran","leaves fell","dogs slept","fish swam","clouds moved","lights dimmed"]);
export const trials=[11,23].flatMap(seed=>[1,8].flatMap(count=>
  (["bytes","prose","local"] as const).map(strategy=>({seed,count,strategy}))));

// Reserve the same two whole-word output labels irrespective of prompt segmentation.
export function build(trial:typeof trials[number],prose:string[]){
  const prompts=recall.slice(0,trial.count);
  const source=trial.strategy==="local"?prompts.flat():trial.strategy==="prose"?prose:[];
  const words=new Lexicon(source).words.filter(w=>w!=="yes"&&w!=="no").slice(0,254);
  const lex=new Lexicon(["yes yes yes no no",...words]);
  const config={width:48,heads:4,blocks:2,feedForward:192,context,position:"rope" as const,seed:trial.seed};
  const model=new CausalDecoder(config,size);
  const optimizer=new AdamW(model.parameters(),{...DEFAULT_ADAM,learningRate:0.001});
  const training=prompts.map(p=>batchFor(p,lex));
  const validation=transfer.map(p=>batchFor(p,lex));
  const identity=checkpointHash({version:1,trial,words:lex.words,config,prompts,transfer,options:optimizer.options});
  return {model,optimizer,training,validation,lex,identity,best:Infinity,anchor:Infinity,stale:0};
}
type Run=ReturnType<typeof build>;
export function backward(s:Run,i:number){
  const b=s.training[i]!;
  s.model.registry.zeroGrad();
  const {logits,cache}=s.model.forward(b);
  const result=contrast(logits,b,size);
  s.model.backward(cache,result.gradient);
  return result.loss;
}
export function diagnostics(s:Run){
  const loss=backward(s,0);
  const norms:Record<string,number>={};
  for(const p of s.model.parameters()){
    const group=p.name.split(".").slice(0,2).join(".");
    const sum=p.gradients.reduce((a,v)=>a+v*v,0);
    norms[group]=Math.hypot(norms[group]??0,Math.sqrt(sum));
  }
  const layers=Array.from({length:s.model.config.blocks},()=>({facts:0,entropy:0}));
  const pair=recall[0]!;
  for(const q of pair){
    const inputs=Int32Array.from([BOS,...s.lex.encode(q+" ")]),n=inputs.length;
    const end=1+s.lex.encode(q.slice(0,q.indexOf(" Was "))).length;
    const heads=s.model.config.heads;
    let index=0;
    s.model.forward({inputs,targets:new Int32Array(n),targetMask:new Uint8Array(n),batchSize:1,sequenceLength:n},false,w=>{
      const layer=layers[Math.floor(index++/heads)]!;
      layer.facts+=w.slice(1,end).reduce((a,v)=>a+v,0)/(heads*2);
      layer.entropy-=w.reduce((a,v)=>v>0?a+v*Math.log(v):a,0)/(heads*2*Math.log(n));
    });
    if(index!==heads*layers.length)throw new Error("Incomplete attention sample");
  }
  return {step:s.optimizer.step,loss,norms,layers};
}
