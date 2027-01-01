import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {benchmark} from "../evaluation/copy-suite.js";
import {setup,assess,rank} from "../training/transfer.js";
import {loadApple} from "../training/apple-state.js";

const args=process.argv.slice(2),root=args.pop();
if(!root||!/^data\/transfer-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid run");
await enableAccelerate();
const s=setup(args);
const floor=assess(s).counts[0]!;
loadApple(root,s,"best");
const {loss,counts}=assess(s);
const score=rank(counts,floor,loss);
if(Math.abs(score-s.best)>1e-7||Math.abs(loss-s.anchor)>1e-7)throw new Error("Independent generation mismatch");
console.log(JSON.stringify({mode:args[7],score,counts,loss,floor}));
benchmark(s,false);
