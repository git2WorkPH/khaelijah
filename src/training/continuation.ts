import { appendFileSync } from "node:fs";
import { join } from "node:path";
import { train, DEFAULT_TRAINING, evaluateLoss } from "./trainer.js";
import { saveApple } from "./apple-state.js";
import type { State } from "./prose-state.js";

export async function continueTraining(s:State, root:string, began:number, interval:200|250) {
  const deadline = began + 7_180_000;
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
      maxSteps: interval,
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
}
