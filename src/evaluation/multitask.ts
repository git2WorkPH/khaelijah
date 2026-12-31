import {tasks,examples,trials} from "../training/multitask.js";
import {checkpointHash} from "../training/checkpoint.js";
import {score} from "./composition.js";
import {families} from "./replay.js";
import {suite} from "../training/composition.js";

// Four unordered pairs per condition, each with both directions and both targets.
// Alternate even and odd subjects to cover both familiar question templates.
export const sets=tasks.map(task=>{
  const sample=(kind:"test"|"labels",novel=false)=>{
    const rows=examples(task,kind,novel);
    return [0,3,6,9].flatMap(i=>rows.slice(i*8,i*8+8));
  };
  return {task,pairs:sample("test"),wording:sample("test",true),labels:sample("labels"),joint:sample("labels",true)};
});
export const digest=checkpointHash({sets,families,order:suite.recombined});
export function measure(predict:(q:string)=>string){
  return {order:score(suite.recombined,predict),transfer:score(families.flatMap(f=>f.joint),predict),
    relations:sets.map(t=>({task:t.task,pairs:score(t.pairs,predict),wording:score(t.wording,predict),
      labels:score(t.labels,predict),joint:score(t.joint,predict)}))};
}
type Row={seed:number,slot:string,scores:ReturnType<typeof measure>};
export function summarize(rows:Row[]){
  return ["base","latest","best"].map(slot=>{
    const group=rows.filter(r=>r.slot===slot);
    if(group.length!==trials.length||trials.some(t=>!group.some(r=>r.seed===t.seed)))throw new Error("Incomplete comparison");
    const total=structuredClone(group[0]!.scores);
    const add=(a:ReturnType<typeof score>,b:ReturnType<typeof score>)=>{
      for(const k of Object.keys(a) as (keyof typeof a)[])a[k]+=b[k];
    };
    for(const {scores} of group.slice(1)){
      add(total.order,scores.order);add(total.transfer,scores.transfer);
      for(const [i,t] of total.relations.entries()){
        const r=scores.relations[i]!;
        if(t.task!==r.task)throw new Error("Mismatched tasks");
        for(const k of ["pairs","wording","labels","joint"] as const)add(t[k],r[k]);
      }
    }
    return {slot,...total};
  });
}
