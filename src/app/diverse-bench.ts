import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {setup} from "../training/diverse.js";
import {evaluateLoss} from "../training/trainer.js";
import {loadApple} from "../training/apple-state.js";
import {paired,combinations,budget,digest} from "../evaluation/diverse-tasks.js";
import {score} from "../evaluation/function-grade.js";
import {match} from "../evaluation/diverse-grade.js";
import {generate} from "../evaluation/code-generate.js";

const args=process.argv.slice(2),root=args.pop();
if(!root||root!=="parent"&&(!/^data\/diverse-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory()))throw new Error("Invalid run");
await enableAccelerate();
const s=setup(args);
if(root!=="parent"){
  loadApple(root,s,"best");
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Invalid validation loss");
}
const predict=(prompt:string)=>generate(s,prompt,budget);
console.log(JSON.stringify({digest,step:s.optimizer.step,budget}));
for(const group of ["known","novel"] as const){
  const statuses=paired.map(t=>match(predict(t[group]),t.answer));
  console.log(JSON.stringify({group,matches:statuses.filter(v=>v==="match").length,statuses}));
}
const results=combinations.map(({task})=>score(task,predict(task.prompt)));
console.log(JSON.stringify({group:"combinations",compiled:results.filter(r=>r.compiled).length,
  passed:results.filter(r=>r.status==="pass").length,hits:results.reduce((n,r)=>n+r.hits,0),
  statuses:results.map(r=>r.status)}));
