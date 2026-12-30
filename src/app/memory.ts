import {change,decisions,recall} from "../agent/project-memory.js";
try{
  const [action,root,...args]=process.argv.slice(2);
  if(action==="options"&&root===undefined)console.log(JSON.stringify(decisions,null,2));
  else{
    if(!root||!action)throw new Error();
    if(action!=="list"||args.length)change(root,[action,...args]);
    console.log(JSON.stringify(recall(root),null,2));
  }
}catch{
  console.error("Memory unavailable. Check the project, decision options and expiry.");
  process.exitCode=1;
}
