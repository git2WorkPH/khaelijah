import {mkdtempSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {build} from "../training/codebench.js";
import {evaluateLoss,train,DEFAULT_TRAINING} from "../training/trainer.js";
import {saveApple} from "../training/apple-state.js";
import {digest} from "../evaluation/code-tasks.js";

const start=performance.now();
const [first,replay]=process.argv.slice(2);
if(!first||!replay||process.argv.length!==4)throw new Error("Expected Phase 16 and 18 roots");
await enableAccelerate();
const s=build(first,replay),root=mkdtempSync("data/codebench-");
console.log(root,digest);
for(let epoch=0;epoch<=6;epoch++){
  if(epoch){
    const maxMilliseconds=7140000-(performance.now()-start);
    if(maxMilliseconds<=0)throw new Error("Run timed out");
    const result=await train(s.model,s.training,s.optimizer,{...DEFAULT_TRAINING,maxSteps:s.training.length,maxMilliseconds});
    if(result.stopReason!=="max_steps")throw new Error("Incomplete run");
  }
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss))throw new Error("Invalid loss");
  if(loss<s.best){
    s.best=s.anchor=loss;
    saveApple(root,s,"best");
  }
  saveApple(root,s,"latest");
  console.log(JSON.stringify({epoch,loss,step:s.optimizer.step,seconds:(performance.now()-start)/1000,peakMiB:process.resourceUsage().maxRSS/1024}));
}
