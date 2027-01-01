import {row} from "./copy-data.js";
import {sequence} from "./length-data.js";

export const signature="TS function f(x:number). ";
export function withEvidence(text:string,prompt:string){
  return "Reference "+JSON.stringify(text)+" "+prompt;
}
export function feedback(prompt:string,cases:string){
  return "Fix "+cases+". "+prompt;
}
export function scenarios(n:number){
  const rules=["add N to x","subtract N from x","multiply x by N","cap x at N"];
  const rows=rules.map((rule,i)=>{
    const r=row([0,1,2,6][i]!,n,"x",-1);
    const text=rule.replace("N",String(n));
    const fact="For batches "+text+".";
    return {...r,text,fact};
  });
  const evidence=rows.map(r=>({...r,prompt:withEvidence(r.fact,signature+"apply the batch rule.")}));
  const turns=["add N to x then double","multiply x by N then subtract 4","square x then add N",
    "subtract N from x then clamp at zero"].map((q,i)=>({...sequence(i,n,0),prompt:signature+q.replace("N",String(n))+"."}));
  const repairs=[...rows,...turns].map((r,i)=>{
    const y=(x:number)=>[x+n,x-n,x*n,Math.min(x,n),(x+n)*2,x*n-4,x*x+n,Math.max(0,x-n)][i]!;
    const cases="0="+y(0)+" 2="+y(2);
    return {...r,prompt:feedback(r.prompt,cases)};
  });
  return {evidence,turns,repairs};
}
const constants=Array.from({length:55},(_,i)=>10+i);
export const training=constants.flatMap(n=>{
  const {evidence,turns,repairs}=scenarios(n);
  return [...Array.from({length:20},(_,i)=>row(i,n,"x",-1)),
    ...evidence,...evidence.map(r=>({...r,prompt:withEvidence(r.fact,signature+r.text+".")})),
    ...turns,...repairs,...Array.from({length:6},(_,i)=>sequence(i,n,i%2))];
});
export const validation=[74,83].map(scenarios);
export const held=[69,77,85,92].map(scenarios);
