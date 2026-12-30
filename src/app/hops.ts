import {mkdtempSync,writeFileSync,lstatSync,readFileSync} from "node:fs";
import {setup} from "../training/prose-state.js";
import {library} from "../training/books.js";
import {loadApple} from "../training/apple-state.js";
import {adapt} from "../training/reading.js";
import { distribution,learn} from "../training/pointer.js";
import {enableAccelerate} from "../model/trainable/accelerate.js";

const start=performance.now();
const [parent,trial,replay]=process.argv.slice(2);
if(!parent||!trial||!/^data\/apple-[a-zA-Z0-9]{6}$/.test(parent)||!/^data\/reading-[a-zA-Z0-9]{6}$/.test(trial)||
  ![parent,trial].every(p=>lstatSync(p).isDirectory()))throw new Error("Invalid checkpoint");
await enableAccelerate();
const s=loadApple(parent,setup(library(),192),"best");
const checksum=(p:string)=>readFileSync(p+"/best.bin").subarray(0,32).toString("hex");
adapt(s,checksum(parent),false,true);
loadApple(trial,s,"best");
function guard(){
  if(performance.now()-start>7180000||process.memoryUsage().rss>1024**3)throw new Error("Resource limit");
}
import {hopRows,trainHops,validHops,testHops} from "../training/hops.js";
function prepare(samples:typeof trainHops){
  return samples.map(({q,a})=>{guard();return {rows:hopRows(s,q),a};});
}
const training=prepare(replay?[]:trainHops),validation=prepare(replay?[]:validHops);
function fit(mask:number){
  const w=Array(325).fill(0) as number[];
  let best=Infinity,weights=w.slice(),epoch=0,stale=0;
  while(epoch<100&&stale<5){
    guard();epoch++;
    for(const {rows,a} of training){
      learn(rows,a,w);
      if(mask===1)w[323]=0;
      if(mask===2)for(let i=37;i<322;i+=46)w.fill(0,i,i+8);
    }
    const loss=validation.reduce((v,{rows,a})=>v-Math.log(distribution(rows,w)[rows.findIndex(r=>r.text===a)]!),0)/validation.length;
    if(loss<best*.99){weights=w.slice();best=loss;stale=0;}else stale++;
    if(loss<0.01)break;
  }
  return {weights,best,epoch};
}
const root=replay??mkdtempSync("data/hops-");
if(!/^data\/hops-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid trial");
const file=root+"/weights.json";
if(!replay)writeFileSync(file,JSON.stringify({version:3,parent:checksum(trial),runs:[fit(0),fit(1),fit(2)]}),{mode:0o600,flag:"wx"});
if(!lstatSync(file).isFile()||lstatSync(file).size>64000)throw new Error("Invalid file");
const saved=JSON.parse(readFileSync(file,"utf8"));
if(saved.version!==3||saved.parent!==checksum(trial)||saved.runs.length!==3)throw new Error("Mismatch");
const test=prepare(testHops);
const conflicts=prepare(testHops.filter(r=>r.a).map(({q,a})=>({q:q.replace(a==="red"?"coin is pink":"card is red",(a==="red"?"card":"coin")+" is tan"),a:""})));
const unfamiliar=prepare(testHops.map(({q,a})=>({q:q.replaceAll(" holds "," has a "),a})));
const results=saved.runs.map(({weights,epoch}:ReturnType<typeof fit>)=>{
  if(weights.length!==325||!weights.every(Number.isFinite))throw new Error("Invalid weights");
  let conflictStops=0;
  for(const {rows} of conflicts){
    const p=distribution(rows,weights);
    if(!rows[p.indexOf(Math.max(...p))]!.text)conflictStops++;
  }
  let answered=0,abstained=0,paraphrase=0;
  for(const {rows,a} of unfamiliar){
    const p=distribution(rows,weights);
    if(a&&rows[p.indexOf(Math.max(...p))]!.text===a)paraphrase++;
  }
  for(const {rows,a} of test){
    const p=distribution(rows,weights);
    if(rows[p.indexOf(Math.max(...p))]!.text===a){if(a)answered++;else abstained++;}
  }
  return {epoch,answered,abstained,paraphrase,conflictStops};
});
console.log(JSON.stringify({root,results,seconds:(performance.now()-start)/1000,peakMiB:process.resourceUsage().maxRSS/1024}));
