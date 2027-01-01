import {lstatSync} from "node:fs";
import { enableAccelerate } from "../model/trainable/accelerate.js";
import { trial } from "../training/code-context.js";
import { evaluateLoss } from "../training/trainer.js";
import { loadApple } from "../training/apple-state.js";
import { digest,budget,tasks } from "../evaluation/function-tasks.js";

import {generate} from "../evaluation/code-generate.js";
import {score} from "../evaluation/function-grade.js";
import {longTasks,longDigest} from "../evaluation/context-tasks.js";

const [first,replay,parent,base,mode,width,root]=process.argv.slice(2);
if(!first||!replay||process.argv.length!==9||!parent||!base||(mode!=="code"&&mode!=="legacy")||(width!=="96"&&width!=="192"))throw new Error("Expected four roots, mode, width and trial root");
if(!root||!/^data\/context-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid trial root");
await enableAccelerate();
const s=trial(first,replay,parent,base,mode==="code",width==="96"?96:192);
loadApple(root,s,"best");
const loss=evaluateLoss(s.model,s.validation);
if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Invalid validation loss");
for(const suite of [tasks,longTasks]){
  const lengths=suite.map(t=>1+s.lex.encode(t.prompt).length);
  const results=suite.map(t=>score(t,generate(s,t.prompt,budget,true)));
  console.log(JSON.stringify({mode,width,step:s.optimizer.step,digest:suite===tasks?digest:longDigest,
    range:[Math.min(...lengths),Math.max(...lengths)],compiled:results.filter(r=>r.compiled).length,
    passed:results.filter(r=>r.status==="pass").length,hits:results.reduce((sum,r)=>sum+r.hits,0),
    statuses:results.map(r=>r.status)}));
}
