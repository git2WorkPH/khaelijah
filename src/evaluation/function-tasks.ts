import {prompt,tasks as expressions} from "./code-tasks.js";
import {checkpointHash} from "../training/checkpoint.js";

export const budget=256;
export const request=(q:string)=>q.replace(prompt("").slice(0,-1),"TS function f(x:number), one return only. ");
export const tasks=expressions.map(t=>({...t,prompt:request(t.prompt)}));
export const digest=checkpointHash({tasks,budget});
