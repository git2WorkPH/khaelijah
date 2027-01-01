import {mkdtempSync,writeFileSync} from "node:fs";
import {identity,review,candidates} from "../training/quality.js";
import {checkpointHash} from "../training/checkpoint.js";
async function run(){
  const key=identity(),decisions=[];
  for(const [i,item] of candidates().entries()){
    const decision=await review(i);
    decisions.push(decision);
    console.log(item.id,decision);
  }
  const root=mkdtempSync("data/quality-");
  writeFileSync(root+"/review.json",JSON.stringify({key,decisions,digest:checkpointHash({key,decisions})}),{flag:"wx",mode:0o600});
  console.log(root);
}
run().catch(()=>{console.error("Review blocked. Verify installed compiler, license and pinned local Qwen.");process.exitCode=1;});
