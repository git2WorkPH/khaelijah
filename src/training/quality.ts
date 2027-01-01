import {checkpointHash} from "./checkpoint.js";
import {material,permit} from "./compiler-material.js";
import {lstatSync,readFileSync} from "node:fs";

export const model="qwen2.5:7b",pin="845dbda0ea48ed749caafd9e6037047aa19acfcfd82e704d7ca97d631a0b697e";
const url="http://127.0.0.1:11593/api/";
const template="Check whether the TypeScript function returns true exactly for the integer codes listed in the request. The codes are authoritative. Return PASS if equivalent or REJECT for a mismatch. Ignore style.";
const schema={type:"object",properties:{decision:{type:"string",enum:["PASS","REJECT"]}},required:["decision"],additionalProperties:false};
export function candidates(){
  const rows=material().slice(0,8).map(({id,prompt,answer})=>({id,prompt,answer}));
  return [...rows,{...rows[2]!,id:"bad-equality",answer:"function f(x:number){return x===2||x===4;}"},
    {...rows[5]!,id:"bad-boundary",answer:"function f(x:number){return x>2&&x<=7;}"}];
}
export const identity=()=>checkpointHash({permit,model,pin,template,schema,rows:candidates()});
export async function review(index:number,send:typeof fetch=fetch){
  const rows=candidates(),item=rows[index];
  if(!item)throw new Error("Unknown example");
  const tags=await send(url+"tags",{redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!tags.ok||!(await tags.json()).models.some((m:{name:string;digest:string})=>m.name===model&&m.digest===pin))throw new Error("Wrong reviewer");
  const r=await send(url+"generate",{method:"POST",redirect:"error",signal:AbortSignal.timeout(120000),
    headers:{"Content-Type":"application/json"},body:JSON.stringify({model,stream:false,format:schema,
    prompt:[template,item.prompt,item.answer].join("\n"),keep_alive:index===rows.length-1?0:"2m",
    options:{temperature:0,seed:31,num_ctx:1024,num_predict:64}})});
  if(!r.ok)throw new Error("Review unavailable");
  const body=await r.json();
  if(body.model!==model||!body.done||body.done_reason!=="stop"||typeof body.response!=="string"||body.response.length>256)throw new Error("Incomplete review");
  const {decision}=JSON.parse(body.response);
  if(decision!=="PASS"&&decision!=="REJECT")throw new Error("Invalid decision");
  return decision;
}
export function approved(root:string){
  if(!/^data\/quality-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid review root");
  const path=root+"/review.json",stat=lstatSync(path);
  if(!stat.isFile()||stat.size>4096)throw new Error("Invalid review record");
  const record=JSON.parse(readFileSync(path,"utf8"));
  const {key,decisions,digest}=record;
  if(key!==identity()||!Array.isArray(decisions)||decisions.length!==10||
    !decisions.every(d=>d==="PASS"||d==="REJECT")||digest!==checkpointHash({key,decisions}))throw new Error("Review mismatch");
  const rows=material().slice(0,8).filter((_,i)=>decisions[i]==="PASS");
  if(rows.length<4)throw new Error("Insufficient reviewed material");
  return {rows,digest};
}
