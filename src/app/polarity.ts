import { fresh } from "../training/polarity.js";
import { shifted } from "../training/polarity.js";
import { mkdtempSync, writeFileSync, lstatSync, readFileSync } from "node:fs";
import { setup } from "../training/prose-state.js";
import { library } from "../training/books.js";
import { loadApple } from "../training/apple-state.js";
import { adapt } from "../training/reading.js";
import { distribution, learn } from "../training/pointer.js";
import { enableAccelerate } from "../model/trainable/accelerate.js";

const start = performance.now();
const [parent, trial, replay] = process.argv.slice(2);
if (
  !parent ||
  !trial ||
  !/^data\/apple-[a-zA-Z0-9]{6}$/.test(parent) ||
  !/^data\/reading-[a-zA-Z0-9]{6}$/.test(trial) ||
  ![parent, trial].every((p) => lstatSync(p).isDirectory())
)
  throw new Error("Invalid checkpoint");
await enableAccelerate();
const s = loadApple(parent, setup(library(), 192), "best");
const checksum = (p: string) =>
  readFileSync(p + "/best.bin")
    .subarray(0, 32)
    .toString("hex");
adapt(s, checksum(parent), false, true);
loadApple(trial, s, "best");
function guard() {
  if (
    performance.now() - start > 7180000 ||
    process.memoryUsage().rss > 1024 ** 3
  )
    throw new Error("Resource limit");
}
import {
  training,
  validation,
  held,
  polarityRows,
} from "../training/polarity.js";
function prepare(data: typeof held) {
  return data.map(({ q, a, kind }) => {
    guard();
    return { rows: polarityRows(s, q), a, kind };
  });
}
const train = prepare(replay ? [] : training),
  valid = prepare(replay ? [] : validation);
function fit(control: string) {
  const w = Array<number>(331).fill(0);
  let best = Infinity,
    weights = w.slice(),
    epoch = 0,
    stale = 0;
  while (epoch < 100 && stale < 5) {
    guard();
    epoch++;
    for (const { rows, a } of train) {
      learn(rows, a, w);
      if (control === "baseline") w.fill(0, 325);
      if (control === "noDecoder")
        for (let i = 37; i < 322; i += 46) w.fill(0, i, i + 8);
    }
    const loss =
      valid.reduce(
        (v, { rows, a }) =>
          v -
          Math.log(distribution(rows, w)[rows.findIndex((r) => r.text === a)]!),
        0,
      ) / valid.length;
    if (loss < best * 0.99) {
      weights = w.slice();
      best = loss;
      stale = 0;
    } else stale++;
    if (loss < 0.01) break;
  }
  return { control, weights, best, epoch };
}
const root = replay ?? mkdtempSync("data/polarity-");
if (
  !/^data\/polarity-[a-zA-Z0-9]{6}$/.test(root) ||
  !lstatSync(root).isDirectory()
)
  throw new Error("Invalid trial");
const file = root + "/weights.json";
if (!replay)
  writeFileSync(
    file,
    JSON.stringify({
      version: 3,
      parent: checksum(trial),
      runs: ["full", "baseline", "noDecoder"].map(fit),
    }),
    { mode: 0o600, flag: "wx" },
  );
if (!lstatSync(file).isFile() || lstatSync(file).size > 64000)
  throw new Error("Invalid file");
const saved = JSON.parse(readFileSync(file, "utf8"));
if (
  saved.version !== 3 ||
  saved.parent !== checksum(trial) ||
  saved.runs.length !== 3
)
  throw new Error("Mismatch");
const test = prepare(held),extra=prepare(shifted);
const diagnostic=prepare(fresh);
const results = saved.runs.map(
  ({ control, weights, epoch }: ReturnType<typeof fit>, i: number) => {
    if (
      control !== ["full", "baseline", "noDecoder"][i] ||
      weights.length !== 331 ||
      !weights.every(Number.isFinite)
    )
      throw new Error("Invalid weights");
    const scores: Record<string, number> = {};
    for (const { rows, a, kind } of test) {
      const p = distribution(rows, weights);
      scores[kind] =
        (scores[kind] ?? 0) +
        Number(rows[p.indexOf(Math.max(...p))]!.text === a);
    }
    const transfer=extra.filter(({rows,a})=>{const p=distribution(rows,weights);return rows[p.indexOf(Math.max(...p))]!.text===a;}).length;
    const newFacts=diagnostic.filter(({rows,a})=>{const p=distribution(rows,weights);return rows[p.indexOf(Math.max(...p))]!.text===a;}).length;
    return {control,epoch,scores,transfer,newFacts};
  },
);
console.log(
  JSON.stringify({
    root,
    results,
    seconds: (performance.now() - start) / 1000,
    peakMiB: process.resourceUsage().maxRSS / 1024,
  }),
);
