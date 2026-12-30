import { fresh } from "../training/polarity.js";
import { shifted } from "../training/polarity.js";
import { mkdtempSync, writeFileSync, lstatSync, readFileSync } from "node:fs";
import { setup } from "../training/prose-state.js";
import { library } from "../training/books.js";
import { loadApple } from "../training/apple-state.js";
import { adapt } from "../training/reading.js";
import { distribution, learn } from "../training/pointer.js";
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
import {training,validation,polarityRows} from "../training/polarity.js";
import {probability,trainRelations,inflections,unseenRoots} from "../training/semantic.js";
const root=replay??mkdtempSync("data/semantic-");
if(!/^data\/semantic-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid trial");
const file=root+"/weights.json";
function prepare(data:typeof training,relations?:Record<string,number>){
  return data.map(({q,a})=>{
    guard();
    return {rows:polarityRows(s,q,relations?word=>probability(word,relations)>=0.5:undefined),a};
  });
}
if(!replay){
  const relations=trainRelations();
  const train=prepare(training,relations),valid=prepare(validation,relations);
  const w=Array<number>(331).fill(0);
  let weights=w.slice(),best=Infinity,epoch=0,stale=0;
  while(epoch<100&&stale<5){
    guard();epoch++;
    for(const {rows,a} of train)learn(rows,a,w);
    const loss=valid.reduce((sum,{rows,a})=>sum-Math.log(distribution(rows,w)[rows.findIndex(r=>r.text===a)]!),0)/valid.length;
    if(loss<best*.99){weights=w.slice();best=loss;stale=0;}else stale++;
  }
  writeFileSync(file,JSON.stringify({version:1,parent:checksum(trial),epoch,weights,relations}),{flag:"wx",mode:0o600});
}
if(!lstatSync(file).isFile()||lstatSync(file).size>64000)throw new Error("Invalid file");
const saved=JSON.parse(readFileSync(file,"utf8"));
if(saved.version!==1||saved.parent!==checksum(trial)||saved.weights.length!==331||
  !saved.weights.every(Number.isFinite)||!Object.values(saved.relations).every(Number.isFinite))throw new Error("Mismatch");
function score(data:typeof training,learned:boolean){
  let answers=0,abstentions=0;
  for(const {rows,a} of prepare(data,learned?saved.relations:undefined)){
    const p=distribution(rows,saved.weights);
    if(rows[p.indexOf(Math.max(...p))]!.text===a){if(a)answers++;else abstentions++;}
  }
  return {answers,abstentions,total:data.length};
}
for(const [name,data] of Object.entries({fresh,shifted,inflections,unseenRoots})){
  console.log(JSON.stringify({name,learned:score(data,true),fixed:score(data,false)}));
}
console.log(JSON.stringify({root,epoch:saved.epoch,seconds:(performance.now()-start)/1000,peakMiB:process.resourceUsage().maxRSS/1024}));
import {blindPairs} from "../training/semantic.js";
const correct=[0,1].map(i=>blindPairs.filter(pair=>(probability(pair[i]!,saved.relations)>=0.5)===(i===0)).length);
console.log(JSON.stringify({blindPositive:correct[0],blindNegative:correct[1],perClass:blindPairs.length}));
