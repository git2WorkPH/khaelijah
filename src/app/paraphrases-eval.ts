import {build as baseline} from "../training/composition.js";
import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {build,trials,order,common} from "../training/paraphrases.js";
import {evaluateLoss} from "../training/trainer.js";
import {loadApple} from "../training/apple-state.js";
import {complete} from "../evaluation/prose-score.js";
import {measure,summarize} from "../evaluation/paraphrases.js";

const [root,index]=process.argv.slice(2);
if(!root||!/^data\/(composition|paraphrases)-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory()||
  process.argv.length>4||index!==undefined&&!trials.some((_,i)=>String(i)===index))throw new Error("Expected local experiment and optional index");
await enableAccelerate();
const rows=[];
for(const [i,trial] of trials.entries()){
  if(index!==undefined&&String(i)!==index)continue;
  const dir=root+"/"+i;
  if(!lstatSync(dir).isDirectory())throw new Error("Invalid trial");
  const s=root.startsWith("data/composition-")?baseline(trial):build(trial);
  loadApple(dir,s,"latest");
  const loss=evaluateLoss(s.model,s.validation);
  if(s.optimizer.step!==order.length||!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Incomplete or mismatched trial");
  const row={trial,common,identity:s.identity,loss,scores:measure(q=>complete(s,q))};
  rows.push(row);
  console.log(JSON.stringify(row));
}
if(index===undefined)console.log(JSON.stringify({summary:summarize(rows)}));
