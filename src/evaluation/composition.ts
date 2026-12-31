import {normalize} from "./routing.js";
import {suite,trials} from "../training/composition.js";
import type {Pair} from "../training/temporal.js";

export function score(rows:Pair[],predict:(q:string)=>string){
  if(!rows.length||rows.length%2)throw new Error("Incomplete comparison");
  let hits=0,invalid=0,reversals=0,switches=0,complete=0;
  for(let i=0;i<rows.length;i+=2){
    const answers=[...rows[i]!,...rows[i+1]!].map(q=>normalize(predict(q)));
    const ok=answers.map((a,j)=>a===(j%2?"no":"yes"));
    hits+=ok.filter(Boolean).length;
    invalid+=answers.filter(a=>a!=="yes"&&a!=="no").length;
    reversals+=Number(ok[0]&&ok[1])+Number(ok[2]&&ok[3]);
    switches+=Number(ok[0]&&ok[3])+Number(ok[1]&&ok[2]);
    complete+=Number(ok.every(Boolean));
  }
  return {hits,invalid,reversals,switches,complete};
}
export function measure(predict:(q:string)=>string){
  return {recall:score(suite.recall,predict),recombined:score(suite.recombined,predict),
    wording:score(suite.wording,predict),joint:score(suite.joint,predict)};
}
type Result={trial:typeof trials[number],scores:ReturnType<typeof measure>};
export function summarize(rows:Result[]){
  if(rows.length!==trials.length||trials.some(t=>!rows.some(r=>r.trial.strategy===t.strategy&&r.trial.seed===t.seed)))
    throw new Error("Missing or duplicate trial");
  return (["bytes","hybrid"] as const).map(strategy=>{
    const group=rows.filter(r=>r.trial.strategy===strategy);
    const totals=structuredClone(group[0]!.scores);
    for(const {scores} of group.slice(1)){
      for(const key of Object.keys(totals) as (keyof typeof totals)[]){
        for(const metric of Object.keys(totals[key]) as (keyof ReturnType<typeof score>)[])
          totals[key][metric]+=scores[key][metric];
      }
    }
    return {strategy,totals};
  });
}
