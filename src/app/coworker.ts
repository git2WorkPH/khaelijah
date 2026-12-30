import { SqliteKnowledgeStore } from "../knowledge/sqlite-store.js";
import { seed,cowork,tasks } from "../agent/coworker.js";

try {
  const key=process.argv[2]??"notes";
  if(process.argv.length>3||!Object.hasOwn(tasks,key))throw new Error();
  using store=new SqliteKnowledgeStore(":memory:");
  seed(store);
  const result=await cowork(store,key as keyof typeof tasks);
  console.log(JSON.stringify(result,null,2));
  if(result.status!=="draft")process.exitCode=1;
}catch{
  console.error("No draft. Check the exercise, pinned offline runtime and model response.");
  process.exitCode=1;
}
