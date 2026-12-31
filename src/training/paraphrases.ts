import {train,dev,suite,schedule,trials,passes} from "./composition.js";
import type {Pair} from "./temporal.js";
import {Lexicon} from "./prose.js";
import {batchFor} from "./contrast.js";
import {checkpointHash} from "./checkpoint.js";
import {build as baseline} from "./composition.js";

export {trials};
export const forms=[
  'Was "X" first?', 'Did "X" come first?', 'Was "X" earlier?', 'Did "X" occur earlier?',
  'Which came first, was it "X"?', 'Did it start with "X"?', 'Was "X" the first event?', 'First came "X", right?'
];
export const reserved={
  happen:'Did "X" happen first?',
  precede:'Did "X" precede the other event?',
  opening:'Was the opening event "X"?'
};
export function rephrase(rows:Pair[],form:string):Pair[]{
  const change=(q:string)=>q.replace(/Was "([^"]+)" first\?$/,(_,target:string)=>form.replace("X",target));
  return rows.map(([y,n])=>[change(y),change(n)]);
}
if(forms.length!==passes)throw new Error("Expected one form per pass");
export const expanded=forms.flatMap(form=>rephrase(train,form));
// Rotate forms for each unordered combination. Both targets use the same form per pass.
export const order=schedule.map((id,i)=>{
  const pass=Math.floor(i/train.length);
  return id+train.length*((pass+Math.floor(id/2))%forms.length);
});
export const tests={recall:suite.recall,recombined:suite.recombined,
  families:Object.entries(reserved).map(([name,form])=>({name,
    wording:rephrase(suite.recall,form),joint:rephrase(suite.recombined,form)}))};
export const common=checkpointHash({version:1,expanded,order,dev,tests});
export function build(trial:typeof trials[number]){
  const s=baseline(trial);
  const words=trial.strategy==="hybrid"?new Lexicon(expanded.flat()).words:[];
  const lex=new Lexicon(["yes yes yes no no",...words]);
  const identity=checkpointHash({base:s.identity,common,words:lex.words});
  return {...s,lex,identity,training:expanded.map(p=>batchFor(p,lex)),validation:dev.map(p=>batchFor(p,lex))};
}
