import {prepare as parent} from "./capability-run.js";
import {practical} from "./mixed-code.js";
import {checkpointHash} from "./checkpoint.js";
import {SeededRandom} from "../model/trainable/parameters.js";
import {aligned} from "./range.js";
import {curriculum} from "./capabilities.js";
import {frozen,unfamiliar} from "../evaluation/unfamiliar.js";

const methods=[
  ["trim and slice the first N characters","return a trimmed preview limited to N characters"],
  ["slice the last N characters","show a suffix of N characters"],
  ["filter out values under N","remove scores smaller than N"],
  ["map each number to itself plus N","give every entry N extra units"],
  ["take the minimum of value and N","enforce a maximum of N on value"],
  ["compare value with N using greater than or equal","has value reached N"]
];
export function examples(){
  return practical("train").flatMap((r,i)=>{
    const n=r.prompt.match(/\d+/)![0]!;
    return methods[i%6]!.map(q=>({prompt:r.prompt.split(". ")[0]+". "+q.replace("N",n)+".",answer:r.answer}));
  });
}
export async function prepare(seed:number,prior:string|undefined,args:string[]){
  if(frozen!=="91caa187707d13e378af968f2fc297d4cb9b650acc161db27511739d16e212f9")throw new Error("Suite changed");
  const s=await parent(seed,prior,args);
  const rows=curriculum(seed,s.probes);
  const extra=examples();
  rows.push(...extra,...extra,...extra);
  const prompts=new Set(rows.map(r=>r.prompt));
  if(unfamiliar.some(r=>prompts.has(r.prompt)))throw new Error("Holdout overlap");
  const random=new SeededRandom(seed+37);
  for(let i=rows.length-1;i>0;i--){
    const j=Math.floor(random.next()*(i+1));
    [rows[i],rows[j]]=[rows[j]!,rows[i]!];
  }
  const identity=checkpointHash({base:s.identity,rows,version:37});
  return {...s,identity,training:rows.map(r=>aligned(r,s.lex))};
}
