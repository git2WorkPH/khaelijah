import { SqliteKnowledgeStore } from "../knowledge/sqlite-store.js";
import { seed,cowork,tasks } from "../agent/coworker.js";
import { reviewed } from "../agent/reviewed.js";

async function run(){
  const [key="notes",...args]=process.argv.slice(2);
  if(key==="preview"||key==="draft"){
    if(args.length!==(key==="preview"?2:5))throw new Error();
    using store=new SqliteKnowledgeStore(process.env.JC_KNOWLEDGE_DB??"data/knowledge.sqlite",{readOnly:true});
    return await reviewed(store,args,fetch,process.env.JC_RANKER==="go");
  }
  if(args.length||!Object.hasOwn(tasks,key))throw new Error();
  using store=new SqliteKnowledgeStore(":memory:");
  seed(store);
  return await cowork(store,key as keyof typeof tasks);
}
try{
  const result=await run();
  console.log(JSON.stringify(result,null,2));
  if(result.status!=="draft"&&result.status!=="preview")process.exitCode=1;
}catch{
  console.error("Unavailable. Check request, source approval, passage pin and offline model.");
  process.exitCode=1;
}
