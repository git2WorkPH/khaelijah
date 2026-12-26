import { questions } from "../evaluation/defense.js";
import { defenseDataset } from "../training/defense.js";
import { expandedDataset } from "../training/defense-v2.js";
import { loadCheckpoint, restoreCheckpoint, dataIdentity } from "../training/checkpoint.js";
import { batches } from "../training/dataset.js";
import { evaluateLoss } from "../training/trainer.js";
import { generate } from "../model/trainable/generation.js";

const paths=process.argv.slice(2);
if (paths.length!==2) throw new Error("Expected v1 and v2 checkpoint paths.");
const validation=batches(defenseDataset(),"validation",64,4);
for (const [index,dataset] of [defenseDataset(),expandedDataset()].entries()) {
  const checkpoint=await loadCheckpoint(paths[index]!);
  const {model,optimizer}=restoreCheckpoint(checkpoint,dataIdentity(dataset,64,4));
  const answers=questions.map(([group,prompt,expected])=>{
    const answer=generate(model,prompt,{maxNewTokens:64}).text.trim();
    return {group,prompt,answer,expected,exact:answer===expected};
  });
  const controls=["Missing proof?","Retest a fix?","Before review?"].map(prompt=>{
    const answer=generate(model,prompt).text.trim();
    return {prompt,answer,exact:dataset.documents.some(d=>d.text===prompt+" "+answer)};
  });
  console.log(JSON.stringify({version:dataset.version,steps:optimizer?.step,
    validationNll:evaluateLoss(model,validation),exact:answers.filter(a=>a.exact).length,
    total:answers.length,controls,answers}));
}
