import {lstatSync,readFileSync} from "node:fs";
import {createInterface} from "node:readline";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {setup,assess,rank} from "../training/length.js";
import {loadApple} from "../training/apple-state.js";
import {generate} from "../evaluation/code-generate.js";
import {draft} from "../evaluation/local-draft.js";

async function main(){
  const file="data/jc-draft.txt";
  if(!lstatSync("data").isDirectory()||!lstatSync(file).isFile()||lstatSync(file).size>512)throw new Error();
  const args=readFileSync(file,"utf8").trim().split(/\s+/),root=args.pop();
  if(!root||!/^data\/length-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error();
  console.log("Loading local JC-Model and checking the selected checkpoint...");
  await enableAccelerate();
  const s=setup(args);
  loadApple(root,s,"best");
  const {counts,loss}=assess(s);
  if(Math.abs(rank(counts,loss)-s.best)>1e-7||Math.abs(loss-s.anchor)>1e-7)throw new Error();
  console.log("JC-Model "+args[7]+" step "+s.optimizer.step+". Enter a short synthetic TypeScript request or /quit.");
  const lines=createInterface({input:process.stdin,crlfDelay:Infinity});
  for await(const line of lines){
    if(line.trim()==="/quit")break;
    try{
      const result=draft(line,q=>generate(s,q,96));
      if(result.answer!==null)console.log(result.answer);
      console.log(result.status);
    }catch{console.error("Unable to draft. Use a shorter printable ASCII request.");}
  }
}
main().catch(()=>{console.error("Cannot load verified JC-Model. Check the Phase 28 local roots and Node runtime.");process.exitCode=1;});
