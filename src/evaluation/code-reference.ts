import {budget,tasks as functions} from "./function-tasks.js";
import {tasks,formatTasks} from "./code-tasks.js";

export async function reference(index:number,send:typeof fetch=fetch,format=false){
  const prompt=(format?formatTasks:tasks)[index]?.prompt,last=index===tasks.length-1;
  return generate(prompt,last,64,send);
}
export async function functionReference(index:number,send:typeof fetch=fetch){
  return generate(functions[index]?.prompt,index===functions.length-1,budget,send);
}
async function generate(prompt:string|undefined,last:boolean,limit:number,send:typeof fetch){
  if(!prompt)throw new Error("Invalid task");
  const url="http://127.0.0.1:11593/api/",model="qwen2.5:7b";
  const tags=await send(url+"tags",{redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!tags.ok||!(await tags.json() as {models:{name:string,digest:string}[]}).models.some(m=>m.name===model&&m.digest==="845dbda0ea48ed749caafd9e6037047aa19acfcfd82e704d7ca97d631a0b697e"))throw new Error();
  const r=await send(url+"generate",{method:"POST",redirect:"error",signal:AbortSignal.timeout(90000),
    headers:{"Content-Type":"application/json"},body:JSON.stringify({model,prompt,stream:false,keep_alive:last?0:"1m",
    options:{temperature:0,seed:11,num_predict:limit,num_ctx:limit===64?512:1024}})});
  if(!r.ok)throw new Error();
  const body=await r.json() as {model:string;done:boolean;done_reason:string;response:string};
  if(body.model!==model||!body.done||typeof body.response!=="string")throw new Error();
  if(body.done_reason==="length")return null;
  if(body.done_reason!=="stop")throw new Error();
  return body.response;
}
