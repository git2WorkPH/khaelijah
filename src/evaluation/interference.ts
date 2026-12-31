import {tasks,training} from "../training/multitask.js";
import {modes,trials,type Mode} from "../training/interference.js";
import {sets} from "./multitask.js";
import {score} from "./composition.js";
import {suite} from "../training/composition.js";
import {checkpointHash} from "../training/checkpoint.js";

// All four fact and question directions, one even and one odd label group.
export const probes=sets.map((t,i)=>({task:t.task,seen:training[i]!.slice(0,16),
  pairs:t.pairs,wording:t.wording.slice(0,16),joint:t.joint.slice(0,16)}));
export const digest=checkpointHash({probes,temporal:suite.recombined});
export function measure(mode:Mode,predict:(q:string)=>string){
  return {temporal:score(suite.recombined,predict),
    relations:probes.filter(p=>mode==="mixed"||mode==="progressive"||mode===p.task).map(p=>({
      task:p.task,seen:score(p.seen,predict),pairs:score(p.pairs,predict),
      wording:score(p.wording,predict),joint:score(p.joint,predict)}))};
}
type Row={i:number,scores:ReturnType<typeof measure>};
export function summarize(rows:Row[]){
  if(rows.length!==trials.length||trials.some((_,i)=>!rows.some(r=>r.i===i)))throw new Error("Missing trial");
  return modes.map(mode=>{
    const group=rows.filter(r=>trials[r.i]!.mode===mode);
    const relations=tasks.filter(t=>mode==="mixed"||mode==="progressive"||mode===t).map(task=>{
      const totals={task,seen:0,pairs:0,complete:0,wording:0,joint:0,invalid:0};
      for(const row of group){
        const r=row.scores.relations.find(r=>r.task===task);
        if(!r)throw new Error("Missing task");
        totals.complete+=r.pairs.complete;
        for(const k of ["seen","pairs","wording","joint"] as const){
          totals[k]+=r[k].hits;
          totals.invalid+=r[k].invalid;
        }
      }
      return totals;
    });
    return {mode,temporal:group.reduce((s,r)=>s+r.scores.temporal.hits,0),relations};
  });
}
