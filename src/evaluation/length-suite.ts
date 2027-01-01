import {suite} from "../training/length-data.js";
import {match} from "./diverse-grade.js";
import {bind} from "./copy-bind.js";
import {score} from "./function-grade.js";
import {checkpointHash} from "../training/checkpoint.js";

export function measure(predict:(q:string)=>string|null){
  const held=suite(true);
  const byWidth=Array(5).fill(0) as number[],byName=Array(5).fill(0) as number[];
  let exact=0,assisted=0;
  for(const r of held.copy){
    const answer=predict(r.prompt);
    if(answer&&new RegExp("\\b"+r.n+"\\b").test(answer))byWidth[String(r.n).length-1]!++;
    if(answer&&(answer.match(new RegExp("\\b"+r.name+"\\b","g"))?.length??0)>=2)byName[r.name.length-1]!++;
    if(match(answer,r.answer)==="match")exact++;
    if(match(bind(r.prompt,predict),r.answer)==="match")assisted++;
  }
  const semantic=held.semantic.filter(r=>match(predict(r.prompt),r.answer)==="match").length;
  const multi=held.operations.map(r=>score(r.task,predict(r.prompt)));
  return {digest:checkpointHash(held),byWidth,byName,exact,assisted,semantic,
    solved:multi.filter(r=>r.status==="pass").length,hits:multi.reduce((n,r)=>n+r.hits,0)};
}
