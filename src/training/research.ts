import { batches, digest, validateDataset, type Dataset } from "./dataset.js";
import { CausalDecoder } from "../model/trainable/decoder.js";
import { generate } from "../model/trainable/generation.js";
import { BOS, EOS, PAD, BYTE_VOCABULARY_SIZE, ByteTokenizer } from "../model/trainable/tokenizer.js";

// Research-only ordering. Never rewrite an existing snapshot or resume cursor.
export function familyPlan(dataset:Dataset, families:ReadonlyMap<string,string>, context:number) {
  const assigned=new Map<string,string>();
  const streams=new Map<string,ReturnType<typeof batches>>();
  for (const doc of validateDataset(dataset).documents.sort((a,b)=>a.id<b.id?-1:1)) {
    const family=families.get(doc.id);
    if (!family || !/^[a-z0-9-]+$/.test(family)) throw new Error("Missing family");
    if (assigned.has(family) && assigned.get(family)!==doc.split) throw new Error("Family crosses partitions");
    assigned.set(family,doc.split);
    if (doc.split!=="train") continue;
    const stream=streams.get(family) ?? [];
    stream.push(...batches({version:dataset.version,documents:[doc]},"train",context,1));
    streams.set(family,stream);
  }
  const order=[];
  for (let i=0; ; i++) {
    const before=order.length;
    for (const family of [...streams.keys()].sort()) {
      const batch=streams.get(family)![i];
      if (batch) order.push({family,batch});
    }
    if (before===order.length) break;
  }
  return order;
}

export function profile() {
  const families=new Map<string,string>();
  const documents=Array.from({length:12},(_,i)=>{
    const family="group-"+(i%6),id="example-"+i,text=family+" example "+i;
    families.set(id,family);
    const split=i%6===5?"test" as const:i%6===4?"validation" as const:"train" as const;
    return {id,source:"fixture",license:"project",split,text,sha256:digest(text)};
  });
  const plan=familyPlan({version:"synthetic-v1",documents},families,8);
  const config={context:8,width:4,heads:1,blocks:1,feedForward:8,seed:11};
  const model=new CausalDecoder(config),prompt="synthetic";
  const start=performance.now();
  const generated=generate(model,prompt,{maxNewTokens:8});
  const generationMs=performance.now()-start;
  // Independent greedy reference uses a linear maximum instead of sorting.
  const reference=new CausalDecoder(config),tokens=[BOS,...new ByteTokenizer().encode(prompt)];
  const expected:number[]=[];
  let forwardMs=0;
  for (let step=0;step<8;step++) {
    const inputs=Int32Array.from(tokens.slice(-config.context)), n=inputs.length;
    const begin=performance.now();
    const {logits}=reference.forward({inputs,targets:new Int32Array(n),targetMask:new Uint8Array(n),
      batchSize:1,sequenceLength:n},false);
    forwardMs+=performance.now()-begin;
    const last=logits.slice(-BYTE_VOCABULARY_SIZE);
    let best=0;
    for (let j=1;j<last.length;j++) if (j!==BOS && j!==PAD && last[j]!>last[best]!) best=j;
    if (best===EOS) break;
    expected.push(best);
    tokens.push(best);
  }
  if (!expected.length || JSON.stringify(expected)!==JSON.stringify(generated.tokens)) throw new Error("Token mismatch");
  const counts=new Map<string,number>();
  for (const {family} of plan) counts.set(family,(counts.get(family)??0)+1);
  return {batches:plan.length,exposure:Object.fromEntries(counts),firstFour:plan.slice(0,4).map(x=>x.family),
    orderHash:digest(JSON.stringify(plan)),tokens:expected.length,tokenParity:true,generationMs,forwardMs};
}
