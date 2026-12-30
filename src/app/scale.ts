import { readFileSync } from "node:fs";
import { mkdtempSync, appendFileSync, lstatSync } from "node:fs";
import { join } from "node:path";
import { enableAccelerate } from "../model/trainable/accelerate.js";
import { setup } from "../training/prose-state.js";
import { library } from "../training/books.js";
import { train, DEFAULT_TRAINING, evaluateLoss } from "../training/trainer.js";
import { loadApple, saveApple } from "../training/apple-state.js";

const began = performance.now(),
  deadline = began + 7180000;
import {configure,benchmark,training} from "../training/scale.js";
const prior=process.argv[2];
if(!prior||process.argv.length!==3||!/^data\/apple-[a-zA-Z0-9]{6}$/.test(prior)||!lstatSync(prior).isDirectory())throw new Error("Invalid parent");
await enableAccelerate();
const s=loadApple(prior,setup(library(),192),"best");
configure(s,readFileSync(join(prior,"best.bin")).subarray(0,32).toString("hex"));
const root=mkdtempSync("data/scale-");
console.log(JSON.stringify({root,benchmark,attributes:training.attributes.length,relations:training.relations.length}));
const abort = new AbortController();
process.once("SIGINT", () => abort.abort());
process.once("SIGTERM", () => abort.abort());
const log = (reason: string, loss?: number) => {
  const row = JSON.stringify({
    root,
    reason,
    step: s.optimizer.step,
    loss,
    best: s.best,
    stale: s.stale,
    seconds: (performance.now() - began) / 1000,
    peakMiB: process.resourceUsage().maxRSS / 1024,
  });
  appendFileSync(join(root, "curve.jsonl"), row + "\n", { mode: 0o600 });
  console.log(row);
};
function check() {
  const loss = evaluateLoss(s.model, s.validation);
  if (!Number.isFinite(loss)) throw new Error("Nonfinite validation");
  if (loss < s.anchor * 0.99) {
    s.anchor = loss;
    s.stale = 0;
  } else s.stale++;
  if (loss < s.best) {
    s.best = loss;
    saveApple(root, s, "best");
  }
  saveApple(root, s, "latest");
  log("validation", loss);
}
check();
let reason = "time_limit";
while (performance.now() < deadline && s.stale < 6) {
  const result = await train(s.model, s.training, s.optimizer, {
    ...DEFAULT_TRAINING,
    maxSteps: 250,
    maxMilliseconds: Math.max(1, deadline - performance.now()),
    signal: abort.signal,
  });
  if (result.stopReason !== "max_steps") {
    reason = result.stopReason;
    if (reason !== "memory_limit") saveApple(root, s, "latest");
    if (reason !== "time_limit") process.exitCode = 2;
    break;
  }
  check();
}
log(s.stale >= 6 ? "plateau" : reason);
