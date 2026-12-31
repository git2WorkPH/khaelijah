import {mkdtempSync,appendFileSync,mkdirSync} from "node:fs";
import {setImmediate} from "node:timers/promises";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {build,trials,schedule,common} from "../training/composition.js";
import {backward} from "../training/memorization.js";
import {DEFAULT_TRAINING,evaluateLoss} from "../training/trainer.js";
import {saveApple} from "../training/apple-state.js";

await enableAccelerate();
const root=mkdtempSync("data/composition-");
let cancelled=false;
for(const signal of ["SIGINT","SIGTERM"] as const)process.once(signal,()=>cancelled=true);
console.log(root,common);
for(const [i,trial] of trials.entries()){
  const start=performance.now(),s=build(trial);
  const dir=root+"/"+i;
  mkdirSync(dir);
  const curve=[evaluateLoss(s.model,s.validation)];
  for(const id of schedule){
    await setImmediate();
    if(cancelled||performance.now()-start>=7140000||process.memoryUsage().rss>=DEFAULT_TRAINING.maxRssBytes)
      throw new Error("Incomplete experiment");
    backward(s,id);
    s.optimizer.update();
    if(s.optimizer.step%s.training.length===0)curve.push(evaluateLoss(s.model,s.validation));
  }
  if(!curve.every(Number.isFinite))throw new Error("Invalid validation");
  s.best=s.anchor=curve.at(-1)!;
  saveApple(dir,s,"latest");
  const row={trial,identity:s.identity,curve,steps:s.optimizer.step,seconds:(performance.now()-start)/1000,
    peakMiB:process.resourceUsage().maxRSS/1024};
  appendFileSync(root+"/runs.jsonl",JSON.stringify(row)+"\n",{mode:0o600});
  console.log(JSON.stringify(row));
}
