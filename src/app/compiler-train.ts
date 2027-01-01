import { mkdtempSync } from "node:fs";
import { enableAccelerate } from "../model/trainable/accelerate.js";
import { setup,assess,rank } from "../training/compiler-run.js";
import { train, DEFAULT_TRAINING } from "../training/trainer.js";
import { saveApple } from "../training/apple-state.js";

const start = performance.now();
await enableAccelerate();
const args=process.argv.slice(2),expanded=args[14]?.startsWith("data/panel-");
const s=setup(args,expanded),root=mkdtempSync("data/compiler-");
console.log(root,s.identity,s.training.length,s.validation.length);
for (let epoch = 0; epoch <= (expanded?3:2); epoch++) {
  if (epoch) {
    const maxMilliseconds = 7140000 - (performance.now() - start);
    if (maxMilliseconds <= 0) throw new Error("Run timed out");
    const result = await train(s.model, s.training, s.optimizer, {
      ...DEFAULT_TRAINING,
      maxSteps: s.training.length,
      maxMilliseconds,
    });
    if (result.stopReason !== "max_steps") throw new Error("Incomplete run");
  }
  const {counts,loss}=assess(s);
  const score=rank(counts,loss,expanded?s.probes.length:8);
  if(score<s.best){
    s.best=score;s.anchor=loss;
    saveApple(root,s,"best");
  }
  if(!Number.isFinite(s.best)){s.anchor=loss;s.best=Number.MAX_VALUE;}
  saveApple(root,s,"latest");
  console.log(JSON.stringify({epoch,counts,loss,eligible:Number.isFinite(score),step:s.optimizer.step,
    seconds:(performance.now()-start)/1000,peakMiB:process.resourceUsage().maxRSS/1024}));
}
