import {benchmark,probes} from "../training/scale.js";

export function summarize(answers:string[]){
  if(answers.length!==probes.length)throw new Error("Incomplete benchmark");
  const byTask:Record<string,number>={};
  let hits=0;
  for(const [i,[kind,,a]] of probes.entries()){
    const prediction=answers[i]!.trim().replace(/[.!?]$/,"").toLowerCase();
    const point=Number(prediction===a);
    hits+=point;
    byTask[kind]=(byTask[kind]??0)+point;
  }
  return {benchmark,hits,total:answers.length,byTask};
}
export async function reference(send=fetch){
  const endpoint="http://127.0.0.1:11593/api/";
  const model="qwen2.5:7b",digest="845dbda0ea48ed749caafd9e6037047aa19acfcfd82e704d7ca97d631a0b697e";
  if(benchmark!=="f119e9594d1e227a7f9cdad0cd79bcc36e8e4b4193b9b0a07addcf3c0c1eebde")throw new Error("Unreviewed benchmark");
  const tags=await send(endpoint+"tags",{redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!tags.ok||!(await tags.json() as {models:{name:string,digest:string}[]}).models.some(m=>m.name===model&&m.digest===digest))
    throw new Error("Reference not available");
  const answers:string[]=[];
  for(const [,prompt] of probes){
    const response=await send(endpoint+"generate",{method:"POST",redirect:"error",signal:AbortSignal.timeout(90000),
      headers:{"Content-Type":"application/json"},body:JSON.stringify({model,prompt,stream:false,
        system:"Answer with exactly one English word. No explanation.",keep_alive:answers.length===probes.length-1?0:"1m",
        options:{temperature:0,seed:11,num_predict:32,num_ctx:512}})});
    if(!response.ok)throw new Error("Local generation failed");
    const body=await response.json() as {done:boolean;model:string;response:string;done_reason:string};
    if(!body.done||body.model!==model||body.done_reason!=="stop"||typeof body.response!=="string"||body.response.length>512)
      throw new Error("Incomplete reference answer");
    answers.push(body.response);
  }
  return {model,digest,...summarize(answers)};
}
