import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CausalDecoder, DEFAULT_DECODER_CONFIG } from "../model/trainable/decoder.js";
import { AdamW } from "../training/optimizer.js";
import { defenseDataset } from "../training/defense.js";
import { expandedDataset } from "../training/defense-v2.js";
import { batches } from "../training/dataset.js";
import { captureCheckpoint, dataIdentity, saveCheckpoint, loadCheckpoint, restoreCheckpoint } from "../training/checkpoint.js";
import { train, evaluateLoss, DEFAULT_TRAINING } from "../training/trainer.js";

const expanded=process.argv[2]==="v2";
if (process.argv.length!==(expanded?3:2)) throw new Error("Expected no arguments or v2.");
const dataset=expanded ? expandedDataset() : defenseDataset();
const model=new CausalDecoder({...DEFAULT_DECODER_CONFIG,seed:11});
const optimizer=new AdamW(model.parameters());
const data=dataIdentity(dataset,model.config.context,4);
const training=batches(dataset,"train",data.context,4);
const validation=batches(dataset,"validation",data.context,4);
mkdirSync("data",{recursive:true});
const run=mkdtempSync(join("data","defense-"));
const path=join(run,"checkpoint.json");
const initialValidationNll=evaluateLoss(model,validation);
const controller=new AbortController();
process.once("SIGINT",()=>controller.abort());
process.once("SIGTERM",()=>controller.abort());
const result=await train(model,training,optimizer,{
  ...DEFAULT_TRAINING,maxSteps:expanded?1200:600,signal:controller.signal,
  onBoundary:async state=>{
    if (state.stopReason || state.step%100===0)
      await saveCheckpoint(path,captureCheckpoint(model,{optimizer,data,metrics:[...state.metrics]}));
  }
});
const restored=restoreCheckpoint(await loadCheckpoint(path),data);
const validationNll=evaluateLoss(restored.model,validation);
const report={path,runtime:process.version,data,initialValidationNll,validationNll,
  steps:result.completedSteps,stop:result.stopReason,elapsedMs:result.elapsedMilliseconds,
  peakRssBytes:process.resourceUsage().maxRSS*1024,quality:"unverified"};
writeFileSync(join(run,"report.json"),JSON.stringify(report,null,2),{flag:"wx",mode:0o600});
console.log(JSON.stringify(report,null,2));
if (result.stopReason!=="max_steps") process.exitCode=2;
