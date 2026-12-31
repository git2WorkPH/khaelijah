import {mkdtempSync,appendFileSync,mkdirSync} from "node:fs";
import {setImmediate} from "node:timers/promises";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {build,trials,probe} from "../training/interference.js";
import {backward} from "../training/memorization.js";
import {DEFAULT_TRAINING} from "../training/trainer.js";
import {saveApple} from "../training/apple-state.js";

const [first,parent,part]=process.argv.slice(2);
if(!first||!parent||process.argv.length>5||part!==undefined&&!["0","1","2"].includes(part))throw new Error("Expected lineage and optional seed index");
await enableAccelerate();
const root=mkdtempSync("data/interference-");
let cancelled=false;
for(const signal of ["SIGINT","SIGTERM"] as const)process.once(signal,()=>cancelled=true);
console.log(root);
for(const [i,t] of trials.entries()){
  if(part!==undefined&&t.rotation!==Number(part))continue;
  const start=performance.now(),s=build(first,parent,t);
  const dir=root+"/"+i;
  mkdirSync(dir);
  const curve=[probe(s)];
  for(const id of s.order){
    await setImmediate();
    if(cancelled||performance.now()-start>=7140000||process.memoryUsage().rss>=DEFAULT_TRAINING.maxRssBytes)
      throw new Error("Incomplete experiment");
    backward(s,id);
    s.optimizer.update();
    if(s.optimizer.step%(s.order.length/6)===0)curve.push(probe(s));
  }
  if(!curve.flat().every(Number.isFinite))throw new Error("Invalid validation");
  s.best=s.anchor=curve.at(-1)![0]!;
  saveApple(dir,s,"latest");
  const row={i,t,identity:s.identity,curve,steps:s.optimizer.step,seconds:(performance.now()-start)/1000,
    peakMiB:process.resourceUsage().maxRSS/1024};
  appendFileSync(root+"/runs.jsonl",JSON.stringify(row)+"\n",{mode:0o600});
  console.log(JSON.stringify({i,seconds:row.seconds}));
}
