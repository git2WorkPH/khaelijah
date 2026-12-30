import { indexRepository } from "../knowledge/repository.js";
import { SqliteKnowledgeStore } from "../knowledge/sqlite-store.js";
import { developmentPlan } from "../agent/development-plan.js";

async function run(){
  const [root,request,source,query,pin]=process.argv.slice(2);
  if(!root||!request||![4,7].includes(process.argv.length))throw new Error();
  const files=indexRepository(root);
  if(source===undefined)return developmentPlan(files,request);
  if(!source||!query||!pin)throw new Error();
  using store=new SqliteKnowledgeStore(process.env.JC_KNOWLEDGE_DB??"data/knowledge.sqlite",{readOnly:true});
  return await developmentPlan(files,request,{store,source,query,pin});
}
try{
  console.log(JSON.stringify(await run(),null,2));
}catch{
  console.error("Plan unavailable. Check the cleared repository, quoted request and optional source, search and pin.");
  process.exitCode=1;
}
