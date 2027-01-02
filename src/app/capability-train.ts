import {mkdirSync,mkdtempSync} from "node:fs";
import {prepare as original} from "../training/capability-run.js";
import {train,DEFAULT_TRAINING} from "../training/trainer.js";
import {saveApple,loadApple} from "../training/apple-state.js";
const start=performance.now(),seed=Number(process.argv[2]);
const prepare=process.env.JC_SYNTAX_TRIAL==="37"?(await import("../training/syntax.js")).prepare:original;
const state=await prepare(seed,process.argv[3],process.argv.slice(4));
const root=mkdtempSync("data/capability-");
console.log(root,seed,state.training.length);
for(const pass of [1,2]){
  const maxMilliseconds=7140000-(performance.now()-start);
  if(maxMilliseconds<=0)throw new Error("Budget exhausted");
  const result=await train(state.model,state.training,state.optimizer,{...DEFAULT_TRAINING,maxSteps:state.training.length,maxMilliseconds});
  if(result.stopReason!=="max_steps")throw new Error(result.stopReason);
  state.anchor=result.metrics.at(-1)!.loss;
  state.best=Number.MAX_VALUE;
  const path=root+"/"+pass;
  mkdirSync(path);
  saveApple(path,state,"latest");
  loadApple(path,state,"latest");
  if(state.optimizer.step!==pass*state.training.length)throw new Error("Checkpoint step mismatch");
  console.log(JSON.stringify({seed,pass,step:state.optimizer.step,seconds:(performance.now()-start)/1000,peakMiB:process.resourceUsage().maxRSS/1024}));
}
