import {mkdtempSync,appendFileSync,mkdirSync} from "node:fs";
import {setImmediate} from "node:timers/promises";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {build,trials,diagnostics,backward} from "../training/memorization.js";
import {library} from "../training/books.js";
import {DEFAULT_TRAINING,evaluateLoss} from "../training/trainer.js";
import {saveApple} from "../training/apple-state.js";

await enableAccelerate();
const prose=library().train;
const root=mkdtempSync("data/memorization-");
let cancelled=false;
for(const signal of ["SIGINT","SIGTERM"] as const)process.once(signal,()=>cancelled=true);
console.log(root);
for(const [i,trial] of trials.entries()){
  const start=performance.now();
  const s=build(trial,prose);
  const dir=root+"/"+i;
  mkdirSync(dir);
  const probes=[diagnostics(s)];
  let clipped=0;
  for(let step=0;step<256;step++){
    await setImmediate();
    if(cancelled||performance.now()-start>=7140000||process.memoryUsage().rss>=DEFAULT_TRAINING.maxRssBytes)
      throw new Error("Incomplete experiment");
    backward(s,step%s.training.length);
    if(s.optimizer.update()>s.optimizer.options.clipNorm)clipped++;
    if([16,64,128,256].includes(step+1))probes.push(diagnostics(s));
  }
  const loss=evaluateLoss(s.model,s.training);
  if(!Number.isFinite(loss))throw new Error("Invalid training loss");
  s.best=s.anchor=loss;
  saveApple(dir,s,"latest");
  const row={trial,identity:s.identity,probes,loss,clipped,seconds:(performance.now()-start)/1000,
    peakMiB:process.resourceUsage().maxRSS/1024};
  appendFileSync(root+"/runs.jsonl",JSON.stringify(row)+"\n",{mode:0o600});
  console.log(JSON.stringify({i,trial,loss,clipped,seconds:row.seconds}));
}
