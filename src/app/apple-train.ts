import { readFileSync } from "node:fs";
import { adapt, curriculum } from "../training/reading.js";
import { complete, score } from "../evaluation/prose-score.js";
import { mkdtempSync, appendFileSync, lstatSync } from "node:fs";
import { join } from "node:path";
import { enableAccelerate } from "../model/trainable/accelerate.js";
import { setup } from "../training/prose-state.js";
import { library } from "../training/books.js";
import { train, DEFAULT_TRAINING, evaluateLoss } from "../training/trainer.js";
import { loadApple, saveApple } from "../training/apple-state.js";

const began = performance.now(),
  deadline = began + 7180000;
const v2 = process.argv[2] === "--transfer";
const v3 = process.argv[2] === "--varied";
const v4 = process.argv[2] === "--copy";
const v5 = process.argv[2] === "--labels";
const reading = v5 || v4 || v3 || v2 || process.argv[2] === "--reading";
const prior = process.argv[reading ? 3 : 2];
if (
  (reading ? process.argv.length !== 4 : process.argv.length > 3) ||
  (prior !== undefined &&
    (!/^data\/apple-[a-zA-Z0-9]{6}$/.test(prior) ||
      !lstatSync(prior).isDirectory()))
)
  throw new Error("Invalid prior run");
await enableAccelerate();
const s = setup(library(), 192),
  root = mkdtempSync(reading ? "data/reading-" : "data/apple-");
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
function report() {
  const { correct, coherent } = score((q) => complete(s, q), library().train);
  const hits = curriculum.test.filter(
    ([q, a]) => complete(s, q).trim().toLowerCase().replace(/\.$/, "") === a,
  ).length;
  console.log(
    JSON.stringify({ correct, coherent, hits, total: curriculum.test.length }),
  );
}
if (reading && prior) {
  loadApple(prior, s, "best");
  adapt(
    s,
    readFileSync(join(prior, "best.bin")).subarray(0, 32).toString("hex"),
    v2,
    v3,
    v4,
    v5,
  );
  report();
  check();
} else if (prior) {
  loadApple(prior, s, "best");
  saveApple(root, s, "best");
  loadApple(prior, s, "latest");
  s.stale = 0;
} else check();
let reason = "time_limit";
while (performance.now() < deadline && s.stale < 6) {
  const result = await train(s.model, s.training, s.optimizer, {
    ...DEFAULT_TRAINING,
    maxSteps: reading ? 100 : 250,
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
if (reading && !process.exitCode) {
  loadApple(root, s, "best");
  report();
}
