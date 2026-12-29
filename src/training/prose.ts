import { readFileSync } from "node:fs";
import { digest } from "./dataset.js";
import { BOS,EOS } from "../model/trainable/tokenizer.js";
import { SeededRandom } from "../model/trainable/parameters.js";
import type { Batch } from "../model/trainable/decoder.js";

export const sourceHash="48f2d310226e175250988747ba4c81ff832a218b83c141b38c6dc047a25c1958";
export const additions=[
  '"Why did you stop?" asked the child. "I heard a bell," said the driver.',
  '"Is there room for me?" "Yes, if you sit beside the window."',
  '"Can we cross the river?" "Wait until the boat returns."',
  '"Who left the door open?" "I did. The room was too warm."',
  '"Where is the basket?" "Look behind the kitchen door."',
  '"Will it rain?" "I think so. Look at those clouds."',
  "A small shadow forms when an object blocks the light.",
  "A seed needs water to begin growing. Later the plant needs light.",
  "A map shows the roads between towns. A scale helps us judge distance.",
  "Wet cloth dries as water passes into the air.",
  "When two people share a task, each can do part of the work.",
  "A lid slows the escape of heat. This keeps the soup warm."
];
export function parseFables(raw:string) {
  if(digest(raw)!==sourceHash) throw new Error("Unreviewed source revision");
  const text=raw.replaceAll("\r","").split("\nThe Lion And The Mouse\n")[1]?.split("\nFOOTNOTES\n")[0];
  if(!text) throw new Error("Missing body");
  const rows=("The Lion And The Mouse\n"+text).trim().split(/\n{4,}/).map(block=>{
    const [title,...lines]=block.trim().split("\n");
    const body=lines.join(" ").normalize("NFKD").replace(/[“”]/g,'"').replace(/[’‘]/g,"'")
      .replace(/[–—]/g," - ").replace(/[^ -~]/g,"").replace(/\s+/g," ").trim();
    if(!title||!body||title.length>110) throw new Error("Invalid story");
    return {family:title.toLowerCase().replace(/[^a-z]/g,""),body};
  });
  if(rows.length!==313||rows.some(r=>!r.family||/gutenberg|footnote|@|https?:/i.test(r.body)))
    throw new Error("Unexpected edition");
  return rows;
}

export function partition(rows:{family:string,body:string}[]) {
  const train:string[]=[],validation:string[]=[],test:string[]=[];
  for(const {family,body} of rows) {
    const bucket=parseInt(digest(family).slice(0,4),16)%20;
    (bucket===0?test:bucket===1?validation:train).push(body);
  }
  train.push(...additions);
  if(new Set([...train,...validation,...test]).size!==train.length+validation.length+test.length)
    throw new Error("Duplicate story");
  return {train,validation,test};
}
export function proseData() {
  return partition(parseFables(readFileSync("data/prose-v1/pg21.txt","utf8")));
}

export const size=515,context=96;
export class Lexicon {
  readonly words:string[];
  private ids:Map<string,number>;
  constructor(train:string[]) {
    const counts=new Map<string,number>();
    for(const line of train) for(const w of line.match(/[a-zA-Z]+/g)??[])
      if(w.length>1) counts.set(w,(counts.get(w)??0)+1);
    this.words=[...counts].sort(([a,x],[b,y])=>y-x||(a<b?-1:1)).slice(0,size-259).map(([word])=>word);
    this.ids=new Map(this.words.map((w,i)=>[w,259+i]));
  }
  encode(text:string) {
    if(/[^ -~]/.test(text)) throw new Error("Printable ASCII only");
    return (text.match(/[a-zA-Z]+|[^a-zA-Z]/g)??[]).flatMap(w=>{
      const id=this.ids.get(w);
      return id===undefined ? [...w].map(c=>c.charCodeAt(0)) : [id];
    });
  }
  piece(id:number) {
    if(Number.isInteger(id)&&id>=32&&id<=126) return String.fromCharCode(id);
    const word=this.words[id-259];
    if(!word) throw new Error("Invalid token");
    return word;
  }
}

export function windows(texts:string[],lex:Lexicon,answersOnly=false) {
  const result:Batch[]=[];
  for(const text of texts) {
    const ids=[BOS,...lex.encode(text),EOS];
    const skip=answersOnly?lex.encode(text.slice(0,text.indexOf("?")+1)).length:0;
    for(let offset=0;offset<ids.length-1;offset+=context) {
      const n=Math.min(context,ids.length-1-offset);
      const inputs=Int32Array.from(ids.slice(offset,offset+n)),targets=Int32Array.from(ids.slice(offset+1,offset+n+1));
      const targetMask=new Uint8Array(n).fill(1,Math.max(0,skip-offset));
      if(targetMask.some(Boolean)) result.push({inputs,targets,targetMask,batchSize:1,sequenceLength:n});
    }
  }
  const rng=new SeededRandom(11);
  for(let i=result.length-1;i>0;i--) {
    const j=Math.floor(rng.next()*(i+1));
    [result[i],result[j]]=[result[j]!,result[i]!];
  }
  return result;
}
