import test from "node:test";
import assert from "node:assert/strict";
import { manualBaseline } from "../dist/evaluation/manual-baseline.js";

test("synthetic exercise measures each decision and records a missed revocation", async () => {
  const answers = ["1", "2", "5", "1", "3", "1", "4"];
  const durations = [9, 5, 1, 3, 4, 2, 8];
  let time = 0;
  const report = await manualBaseline(async () => {
    time += durations.shift()!;
    return answers.shift()!;
  }, () => time);
  assert.equal(report.medianMs, 4);
  assert.equal(report.totalMs, 32);
  assert.equal(report.agreements, 6);
  assert.deepEqual(report.results.filter(r => !r.agrees).map(r => r.id), ["S4"]);
});

test("invalid or interrupted manual review returns no report and does not echo input", async () => {
  await assert.rejects(manualBaseline(async () => "SYNTHETIC_MARKER"), { message: "Invalid selection." });
  await assert.rejects(manualBaseline(async () => { throw new Error("interrupted"); }), /interrupted/);
});
