import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {benchmark} from "../evaluation/copy-suite.js";
import {generate} from "../evaluation/code-generate.js";
import {measure} from "../evaluation/length-suite.js";
import {setup,assess,rank} from "../training/consistency.js";
import {loadApple} from "../training/apple-state.js";

const args=process.argv.slice(2),root=args.pop();
if(!root||!/^data\/consistent-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid run");
await enableAccelerate();
const s=setup(args);
const report=()=>measure(q=>generate(s,q,96));
console.log(JSON.stringify({mode:args[7],parent:report()}));
const selected=lstatSync(root+"/best.bin",{throwIfNoEntry:false})!==undefined;
loadApple(root,s,selected?"best":"latest");
const {loss,counts}=assess(s);
const value=rank(counts,loss);
if(selected?Math.abs(value-s.best)>1e-7||Math.abs(loss-s.anchor)>1e-7:
  Number.isFinite(value)||s.best!==Number.MAX_VALUE)throw new Error("Checkpoint verification failed");
console.log(JSON.stringify({mode:args[7],selected,counts,step:s.optimizer.step,result:report()}));
benchmark(s,false);
