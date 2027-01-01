import {row} from "../training/copy-data.js";
import {checkpointHash} from "../training/checkpoint.js";
import {budget,digest as prior} from "./diverse-tasks.js";
const terms=["increment x by N","deduct N from x","multiply N and x","find x modulo N",
  "does x exceed N","is x no more than N","choose the smaller of N and x",
  "choose the larger of N and x","increase the magnitude of x by N","return N instead of zero"];
export const probes=Array.from({length:20},(_,i)=>{
  const id=i%10,name=["qexi","vuzon","keb","jom","zilu"][i%5]!,n=971+i;
  const a=row(id,n,name,-1),b=row(id,n,"x",-1);
  const novel=terms[id]!.replace("N",String(n)).replace(/\bx\b/g,name);
  return {number:b,joint:a,semantic:{...a,prompt:a.prompt.split(". ")[0]!+". "+novel+"."}};
});
export const digest=checkpointHash({probes,budget,prior});
