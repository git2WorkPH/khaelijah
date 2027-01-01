import {mkdtempSync,writeFileSync} from "node:fs";
import {panelKey,review,panel,split} from "../training/quality.js";
import {score} from "../evaluation/function-grade.js";
import {checkpointHash} from "../training/checkpoint.js";

async function run(){
  const second=process.argv[2]==="second";
  const key=panelKey(second),decisions=[];
  const n=split().pool.length;
  for(const [i,item] of panel().entries()){
    const status=score(item.task,item.answer).status;
    if(status!==(i<n?"pass":"wrong"))throw new Error("Unexpected behavior");
    const decision=await review(i,fetch,second?"second":"panel");
    decisions.push(decision);
    console.log(item.id,status,decision);
  }
  const root=mkdtempSync(second?"data/challenger-":"data/panel-");
  writeFileSync(root+"/review.json",JSON.stringify({key,decisions,digest:checkpointHash({key,decisions})}),{flag:"wx",mode:0o600});
  console.log(root,decisions.slice(0,n).filter(d=>d==="PASS").length,decisions.slice(n).filter(d=>d==="REJECT").length);
}
run().catch(()=>{console.error("Panel blocked");process.exitCode=1;});
