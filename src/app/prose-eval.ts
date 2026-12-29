import { mkdtempSync,lstatSync,writeFileSync } from "node:fs";
import { join } from "node:path";
import { proseData,windows } from "../training/prose.js";
import { restore,setup } from "../training/prose-state.js";
import { complete,score } from "../evaluation/prose-score.js";
import { reading,endings } from "../evaluation/prose.js";
import { evaluateLoss,train,DEFAULT_TRAINING } from "../training/trainer.js";
import { expandedDataset } from "../training/defense-v2.js";
import { checkpointHash } from "../training/checkpoint.js";

const [small,large,action]=process.argv.slice(2);
if(!small||!large||process.argv.length>5||(action!==undefined&&action!=="specialize"))
  throw new Error("Expected width-32 and width-48 directories and optional specialize");
const data=proseData();
const trainingText=data.train.join("\n").toLowerCase();
if([...reading,...endings].some(([prompt])=>trainingText.includes(prompt.toLowerCase())))
  throw new Error("Probe overlap");
const candidates=[small,large].map((root,i)=>{
  if(!/^data\/prose-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory()) throw new Error("Invalid run");
  const state=restore(root,"best",setup(data,i===0?32:48));
  const loss=evaluateLoss(state.model,state.validation);
  if(Math.abs(loss-state.best)>1e-7||!Number.isFinite(loss)) throw new Error("Loss mismatch");
  return {state,loss};
}).sort((a,b)=>a.loss-b.loss);
const s=candidates[0]!.state;
const result=score(prompt=>complete(s,prompt),data.train);
const testLoss=evaluateLoss(s.model,windows(data.test,s.lex));
console.log(JSON.stringify({comparison:candidates.map(({state,loss})=>({width:state.model.config.width,
  params:state.model.parameters().reduce((n,p)=>n+p.values.length,0),step:state.optimizer.step,loss})),
  testLoss,...result},null,2));
if(action==="specialize") {
  if(!result.qualified) {
    console.error("Language qualification failed. No specialist training.");
    process.exitCode=2;
  } else {
    const docs=expandedDataset().documents.filter(d=>d.split==="train").map(d=>d.text);
    const batches=windows(docs,s.lex,true);
    const outcome=await train(s.model,batches,s.optimizer,{...DEFAULT_TRAINING,maxSteps:batches.length*2});
    if(outcome.stopReason!=="max_steps") throw new Error("Specialization interrupted");
    const root=mkdtempSync("data/specialist-");
    const payload={version:"prose-defense-v1",parent:s.identity,examples:checkpointHash(docs),
      config:s.model.config,words:s.lex.words,weights:s.model.parameters().map(p=>[...p.values])};
    writeFileSync(join(root,"candidate.json"),JSON.stringify({payload,checksum:checkpointHash(payload)}),
      {mode:0o600,flag:"wx"});
    console.log(JSON.stringify({root,promoted:false}));
  }
}
