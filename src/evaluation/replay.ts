import {suite} from "../training/composition.js";
import {rephrase} from "../training/paraphrases.js";
import {trials} from "../training/replay.js";
import {checkpointHash} from "../training/checkpoint.js";
import {score} from "./composition.js";

export const fresh=[
  'Did "X" occur before the other event?',
  'Was "X" at the beginning?',
  'Of the two, did "X" come earlier?'
];
export const families=fresh.map(form=>({form,wording:rephrase(suite.recall,form),joint:rephrase(suite.recombined,form)}));
export const digest=checkpointHash(families);
export function measure(predict:(q:string)=>string){
  const recall=score(suite.recall,predict),recombined=score(suite.recombined,predict);
  const forms=families.map(({wording,joint})=>({wording:score(wording,predict),joint:score(joint,predict)}));
  return {recall,recombined,forms};
}
type Row={trial:typeof trials[number],slot:"base"|"best"|"latest",scores:ReturnType<typeof measure>};
export function summarize(rows:Row[]){
  const output=[];
  for(const slot of ["base","best","latest"] as const){
    for(const arm of ["original","novel","mixed"] as const){
      if(slot==="base"&&arm!=="original")continue;
      const group=rows.filter(r=>r.slot===slot&&r.trial.arm===arm);
      const expected=trials.filter(t=>t.arm===arm);
      if(group.length!==expected.length||expected.some(t=>!group.some(r=>r.trial.seed===t.seed)))
        throw new Error("Incomplete comparison");
      const totals={recall:0,recombined:0,wording:0,joint:0,complete:0,invalid:0};
      for(const {scores:s} of group){
        totals.recall+=s.recall.hits;
        totals.recombined+=s.recombined.hits;
        if(s.forms.length!==families.length)throw new Error("Missing paraphrase");
        for(const f of s.forms){
          totals.wording+=f.wording.hits;
          totals.joint+=f.joint.hits;
          totals.complete+=f.joint.complete;
          totals.invalid+=f.joint.invalid;
        }
      }
      output.push({slot,arm,...totals});
    }
  }
  return output;
}
