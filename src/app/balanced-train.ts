import {mkdtempSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {balanced} from "../training/balanced.js";
import {train,DEFAULT_TRAINING} from "../training/trainer.js";
import {saveApple} from "../training/apple-state.js";

const start=performance.now(),seed=Number(process.argv[2]);
await enableAccelerate();
const s=balanced(process.argv.slice(3),seed);
const root=mkdtempSync("data/balanced-");
console.log(root,seed,s.training.length);
for(let pass=1;pass<=2;pass++){
  const maxMilliseconds=7140000-(performance.now()-start);
  if(maxMilliseconds<=0)throw new Error("Timed out");
  const result=await train(s.model,s.training,s.optimizer,{...DEFAULT_TRAINING,maxSteps:s.training.length,maxMilliseconds});
  if(result.stopReason!=="max_steps")throw new Error(result.stopReason);
  s.best=Number.MAX_VALUE;
  s.anchor=result.metrics.at(-1)!.loss;
  saveApple(root,s,"latest");
  console.log(JSON.stringify({pass,seed,step:s.optimizer.step,seconds:(performance.now()-start)/1000,peakMiB:process.resourceUsage().maxRSS/1024}));
}
