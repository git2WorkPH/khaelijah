import { mkdirSync,mkdtempSync,writeFileSync,renameSync,appendFileSync } from "node:fs";
import { join } from "node:path";
import { CausalDecoder,DEFAULT_DECODER_CONFIG } from "../model/trainable/decoder.js";
import { AdamW } from "../training/optimizer.js";
import { train,evaluateLoss,DEFAULT_TRAINING } from "../training/trainer.js";
import { makeBatches } from "../training/language.js";
import { checkpointHash } from "../training/checkpoint.js";
import { corpus,englishTokenizer } from "../training/english.js";

const version=process.argv[2]??"english-v2";
if(process.argv.length>3) throw new Error("Expected optional tokenizer version");
const start=performance.now(),deadline=start+7200000-15000;
const stop=new AbortController();
process.once("SIGINT",()=>stop.abort());
process.once("SIGTERM",()=>stop.abort());
const data=corpus(),tokenizer=englishTokenizer(data.train,version);
const training=makeBatches(data.train,tokenizer,false);
const held=makeBatches(data.validation,tokenizer,false);
const model=new CausalDecoder(DEFAULT_DECODER_CONFIG);
const optimizer=new AdamW(model.parameters());
mkdirSync("data",{recursive:true});
const root=mkdtempSync("data/english-");
const identity=checkpointHash(data);
let best=Infinity,reference=Infinity,stale=0,reason="time_limit";
function check() {
  const loss=evaluateLoss(model,held);
  if(!Number.isFinite(loss)) throw new Error("Invalid loss");
  if(loss<reference*0.995) {reference=loss;stale=0;} else stale++;
  if(loss<best) {
    const payload={version,identity,merges:tokenizer.merges,config:model.config,
      step:optimizer.step,loss,weights:model.parameters().map(p=>Array.from(p.values))};
    const temp=join(root,"next.json");
    writeFileSync(temp,JSON.stringify({payload,checksum:checkpointHash(payload)}),{mode:0o600,flag:"wx"});
    renameSync(temp,join(root,"best.json"));
    best=loss;
  }
  const line=JSON.stringify({root,step:optimizer.step,loss,best,stale,seconds:(performance.now()-start)/1000,
    peakRss:process.resourceUsage().maxRSS*1024});
  appendFileSync(join(root,"curve.jsonl"),line+"\n",{mode:0o600});
  console.log(line);
}
check();
while(performance.now()<deadline) {
  const result=await train(model,training,optimizer,{...DEFAULT_TRAINING,maxSteps:500,
    maxMilliseconds:Math.max(1,deadline-performance.now()),signal:stop.signal});
  if(result.stopReason==="memory_limit"||result.stopReason==="cancelled") {reason=result.stopReason;break;}
  check();
  if(stale>=5) {reason="plateau";break;}
  if(result.stopReason==="time_limit") break;
}
console.log(JSON.stringify({reason,best,steps:optimizer.step}));
if(reason==="memory_limit"||reason==="cancelled") process.exitCode=2;
