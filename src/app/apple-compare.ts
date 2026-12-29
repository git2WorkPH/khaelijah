import { lstatSync } from "node:fs";
import { library } from "../training/books.js";
import { loadApple } from "../training/apple-state.js";
import { setup } from "../training/prose-state.js";
import { complete,score } from "../evaluation/prose-score.js";
import { reading,endings } from "../evaluation/prose.js";
import { windows } from "../training/prose.js";
import { evaluateLoss } from "../training/trainer.js";

const [root,mode]=process.argv.slice(2);
if(!root||!/^data\/apple-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory()||
    process.argv.length>4||(mode!==undefined&&mode!=="local"))throw new Error("Expected local trial directory");
const data=library();
const prompts=[...reading,...endings].map(([p])=>p);
if(data.train.some(t=>prompts.some(p=>t.toLowerCase().includes(p.toLowerCase()))))throw new Error("Prompt overlap");
const s=loadApple(root,setup(data,192),"best");
const validation=evaluateLoss(s.model,s.validation);
if(!Number.isFinite(validation)||Math.abs(validation-s.best)>1e-7)throw new Error("Invalid validation replay");
const testLoss=evaluateLoss(s.model,windows(data.test,s.lex));
const own=score(p=>complete(s,p),data.train);
console.log(JSON.stringify({model:"jc",step:s.optimizer.step,validation,testLoss,...own}));

// Only these public fictional probes may leave this process, only over loopback.
if(mode==="local"){
  const model="qwen2.5:7b";
  const url="http://127.0.0.1:11593/api/";
  const tags=await fetch(url+"tags",{redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!tags.ok)throw new Error("Offline runtime unavailable");
  const found=(await tags.json() as {models:{name:string,digest:string}[]}).models.find(m=>m.name===model);
  if(found?.digest!=="845dbda0ea48ed749caafd9e6037047aa19acfcfd82e704d7ca97d631a0b697e")
    throw new Error("Expected pinned local model");
  const results=new Map<string,string>();
  for(const prompt of prompts){
    const response=await fetch(url+"generate",{method:"POST",redirect:"error",
      headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(90000),
      body:JSON.stringify({model,prompt,raw:true,stream:false,keep_alive:prompt===prompts.at(-1)?0:"1m",
        options:{temperature:0,seed:11,num_predict:32,num_ctx:512}})});
    if(!response.ok) throw new Error("Local inference failed");
    const body=await response.json() as {done:boolean,response:string};
    if(!body.done||typeof body.response!=="string") throw new Error("Incomplete response");
    const answer=body.response.match(/^[^.!?]*[.!?]?/)?.[0]??"";
    results.set(prompt,answer);
  }
  const baseline=score(p=>results.get(p)!,data.train);
  console.log(JSON.stringify({model,digest:found.digest,...baseline}));
}
