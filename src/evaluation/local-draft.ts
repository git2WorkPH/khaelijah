import {compile} from "./function-grade.js";

export function draft(request:string,predict:(prompt:string)=>string|null){
  if(!request.trim()||request.length>150||/[^ -~]/.test(request))throw new Error("Invalid request");
  const text=request.trim().replace(/[.?]$/,"");
  const prompt=(text.startsWith("TS function ")?text:"TS function f(x:number). "+text)+".";
  const answer=predict(prompt);
  if(answer===null)return {answer:null,status:"Generation limit reached"};
  if(!answer.trim()||answer.length>1024||/@ts-|\/\/\//i.test(answer))return {answer,status:"Unchecked output"};
  return {answer,status:compile(answer,true)?"Compiles. Behavior unverified.":"Compilation failed"};
}
