import { appendFileSync,mkdtempSync,lstatSync,writeFileSync } from "node:fs";
import { join } from "node:path";
import { proseData } from "../training/prose.js";
import { setup,save,restore } from "../training/prose-state.js";
import { train,evaluateLoss,DEFAULT_TRAINING } from "../training/trainer.js";

const start=performance.now(),end=start+7180000;
const [width,prior]=process.argv.slice(2);
if(!["32","48"].includes(width??"")||process.argv.length>4||
  (prior!==undefined&&(!/^data\/prose-[a-zA-Z0-9]{6}$/.test(prior)||!lstatSync(prior).isDirectory())))
  throw new Error("Expected width 32 or 48 and optional run directory");
const s=setup(proseData(),Number(width));
const root=mkdtempSync("data/prose-");
if(prior) {
  restore(prior,"best",s);
  save(root,"best",s);
  restore(prior,"latest",s);
  s.stale=0;
}
const signal=new AbortController();
process.once("SIGINT",()=>signal.abort());
process.once("SIGTERM",()=>signal.abort());
function check(){
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss)) throw new Error("Invalid loss");
  if(loss<s.anchor*.99){s.stale=0;s.anchor=loss;}else s.stale++;
  if(loss<s.best){s.best=loss;save(root,"best",s);}
  save(root,"latest",s);
  const row=JSON.stringify({root,width,step:s.optimizer.step,loss,best:s.best,stale:s.stale,
    seconds:Math.round((performance.now()-start)/1000),peakMiB:Math.round(process.resourceUsage().maxRSS/1024)});
  appendFileSync(join(root,"curve.jsonl"),row+"\n",{mode:0o600});console.log(row);
}
if(!prior)check();
// Give resumed trials more time to distinguish a noisy validation curve from a plateau.
const patience=prior?12:4;
while(performance.now()<end&&s.stale<patience){
  const result=await train(s.model,s.training,s.optimizer,{...DEFAULT_TRAINING,maxSteps:250,
    maxMilliseconds:Math.max(1,end-performance.now()),signal:signal.signal});
  if(result.stopReason!=="max_steps"){
    if(result.stopReason!=="memory_limit")save(root,"latest",s);
    console.log(result.stopReason);
    if(result.stopReason!=="time_limit")process.exitCode=2;
    break;
  }
  check();
}
const summary=JSON.stringify({root,steps:s.optimizer.step,elapsedSeconds:(performance.now()-start)/1000,
  reason:s.stale>=patience?"plateau":signal.signal.aborted?"cancelled":process.exitCode?"resource":"time_limit"});
writeFileSync(join(root,"summary.json"),summary,{flag:"wx",mode:0o600});
console.log(summary);
