import {BOS,EOS} from "../model/trainable/tokenizer.js";
import {generate} from "./code-generate.js";
import {compile} from "./function-grade.js";
import {behavior} from "./practical.js";
import {unfamiliar} from "./unfamiliar.js";

type State=Parameters<typeof generate>[0];

// Finite grammar for the one-parameter exercise. The only inputs to grammar
// construction are the signature and the single positive integer literal.
export function grammar(prompt:string){
  const input=/^TS function f\(x:(string|number\[\]|\{value:number\})\)\. ([a-zA-Z0-9 ]+)\.$/.exec(prompt);
  const numbers=input?.[2]?.match(/\d+/g);
  if(!input||numbers?.length!==1||!/^([1-9]\d{0,4})$/.test(numbers[0]!)||
    !/\b\d+\b/.test(input[2]!))return [];
  const type=input[1]!,n=numbers[0]!;
  const comparisons=[">",">=","<","<=","==="];
  const arithmetic=["+","-","*"];
  const expressions:string[]=[];
  if(type==="string"){
    for(const target of ["x","x.trim()"]){
      for(const args of ["0, "+n,"-"+n,n])expressions.push(target+".slice("+args+")");
    }
  }else if(type==="number[]"){
    for(const op of comparisons)expressions.push("x.filter(v => v "+op+" "+n+")");
    for(const op of arithmetic)expressions.push("x.map(v => v "+op+" "+n+")");
  }else{
    for(const op of [...comparisons,...arithmetic])expressions.push("x.value "+op+" "+n);
    for(const fn of ["min","max"])expressions.push("Math."+fn+"(x.value, "+n+")");
  }
  return expressions.map(expr=>" function f(x:"+type+"){return "+expr+";}");
}

// Greedy prefix masking. Forced tokens still enter the context and count
// against the same generation budget. Only branching prefixes require logits.
export function decode(paths:number[][],limit:number,logits:(prefix:number[])=>Float64Array){
  let active=paths;
  const prefix:number[]=[];
  for(let i=0;i<limit&&active.length;i++){
    const allowed=[...new Set(active.map(p=>p[i]??EOS))];
    let next=allowed[0]!;
    if(allowed.length>1){
      const scores=logits(prefix);
      for(const token of allowed){
        if(!Number.isFinite(scores[token]))throw new Error("Invalid token score");
        if(scores[token]!>scores[next]!||scores[token]===scores[next]&&token<next)next=token;
      }
    }
    if(next===EOS)return prefix;
    active=active.filter(p=>p[i]===next);
    prefix.push(next);
  }
  return null;
}
export function constrained(s:State,prompt:string,limit=96){
  const paths=grammar(prompt);
  if(!paths.length)return null;
  const start=[BOS,...s.lex.encode(prompt)];
  if(start.length>=s.model.config.context)return null;
  const out=decode(paths.map(p=>s.lex.encode(p)),limit,prefix=>{
    const inputs=Int32Array.from([...start,...prefix].slice(-s.model.config.context));
    const n=inputs.length;
    return s.model.forward({inputs,targets:new Int32Array(n),targetMask:new Uint8Array(n),
      batchSize:1,sequenceLength:n},false).logits.slice(-s.model.vocabularySize);
  });
  return out?.map(id=>s.lex.piece(id)).join("")??null;
}

export function comparison(s:State){
  const cases=unfamiliar.map(item=>{
    const grade=(answer:string|null)=>({compiled:!!answer&&!!compile(answer,true),pass:behavior(item,answer)});
    return {transfer:item.transfer,type:item.type,raw:grade(generate(s,item.prompt,96)),assisted:grade(constrained(s,item.prompt))};
  });
  return [false,true].map(transfer=>{
    const rows=cases.filter(r=>r.transfer===transfer);
    function total(mode:"raw"|"assisted"){
      return {compiled:rows.filter(r=>r[mode].compiled).length,pass:rows.filter(r=>r[mode].pass).length,
        byType:["string","number[]","{value:number}"].map(t=>rows.filter(r=>r.type===t&&r[mode].pass).length)};
    }
    return {transfer,size:rows.length,raw:total("raw"),assisted:total("assisted"),
      gained:rows.filter(r=>!r.raw.pass&&r.assisted.pass).length,lost:rows.filter(r=>r.raw.pass&&!r.assisted.pass).length};
  });
}
