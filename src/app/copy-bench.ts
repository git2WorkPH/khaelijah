import {benchmark} from "../evaluation/copy-suite.js";
import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {setup} from "../training/copy.js";
import {evaluateLoss} from "../training/trainer.js";
import {loadApple} from "../training/apple-state.js";

const args=process.argv.slice(2),root=args.pop();
if(!root||root!=="parent"&&(!/^data\/copy-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory()))throw new Error("Invalid run");
await enableAccelerate();
const s=setup(args);
if(root!=="parent"){
  loadApple(root,s,"best");
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Invalid validation loss");
}
benchmark(s);
