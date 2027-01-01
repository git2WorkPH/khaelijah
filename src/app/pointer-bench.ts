import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {benchmark} from "../evaluation/copy-suite.js";
import {setup,retention} from "../training/pointer-generator.js";
import {evaluateLoss} from "../training/trainer.js";
import {loadApple} from "../training/apple-state.js";

const args=process.argv.slice(2),root=args.pop();
if(!root||!/^data\/pointer-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid run");
await enableAccelerate();
const s=setup(args);
loadApple(root,s,"best");
const loss=evaluateLoss(s.model,s.validation),prior=evaluateLoss(s.model,s.prior);
const score=retention(loss,prior,s.baseline);
if(Math.abs(score-s.best)>1e-7||Math.abs(loss-s.anchor)>1e-7)throw new Error("Checkpoint did not pass retention");
console.log(JSON.stringify({mode:args[7],score,loss,prior,baseline:s.baseline}));
benchmark(s,false);
