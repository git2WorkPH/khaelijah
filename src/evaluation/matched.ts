import {BOS} from "../model/trainable/tokenizer.js";
import {pairs,type Pair} from "../training/temporal.js";
import {checkpointHash} from "../training/checkpoint.js";
import {normalize,gate} from "./routing.js";
import {paired} from "./temporal.js";
import {complete} from "./prose-score.js";
import type {State} from "../training/prose-state.js";

const all=pairs(["a hare ran","a sail fell","a swan flew","a boy hid","a cart sank","a dog ate","a ship left","a frog jumped"],true);
export const suite={
  order:all.order,
  questions:all.questions.filter((_,i)=>i%2===Math.floor(i/2)%2).map(([y,n]):Pair=>{
    const change=(q:string)=>q.replace("come first?","happen earlier?").replace("the first event?","first of the two?");
    return [change(y),change(n)];
  }),
  chain:all.chain
};
export const digest=checkpointHash(suite);

// Move every absolute position embedding one slot forward without changing tokens.
export function shifted<T>(table:Float64Array,width:number,run:()=>T){
  const original=table.slice();
  try{
    table.copyWithin(0,width);
    return run();
  }finally{table.set(original);}
}
export function investigate(s:State){
  const table=s.model.parameters().find(p=>p.name==="position")!.values;
  const {width,context}=s.model.config;
  const cache=new Map<string,string>();
  const predict=(q:string)=>{
    if(!cache.has(q))cache.set(q,normalize(complete(s,q)));
    return cache.get(q)!;
  };
  const order=paired(suite.order,predict),questions=paired(suite.questions,predict),chain=paired(suite.chain,predict);
  const retention=(task:"state"|"effect"|"order")=>gate(task).filter(([,q,a])=>predict(q)===a).length;
  const prompts=suite.chain.flat();
  const longest=Math.max(...prompts.map(q=>s.lex.encode(q).length+1));
  if(longest+1>=context)throw new Error("Insufficient position headroom");
  // Adjacent chain pairs differ only in the order of the two premises.
  let reordered=0;
  for(let i=0;i<prompts.length;i+=4){
    for(const k of [i,i+1])reordered+=Number(predict(prompts[k]!)!==predict(prompts[k+2]!));
  }
  // Compare first answer-token preferences, avoiding generation-length confounds.
  const yes=s.lex.encode("yes")[0]!,no=s.lex.encode("no")[0]!;
  function prefersYes(q:string){
    const inputs=Int32Array.from([BOS,...s.lex.encode(q+" ")]),n=inputs.length;
    const {logits}=s.model.forward({inputs,targets:new Int32Array(n),targetMask:new Uint8Array(n),
      batchSize:1,sequenceLength:n},false);
    const offset=logits.length-s.model.vocabularySize;
    if(!logits.every(Number.isFinite))throw new Error("Invalid probe");
    return logits[offset+yes]!>logits[offset+no]!;
  }
  const before=prompts.map(prefersYes);
  const after=shifted(table,width,()=>prompts.map(prefersYes));
  const changed=after.filter((v,i)=>v!==before[i]).length;
  return {order,questions,chain,retention:{order:retention("order"),state:retention("state"),effect:retention("effect")},
    longest,reordered,changed};
}
