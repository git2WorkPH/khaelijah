import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {build,trials} from "../training/interference.js";
import {loadApple} from "../training/apple-state.js";
import {evaluateLoss} from "../training/trainer.js";
import {complete} from "../evaluation/prose-score.js";
import {measure,summarize,digest} from "../evaluation/interference.js";

const [first,parent,...args]=process.argv.slice(2);
const part=args.at(-1)?.startsWith("--seed-index=")?args.pop()!.slice("--seed-index=".length):undefined;
const roots=args;
if(part!==undefined&&!/^[012]$/.test(part))throw new Error("Invalid seed index");
if(!first||!parent||![1,3].includes(roots.length)||roots.some(r=>!/^data\/interference-[a-zA-Z0-9]{6}$/.test(r)||!lstatSync(r).isDirectory()))
  throw new Error("Expected lineage and one full directory or three seed directories");
await enableAccelerate();
const rows=[];
for(const [i,t] of trials.entries()){
  if(part!==undefined&&t.rotation!==Number(part))continue;
  const dir=roots[roots.length===1?0:t.rotation]+"/"+i;
  if(!lstatSync(dir).isDirectory())throw new Error("Missing run");
  const s=build(first,parent,t);
  loadApple(dir,s,"latest");
  const loss=evaluateLoss(s.model,s.validation);
  if(s.optimizer.step!==s.order.length||!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Invalid endpoint");
  const row={i,t,digest,identity:s.identity,scores:measure(t.mode,q=>complete(s,q))};
  rows.push(row);console.log(JSON.stringify(row));
}
if(part===undefined)console.log(JSON.stringify({summary:summarize(rows)}));
