import {families,example} from "../training/diverse-data.js";
import {checkpointHash} from "../training/checkpoint.js";
import type {Task} from "./code-tasks.js";

export const budget=96;
export const paired=families(71).map((row,i)=>({
  id:"family-"+i,known:example(row,"").prompt,novel:example(row,"",true).prompt,answer:row.answer
}));
const inputs=[-200,-99,-72,-71,-70,-12,-7,-3,-2,-1,0,1,2,3,4,5,6,7,8,9,10,11,12,20,40,70,71,72,99,200];
function combine(id:string,request:string,solution:string,oracle:(x:number)=>number|boolean){
  const task:Task={id,prompt:"TS function f(x:number). "+request+".",
    output:typeof oracle(0)==="boolean"?"boolean":"number",cases:inputs.map(x=>[x,oracle(x)])};
  return {task,answer:" function f(x:number){return "+solution+";}"};
}
export const combinations=[3,7].flatMap(n=>[
  combine("shift-"+n,"add "+n+" then double","(x+"+n+")*2",x=>2*x+2*n),
  combine("scale-"+n,"multiply by "+n+" then subtract 4","x*"+n+"-4",x=>n*x-4),
  combine("square-"+n,"square x then add "+n,"x*x+"+n,x=>x**2+n),
  combine("floor-"+n,"subtract "+n+" then clamp at zero from below","Math.max(0,x-"+n+")",x=>x<n?0:x-n),
  combine("cap-"+n,"cap the magnitude of x at "+n,"Math.min(Math.abs(x),"+n+")",x=>Math.abs(x)>n?n:Math.abs(x)),
  combine("inside-"+n,"is x strictly between zero and "+n,"x>0&&x<"+n,x=>x<=0?false:x<n),
  combine("except-"+n,"is x positive and not equal to "+n,"x>0&&x!=="+n,x=>x===n?false:x>0),
  combine("raise-"+n,"add "+n+" if x is negative else keep x","x<0?x+"+n+":x",x=>x>=0?x:n+x),
  combine("gap-"+n,"absolute difference between twice x and "+n,"Math.abs(x*2-"+n+")",x=>Math.abs(n-x-x)),
  combine("remainder-"+n,"absolute remainder of x divided by "+n,"Math.abs(x%"+n+")",x=>Math.abs(x)%n)
]);
export const digest=checkpointHash({paired,combinations,budget});
