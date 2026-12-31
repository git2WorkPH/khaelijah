import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {parent,prepare,fresh,frozen} from "../training/contrast.js";
import {loadApple} from "../training/apple-state.js";
import {complete} from "../evaluation/prose-score.js";
import {measure,paired} from "../evaluation/temporal.js";
import {evaluateLoss} from "../training/trainer.js";
import {BOS} from "../model/trainable/tokenizer.js";

const paths=process.argv.slice(2,6),run=process.argv[6];
if(process.argv.length>7||run!==undefined&&(!/^data\/contrast-[a-zA-Z0-9]{6}$/.test(run)||!lstatSync(run).isDirectory()))
  throw new Error("Expected local contrast checkpoint");
await enableAccelerate();
const s=run===undefined?parent(paths):loadApple(run,prepare(paths).s,"best");
const loss=evaluateLoss(s.model,s.validation);
if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Validation mismatch");

// Descriptive only. Measure mass on the facts before predicting the answer word.
let mass=0,heads=0;
for(const q of fresh.chain.flat()){
  const inputs=Int32Array.from([BOS,...s.lex.encode(q+" ")]),n=inputs.length;
  const end=1+s.lex.encode(q.slice(0,q.lastIndexOf(" Was "))).length;
  s.model.forward({inputs,targets:new Int32Array(n),targetMask:new Uint8Array(n),batchSize:1,sequenceLength:n},false,weights=>{
    mass+=weights.slice(1,end).reduce((a,b)=>a+b,0);
    heads++;
  });
}
const predict=(q:string)=>complete(s,q);
console.log(JSON.stringify({run:run??paths[3],step:s.optimizer.step,frozen,chainFactMass:mass/heads,
  order:paired(fresh.order,predict),questions:paired(fresh.questions,predict),chain:paired(fresh.chain,predict),
  regression:measure(predict)}));
