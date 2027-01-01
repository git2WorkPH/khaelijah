import {families,example} from "./diverse-data.js";
import {SeededRandom} from "../model/trainable/parameters.js";

const variants=[
  ["x plus N","raise x by N","sum x and N"],
  ["x minus N","reduce x by N","take N away from x"],
  ["x times N","scale x by N","product of N and x"],
  ["x mod N","remainder of x over N","compute x % N"],
  ["is x above N","compare x > N","is x greater than N"],
  ["is x at or below N","compare x <= N","does x stay within an upper limit of N"],
  ["smaller of x and N","limit x to N from above","minimum of N and x"],
  ["larger of x and N","floor x at N","maximum of N and x"],
  ["absolute x plus N","offset absolute x by N","sum N and the absolute value of x"],
  ["use N for zero","substitute N if x equals zero","if x is zero return N otherwise x"]
];
export function row(index:number,n:number,name:string,variant:number){
  const family=families(n)[index]!;
  const wording=variant<0?family.plain:variants[index]![variant]!.replace("N",String(n));
  const item=example({...family,plain:wording},"");
  return {prompt:item.prompt.replace(/\bx\b/g,name),answer:item.answer.replace(/\bx\b/g,name),name,n};
}
const random=new SeededRandom(25);
const pick=(limit:number)=>Math.floor(random.next()*limit);
function identifier(){
  const letters="abcdefghijklmnopqrstuvwxyz";
  return Array.from({length:3+pick(3)},()=>letters[pick(26)]).join("");
}
function number(){
  let n=0;
  do n=10+pick(890);while(n===71);
  return n;
}
export const rows=Array.from({length:2400},(_,i)=>{
  const index=i%20;
  // Replay all prior families, mixing short signatures and unfamiliar parameters.
  let name="x";
  if(i%4<2||Math.floor(i/20)%2===0){
    do name=identifier();while(["for","let","var","new","try","this","case","void","null","true","false","class","const","while","value"].includes(name));
  }
  return row(index,number(),name,index<10?pick(4)-1:-1);
});
export const devRows=Array.from({length:60},(_,i)=>row(i%20,901+i,["tum","lavi","zuqor"][Math.floor(i/20)]!,i%20<10?i%3:-1));
