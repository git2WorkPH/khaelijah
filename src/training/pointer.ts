import { BOS } from "../model/trainable/tokenizer.js";
import type {State} from "./prose-state.js";
import {context} from "./prose.js";

export interface Span { text:string; x:number[] }
// A learned distribution over contiguous prompt spans, with a null candidate.
export function spans(s:State,q:string,scale=1,aligned=false,relative=false,cross=false){
  const ids=Int32Array.from([BOS,...s.lex.encode(q)]),n=ids.length;
  if(n>=context)throw new Error("Prompt exceeds context");
  const heads:Float64Array[]=[];
  s.model.forward({inputs:ids,targets:new Int32Array(n),targetMask:new Uint8Array(n),
    sequenceLength:n,batchSize:1},false,w=>heads.push(w));
  const words=[...q.matchAll(/[A-Za-z]+/g)];
  const result:Span[]=[];
  const facts=q.split(".").slice(0,-1);
  const question=new Set(q.split(".").at(-1)!.toLowerCase().match(/[a-z]+/g));
  const attention=facts.map(f=>Math.exp((f.toLowerCase().match(/[a-z]+/g)??[]).filter(t=>question.has(t)&&!["the","is","a","was"].includes(t)).length));
  const sum=attention.reduce((a,b)=>a+b,0);
  for(const [i,m] of words.entries()){
    for(let length=1;length<=3&&i+length<=words.length;length++){
      const end=words[i+length-1]!,text=q.slice(m.index,end.index+end[0].length);
      if(!/^[a-z ]+$/i.test(text))continue;
      const start=1+s.lex.encode(q.slice(0,m.index)).length;
      const stop=start+s.lex.encode(text).length;
      const flags=[i,length,words.length-i-length].flatMap(v=>Array.from({length:12},(_,k)=>Number(k===v)));
      if(relative){
        // Local boundary features instead of absolute word offsets.
        flags.fill(0);flags[length]=1;
        const before=q.slice(0,m.index).toLowerCase(),after=q.slice(end.index+end[0].length).toLowerCase();
        const local=[/^the /i.test(text),/^ is\b/.test(after),/^\./.test(after),/ is $/.test(before),/ a $/.test(before),
          /^(a|the) /i.test(text),/^[a-z]+$/i.test(text),!after.includes("."),/ the $/.test(before),/^ [a-z]+\./.test(after)];
        local.forEach((v,j)=>flags[j+4]=Number(v));
      }
      const features=[...flags,Number(q.toLowerCase().includes(text.toLowerCase(),end.index+end[0].length)),
        ...heads.map(w=>scale*w.slice(start,stop).reduce((a,b)=>a+b,0))];
      const tail=q.split(/[.!]/).at(-1)!.trim().toLowerCase().replace(aligned?"?":"","").split(" ");
      const gates=["what","which","color","is","was","it"].map(word=>Number(tail.includes(word)));
      if(aligned){
        const sentence=q.slice(0,m.index).split(".").at(-1)!+q.slice(m.index).split(".")[0]!;
        const shared=sentence.toLowerCase().split(" ").some(w=>w.length>2&&tail.includes(w.replace("?",""))&&w!=="the");
        features.push(cross?(attention[q.slice(0,m.index).split(".").length-1]??0)/(sum||1):Number(shared));
      }
      result.push({text:text.toLowerCase(),x:[...features,...gates.flatMap(g=>features.map(f=>g*f))]});
    }
  }
  if(!result.length)throw new Error("No candidates");
  return [...result,{text:"",x:result[0]!.x.map(()=>0)}];
}
export function distribution(rows:Span[],weights:number[]){
  const scores=rows.map(r=>r.x.reduce((v,f,i)=>v+f*weights[i]!,0));
  const max=Math.max(...scores);
  const exp=scores.map(v=>Math.exp(v-max)),sum=exp.reduce((a,b)=>a+b,0);
  if(!Number.isFinite(sum))throw new Error("Invalid weights");
  return exp.map(v=>v/sum);
}
export function learn(rows:Span[],target:string,w:number[]){
  const label=rows.findIndex(r=>r.text===target);
  if(label<0)throw new Error("Missing span");
  const p=distribution(rows,w);
  for(const [j,row] of rows.entries()){
    const delta=0.05*(Number(j===label)-p[j]!);
    row.x.forEach((v,i)=>{w[i]=w[i]!+delta*v;});
  }
}
