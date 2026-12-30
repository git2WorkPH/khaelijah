import {lstatSync,readFileSync} from "node:fs";
import {prepare,original,line} from "./broad.js";
import {loadApple} from "./apple-state.js";
import {windows} from "./prose.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {checkpointHash} from "./checkpoint.js";

export type Pair=readonly [string,string]; // yes prompt and its no counterfactual
export function pairs(events:string[],novel=false){
  const order:Pair[]=[],questions:Pair[]=[],chain:Pair[]=[];
  for(const [i,a] of events.entries()){
    const b=events[(i+1)%events.length]!,c=events[(i+2)%events.length]!;
    const facts=(x:string,y:string)=>[
      `First ${x}. Then ${y}.`,`Before ${y}, ${x}.`,`After ${x}, ${y}.`
    ];
    const reverse=facts(b,a);
    for(const [j,f] of facts(a,b).entries()){
      const q=` Was "${a}" first?`;
      order.push([f+q,reverse[j]!+q]);
      const alt=novel?[` Did "${a}" come first?`,` Was "${a}" the first event?`]:
        [` Did "${a}" happen first?`,` Was "${a}" earlier?`];
      for(const ask of alt)questions.push([f+ask,reverse[j]!+ask]);
    }
    // Mix premise order so the first mention is not a reliable answer.
    for(const word of ["before","after"])for(const swap of [false,true]){
      function link(x:string,y:string){
        const parts=[x+" "+word+" "+c+".",c+" "+word+" "+y+"."];
        return (swap?parts.reverse():parts).join(" ")+` Was "${a}" first?`;
      }
      chain.push(word==="before"?[link(a,b),link(b,a)]:[link(b,a),link(a,b)]);
    }
  }
  return {order,questions,chain};
}
const train=pairs(["rain fell","wind rose","ice broke","a bell rang","snow fell","birds sang","a dog ran","day broke","fog lifted","a car left","night fell","a boat sank","a cat ran","water rose","a leaf fell","a fire died","a door shut","a star fell","a bird flew","a dog sat"]);
export const validation=pairs(["a boy ran","a cow ate","a bee flew","a fox hid"]);
export const holdout=pairs(["a wolf ran","a ship sank","a tree fell","a lamp lit","a frog hid","a duck swam","a kite rose","a drum rang"],true);
export const frozen=checkpointHash(holdout);
export function lines(set:typeof train){
  return Object.values(set).flat().flatMap(([yes,no])=>[yes+" yes.",no+" no."]);
}
export const rows=[...lines(train),...original.filter(([t],i)=>t==="order"?i%10<2:i%40<2).map(line)];
export function baseline(parent:string,prior:string,broad:string){
  if(!/^data\/broad-[a-zA-Z0-9]{6}$/.test(broad)||!lstatSync(broad).isDirectory())throw new Error("Invalid lineage");
  return loadApple(broad,prepare(parent,prior),"best");
}
export function temporal(parent:string,prior:string,broad:string){
  const s=baseline(parent,prior,broad);
  const check=lines(validation);
  const questions=new Set(rows.map(r=>r.split("?")[0]));
  if([...check,...lines(holdout)].some(r=>questions.has(r.split("?")[0])||s.lex.encode(r).length>=96))throw new Error("Invalid split");
  s.training=windows(rows,s.lex,true);
  if(s.training.length!==rows.length)throw new Error("Invalid length");
  s.validation=Object.values(validation).flatMap(group=>windows(group.flatMap(([y,n])=>[y+" yes.",n+" no."]),s.lex,true).slice(0,12));
  s.optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:0.00008});
  s.identity=checkpointHash({base:s.identity,source:readFileSync(broad+"/best.bin").subarray(0,32).toString("hex"),rows,check,frozen,options:s.optimizer.options});
  s.best=s.anchor=Infinity;s.stale=0;
  return s;
}
