import { mkdtempSync, writeFileSync, lstatSync, readFileSync } from "node:fs";
import { setup } from "../training/prose-state.js";
import { library } from "../training/books.js";
import { loadApple } from "../training/apple-state.js";
import { adapt } from "../training/reading.js";
import { enableAccelerate } from "../model/trainable/accelerate.js";

const start = performance.now();
const [parent, trial, replay] = process.argv.slice(2);
if (
  !parent ||
  !trial ||
  !/^data\/apple-[a-zA-Z0-9]{6}$/.test(parent) ||
  !/^data\/reading-[a-zA-Z0-9]{6}$/.test(trial) ||
  ![parent, trial].every((p) => lstatSync(p).isDirectory())
)
  throw new Error("Invalid checkpoint");
await enableAccelerate();
const s = loadApple(parent, setup(library(), 192), "best");
const checksum = (p: string) =>
  readFileSync(p + "/best.bin")
    .subarray(0, 32)
    .toString("hex");
adapt(s, checksum(parent), false, true);
loadApple(trial, s, "best");
function guard() {
  if (
    performance.now() - start > 7180000 ||
    process.memoryUsage().rss > 1024 ** 3
  )
    throw new Error("Resource limit");
}
import {train,valid,familiar,novel} from "../training/contextual.js";
import {BOS} from "../model/trainable/tokenizer.js";

function prepare(data:typeof train){
  return data.map(({text,verb,physical})=>{
    guard();
    const ids=Int32Array.from([BOS,...s.lex.encode(text)]),n=ids.length;
    let states:Float64Array|undefined;
    s.model.forward({inputs:ids,targets:new Int32Array(n),targetMask:new Uint8Array(n),batchSize:1,sequenceLength:n},
      false,undefined,values=>states=values);
    if(!states)throw new Error("Missing activations");
    const width=s.model.config.width;
    const at=(i:number)=>Array.from(states!.slice(i*width,(i+1)*width));
    return {physical,object:at(n-2),context:at(n-1),verb:at(s.lex.encode(text.slice(0,text.indexOf(verb)+verb.length)).length)};
  });
}
type Mode="context"|"verb"|"object";
function probability(x:number[],w:number[]){
  return 1/(1+Math.exp(-x.reduce((v,f,i)=>v+f*w[i]!,0)));
}
const training=prepare(replay?[]:train),validation=prepare(replay?[]:valid);
function fit(mode:Mode){
  const w=Array<number>(s.model.config.width).fill(0);
  let best=Infinity,weights=w.slice(),epoch=0,stale=0;
  while(epoch<100&&stale<10){
    guard();epoch++;
    for(const row of training){
      const delta=0.002*(Number(row.physical)-probability(row[mode],w));
      row[mode].forEach((v,i)=>w[i]=w[i]!+delta*v);
    }
    const loss=validation.reduce((sum,row)=>{
      const p=probability(row[mode],w);
      return sum-Math.log(Math.max(1e-12,row.physical?p:1-p));
    },0)/validation.length;
    if(loss<best*0.999){best=loss;weights=w.slice();stale=0;}else stale++;
  }
  return {mode,weights,epoch};
}
const root=replay??mkdtempSync("data/context-");
if(!/^data\/context-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid trial");
const file=root+"/weights.json";
if(!replay)writeFileSync(file,JSON.stringify({version:2,parent:checksum(trial),runs:[fit("context"),fit("verb"),fit("object")]}),{flag:"wx",mode:0o600});
if(!lstatSync(file).isFile()||lstatSync(file).size>64000)throw new Error("Invalid file");
const saved=JSON.parse(readFileSync(file,"utf8"));
if(saved.version!==2||saved.parent!==checksum(trial)||saved.runs.length!==3)throw new Error("Mismatch");
const known=prepare(familiar),unknown=prepare(novel);
const results=saved.runs.map(({mode,weights,epoch}:ReturnType<typeof fit>,i:number)=>{
  if(mode!==["context","verb","object"][i]||weights.length!==192||!weights.every(Number.isFinite))throw new Error("Invalid run");
  function score(rows:typeof training){
    const correct=rows.map(row=>(probability(row[mode],weights)>=0.5)===row.physical);
    return {hits:correct.filter(Boolean).length,pairs:correct.filter((ok,j)=>j%2===0&&ok&&correct[j+1]).length,total:rows.length};
  }
  return {mode,epoch,known:score(known),unknown:score(unknown)};
});
console.log(JSON.stringify({root,results,seconds:(performance.now()-start)/1000,peakMiB:process.resourceUsage().maxRSS/1024}));
