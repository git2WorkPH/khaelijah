import { mkdtempSync } from "node:fs";
import { enableAccelerate } from "../model/trainable/accelerate.js";
import { continueTraining } from "../training/continuation.js";
import {prepare,suiteId,original} from "../training/broad.js";

const began=performance.now();
const [parent,prior]=process.argv.slice(2);
if(!parent||!prior||process.argv.length!==4)throw new Error("Expected parent and scale run");
await enableAccelerate();
const s=prepare(parent,prior);
const root=mkdtempSync("data/broad-");
console.log(JSON.stringify({root,suiteId,original:original.length,total:s.training.length}));
await continueTraining(s,root,began,250);
