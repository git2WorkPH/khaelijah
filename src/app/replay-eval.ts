import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {prepare,trials,assess,prefer} from "../training/replay.js";
import {loadApple} from "../training/apple-state.js";
import {complete} from "../evaluation/prose-score.js";
import {measure,summarize,digest} from "../evaluation/replay.js";

const [parent,root,index]=process.argv.slice(2);
if(!parent||!root||!/^data\/replay-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory()||
  process.argv.length>5||index!==undefined&&!trials.some((_,i)=>String(i)===index))throw new Error("Expected parent, experiment and optional index");
await enableAccelerate();
const rows=[];
for(const [i,trial] of trials.entries()){
  if(index!==undefined&&String(i)!==index)continue;
  const dir=root+"/"+i;
  if(!lstatSync(dir).isDirectory())throw new Error("Invalid trial");
  const s=prepare(parent,trial);
  const base=assess(s);
  const cache=new Map<number,ReturnType<typeof measure>>();
  for(const slot of ["base","latest","best"] as const){
    if(slot==="base"&&trial.arm!=="original")continue;
    if(slot!=="base")loadApple(dir,s,slot);
    const step=s.optimizer.step;
    if(step>s.order.length||step%(s.order.length/4)!==0||slot==="latest"&&step!==s.order.length)
      throw new Error("Invalid training schedule");
    const metrics=slot==="base"?base:assess(s);
    if(Math.abs(metrics.loss-s.best)>1e-7||slot==="best"&&step>0&&!prefer(metrics,base,base))
      throw new Error("Validation or retention mismatch");
    const scores=cache.get(step)??measure(q=>complete(s,q));
    cache.set(step,scores);
    const row={trial,slot,step,digest,scores};
    rows.push(row);
    console.log(JSON.stringify(row));
  }
}
if(index===undefined)console.log(JSON.stringify({summary:summarize(rows)}));
