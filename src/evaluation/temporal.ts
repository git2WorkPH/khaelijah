import {holdout,type Pair} from "../training/temporal.js";
import {gate,normalize} from "./routing.js";

export function paired(rows:Pair[],predict:(q:string)=>string){
  let hits=0,both=0,invalid=0;
  for(const [positive,negative] of rows){
    const yes=normalize(predict(positive)),no=normalize(predict(negative));
    hits+=Number(yes==="yes")+Number(no==="no");
    both+=Number(yes==="yes"&&no==="no");
    invalid+=[yes,no].filter(a=>a!=="yes"&&a!=="no").length;
  }
  return {hits,total:rows.length*2,both,pairs:rows.length,invalid};
}

export function measure(predict:(q:string)=>string){
  const legacy=(task:Parameters<typeof gate>[0])=>gate(task).filter(([,q,a])=>normalize(predict(q))===a).length;
  return {
    order:paired(holdout.order,predict),
    questions:paired(holdout.questions,predict),
    chain:paired(holdout.chain,predict),
    phase10:{order:legacy("order"),state:legacy("state"),effect:legacy("effect"),each:24}
  };
}
