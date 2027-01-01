import {lstatSync,readFileSync} from "node:fs";
import {createInterface} from "node:readline";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {setup,assess,rank} from "../training/length.js";
import {loadApple} from "../training/apple-state.js";
import {generate} from "../evaluation/code-generate.js";
import {readEvidence,session} from "../agent/jc-session.js";
import * as grounded from "../training/ground-run.js";
import * as consistency from "../training/consistency.js";

async function main(){
  const file="data/jc-draft.txt";
  if(!lstatSync("data").isDirectory()||!lstatSync(file).isFile()||lstatSync(file).size>512)throw new Error();
  const args=readFileSync(file,"utf8").trim().split(/\s+/),root=args.pop();
  const newer=root?.startsWith("data/grounded-")?grounded:root?.startsWith("data/consistent-")?consistency:null;
  if(!root||!/^data\/(length|consistent|grounded)-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error();
  console.log("Loading local JC-Model and checking the selected checkpoint...");
  await enableAccelerate();
  const s=newer?newer.setup(args):setup(args);
  loadApple(root,s,"best");
  const {counts,loss}=newer?newer.assess(s):assess(s);
  if(Math.abs((newer?newer.rank:rank)(counts,loss)-s.best)>1e-7||Math.abs(loss-s.anchor)>1e-7)throw new Error();
  console.log("JC-Model "+args[7]+" step "+s.optimizer.step+". Enter a short synthetic TypeScript request, /help or /quit.");
  const turn=session(q=>{
    if(s.lex.encode(q).length+1>=s.model.config.context)throw new Error();
    return generate(s,q,96);
  },(id,query)=>readEvidence(process.env.JC_KNOWLEDGE_DB??"data/knowledge.sqlite",id,query));
  const lines=createInterface({input:process.stdin,crlfDelay:Infinity});
  for await(const line of lines){
    if(line.trim()==="/quit")break;
    try{
      for(const message of await turn(line))console.log(message);
    }catch{console.error("Unable to draft. Use a shorter printable ASCII request.");}
  }
}
main().catch(()=>{console.error("Cannot load verified JC-Model. Check the local roots and Node runtime.");process.exitCode=1;});
