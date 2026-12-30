import { recall } from "../agent/project-memory.js";
const useMemory=process.argv[2]==="--memory";
import { indexRepository } from "../knowledge/repository.js";
import { SqliteKnowledgeStore } from "../knowledge/sqlite-store.js";
import { developmentPlan } from "../agent/development-plan.js";

async function run(){
  const [root,request,source,query,pin]=process.argv.slice(useMemory?3:2);
  if(!root||!request||![4,7].includes(process.argv.length-Number(useMemory)))throw new Error();
  const files=indexRepository(root);
  if(source===undefined)return developmentPlan(files,request);
  if(!source||!query||!pin)throw new Error();
  using store=new SqliteKnowledgeStore(process.env.JC_KNOWLEDGE_DB??"data/knowledge.sqlite",{readOnly:true});
  return await developmentPlan(files,request,{store,source,query,pin});
}
try{
  const plan=await run();
  if(useMemory&&plan.status==="plan"){
    const preferences=recall(process.argv[3]!);
    console.log(JSON.stringify({...plan,projectDecisions:preferences,steps:[...preferences.map(p=>({action:p.guidance,evidence:["project decision "+p.key]})),...plan.steps]},null,2));
  }else console.log(JSON.stringify(plan,null,2));
}catch{
  console.error("Plan unavailable. Check the cleared repository, quoted request and optional source, search and pin.");
  process.exitCode=1;
}
