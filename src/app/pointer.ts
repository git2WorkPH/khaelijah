import {contrasts} from "../training/relations.js";
import {mkdtempSync,writeFileSync,lstatSync,readFileSync} from "node:fs";
import {setup} from "../training/prose-state.js";
import {library} from "../training/books.js";
import {loadApple} from "../training/apple-state.js";
import {adapt,curriculum,novel,varied} from "../training/reading.js";
import {spans,distribution,learn} from "../training/pointer.js";
import {enableAccelerate} from "../model/trainable/accelerate.js";

const start=performance.now();
const prefixes=["","Then ","Just now ","In this picture ","In the next picture "];
const [parent,trial,mode,replay]=process.argv.slice(2);
const cross=mode==="cross";
const relative=mode==="relative"||cross;
const aligned=mode==="aligned"||relative;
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
function prepare(rows:ReadonlyArray<readonly [string,string]>){
  return rows.map(([q,a])=>{guard();return {rows:spans(s,q, aligned||mode==="scaled"?0.1:1,aligned,relative,cross),a};});
}
const base=varied.train.filter((_,i)=>Math.floor(i/30)%4===0);
if(!aligned&&mode&&mode!=="base"&&mode!=="mixed"&&mode!=="scaled")throw new Error("Invalid mode");
const extra=base.filter(([q])=>q.includes(". What is ")).flatMap(([q,a])=>[[q.replace(". What",". The bowl is pink. What"),a],["The bowl is pink. "+q,a]] as const);
const training=prepare(replay?[]:aligned?[...base,...extra,...base.map(([q,a],i)=>[prefixes[1+i%4]!+q.toLowerCase(),a] as const)]:mode&&mode!=="base"?base.flatMap(([q,a],i)=>[[q,a],[prefixes[1+i%4]!+q.toLowerCase(),a]] as const):base);
const validation=prepare(replay?[]:curriculum.validation);
function fit(training:ReturnType<typeof prepare>,validation:ReturnType<typeof prepare>){
const w=training[0]!.rows[0]!.x.map(()=>0);
let best=Infinity,weights=w.slice(),stale=0,epoch=0;
while(stale<5&&epoch<100){
  guard();epoch++;
  for(const {rows,a} of training)learn(rows,a,w);
  const loss=validation.reduce((v,{rows,a})=>v-Math.log(distribution(rows,w)[rows.findIndex(r=>r.text===a)]!),0)/validation.length;
  if(loss<best*.99){weights=w.slice();best=loss;stale=0;}else stale++;
  if(loss<0.01)break;
}
return {weights,best,epoch};
}
type Samples=ReturnType<typeof prepare>;
function mask(samples:Samples,removeCross=false){
  return samples.map(({rows,a})=>({a,rows:rows.map(r=>({...r,x:r.x.map((v,i)=>removeCross?i%46===45?0:v:i%(aligned?46:45)>=37&&i%(aligned?46:45)<45?0:v)}))}));
}
function checkpoint(){
  if(replay){
    if(!/^data\/pointer-[a-zA-Z0-9]{6}$/.test(replay)||!lstatSync(replay).isDirectory())throw new Error("Invalid replay");
    const file=replay+"/pointer.json";
    if(!lstatSync(file).isFile()||lstatSync(file).size>50000)throw new Error("Invalid file");
    const saved=JSON.parse(readFileSync(file,"utf8"));
    if(saved.version!==2||saved.mode!==mode||saved.checkpoint!==checksum(trial!)||
      ![saved.weights,saved.ablated,...(cross?[saved.withoutCross]:[])].every(w=>Array.isArray(w)&&w.length===(aligned?322:315)&&w.every(Number.isFinite)))throw new Error("Invalid pointer");
    return {...saved,root:replay};
  }
  const trained=fit(training,validation);
  const withoutCross=cross?fit(mask(training,true),mask(validation,true)).weights:undefined;
  const saved={withoutCross,version:2,mode:mode??"base",checkpoint:checksum(trial!),...trained,ablated:fit(mask(training),mask(validation)).weights};
  const root=mkdtempSync("data/pointer-");
  writeFileSync(root+"/pointer.json",JSON.stringify(saved),{mode:0o600});
  return {...saved,root};
}
const {weights,ablated,withoutCross,best,epoch,root}=checkpoint();
function evaluate(samples:typeof training){
  let noCross=0,hits=0,raw=0,noAttention=0;
  for(const {rows,a} of samples){
    const p=distribution(rows,weights);
    if(cross){
      const ab=distribution(rows,withoutCross);
      noCross+=Number(rows[ab.indexOf(Math.max(...ab))]!.text===a);
    }
    const blind=distribution(rows,ablated);
    noAttention+=Number(rows[blind.indexOf(Math.max(...blind))]!.text===a);
    hits+=Number(rows[p.indexOf(Math.max(...p))]!.text===a);
    const mass=rows.map(r=>r.x.slice(37,45).reduce((v,x)=>v+x,0));
    raw+=Number(rows[mass.indexOf(Math.max(...mass))]!.text===a);
  }
  return {hits,raw,noAttention,noCross:cross?noCross:undefined,total:samples.length};
}
const shifted=novel.map(([q,a])=>["Today "+q.toLowerCase(),a] as const);
const longer=novel.map(([q,a])=>["At first glance "+q.toLowerCase(),a] as const);
const unseen=novel.map(([q,a])=>["Some time ago in town "+q.toLowerCase(),a] as const);
const distractors=novel.map(([q,a])=>["The box is gray. "+q,a] as const);
const reversed=novel.map(([q,a])=>[q.replace(". What",". The box is gray. What"),a] as const);
console.log(JSON.stringify({root,epoch,best,contrasts:evaluate(prepare(contrasts)),original:evaluate(prepare(curriculum.test)),novel:evaluate(prepare(novel)),
  reversed:evaluate(prepare(reversed)),distractors:evaluate(prepare(distractors)),unseen:evaluate(prepare(unseen)),longer:evaluate(prepare(longer)),shifted:evaluate(prepare(shifted)),seconds:(performance.now()-start)/1000,peak:process.resourceUsage().maxRSS/1024}));
