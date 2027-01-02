import {bind} from "./copy-bind.js";
import {probes} from "./copy-tasks.js";
import {match} from "./diverse-grade.js";
import {score} from "./function-grade.js";
import {paired,combinations} from "./diverse-tasks.js";
import {split} from "../training/quality.js";
import {family,groups} from "../training/balanced.js";

type Predict=(prompt:string)=>string|null;

// Normalize one positive operand to a familiar width before restoring its
// original spelling and parameter via the parsed single-literal protocol.
export function normalized(prompt:string,predict:Predict){
  return bind(prompt,q=>predict(q.replace(/\b[1-9]\d*\b/,"37")));
}
export function copyReport(predict:Predict){
  return ["number","joint","semantic"].map((key)=>{
    const group=key as keyof typeof probes[number];
    let numbers=0,names=0,exact=0,prior=0,assisted=0;
    for(const item of probes){
      const {prompt,n,name,answer}=item[group];
      const raw=predict(prompt);
      if(raw&&new RegExp("\\b"+n+"\\b").test(raw))numbers++;
      if(raw&&(raw.match(new RegExp("\\b"+name+"\\b","g"))?.length??0)>=2)names++;
      if(match(raw,answer)==="match")exact++;
      if(match(bind(prompt,predict),answer)==="match")prior++;
      if(match(normalized(prompt,predict),answer)==="match")assisted++;
    }
    return {group,numbers,names,exact,prior,assisted};
  });
}
export function report(predict:Predict){
  const {pool,held}=split();
  const families=groups.map(group=>{
    const rows=pool.filter(r=>family(r.rule)===group);
    const passed=rows.filter(r=>score(r.task,predict("TS function f(x:number). decide whether x matches "+r.label+" ("+r.rule+").")).status==="pass").length;
    return {group,total:rows.length,passed};
  });
  const unseen=held.filter(r=>score(r.task,predict(r.prompt)).status==="pass").map(r=>r.id);
  const familiar=paired.filter(r=>match(predict(r.known),r.answer)==="match").length;
  const novel=paired.filter(r=>match(predict(r.novel),r.answer)==="match").length;
  const combined=combinations.filter(r=>score(r.task,predict(r.task.prompt)).status==="pass").length;
  return {families,unseen,familiar,novel,combined,copy:copyReport(predict)};
}

// Experimental two-checkpoint policy. Never inspect the expected output.
export function specialist(prompt:string){
  if(!/^TS function f\([a-z]{1,8}:number\)\. /.test(prompt))return false;
  const request=prompt.slice(prompt.indexOf(". ")+2);
  return /^.+ \(\d+(?: through \d+ inclusive|(?:, \d+)* or \d+)?\)\.$/.test(request)
    || (/\b[1-9]\d{2}\b/.test(request)&&request.match(/\d+/g)?.length===1);
}
