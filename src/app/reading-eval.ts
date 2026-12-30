import { lstatSync,readFileSync } from "node:fs";
import { join } from "node:path";
import { library } from "../training/books.js";
import { setup } from "../training/prose-state.js";
import { adapt,curriculum,novel } from "../training/reading.js";
import { loadApple } from "../training/apple-state.js";
import { evaluateLoss } from "../training/trainer.js";
import { complete,score } from "../evaluation/prose-score.js";

const [parent,trial]=process.argv.slice(2);
if(!parent||!trial||(process.argv.length!==4&&(process.argv.length!==5||process.argv[4]!=="transfer"&&process.argv[4]!=="varied"&&process.argv[4]!=="copy"))||!/^data\/apple-[a-zA-Z0-9]{6}$/.test(parent)||
  !/^data\/reading-[a-zA-Z0-9]{6}$/.test(trial)||![parent,trial].every(p=>lstatSync(p).isDirectory()))
  throw new Error("Expected parent and reading directories");
const corpus=library();
const s=loadApple(parent,setup(corpus,192),"best");
adapt(s,readFileSync(join(parent,"best.bin")).subarray(0,32).toString("hex"),process.argv[4]==="transfer",process.argv[4]==="varied",process.argv[4]==="copy");
loadApple(trial,s,"best");
const validation=evaluateLoss(s.model,s.validation);
if(!Number.isFinite(validation)||Math.abs(validation-s.best)>1e-7)throw new Error("Validation replay failed");
const {correct,coherent}=score(q=>complete(s,q),corpus.train);
const hits=[0,0,0];
for(const [i,[prompt,answer]] of curriculum.test.entries()){
  if(complete(s,prompt).trim().toLowerCase().replace(/\.$/,"")===answer)hits[i%3]=hits[i%3]!+1;
}
const fresh=curriculum.test.filter((_,i)=>i%3===0).filter(([prompt,answer])=>{
  const question=prompt.split(".")[0]+". Which color is it?";
  return complete(s,question).trim().toLowerCase().replace(/\.$/,"")===answer;
}).length;
const nouns=novel.filter(([q,a])=>complete(s,q).trim().toLowerCase().replace(/\.$/,"")===a).length;
console.log(JSON.stringify({step:s.optimizer.step,validation,correct,coherent,hits,fresh,nouns}));
