import { mkdtempSync } from "node:fs";
import { enableAccelerate } from "../model/trainable/accelerate.js";
import { continueTraining } from "../training/continuation.js";
import {temporal,frozen,rows} from "../training/temporal.js";

const began=performance.now();
const [parent,prior,broad]=process.argv.slice(2);
if(!parent||!prior||!broad||process.argv.length!==5)throw new Error("Expected parent, scale and broad runs");
await enableAccelerate();
const s=temporal(parent,prior,broad);
const root=mkdtempSync("data/temporal-");
console.log(JSON.stringify({root,frozen,examples:rows.length,total:s.training.length}));
await continueTraining(s,root,began,200);
