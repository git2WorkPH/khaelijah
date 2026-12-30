import {createHash} from "node:crypto";
import {lstatSync,readFileSync} from "node:fs";
import {prepare,tasks,exercises,type Task} from "../training/broad.js";
import {loadApple} from "../training/apple-state.js";
import {complete} from "../evaluation/prose-score.js";
import {evaluateLoss} from "../training/trainer.js";
import {Routes,route,assess,gate,normalize,type Candidate} from "../evaluation/routing.js";
import {enableAccelerate} from "../model/trainable/accelerate.js";

const prompts=exercises(["leaves fell","a bird sang","thunder rolled"],["vault","safe"],["towel","sponge"]);
function hash(run:string){
  if(!/^data\/broad-[a-zA-Z0-9]{6}$/.test(run)||!lstatSync(run).isDirectory())throw new Error();
  const file=run+"/best.bin",stat=lstatSync(file);
  if(!stat.isFile()||stat.size>40000000)throw new Error();
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}
function predictor(c:Candidate){
  if(hash(c.run)!==c.hash)throw new Error();
  const s=loadApple(c.run,prepare(c.parent,c.prior),"best");
  if(hash(c.run)!==c.hash)throw new Error();
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error();
  return {loss,step:s.optimizer.step,predict:(q:string)=>complete(s,q)};
}
async function reference(prompt:string,last=true){
  const url="http://127.0.0.1:11593/api/",model="qwen2.5:7b";
  const tags=await fetch(url+"tags",{redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!tags.ok||!(await tags.json() as {models:{name:string,digest:string}[]}).models.some(m=>m.name===model&&m.digest==="845dbda0ea48ed749caafd9e6037047aa19acfcfd82e704d7ca97d631a0b697e"))throw new Error();
  const r=await fetch(url+"generate",{method:"POST",redirect:"error",signal:AbortSignal.timeout(90000),
    headers:{"Content-Type":"application/json"},body:JSON.stringify({model,prompt,stream:false,keep_alive:last?0:"1m",
    system:"Answer with exactly one English word. No explanation.",options:{temperature:0,seed:11,num_predict:32,num_ctx:512}})});
  if(!r.ok)throw new Error();
  const body=await r.json() as {model:string;done:boolean;done_reason:string;response:string};
  if(body.model!==model||!body.done||body.done_reason!=="stop"||typeof body.response!=="string")throw new Error();
  return normalize(body.response);
}
async function run(){
  const [action,name,...args]=process.argv.slice(2);
  if(!tasks.includes(name as Task))throw new Error();
  const task=name as Task;
  if(action==="reference"&&!args.length){
    let hits=0;
    for(const [i,[,q,a]] of gate(task).entries())hits+=Number(await reference(q,i===23)===a);
    return {task,hits,total:24};
  }
  if(action==="list"&&!args.length)return prompts.filter(([t])=>t===task).map(([,prompt],id)=>({id,prompt}));
  using routes=new Routes("data/routes.sqlite");
  if(action==="status"&&!args.length)return {task,active:routes.active(task)??null};
  if(action==="rollback"&&!args.length){routes.rollback(task);return {task,active:routes.active(task)??null};}
  if(action==="ask"&&args.length===1&&/^\d+$/.test(args[0]!)){
    const row=prompts.filter(([t])=>t===task)[Number(args[0])];
    if(!row)throw new Error();
    const prompt=row[1];
    return {task,prompt,...await route(task,()=>routes.active(task),c=>predictor(c).predict(prompt),()=>reference(prompt))};
  }
  const [parent,prior,run,approval]=args;
  if(!parent||!prior||!run||!(action==="evaluate"&&args.length===3||action==="promote"&&args.length===4))throw new Error();
  await enableAccelerate();
  const c={parent,prior,run,hash:hash(run)};
  const {predict,loss,step}=predictor(c);
  if(action==="promote"){routes.promote(task,c,approval!,predict);return {task,active:routes.active(task)};}
  return {loss,step,...assess(task,c,predict)};
}
try{
  const result=await run();
  console.log(JSON.stringify(result));
  if("model" in result&&result.model==="none")process.exitCode=2;
}catch{console.error("Route unavailable. Check task, checkpoint, approval and local runtime.");process.exitCode=1;}
