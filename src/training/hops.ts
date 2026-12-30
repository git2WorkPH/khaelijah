import {spans} from "./pointer.js";
import type {State} from "./prose-state.js";

export function probes(names:string[],form:string){
  return names.flatMap((key,i)=>[false,true].flatMap(swap=>{
    const other=names[(i+1)%names.length]!;
    const facts=[key+" holds "+(swap?"ring":"book"),other+" holds "+(swap?"book":"ring"),
      "ring is gold","book is blue"];
    const question=form.replace("KEY",key);
    return [false,true].flatMap(missing=>[false,true].map(reverse=>{
      const lines=facts.filter((_,j)=>!missing||j!==(swap?2:3));
      if(reverse)lines.reverse();
      return {q:lines.join(". ")+". "+question,a:missing?"":swap?"gold":"blue"};
    }));
  }));
}
export const trainHops=["What color does KEY hold?","Which hue for KEY?"].flatMap(form=>
  probes(["bin","box","bag","case","tin","pot","tray","jar"],form));
export const validHops=probes(["cart","can"],"What color does KEY hold?");
export const testHops=probes(["sack","desk","tub","rack"],"Tell me the shade inside KEY?")
  .map(({q,a})=>({q:q.replaceAll("ring","coin").replaceAll("book","card").replaceAll("gold","pink").replaceAll("blue","red"),
    a:a==="gold"?"pink":a==="blue"?"red":""}));

// Lexical joins over simple subject-verb-object statements. The pointer learns which features to use.
export function hopRows(s:State,q:string){
  const rows=spans(s,q,0.1,true,true,true);
  const parts=q.toLowerCase().split(". ");
  const query=new Set(parts.pop()!.match(/[a-z]+/g));
  const facts=parts.map(p=>p.split(" ")).filter(words=>words.length>=3).map(words=>[words[0]!,words.at(-1)!] as const);
  const first=new Set(facts.flatMap(([k,v])=>query.has(k!)?[v!]:[]));
  const second=new Set(facts.flatMap(([k,v])=>first.has(k!)?[v!]:[]));
  return rows.map(r=>({text:r.text,x:[...r.x,Number(first.has(r.text)),Number(second.size===1&&second.has(r.text)),Number(!r.text)]}));
}
