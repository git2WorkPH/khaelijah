import {practical,mix,multi} from "./mixed-code.js";
import {signature} from "./ground-data.js";
import {SeededRandom} from "../model/trainable/parameters.js";
import type {Example} from "./diverse-data.js";
import type {Task} from "../evaluation/code-tasks.js";

const phrases=[
 ["trim spaces and keep the first N characters","get a trimmed prefix of N characters","strip whitespace then take N characters"],
 ["take the final N characters","get a suffix with N characters","keep N characters from the end"],
 ["remove values below N","filter scores to at least N","keep numbers no lower than N"],
 ["raise each entry by N","add N to every score","increase every number by N"],
 ["set an upper limit of N on value","cap value at N","return the smaller of value and N"],
 ["is the value field at least N","compare value against the minimum N","test whether value meets threshold N"]
];
export function drills(part:"train"|"dev"|"test"){
  const n=part==="train"?180:part==="dev"?6:10;
  return Array.from({length:n},(_,i)=>{
    const a=part==="train"?10+i%39:part==="dev"?51+i:61+i;
    const b=a+2+i%7,c=a+11+(i*13+Math.floor(i/39))%19;
    const labels=part==="train"?["check flag","match level","accept type","allow mode"]:part==="dev"?["check key"]:["validate tier"];
    return ["range","plain","triple"].map(group=>{
      const label=labels[i%labels.length];
      const rule=group==="triple"?a+", "+b+" or "+c:a+" through "+c+" inclusive";
      const prompt=signature+(group==="plain"?"is "+label!.split(" ")[1]+" between "+a+" and "+c+" inclusive":label+" ("+rule+")")+".";
      const body=group==="triple"?"x === "+a+" || x === "+b+" || x === "+c:"x >= "+a+" && x <= "+c;
      const task:Task={id:group+i,prompt,output:"boolean",cases:Array.from({length:111},(_,j)=>{
        const x=j-1;
        return [x,group==="triple"?[a,b,c].includes(x):a<=x&&x<=c];
      })};
      return {task,group,prompt,answer:" function f(x:number){return "+body+";}"};
    });
  }).flat();
}
export function curriculum(seed:number,pool:(Example & {label:string,rule:string})[]){
  const rows=mix(seed,pool);
  for(const [i,r] of practical("train").entries()){
    const n=r.prompt.match(/\d+/)![0]!;
    for(const q of phrases[i%6]!)rows.push({prompt:r.prompt.split(". ")[0]+". "+q.replace("N",n)+".",answer:r.answer});
  }
  for(const {prompt,answer,group} of drills("train")){
    rows.push({prompt,answer});
    if(group!=="plain")rows.push({prompt,answer});
  }
  const rng=new SeededRandom(seed+36);
  for(let i=rows.length-1;i>0;i--){
    const j=Math.floor(rng.next()*(i+1));
    [rows[i],rows[j]]=[rows[j]!,rows[i]!];
  }
  return rows;
}
export const validationRows=[multi("dev"),practical("dev"),drills("dev")];
