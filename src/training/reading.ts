import { windows } from "./prose.js";
import { AdamW,DEFAULT_ADAM } from "./optimizer.js";
import { checkpointHash } from "./checkpoint.js";
import type { State } from "./prose-state.js";

function examples(objects:string[]) {
  return objects.flatMap(object=>["red","blue","green","black","white","yellow"].flatMap(color=>[
    [`The ${object} is ${color}. What color is the ${object}?`,color],
    [`I saw a ${color} ${object}. What color was it?`,color],
    [`The ${object} is ${color}. What is ${color}?`,"the "+object]
  ] as const));
}
export const curriculum={
  train:examples(["door","wall","box","cup","hat","boat","book","ball","stone","coat","bag","car"]),
  validation:examples(["bell","bed"]),
  test:examples(["chair","lamp"])
};
export const expanded={...curriculum,train:[...curriculum.train,...examples(["tree","leaf","ship","bird","fish","key","ring","shoe","sock","kite","flag","tent","coat rack","rug","pen","plate","fork","jar","jug","pot","drum","train","truck","bike","star","shell","rope","rock","rose","pear","bowl","brush","shirt","shirt button","ribbon","pool"])]};
export const varied={...curriculum,train:expanded.train.flatMap(([q,a],i)=>{
  if(i%3!==0)return [[q,a] as const];
  const fact=q.split(".")[0]!;
  return [[q,a],[fact+". What color is it?",a],[fact+". Which color do you see?",a]] as const;
})};
export const copying={...varied,train:[...varied.train,...varied.train.filter(([q])=>q.includes(". What is ")).flatMap(([q,a])=>[
  [q,a],[q.split(".")[0]+". Which object is it?",a],["I see "+a+". What do I see?",a]
] as const)]};
export const novel=examples(["desk","drill","mug","cake"]).filter((_,i)=>i%3===2);
// Fixed synthetic labels force character reuse without adding benchmark objects.
export const labels={...varied,train:[...varied.train,...Array.from({length:720},(_,i)=>{
  const name=Array.from({length:3+i%3},(_,j)=>String.fromCharCode(97+((i+13)*(j*7+3)+Math.floor(i/(j+2)))%26)).join("");
  const color=["red","blue","green","black","white","yellow"][Math.floor(i/3)%6]!;
  return [`The ${name} is ${color}. What is ${color}?`,"the "+name] as const;
})]};
export function adapt(s:State,parent:string,v2=false,v3=false,v4=false,v5=false) {
  const data=v5?labels:v4?copying:v3?varied:v2?expanded:curriculum;
  const lines=(rows:ReadonlyArray<readonly [string,string]>)=>rows.map(([q,a])=>q+" "+a+".");
  s.training=windows(lines(data.train),s.lex,true);
  s.validation=windows(lines(curriculum.validation),s.lex,true);
  s.optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:v5?0.00015:v4?0.00018:v3?0.00015:v2?0.0002:0.0003});
  s.identity=checkpointHash({version:v5?"reading-v5":v4?"reading-v4":v3?"reading-v3":v2?"reading-v2":"reading-v1",base:s.identity,parent,curriculum:data,options:s.optimizer.options});
  s.best=s.anchor=Infinity;
  s.stale=0;
}
