import {trials} from "../training/architecture.js";
import type {paired} from "./temporal.js";
import {digest} from "./matched.js";

type Scores=ReturnType<typeof paired>;
export interface RecordRow {
  trial:typeof trials[number];
  common:string;
  digest:string;
  loss:number;
  order:Scores;
  questions:Scores;
  chain:Scores;
  reordered:number;
  changed:number;
}

export function summarize(rows:RecordRow[]){
  if(rows.length!==trials.length||rows.some(r=>r.common!==rows[0]!.common||r.digest!==digest))
    throw new Error("Incomplete or mixed architecture comparison");
  const groups=new Map<string,number[]>();
  for(const {blocks,seed,position} of trials){
    const row=rows.find(r=>r.trial.blocks===blocks&&r.trial.seed===seed&&r.trial.position===position);
    if(!row)throw new Error("Missing configuration");
    const key=position+"-"+blocks;
    const values=[row.order.hits,row.questions.hits,row.chain.hits,
      row.order.both+row.questions.both+row.chain.both,row.reordered,row.changed,
      row.order.invalid+row.questions.invalid+row.chain.invalid];
    const previous=groups.get(key);
    groups.set(key,values.map((value,i)=>value+(previous?.[i]??0)));
  }
  return Array.from(groups,([key,v])=>({key,order:v[0],wording:v[1],chain:v[2],
    correct:v[0]!+v[1]!+v[2]!,pairs:v[3],reordered:v[4],flips:v[5],invalid:v[6]}));
}
