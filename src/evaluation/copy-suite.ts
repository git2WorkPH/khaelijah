import {classify} from "./digit-errors.js";
import {bind} from "./copy-bind.js";
import {probes,digest} from "./copy-tasks.js";
import {align} from "../training/copy.js";
import {paired,combinations,budget} from "./diverse-tasks.js";
import {score} from "./function-grade.js";
import {match} from "./diverse-grade.js";
import {generate} from "./code-generate.js";
export function benchmark(s:Parameters<typeof generate>[0],assistance=true){
const predict=(prompt:string)=>generate(s,prompt,budget);
console.log(JSON.stringify({digest,step:s.optimizer.step,budget}));
for(const group of ["known","novel"] as const){
  const answers=paired.map(t=>predict(t[group]));
  const statuses=paired.map((t,i)=>match(answers[i]!,t.answer));
  console.log(JSON.stringify({group,copied:answers.filter(a=>a&&/\b71\b/.test(a)).length,matches:statuses.filter(v=>v==="match").length,statuses}));
}
const results=combinations.map(({task})=>score(task,predict(task.prompt)));
console.log(JSON.stringify({group:"combinations",compiled:results.filter(r=>r.compiled).length,
  passed:results.filter(r=>r.status==="pass").length,hits:results.reduce((n,r)=>n+r.hits,0),
  statuses:results.map(r=>r.status)}));
const cache=new Map<string,string|null>();
function cached(prompt:string){
  if(!cache.has(prompt))cache.set(prompt,predict(prompt));
  return cache.get(prompt)!;
}
for(const group of ["number","joint","semantic"] as const){
  const digits:Record<string,number>={};
  let assisted=0,numbers=0,identifiers=0,exact=0,mass=0,count=0;
  for(const probe of probes){
    const task=probe[group],answer=cached(task.prompt);
    const kind=classify(answer,String(task.n));
    digits[kind]=(digits[kind]??0)+1;
    if(assistance&&match(bind(task.prompt,cached),task.answer)==="match")assisted++;
    if(match(answer,task.answer)==="match")exact++;
    if(answer&&new RegExp("\\b"+task.n+"\\b").test(answer))numbers++;
    if(answer&&(answer.match(new RegExp("\\b"+task.name+"\\b","g"))?.length??0)>=2)identifiers++;
    // Teacher-forced prefix ends just before a copied character.
    const b=align(task,s.lex);
    for(const [query,source] of b.copyPairs){
      const n=query+1;
      let head=0;
      s.model.forward({inputs:b.inputs.slice(0,n),targets:new Int32Array(n),targetMask:new Uint8Array(n),
        sequenceLength:n,batchSize:1},false,weights=>{
          if(head++===(s.model.config.blocks-1)*s.model.config.heads){mass+=weights[source]!;count++;}
        });
    }
  }
  console.log(JSON.stringify({group,numbers,identifiers,exact,digits,assisted:assistance?assisted:undefined,meanAttention:mass/count,count}));
}
}
