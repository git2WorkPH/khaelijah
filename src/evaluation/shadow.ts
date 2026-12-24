import { createHash } from "node:crypto";
import { validate } from "../security/review.js";

type Decision = "accept"|"reject"|"hold";
type Sample = {truth:boolean, manual:Decision, shadow:Decision, manualMs:number, assistedMs:number};
function ratio(n:number,d:number) {
  if (!d) return {n,d,value:null,interval95:null};
  const value=n/d, z=1.959964, scale=1+z*z/d;
  const center=(value+z*z/(2*d))/scale;
  const margin=z*Math.sqrt(value*(1-value)/d+z*z/(4*d*d))/scale;
  return {n,d,value,interval95:[Math.max(0,center-margin),Math.min(1,center+margin)]};
}
export function summarize(rows:Sample[]) {
  const count=(fn:(r:Sample)=>boolean)=>rows.filter(fn).length;
  const timing=(key:"manualMs"|"assistedMs")=>{
    const values=rows.map(r=>r[key]).sort((a,b)=>a-b);
    if (!values.length) return null;
    if (values.some(v=>!Number.isSafeInteger(v)||v<=0)) throw new Error("Invalid measurement");
    return {median:(values[Math.floor((values.length-1)/2)]!+values[Math.floor(values.length/2)]!)/2,
      p95:values[Math.ceil(values.length*.95)-1]!};
  };
  const metrics=(key:"manual"|"shadow")=>{
    const accepted=count(r=>r[key]==="accept");
    const correct=count(r=>r[key]==="accept" && r.truth);
    const positives=count(r=>r.truth);
    const abstentions=count(r=>r[key]==="hold");
    return {accepted,precision:ratio(correct,accepted),recall:ratio(correct,positives),
      coverage:ratio(accepted,rows.length),abstentions,unsupported:accepted-correct,
      missed:positives-correct,falseDismissals:count(r=>r.truth && r[key]==="reject")};
  };
  return {n:rows.length,manual:metrics("manual"),shadow:metrics("shadow"),
    manualMs:timing("manualMs"),assistedMs:timing("assistedMs")};
}

// Frozen synthetic partitions by advisory origin. No fitting or tuning.
export const partitions = {development:["JC-2"], calibration:["JC-3"],
  evaluation:["JC-1","JC-4","JC-10"]} as const;
export const trial = partitions.evaluation.flatMap((ruleId,i)=>
  ["Green","Red"].map(requiredBuild=>{
    const facts={ruleId,level:"warning",message:{text:"Synthetic observation"},
      properties:{component:"ui",build:"Red",backport:false}};
    const payload=JSON.stringify({version:"2.1.0",runs:[{tool:{driver:{name:"Fixture"}},
      properties:{case:"A"},results:[facts]}]});
    const digest=createHash("sha256").update(payload).digest("hex");
    const claim=validate("A",{payload,digest,revision:1},{facts,spans:["/runs/0/results/0"],
      publicSpan:["/records/0","/records/4",""][i]!,requiredBuild}).publicFact;
    const shadow:Decision=claim.status==="supported"?"accept":claim.status==="contradicted"?"reject":"hold";
    return {ruleId,requiredBuild,shadow};
  }));

// Each blinded reviewer labels every proposed public requirement. A separate
// adjudication is mandatory on disagreement. Never impute a missed label.
export function evaluate(input:unknown) {
  if (!Array.isArray(input) || (input.length && input.length!==trial.length)) throw new Error();
  let disagreements=0;
  const samples:Sample[]=input.map((row,i)=>{
    if (!Array.isArray(row) || row.length!==6) throw new Error();
    const [a,b,tie,manual,manualMs,assistedMs]=row;
    if (![a,b].every(v=>v===0||v===1) || (a===b ? tie!==null : tie!==0 && tie!==1)
      || ![0,1,2].includes(manual)) throw new Error();
    if (a!==b) disagreements++;
    return {truth:(a===b?a:tie)===1,manual:manual===2?"hold":manual===1?"accept":"reject",
      shadow:trial[i]!.shadow,manualMs,assistedMs};
  });
  const metrics=summarize(samples);
  const {manualMs,assistedMs,shadow,manual}=metrics;
  const reduction=manualMs && assistedMs ? 1-assistedMs.median/manualMs.median : null;
  const families=new Set(trial.filter((_,i)=>samples[i]?.shadow==="accept").map(r=>r.ruleId)).size;
  return {version:1,mode:"manual",automation:false,calibration:null,disagreements,metrics,
    proposed:trial.map(r=>r.shadow),medianReduction:reduction,
    proposedCoverage:ratio(trial.filter(r=>r.shadow==="accept").length,trial.length),
    gates:{distinctAcceptedOrigins:families,minimum300:families>=300,zeroUnsupported:!!shadow.accepted && !shadow.unsupported,
      coverage50:(shadow.coverage.value??0)>=.5,faster20:reduction!==null && reduction>=.2-1e-12,
      noErrorIncrease:!!samples.length && shadow.unsupported<=manual.unsupported &&
        shadow.missed<=manual.missed && shadow.falseDismissals<=manual.falseDismissals,
      independenceVerified:false,timeSeparated:false}};
}
