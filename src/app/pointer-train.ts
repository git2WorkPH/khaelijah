import { mkdtempSync } from "node:fs";
import { enableAccelerate } from "../model/trainable/accelerate.js";
import { setup,retention } from "../training/pointer-generator.js";
import { evaluateLoss, train, DEFAULT_TRAINING } from "../training/trainer.js";
import { saveApple } from "../training/apple-state.js";

const start = performance.now();
await enableAccelerate();
const s=setup(process.argv.slice(2)),root=mkdtempSync("data/pointer-");
console.log(root,s.identity,s.training.length,s.validation.length);
for (let epoch = 0; epoch <= 2; epoch++) {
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
  const loss = evaluateLoss(s.model, s.validation);
  if (!Number.isFinite(loss)) throw new Error("Invalid loss");
  const prior=evaluateLoss(s.model,s.prior),score=retention(loss,prior,s.baseline);
  console.log({prior,baseline:s.baseline,score});
  if (score < s.best) {
    s.best=score;s.anchor=loss;
    saveApple(root, s, "best");
  }
  if(Number.isFinite(s.best))saveApple(root,s,"latest");
  console.log(
    JSON.stringify({
      epoch,
      loss,
      step: s.optimizer.step,
      seconds: (performance.now() - start) / 1000,
      peakMiB: process.resourceUsage().maxRSS / 1024,
    }),
  );
}
if(!Number.isFinite(s.best))throw new Error("No checkpoint retained prior performance");
