import {lstatSync,readFileSync} from "node:fs";
import {setup} from "../training/prose-state.js";
import {library} from "../training/books.js";
import {loadApple} from "../training/apple-state.js";
import {configure,probes} from "../training/scale.js";
import {complete} from "../evaluation/prose-score.js";
import {reference,summarize} from "../evaluation/scale.js";
import {evaluateLoss} from "../training/trainer.js";

const start=performance.now();
const [parent,trial]=process.argv.slice(2);
if(parent==="reference"&&process.argv.length===3){
  try{console.log(JSON.stringify({...await reference(),seconds:(performance.now()-start)/1000}));}
  catch{console.error("Offline reference unavailable or incomplete");process.exitCode=1;}
}else{
  if(!parent||!/^data\/apple-[a-zA-Z0-9]{6}$/.test(parent)||!lstatSync(parent).isDirectory()||process.argv.length>4||
    trial!==undefined&&(!/^data\/scale-[a-zA-Z0-9]{6}$/.test(trial)||!lstatSync(trial).isDirectory()))throw new Error("Invalid trial");
  const data=library();
  if(data.train.some(t=>probes.some(([,p])=>t.toLowerCase().includes(p.toLowerCase()))))throw new Error("Overlap");
  const s=loadApple(parent,setup(data,192),"best");
  configure(s,readFileSync(parent+"/best.bin").subarray(0,32).toString("hex"));
  if(trial)loadApple(trial,s,"best");
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss)||trial&&Math.abs(loss-s.best)>1e-7)throw new Error("Replay mismatch");
  const answers=probes.map(([,q])=>complete(s,q));
  console.log(JSON.stringify({model:trial?"scaled":"parent",step:s.optimizer.step,loss,...summarize(answers),
    seconds:(performance.now()-start)/1000,peakMiB:process.resourceUsage().maxRSS/1024}));
}
