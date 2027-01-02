import {SeededRandom} from "../model/trainable/parameters.js";
import {signature,training} from "./ground-data.js";
import {ranges} from "./range.js";
import {variants} from "./compiler-run.js";
import type {Example} from "./diverse-data.js";
import type {Task} from "../evaluation/code-tasks.js";

type Split="train"|"dev"|"test";
const templates=[
  ["string","x.trim().slice(0, N)","trim then keep N characters","trim whitespace and take N characters","keep the first N characters after trimming"],
  ["string","x.slice(-N)","return the last N characters","get the trailing N characters","extract a suffix of length N"],
  ["number[]","x.filter(v => v >= N)","keep values at least N","keep entries greater than or equal to N","discard scores below N"],
  ["number[]","x.map(v => v + N)","increase entries by N","add N to each value","raise every score by N"],
  ["{value:number}","Math.min(x.value, N)","cap the value field at N","limit value to N","return value with an upper bound of N"],
  ["{value:number}","x.value >= N","is value at least N","check value is no less than N","does the value field meet the minimum N"]
] as const;
export function practical(split:Split){
  const values=split==="train"?Array.from({length:40},(_,i)=>i+11):split==="dev"?[69,86]:[74,92,97];
  return values.flatMap(n=>templates.map(([type,expr,a,b,c])=>{
    const sig="f(x:"+type+")";
    const prompt=split==="train"?a:split==="dev"?b:c;
    return {prompt:"TS function "+sig+". "+prompt.replace("N",String(n))+".",
      answer:" function "+sig+"{return "+expr.replace("N",String(n))+";}"};
  }));
}
export function multi(split:Split){
  const size=split==="train"?120:split==="dev"?6:10;
  return Array.from({length:size},(_,i)=>{
    const a=split==="train"?11+i%24:split==="dev"?45+i:55+i;
    const b=a+2+i%5,c=a+12+i%19;
    return [[a,c],[a,b,c]].map(values=>{
      const rule=values.slice(0,-1).join(", ")+" or "+c;
      const label=split==="train"?["allow state","match code","accept tag"][i%3]:split==="dev"?"check option":"recognize category";
      const prompt=signature+label+" ("+rule+").";
      const task:Task={id:rule,prompt,output:"boolean",cases:Array.from({length:111},(_,j)=>[j-1,values.includes(j-1)])};
      return {prompt,task,answer:" function f(x:number){return "+values.map(v=>"x === "+v).join(" || ")+";}"};
    });
  }).flat();
}
export function mix(seed:number,pool:(Example & {label:string,rule:string})[]){
  if(![33,34].includes(seed)||pool.length!==24)throw new Error("Unexpected trial");
  const rows:Example[]=training.map(({prompt,answer})=>({prompt,answer}));
  for(let i=0;i<5;i++)for(const r of pool)for(const prompt of variants(r.label,r.rule))rows.push({prompt,answer:r.answer});
  rows.push(...ranges());
  for(let i=0;i<2;i++)rows.push(...practical("train"),...multi("train").map(({prompt,answer})=>({prompt,answer})));
  const random=new SeededRandom(seed);
  for(let i=rows.length-1;i>0;i--){
    const j=Math.floor(random.next()*(i+1));
    [rows[i],rows[j]]=[rows[j]!,rows[i]!];
  }
  return rows;
}
export function utility(counts:number[],loss:number){
  const sizes=[20,20,20,8,8,24,6,6,12];
  if(counts.length!==sizes.length||!Number.isFinite(loss)||loss<=0||
    counts.some((n,i)=>!Number.isInteger(n)||n<0||n>sizes[i]!))throw new Error("Invalid validation");
  if(counts.slice(0,5).some((n,i)=>n!==sizes[i]))return 0;
  // Equal weight for compiler, membership and practical coding. Loss only breaks ties.
  return 1+counts[5]!+2*(counts[6]!+counts[7]!+counts[8]!)+1/(1+loss);
}
