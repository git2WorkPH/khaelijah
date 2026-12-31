import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {loadApple} from "../training/apple-state.js";
import {setupTrial,score} from "../training/matched.js";
import {digest,investigate} from "../evaluation/matched.js";

const [mode,root,slot,...paths]=process.argv.slice(2);
if((mode!=="conventional"&&mode!=="contrastive")||!root||!new RegExp("^data/"+mode+"-[a-zA-Z0-9]{6}$").test(root)||
  !lstatSync(root).isDirectory()||(slot!=="best"&&slot!=="latest"&&slot!=="base"))throw new Error("Expected mode, run, slot and lineage");
await enableAccelerate();
const {s,common,steps}=setupTrial(mode,paths);
if(slot!=="base")loadApple(root,s,slot);
if(slot==="latest"&&s.optimizer.step!==steps)throw new Error("Incomplete trial");
const validation=score(s);
if(slot==="best"&&Math.abs(validation.loss-s.best)>1e-7)throw new Error("Validation mismatch");
console.log(JSON.stringify({mode,slot,step:s.optimizer.step,common,digest,validation,config:s.model.config,
  parameters:s.model.parameters().reduce((total,p)=>total+p.values.length,0),...investigate(s)}));
