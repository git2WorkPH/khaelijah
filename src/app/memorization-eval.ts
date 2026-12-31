import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {build,trials,diagnostics} from "../training/memorization.js";
import {library} from "../training/books.js";
import {evaluateLoss} from "../training/trainer.js";
import {loadApple} from "../training/apple-state.js";
import {measure} from "../evaluation/memorization.js";

const [root,index]=process.argv.slice(2);
if(!root||!/^data\/memorization-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory()||
  process.argv.length>4||index!==undefined&&!trials.some((_,i)=>String(i)===index))throw new Error("Expected local experiment and optional index");
await enableAccelerate();
const prose=library().train;
for(const [i,trial] of trials.entries()){
  if(index!==undefined&&String(i)!==index)continue;
  const dir=root+"/"+i;
  if(!lstatSync(dir).isDirectory())throw new Error("Invalid trial");
  const s=build(trial,prose);
  loadApple(dir,s,"latest");
  const loss=evaluateLoss(s.model,s.training);
  if(s.optimizer.step!==256||!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Incomplete or mismatched trial");
  console.log(JSON.stringify({trial,identity:s.identity,loss,probe:diagnostics(s),...measure(s)}));
}
