import {appendFileSync,mkdtempSync} from "node:fs";
import {setImmediate} from "node:timers/promises";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {setupTrial,score,accept,gradient} from "../training/matched.js";
import {saveApple} from "../training/apple-state.js";
import {DEFAULT_TRAINING} from "../training/trainer.js";

const start=performance.now(),deadline=start+7_140_000;
const [mode,...paths]=process.argv.slice(2);
if(mode!=="conventional"&&mode!=="contrastive")throw new Error("Expected conventional or contrastive");
await enableAccelerate();
const {s,batches,steps,common}=setupTrial(mode,paths);
const root=mkdtempSync("data/"+mode+"-");
let cancelled=false;
for(const signal of ["SIGTERM","SIGINT"] as const)process.once(signal,()=>cancelled=true);
const base=score(s);
let best=base;
s.anchor=base.loss;
function check(current:typeof base){
  const step=s.optimizer.step;
  const selected=step===0||accept(current,best,base);
  if(selected){
    best=current;
    s.best=current.loss;
    saveApple(root,s,"best");
  }
  saveApple(root,s,"latest");
  const line=JSON.stringify({root,common,step,current,selected,seconds:(performance.now()-start)/1000,peakMiB:process.resourceUsage().maxRSS/1024});
  appendFileSync(root+"/curve.jsonl",line+"\n",{mode:0o600});
  console.log(line);
}
check(base);
while(s.optimizer.step<steps){
  await setImmediate();
  if(cancelled||performance.now()>=deadline||process.memoryUsage().rss>=DEFAULT_TRAINING.maxRssBytes){
    console.error("Incomplete trial. Do not compare.");process.exitCode=2;break;
  }
  const b=batches[s.optimizer.step%batches.length]!;
  s.model.registry.zeroGrad();
  const {logits,cache}=s.model.forward(b);
  s.model.backward(cache,gradient(mode,logits,b,s.model.vocabularySize));
  s.optimizer.update();
  if(s.optimizer.step%(batches.length/2)===0)check(score(s));
}
