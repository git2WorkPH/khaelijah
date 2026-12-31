import {mkdtempSync,appendFileSync,mkdirSync} from "node:fs";
import {setImmediate} from "node:timers/promises";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {prepare,trials,assess,prefer} from "../training/multitask.js";
import {backward} from "../training/memorization.js";
import {DEFAULT_TRAINING} from "../training/trainer.js";
import {saveApple} from "../training/apple-state.js";

const [parent,replay]=process.argv.slice(2);
if(!parent||!replay||process.argv.length!==4)throw new Error("Expected Phase 16 and 18 directories");
await enableAccelerate();
const root=mkdtempSync("data/multitask-");
let cancelled=false;
for(const signal of ["SIGINT","SIGTERM"] as const)process.once(signal,()=>cancelled=true);
console.log(root);
for(const [i,trial] of trials.entries()){
  const start=performance.now(),s=prepare(parent,replay,trial);
  const dir=root+"/"+i;
  mkdirSync(dir);
  const base=assess(s);
  let best=base;
  function check(current:typeof base){
    const step=s.optimizer.step,selected=step===0||prefer(current,best,base);
    s.best=current.loss;
    if(selected){best=current;saveApple(dir,s,"best");}
    if(step===s.order.length)saveApple(dir,s,"latest");
    const row={trial,step,selected,current,seconds:(performance.now()-start)/1000,
      peakMiB:process.resourceUsage().maxRSS/1024};
    appendFileSync(root+"/curve.jsonl",JSON.stringify(row)+"\n",{mode:0o600});
    if(step===s.order.length)console.log(JSON.stringify(row));
  }
  check(base);
  for(const id of s.order){
    await setImmediate();
    if(cancelled||performance.now()-start>=7140000||process.memoryUsage().rss>=DEFAULT_TRAINING.maxRssBytes)
      throw new Error("Incomplete experiment");
    backward(s,id);
    s.optimizer.update();
    if(s.optimizer.step%(s.order.length/4)===0)check(assess(s));
  }
}
