import {feedback} from "../training/ground-data.js";
import {bind} from "../evaluation/copy-bind.js";
import {score} from "../evaluation/function-grade.js";
import type {Task} from "../evaluation/code-tasks.js";

// Retry once with expected observations. Never send the generated program back
// as instructions or accept a partial improvement.
export function repair(task:Task,answer:string,predict:(prompt:string)=>string|null){
  const before=score(task,answer);
  if(before.status!=="wrong"&&before.status!=="type")return {before};
  const expected=new Map(task.cases);
  if(expected.size<2||task.cases.some(([x,y])=>expected.get(x)!==y))return {before};
  const observations=[...expected].map(([x,y])=>x+"="+y).join(" ");
  const candidate=predict(feedback(task.prompt,observations));
  const after=score(task,candidate);
  if(after.status==="pass")return {before,after,replacement:candidate,method:"model"};
  const bound=task.prompt.startsWith("TS function f(x:number). ")?bind(task.prompt,()=>answer):null;
  if(bound&&score(task,bound).status==="pass")return {before,after,replacement:bound,method:"literal"};
  return {before,after,replacement:null};
}
