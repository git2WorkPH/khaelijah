import {DatabaseSync} from "node:sqlite";
import {checkpointHash} from "../training/checkpoint.js";
import {tasks,suite,qualification,type Task} from "../training/broad.js";

// Counterbalance the state direction and cover all three wordings for order.
export function gate(task:Task){
  if(task!=="state")return suite(task);
  const rows=qualification.filter(([t])=>t===task);
  return Array.from({length:12},(_,i)=>{
    const start=16*i+4*(i%2)+2*(Math.floor(i/2)%2);
    return [rows[start]!,rows[start+1]!];
  }).flat();
}
export const policy=checkpointHash({version:1,minimum:22,sets:tasks.map(gate)});
export type Candidate={parent:string;prior:string;run:string;hash:string};
export function assess(task:Task,candidate:Candidate,predict:(prompt:string)=>string){
  const rows=gate(task);
  const hits=rows.filter(([,q,a])=>normalize(predict(q))===a).length;
  return {task,candidate,policy,hits,total:rows.length,qualified:hits>=22,approval:checkpointHash({task,candidate,policy,hits})};
}
export function normalize(answer:string){return answer.trim().replace(/[.!?]$/,"").toLowerCase();}
export function allowed(task:Task,answer:string){
  return ({order:["yes","no"],state:["open","closed"],effect:["wet","dry"]})[task].includes(normalize(answer));
}

export class Routes{
  private db:DatabaseSync;
  constructor(path:string){
    this.db=new DatabaseSync(path);
    this.db.exec("CREATE TABLE IF NOT EXISTS routes(task TEXT PRIMARY KEY, current TEXT, previous TEXT) STRICT");
  }
  [Symbol.dispose](){this.db.close();}
  active(task:Task){
    const row=this.db.prepare("SELECT current FROM routes WHERE task=?").get(task);
    if(!row?.current)return;
    const r=JSON.parse(String(row.current));
    if(r.task!==task||r.policy!==policy||!Number.isInteger(r.hits)||r.hits<22||r.hits>24||
      r.approval!==checkpointHash({task,candidate:r.candidate,policy,hits:r.hits}))throw new Error("Invalid route");
    return r.candidate as Candidate;
  }
  promote(task:Task,candidate:Candidate,approval:string,predict:(q:string)=>string){
    const r=assess(task,candidate,predict);
    if(!r.qualified||r.approval!==approval)throw new Error("Not qualified or not approved");
    const result=this.db.prepare(`INSERT INTO routes VALUES(?,?,NULL)
      ON CONFLICT(task) DO UPDATE SET previous=current,current=excluded.current
      WHERE current IS NOT excluded.current`).run(task,JSON.stringify(r));
    if(!result.changes)throw new Error("Already active");
  }
  rollback(task:Task){
    const result=this.db.prepare("UPDATE routes SET current=previous,previous=NULL WHERE task=? AND current IS NOT NULL").run(task);
    if(!result.changes)throw new Error("Nothing to roll back");
  }
}
export async function route(task:Task,current:()=>Candidate|undefined,custom:(c:Candidate)=>string,local:()=>Promise<string>){
  let reason="not promoted";
  try{
    const c=current();
    if(c){
      const answer=normalize(custom(c));
      if(allowed(task,answer))return {model:"jc",answer};
      reason="invalid output";
    }
  }catch{reason="checkpoint unavailable";}
  try{
    const answer=normalize(await local());
    if(allowed(task,answer))return {model:"qwen2.5:7b",answer,reason};
  }catch{/* no other destinations */}
  return {model:"none",reason:"no valid local answer"};
}
