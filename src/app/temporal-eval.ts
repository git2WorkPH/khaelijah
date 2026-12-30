import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {temporal,baseline,frozen} from "../training/temporal.js";
import {loadApple} from "../training/apple-state.js";
import {complete} from "../evaluation/prose-score.js";
import {measure} from "../evaluation/temporal.js";
import {evaluateLoss} from "../training/trainer.js";

const [parent,prior,broad,run]=process.argv.slice(2);
if(!parent||!prior||!broad||process.argv.length>6||
  (run!==undefined&&(!/^data\/temporal-[a-zA-Z0-9]{6}$/.test(run)||!lstatSync(run).isDirectory())))
  throw new Error("Expected local lineage and optional temporal checkpoint");
await enableAccelerate();
const s=run===undefined?baseline(parent,prior,broad):loadApple(run,temporal(parent,prior,broad),"best");
const loss=evaluateLoss(s.model,s.validation);
if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Validation mismatch");
console.log(JSON.stringify({run:run??broad,frozen,step:s.optimizer.step,...measure(q=>complete(s,q))}));
