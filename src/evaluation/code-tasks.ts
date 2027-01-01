import {checkpointHash} from "../training/checkpoint.js";

export type Kind="number"|"boolean";
export type Task={id:string,prompt:string,output:Kind,cases:[number,number|boolean][]};
export const prompt=(request:string)=>"TS expression only. x: number. "+request+"?";
const inputs=[-21,-9,-4,-3,-2,-1,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,20,21,24,25,26,40,100];
function task(id:string,request:string,answer:(x:number)=>number|boolean):Task{
  return {id,prompt:prompt(request),output:typeof answer(0)==="boolean"?"boolean":"number",
    cases:inputs.map(x=>[x,answer(x)])};
}
export const tasks=[
  task("clamp","Clamp x to [2, 9]",x=>Math.min(9,Math.max(2,x))),
  task("distance","Distance from x to 7",x=>Math.abs(x-7)),
  task("packs","Packs of 4 for x items, zero if x <= 0",x=>Math.max(0,Math.ceil(x/4))),
  task("fee","Charge 3 plus 2 per unit of x above 5",x=>3+2*Math.max(0,x-5)),
  task("bounds","Fix x>3 && x<12 to include both endpoints",x=>x>=3&&x<=12),
  task("odd","Fix x%2===1 for negative odd integers too",x=>Math.abs(x%2)===1),
  task("wrap","Fix x%5 to always return 0 through 4 for integers",x=>((x%5)+5)%5),
  task("discount","Apply 20% off x if x>=25, else keep x",x=>x>=25?x*0.8:x),
  task("outside","Boolean: is x outside [-3, 8]",x=>x< -3||x>8),
  task("step","Round x up to a multiple of 5",x=>Math.ceil(x/5)*5),
  task("simplify","Simplify x>0 ? true : false without a ternary",x=>x>0),
  task("refactor","Replace x<0 ? -x : x with a Math call",x=>Math.abs(x))
];
export const digest=checkpointHash(tasks);

// Separate post-hoc format diagnostic. Do not change the frozen primary prompts.
export const formatTasks=tasks.map(t=>({...t,prompt:t.prompt.replace(prompt("").slice(0,-1),
  "TS expression. No prose/fences. x:number. ")}));
export const formatDigest=checkpointHash(formatTasks);
