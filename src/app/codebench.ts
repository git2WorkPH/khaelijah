import {reference} from "../evaluation/code-reference.js";
import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {BOS,EOS} from "../model/trainable/tokenizer.js";
import {build} from "../training/codebench.js";
import {loadApple} from "../training/apple-state.js";
import {context,size} from "../training/prose.js";
import {evaluateLoss} from "../training/trainer.js";
import {tasks,digest} from "../evaluation/code-tasks.js";
import {grade} from "../evaluation/code-grade.js";

function generate(s:ReturnType<typeof build>,prompt:string){
  const ids=[BOS,...s.lex.encode(prompt)];
  let answer="";
  for(let i=0;i<64;i++){
    const inputs=Int32Array.from(ids.slice(-context)),n=inputs.length;
    const logits=s.model.forward({inputs,targets:new Int32Array(n),targetMask:new Uint8Array(n),batchSize:1,sequenceLength:n},false).logits.slice(-size);
    if(!logits.every(Number.isFinite))throw new Error();
    let best=EOS;
    for(let j=32;j<size;j++)if((j<=126||j>=259&&j<259+s.lex.words.length)&&logits[j]!>logits[best]!)best=j;
    if(best===EOS)return answer;
    answer+=s.lex.piece(best);
    ids.push(best);
  }
  return "";
}
async function benchmark(model:string,step:number|null,predict:(q:string,index:number)=>string|Promise<string>){
  const results=[];
  for(const [i,t] of tasks.entries())results.push(grade(t,await predict(t.prompt,i)));
  console.log(JSON.stringify({model,step,digest,passed:results.filter(r=>r.status==="pass").length,results}));
}
async function run(){
  const [first,replay,root]=process.argv.slice(2);
  if(first==="reference"&&process.argv.length===3)return benchmark("qwen2.5:7b",null,(_,i)=>reference(i));
  if(!first||!replay||!root||process.argv.length!==5||!/^data\/codebench-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error();
  await enableAccelerate();
  const s=build(first,replay);
  await benchmark("jc-parent",0,q=>generate(s,q));
  loadApple(root,s,"best");
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error();
  await benchmark("jc-trained",s.optimizer.step,q=>generate(s,q));
}
try{await run();}catch{console.error("Benchmark incomplete. Check local checkpoint lineage or pinned offline runtime.");process.exitCode=1;}
