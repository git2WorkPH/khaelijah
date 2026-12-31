import {mkdtempSync,appendFileSync,mkdirSync} from "node:fs";
import {setImmediate} from "node:timers/promises";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {build,trials} from "../training/architecture.js";
import {library} from "../training/books.js";
import {Lexicon} from "../training/prose.js";
import {contrast} from "../training/contrast.js";
import {DEFAULT_TRAINING,evaluateLoss} from "../training/trainer.js";
import {saveApple} from "../training/apple-state.js";

await enableAccelerate();
const lex=new Lexicon(library().train);
const root=mkdtempSync("data/architecture-");
let cancelled=false;
for(const signal of ["SIGINT","SIGTERM"] as const)process.once(signal,()=>cancelled=true);
console.log(root);
for(const [i,trial] of trials.entries()){
  const start=performance.now();
  const s=build(trial,lex);
  const dir=root+"/"+i;
  mkdirSync(dir);
  const initial=evaluateLoss(s.model,s.validation);
  for(let step=0;step<2*s.training.length;step++){
    await setImmediate();
    if(cancelled||performance.now()-start>=7140000||process.memoryUsage().rss>=DEFAULT_TRAINING.maxRssBytes)
      throw new Error("Incomplete experiment");
    const b=s.training[step%s.training.length]!;
    s.model.registry.zeroGrad();
    const {logits,cache}=s.model.forward(b);
    s.model.backward(cache,contrast(logits,b,s.model.vocabularySize).gradient);
    s.optimizer.update();
  }
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss))throw new Error("Invalid validation");
  s.best=s.anchor=loss;
  saveApple(dir,s,"latest");
  const row=JSON.stringify({trial,common:s.common,initial,loss,step:s.optimizer.step,parameters:s.model.registry.count,
    seconds:(performance.now()-start)/1000,peakMiB:process.resourceUsage().maxRSS/1024});
  appendFileSync(root+"/runs.jsonl",row+"\n",{mode:0o600});
  console.log(row);
}
