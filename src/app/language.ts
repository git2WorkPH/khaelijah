import { mkdirSync,mkdtempSync,writeFileSync } from "node:fs";
import { join } from "node:path";
import { CausalDecoder,DEFAULT_DECODER_CONFIG } from "../model/trainable/decoder.js";
import { AdamW } from "../training/optimizer.js";
import { train,evaluateLoss,DEFAULT_TRAINING } from "../training/trainer.js";
import { english,makeBatches,prepare } from "../training/language.js";
import { checkpointHash } from "../training/checkpoint.js";

if(process.argv.length!==2) throw new Error("No arguments expected");
const {tokenizer,train:docs,validation}=prepare();
const general=makeBatches(english,tokenizer,false);
const instructions=makeBatches(docs,tokenizer,true);
const held=makeBatches(validation,tokenizer,true);
mkdirSync("data",{recursive:true});
const root=mkdtempSync("data/language-");
const start=performance.now();
const stop=new AbortController();
process.once("SIGINT",()=>stop.abort());
process.once("SIGTERM",()=>stop.abort());
for(const width of [32,40]) {
  const model=new CausalDecoder({...DEFAULT_DECODER_CONFIG,width});
  const optimizer=new AdamW(model.parameters());
  const run=async (batches:typeof general,maxSteps:number)=>{
    const result=await train(model,batches,optimizer,{...DEFAULT_TRAINING,maxSteps,
      maxMilliseconds:DEFAULT_TRAINING.maxMilliseconds-(performance.now()-start),signal:stop.signal});
    if(result.stopReason!=="max_steps") throw new Error(result.stopReason);
  };
  const before=evaluateLoss(model,held);
  await run(general,48);
  const afterEnglish=evaluateLoss(model,held);
  await run(instructions,300);
  const loss=evaluateLoss(model,held);
  const payload={version:"ascii-bpe-v1",config:model.config,merges:tokenizer.merges,
    corpus:checkpointHash({english,docs,validation}),weights:model.parameters().map(p=>Array.from(p.values))};
  writeFileSync(join(root,width+".json"),JSON.stringify({payload,checksum:checkpointHash(payload)}),{flag:"wx",mode:0o600});
  console.log(JSON.stringify({root,width,parameters:model.parameters().reduce((s,p)=>s+p.values.length,0),
    before,afterEnglish,loss,elapsedMs:performance.now()-start,peakRss:process.resourceUsage().maxRSS*1024}));
}
