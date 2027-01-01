import {held,signature,withEvidence} from "../training/ground-data.js";
import {requireDiskSpace,DEFAULT_DISK_RESERVE} from "../knowledge/disk-budget.js";
import {validateSubmission} from "../knowledge/source-policy.js";
import {score} from "./function-grade.js";
import {repair} from "../agent/repair.js";
import type {Task} from "./code-tasks.js";

function accepts(check:()=>void){
  try{check();return true;}catch{return false;}
}
const url="https://example.org/rule";
function applicationTask(id:string,fact:string,request:string,values:number[],oracle:(x:number)=>boolean):Task{
  return {id,output:"boolean",prompt:withEvidence(fact,signature+request+"."),cases:values.map(x=>[x,oracle(x)])};
}
export const application=[
  applicationTask("refresh","Refresh interval is 60 to 31536000 seconds inclusive.","is integer x a valid refresh interval",
    [-1,0,59,60,61,3600,31535999,31536000,31536001],x=>accepts(()=>{validateSubmission({
      id:"rule",title:"Rule",url,publisher:"Project",license:"Original",licenseUrl:url,
      profileId:"technology-demo",refreshSeconds:x});})),
  applicationTask("disk","Keep 1073741824 bytes free after allocating 256 bytes.","is x bytes enough",
    [0,256,DEFAULT_DISK_RESERVE,DEFAULT_DISK_RESERVE+255,DEFAULT_DISK_RESERVE+256,DEFAULT_DISK_RESERVE+257],
    x=>accepts(()=>requireDiskSpace("",256,DEFAULT_DISK_RESERVE,()=>x)))
];

export function evaluate(predict:(prompt:string)=>string|null){
  let literal=0,grounded=0,without=0,turns=0,retried=0,accepted=0,verified=0;
  for(const group of held){
    const plain=predict(signature+"apply the batch rule.");
    for(const [i,r] of [...group.evidence,...group.turns].entries()){
      const n=r.n;
      const task:Task={id:"held",prompt:r.prompt,output:"number",cases:[0,2,-9,1,n-1,n,n+1,200].map(x=>
        [x,[n+x,x-n,n*x,Math.min(x,n),2*x+2*n,n*x-4,x**2+n,x<n?0:x-n][i]!])};
      const answer=predict(r.prompt);
      const pass=score(task,answer).status==="pass";
      if(i<4){
        if(pass)grounded++;
        if(score(task,plain).status==="pass")without++;
      }else if(pass)turns++;
      if(!pass&&answer){
        const result=repair({...task,cases:task.cases.slice(0,2)},answer,predict);
        if(result.after)retried++;
        if(result.replacement){
          accepted++;
          if(result.method==="literal")literal++;
          if(score(task,result.replacement).status==="pass")verified++;
        }
      }
    }
  }
  return {grounded,without,turns,retried,accepted,literal,verified,
    application:application.map(t=>score(t,predict(t.prompt)))};
}
