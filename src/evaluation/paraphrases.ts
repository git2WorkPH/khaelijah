import {tests,trials} from "../training/paraphrases.js";
import {score,summarize as pool} from "./composition.js";

export function measure(predict:(q:string)=>string){
  const recall=score(tests.recall,predict),recombined=score(tests.recombined,predict);
  const families=tests.families.map(({name,wording,joint})=>({
    name,wording:score(wording,predict),joint:score(joint,predict)
  }));
  return {recall,recombined,families};
}
type Row={trial:typeof trials[number],scores:ReturnType<typeof measure>};
export function summarize(rows:Row[]){
  return tests.families.map(({name})=>({name,byTokenizer:pool(rows.map(({trial,scores})=>{
    const family=scores.families.find(f=>f.name===name);
    if(!family)throw new Error("Incomplete test suite");
    return {trial,scores:{recall:scores.recall,recombined:scores.recombined,wording:family.wording,joint:family.joint}};
  }))}));
}
