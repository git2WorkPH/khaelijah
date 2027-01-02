import {checkpointHash} from "../training/checkpoint.js";

const cases=[
  ["string","show a preview of N characters after removing surrounding whitespace","x.trim().slice(0, N)"],
  ["string","display only the rightmost N characters of the text","x.slice(-N)"],
  ["number[]","exclude measurements smaller than N","x.filter(v => v >= N)"],
  ["number[]","credit every balance with N more units","x.map(v => v + N)"],
  ["{value:number}","enforce a maximum value of N and return the resulting number","Math.min(x.value, N)"],
  ["{value:number}","has the stored value reached N or higher","x.value >= N"],
  ["string","show the initial N characters without trimming","x.slice(0, N)"],
  ["number[]","deduct N points from each result","x.map(v => v - N)"],
  ["{value:number}","return the stored value plus N","x.value + N"]
] as const;
export const unfamiliar=[57,68,81,94].flatMap(n=>cases.map(([type,q,expr],i)=>({
  type,transfer:i>=6,prompt:"TS function f(x:"+type+"). "+q.replace("N",String(n))+".",
  answer:" function f(x:"+type+"){return "+expr.replace("N",String(n))+";}"
})));
export const frozen=checkpointHash(unfamiliar);
