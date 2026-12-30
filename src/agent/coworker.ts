import { createHash } from "node:crypto";
import ts from "typescript";
import { SqliteKnowledgeStore } from "../knowledge/sqlite-store.js";
import { SqliteRetriever,sqliteKnowledgeProfile } from "../knowledge/sqlite-retrieval.js";
import { GroundedPlanner } from "../rag/grounded-planner.js";
import { ReadOnlyPlanningAgent } from "./planning-agent.js";

const model="qwen2.5:7b";
const digest="845dbda0ea48ed749caafd9e6037047aa19acfcfd82e704d7ca97d631a0b697e";
const endpoint="http://127.0.0.1:11593/api/";
const sourceId="storage-example";
const notes=[
  "For local storage, use a SQLite database for a single application. Store notes with a unique id and nonempty text. Reject blank text before saving.",
  "For concurrent writes, keep SQLite transactions short. Queue writes through a single writer and bound the queue to 32 entries."
];
export const tasks={
  notes:"local storage",
  queue:"concurrent writes"
};

export function seed(store:SqliteKnowledgeStore) {
  const text=notes.join("\n");
  store.ingest({sourceId,canonicalUrl:"https://example.invalid/storage",title:"Storage exercise",
    publisher:"Project",license:"Original synthetic exercise",licenseUrl:"https://example.invalid/terms",
    fetchedAt:new Date().toISOString(),contentHash:createHash("sha256").update(text).digest("hex"),text,chunks:notes});
}

async function bounded(response:Response,limit:number):Promise<unknown>{
  if(!response.body)throw new Error("Empty response");
  const reader=response.body.getReader();
  const buffer=new Uint8Array(limit);
  let offset=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    if(offset+value.length>limit){await reader.cancel();throw new Error("Response too large");}
    buffer.set(value,offset);offset+=value.length;
  }
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(buffer.subarray(0,offset)));
}

export async function generate(prompt:string,send:typeof fetch,beforeSend?:()=>Promise<void>) {
  const tags=await send(endpoint+"tags",{redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!tags.ok||!(await bounded(tags,262144) as {models:{name:string,digest:string}[]}).models.some(m=>m.name===model&&m.digest===digest))
    throw new Error("Pinned local model unavailable");
  await beforeSend?.();
  const response=await send(endpoint+"generate",{method:"POST",redirect:"error",signal:AbortSignal.timeout(120000),
    headers:{"content-type":"application/json"},body:JSON.stringify({model,prompt,format:{type:"object",additionalProperties:false,required:["citation","plan","code"],
      properties:{citation:{type:"integer",enum:[1]},plan:{type:"string"},code:{type:"string"}}},stream:false,keep_alive:0,
      options:{temperature:0,seed:11,num_ctx:4096,num_predict:512}})});
  if(!response.ok) throw new Error("Generation failed");
  const data=await bounded(response,65536) as {response:string,done:boolean,model:string,done_reason:string};
  if(data.model!==model||!data.done||data.done_reason!=="stop"||typeof data.response!=="string"||data.response.length>5000)
    throw new Error("Incomplete generation");
  const draft=JSON.parse(data.response);
  if(draft?.citation!==1||typeof draft.plan!=="string"||!draft.plan.trim()||draft.plan.length>1200||
     typeof draft.code!=="string"||!draft.code.trim()||draft.code.length>3000)
    throw new Error("Invalid draft");
  return {plan:String(draft.plan),code:String(draft.code)};
}

export async function cowork(store:SqliteKnowledgeStore,key:keyof typeof tasks,send=fetch) {
  if(!Object.hasOwn(tasks,key))throw new Error("Unknown exercise");
  const profile={...sqliteKnowledgeProfile,allowedSourceIds:[sourceId]};
  let code="";
  const planner=new GroundedPlanner(profile,new SqliteRetriever(profile,store),{
    async generate({task,evidence}){
      const passage=evidence.passages[0]?.chunk;
      const note=notes[key==="notes"?0:1];
      if(!passage||passage.text!==note)throw new Error("Unreviewed evidence");
      const goal=key==="notes"?"validate note text":"check whether another write fits the queue using only current length and a fixed limit of 32";
      const result=await generate(`Plan ${task} using only evidence 1: ${note}
Return JSON with citation (number 1), plan (brief explanation), code (a pure TypeScript function to ${goal}, no imports or markdown).`,send);
      code=result.code;
      return {taskSummary:task,citations:[{passageId:passage.id,claim:passage.text}],
        recommendations:[result.plan],uncertainties:["Review the generated advice and code. Only the quotation is verified."]};
    }
  });
  const response=await new ReadOnlyPlanningAgent(planner).plan(tasks[key],"exercise",new Date().toISOString());
  if(response.status!=="grounded")return {status:response.status};
  checkSyntax(code);
  return {status:"draft",model,plan:response.plan,code};
}
export function checkSyntax(code:string){
  // Parse in memory only. Never load modules, emit files or evaluate generated code.
  const diagnostics=ts.transpileModule(code,{reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022}}).diagnostics??[];
  if(diagnostics.length)throw new Error("Draft has syntax errors");
}
