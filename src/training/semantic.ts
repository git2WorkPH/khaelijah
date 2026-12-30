import { scenarios } from "./polarity.js";

// Project-authored positive and negative relation labels.
const pairs=[
  ["hold","see"],["keep","watch"],["carry","admire"],["contain","like"],
  ["store","lack"],["hide","touch"],["include","need"],["pack","want"]
] as const;
function features(word:string){
  const wrapped="^"+word+"$";
  const keys=["bias"];
  for(let n=2;n<=5;n++)for(let i=0;i+n<=wrapped.length;i++)keys.push(wrapped.slice(i,i+n));
  return keys;
}
export function probability(word:string,w:Record<string,number>){
  const score=features(word).reduce((a,k)=>a+(w[k]??0),0);
  return 1/(1+Math.exp(-score));
}
export function trainRelations(){
  const weights:Record<string,number>={};
  for(let epoch=0;epoch<60;epoch++)for(const pair of pairs){
    pair.forEach((word,i)=>{
      const delta=0.08*(Number(i===0)-probability(word,weights));
      for(const key of features(word))weights[key]=(weights[key]??0)+delta;
    });
  }
  return weights;
}
export function contrast(positive:string,negative:string){
  return scenarios(["pail","crate","trunk","chest"],"key","pink","Which tint in X?")
    .map(({q,a,kind})=>({kind,a,q:q.replace("does not hold","never "+positive)
      .replace("holds",positive).replace("sees",negative)}));
}
export const inflections=[contrast("carries","lacks"),contrast("stores","watches"),contrast("includes","touches")].flat();
export const unseenRoots=[contrast("bears","finds"),contrast("houses","greets")].flat();

// Equal numbers of new positive and unrelated roots. No training on this list.
export const blindPairs=[
  ["bears","finds"],["houses","greets"],["encloses","passes"],["stashes","notices"],
  ["harbors","observes"],["retains","counts"],["shelters","meets"],["cradles","follows"]
] as const;
