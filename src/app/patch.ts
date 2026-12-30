import {patch} from "../agent/patch.js";

try{
  const [action,root,file,recipe,approval]=process.argv.slice(2);
  const apply=action==="apply"||action==="restore";
  if(!root||!file||(recipe!=="queue"&&recipe!=="trim")||
    (!apply&&action!=="preview"&&action!=="preview-restore")||process.argv.length!==(apply?7:6))throw new Error();
  const result=patch(root,file,recipe,approval,action==="restore"||action==="preview-restore");
  console.log(JSON.stringify(result,null,2));
}catch{
  console.error("Patch could not be confirmed. Inspect the target and preview again before retrying.");
  process.exitCode=1;
}
