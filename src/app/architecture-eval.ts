import {summarize,type RecordRow} from "../evaluation/architecture.js";
import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {build,trials} from "../training/architecture.js";
import {library} from "../training/books.js";
import {Lexicon} from "../training/prose.js";
import {evaluateLoss} from "../training/trainer.js";
import {loadApple} from "../training/apple-state.js";
import {digest,investigate} from "../evaluation/matched.js";

const [root,index]=process.argv.slice(2);
if(!root||!/^data\/architecture-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory()||
  process.argv.length>4||index!==undefined&&!trials.some((_,i)=>String(i)===index))throw new Error("Expected local trial directory and optional index");
await enableAccelerate();
const lex=new Lexicon(library().train);
const rows:RecordRow[]=[];
for(const [i,trial] of trials.entries()){
  if(index!==undefined&&String(i)!==index)continue;
  const dir=root+"/"+i;
  if(!lstatSync(dir).isDirectory())throw new Error("Invalid trial");
  const s=build(trial,lex);
  loadApple(dir,s,"latest");
  const loss=evaluateLoss(s.model,s.validation);
  if(s.optimizer.step!==2*s.training.length||!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Incomplete or mismatched trial");
  const {order,questions,chain,reordered,changed}=investigate(s);
  const row={trial,common:s.common,digest,loss,order,questions,chain,reordered,changed};
  rows.push(row);
  console.log(JSON.stringify(row));
}
if(index===undefined)console.log(JSON.stringify({summary:summarize(rows)}));
