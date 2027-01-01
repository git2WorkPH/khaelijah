import { mkdtempSync } from "node:fs";
import { enableAccelerate } from "../model/trainable/accelerate.js";
import { trial } from "../training/code-context.js";
import { evaluateLoss, train, DEFAULT_TRAINING } from "../training/trainer.js";
import { saveApple } from "../training/apple-state.js";
import { digest } from "../evaluation/function-tasks.js";

const start = performance.now();
const [first, replay, parent, base, mode, width] = process.argv.slice(2);
if (
  !first ||
  !replay ||
  process.argv.length !== 8 ||
  !parent ||
  !base ||
  (mode !== "code" && mode !== "legacy") ||
  (width !== "96" && width !== "192")
)
  throw new Error("Expected four roots, legacy or code, 96 or 192");
await enableAccelerate();
const s = trial(
    first,
    replay,
    parent,
    base,
    mode === "code",
    width === "96" ? 96 : 192,
  ),
  root = mkdtempSync("data/context-");
console.log(
  root,
  digest,
  mode,
  width,
  s.model.vocabularySize,
  s.lex.encode("function f(x:number){return x+1;}").length,
  Math.max(...s.training.map((b) => b.sequenceLength)),
);
for (let epoch = 0; epoch <= 3; epoch++) {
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
  if (loss < s.best) {
    s.best = s.anchor = loss;
    saveApple(root, s, "best");
  }
  saveApple(root, s, "latest");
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
