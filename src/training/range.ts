import {training,signature} from "./ground-data.js";
import {SeededRandom} from "../model/trainable/parameters.js";
import {batch} from "./diverse.js";
import {variants} from "./compiler-run.js";
import type {Example} from "./diverse-data.js";
import type {Lexicon} from "./prose.js";

export function ranges(){
  const rows:Example[]=[];
  for(let i=0;i<120;i++){
    const a=10+i%20,b=51+(i*7+Math.floor(i/20))%29,c=31+i%17;
    const range=a+" through "+b+" inclusive";
    const prompts=["check size ("+range+")","allow count ("+range+")","is x between "+a+" and "+b+" inclusive","accept limit ("+range+")"];
    const add=(prompt:string,body:string)=>rows.push({prompt:signature+prompt+".",answer:" function f(x:number){return "+body+";}"});
    add(prompts[i%4]!, "x >= "+a+" && x <= "+b);
    add("allow code ("+a+" or "+b+")","x === "+a+" || x === "+b);
    add("match tag ("+a+", "+c+" or "+b+")","x === "+a+" || x === "+c+" || x === "+b);
  }
  return rows;
}
export function order(seed:number,reviewed:(Example & {label:string,rule:string})[]){
  if(seed!==33&&seed!==34||reviewed.length!==24)throw new Error("Unexpected trial");
  const rows:Example[]=training.map(({prompt,answer})=>({prompt,answer}));
  for(const r of reviewed)for(const prompt of variants(r.label,r.rule))rows.push({prompt,answer:r.answer});
  rows.push(...ranges(),...ranges());
  const rng=new SeededRandom(seed);
  for(let i=rows.length-1;i>0;i--){
    const j=Math.floor(rng.next()*(i+1));
    [rows[i],rows[j]]=[rows[j]!,rows[i]!];
  }
  return rows;
}
export function aligned(r:Example,lex:Lexicon){
  const b=batch(r,lex),copyPairs:[number,number][]=[];
  if(!r.answer.includes(" || ")&&!r.answer.includes(" && "))return b;
  for(const m of r.answer.matchAll(/\b\d+\b/g)){
    const p=r.prompt.search(new RegExp("\\b"+m[0]+"\\b"));
    if(p<0)continue;
    const k=1+lex.encode(r.prompt.slice(0,p)).length;
    const q=lex.encode(r.prompt).length+lex.encode(r.answer.slice(0,m.index)).length;
    for(let j=0;j<m[0].length;j++){
      if(b.targets[q+j]!==b.inputs[k+j])throw new Error("Invalid operand");
      copyPairs.push([q+j,k+j]);
    }
  }
  return {...b,copyPairs};
}
