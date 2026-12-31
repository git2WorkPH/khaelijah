import {CausalDecoder} from "../model/trainable/decoder.js";
import {SeededRandom} from "../model/trainable/parameters.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {batchFor} from "./contrast.js";
import {Lexicon,context,size} from "./prose.js";
import {checkpointHash} from "./checkpoint.js";
import type {Pair} from "./temporal.js";

const events=["rain fell","birds sang","ice broke","fog lifted","wind rose","snow fell",
  "water rose","night fell","bells rang","stars faded","cats ran","leaves fell"];
// Ring distances partition unordered combinations. Each event occurs equally often.
function combinations(distance:number){
  return events.slice(0,distance===6?6:12).map((a,i)=>[a,events[(i+distance)%events.length]!] as const);
}
export function questions(groups:Pair[],novel=false):Pair[]{
  return groups.flatMap(([a,b])=>[a,b].map((target,i):Pair=>{
    const ask=novel?`Did "${target}" happen first?`:`Was "${target}" first?`;
    const prompt=(x:string,y:string)=>`First ${x}. Then ${y}. ${ask}`;
    return i===0?[prompt(a,b),prompt(b,a)]:[prompt(b,a),prompt(a,b)];
  }));
}
const known=combinations(1),unseen=combinations(5);
export const train=questions([1,2,3,4].flatMap(combinations));
export const dev=questions(combinations(6));
export const suite={recall:questions(known),recombined:questions(unseen),
  wording:questions(known,true),joint:questions(unseen,true)};
export const trials=[11,23,37].flatMap(seed=>(["bytes","hybrid"] as const).map(strategy=>({seed,strategy})));
export const passes=8;
export const schedule:number[]=[];
const rng=new SeededRandom(16);
for(let pass=0;pass<passes;pass++){
  const ids=train.map((_,i)=>i);
  for(let i=ids.length-1;i>0;i--){
    const j=Math.floor(rng.next()*(i+1));
    [ids[i],ids[j]]=[ids[j]!,ids[i]!];
  }
  schedule.push(...ids);
}
export const common=checkpointHash({version:1,train,dev,suite,schedule});
export function build(trial:typeof trials[number]){
  const words=trial.strategy==="hybrid"?new Lexicon(train.flat()).words:[];
  const lex=new Lexicon(["yes yes yes no no",...words]);
  const config={width:48,heads:4,blocks:2,feedForward:192,context,position:"rope" as const,seed:trial.seed};
  const model=new CausalDecoder(config,size);
  const optimizer=new AdamW(model.parameters(),{...DEFAULT_ADAM,learningRate:0.001});
  const training=train.map(p=>batchFor(p,lex));
  const validation=dev.map(p=>batchFor(p,lex));
  const identity=checkpointHash({common,trial,words:lex.words,config,options:optimizer.options});
  return {model,optimizer,training,validation,lex,identity,best:Infinity,anchor:Infinity,stale:0};
}
