import {appendFileSync,mkdtempSync} from "node:fs";
import {setImmediate} from "node:timers/promises";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {prepare,quality,contrast,better,frozen} from "../training/contrast.js";
import {saveApple} from "../training/apple-state.js";
import {DEFAULT_TRAINING,evaluateLoss} from "../training/trainer.js";

const start=performance.now(),deadline=start+7_140_000;
await enableAccelerate();
const {s,batches}=prepare(process.argv.slice(2));
const root=mkdtempSync("data/contrast-");
let best=-1,cancelled=false;
for(const signal of ["SIGTERM","SIGINT"] as const)process.once(signal,()=>cancelled=true);
function report(reason:string,both?:number,loss?:number){
  const row=JSON.stringify({root,frozen,reason,step:s.optimizer.step,both,loss,best,selectedLoss:s.best,stale:s.stale,
    seconds:(performance.now()-start)/1000,peakMiB:process.resourceUsage().maxRSS/1024});
  appendFileSync(root+"/curve.jsonl",row+"\n",{mode:0o600});
  console.log(row);
}
for(;;){
  await setImmediate();
  if(cancelled||process.memoryUsage().rss>=DEFAULT_TRAINING.maxRssBytes){
    report(cancelled?"cancelled":"memory_limit");process.exitCode=2;break;
  }
  if(performance.now()>=deadline){report("time_limit");break;}
  if(s.optimizer.step%104===0){
    const loss=evaluateLoss(s.model,s.validation),both=quality(s);
    if(!Number.isFinite(loss))throw new Error("Nonfinite validation");
    if(better(both,loss,best,s.best)){
      s.stale=both>best||loss<s.anchor*0.99?0:s.stale+1;
      if(!s.stale)s.anchor=loss;
      best=both;s.best=loss;
      saveApple(root,s,"best");
    }else s.stale++;
    saveApple(root,s,"latest");
    report("validation",both,loss);
    if(s.stale>=6){report("plateau");break;}
    if(performance.now()>=deadline){report("time_limit");break;}
  }
  const b=batches[s.optimizer.step%batches.length]!;
  s.model.registry.zeroGrad();
  const {logits,cache}=s.model.forward(b);
  s.model.backward(cache,contrast(logits,b,s.model.vocabularySize).gradient);
  s.optimizer.update();
}
