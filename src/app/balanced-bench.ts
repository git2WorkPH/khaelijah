import {lstatSync} from "node:fs";
import {enableAccelerate} from "../model/trainable/accelerate.js";
import {balanced} from "../training/balanced.js";
import {assess,rank} from "../training/compiler-run.js";
import {loadApple} from "../training/apple-state.js";
import {generate} from "../evaluation/code-generate.js";
import {report,specialist} from "../evaluation/balanced.js";

const args=process.argv.slice(3),root=args.pop(),seed=Number(process.argv[2]);
if(!root||!/^data\/balanced-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid trial");
await enableAccelerate();
const s=balanced(args,seed);
if(s.probes.length!==24)throw new Error("Incomplete comparison panel");
const weights=s.model.parameters().map(p=>p.values);
const base=weights.map(w=>w.slice());
loadApple(root,s,"latest");
if(s.optimizer.step!==2*s.training.length)throw new Error("Incomplete run");
const trained=weights.map(w=>w.slice());
function apply(fraction:number){
  for(const [i,w] of weights.entries()){
    for(let j=0;j<w.length;j++)w[j]=fraction*trained[i]![j]!+(1-fraction)*base[i]![j]!;
  }
}
let best=Infinity,selected=0;
for(const fraction of [0,0.75,1]){
  apply(fraction);
  const metrics=assess(s);
  const value=rank(metrics.counts,metrics.loss,s.probes.length);
  if(value<best){selected=fraction;best=value;}
  console.log(JSON.stringify({seed,fraction,metrics,eligible:Number.isFinite(value)}));
}
if(!Number.isFinite(best))throw new Error("No passing baseline");
console.log(JSON.stringify({seed,selected}));
const parent=new Map<string,string|null>();
for(const fraction of [0,0.75,1]){
  apply(fraction);
  const cache=new Map<string,string|null>();
  const result=report(prompt=>{
    if(!cache.has(prompt))cache.set(prompt,generate(s,prompt,96));
    return cache.get(prompt)!;
  });
  console.log(JSON.stringify({seed,fraction,result}));
  if(fraction===0)for(const [q,a] of cache)parent.set(q,a);
  if(fraction===1){
    const routed=report(q=>{
      const source=specialist(q)?cache:parent;
      if(!source.has(q))throw new Error("Missing prediction");
      return source.get(q)!;
    });
    console.log(JSON.stringify({seed,routed}));
  }
}
