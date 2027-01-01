import {lstatSync,readFileSync} from "node:fs";
import {setup as parent} from "./copy.js";
import {training,validation} from "./diverse-data.js";
import {batch} from "./diverse.js";
import {CausalDecoder} from "../model/trainable/decoder.js";
import {SeededRandom} from "../model/trainable/parameters.js";
import {evaluateLoss} from "./trainer.js";
import {loadApple} from "./apple-state.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {checkpointHash} from "./checkpoint.js";

export function retention(copy:number,prior:number,baseline:number){
  if(![copy,prior,baseline].every(x=>x>0&&Number.isFinite(x)))throw new Error("Invalid metric");
  return prior<=baseline*1.05?(copy+prior)/2:Infinity;
}
export function setup(args:string[]){
  const root=args[6],mode=args[7];
  if(args.length!==8||!root||!/^data\/copy-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory()||
    (mode!=="pointer"&&mode!=="control"))throw new Error("Expected seven roots and pointer or control");
  const s=parent(args.slice(0,6));
  loadApple(root,s,"best");
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Checkpoint mismatch");
  const prior=validation.map(r=>batch(r,s.lex));
  const baseline=evaluateLoss(s.model,prior);
  const model=new CausalDecoder({...s.model.config,pointer:mode==="pointer"},s.model.vocabularySize);
  for(const old of s.model.parameters())model.parameters().find(p=>p.name===old.name)!.values.set(old.values);
  const replay=training.filter((_,i)=>i%8===Math.floor(i/80)%8);
  const order=[...s.training,...replay.map(r=>batch(r,s.lex))];
  const rng=new SeededRandom(26);
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(rng.next()*(i+1));
    [order[i],order[j]]=[order[j]!,order[i]!];
  }
  const source=readFileSync(root+"/best.bin").subarray(0,32).toString("hex");
  const optimizer=new AdamW(model.parameters(),{...DEFAULT_ADAM,learningRate:0.00025});
  const identity=checkpointHash({source,base:s.identity,mode,replay,validation,seed:26,version:1,options:optimizer.options});
  return {...s,model,training:order,optimizer,identity,prior,baseline,best:Infinity,anchor:Infinity,stale:0};
}
