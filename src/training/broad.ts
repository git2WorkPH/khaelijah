import {lstatSync,readFileSync} from "node:fs";
import {loadApple} from "./apple-state.js";
import {setup} from "./prose-state.js";
import {library} from "./books.js";
import {configure,training} from "./scale.js";
import {windows} from "./prose.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {checkpointHash} from "./checkpoint.js";

export const tasks=["order","state","effect"] as const;
export type Task=typeof tasks[number];
const events=["rain fell","snow melted","birds sang","wind rose","ice broke","fog lifted","water boiled","music stopped","night fell","day broke","a bell rang","a dog barked","a train left","a car stopped","a boat moved","a door opened","a light faded","a clock struck","a leaf fell","a fire faded"];
const objects="box gate window door jar book bag case bin shop park hall store room barn shed cabin office school market".split(" ");
const materials="cloth paper wool sand grass wood soil cotton stone clay chalk dust bark rope straw brick leather silk linen grain".split(" ");
export type Example=readonly [Task,string,string];
export function exercises(e:string[],o:string[],m:string[]){
  const rows:Example[]=[];
  for(const a of e)for(const b of e)if(a!==b){
    for(const fact of [`First ${a}. Then ${b}.`,`Before ${b}, ${a}.`,`After ${a}, ${b}.`]){
      rows.push(["order",fact+' Was "'+a+'" first?',"yes"],["order",fact+' Was "'+b+'" first?',"no"]);
    }
  }
  for(const item of o)for(const time of ["dawn","noon","night","lunch","sunset","sunrise","dusk","midnight"]){
    for(const [before,after] of [["open","closed"],["closed","open"]] as const){
      for(const fact of [`The ${item} was ${before}. At ${time} it was ${after}.`,`At ${time} the ${item} went from ${before} to ${after}.`]){
        rows.push(["state",fact+" How is it now?",after],["state",fact+" How was it earlier?",before]);
      }
    }
  }
  for(const item of m)for(const place of ["yard","garden","field","road","hill","porch","beach","farm","path","roof"]){
    const start=`Near the ${place}, the ${item} `;
    for(const fact of ["was soaked by rain.","fell into water.","was sprayed with water."])
      rows.push(["effect",start+fact+" Is it wet or dry?","wet"]);
    for(const fact of ["dried completely in the sun.","lost all its moisture.","was dried by heat."])
      rows.push(["effect",start+fact+" Is it wet or dry?","dry"]);
  }
  return rows;
}
export const original=exercises(events,objects,materials);
const validation=exercises(["fish swam","a cat slept","clouds parted","waves crashed"],["tent","lid"],["felt","plaster"]);
export const qualification=exercises(["a horn sounded","a kite flew","a lamp broke","a drum sounded"],["locker","museum","garage"],["velvet","canvas","gravel"]);
export function suite(task:Task){
  const group=qualification.filter(([t])=>t===task);
  // Sample whole pairs, keeping both labels and varying the subject.
  const stride=task==="effect"?6:2;
  return Array.from({length:12},(_,i)=>{
    const at=task==="order"?6*i+2*(i%3):Math.floor(i*group.length/(12*stride))*stride;
    const offset=task==="effect"?i%3:0;
    return [group[at+offset]!,group[at+offset+stride/2]!];
  }).flat();
}
export const suiteId=checkpointHash(tasks.map(suite));
export const line=([,q,a]:Example)=>q+" "+a+".";
export function prepare(parent:string,prior:string){
  if(!/^data\/apple-[a-zA-Z0-9]{6}$/.test(parent)||!/^data\/scale-[a-zA-Z0-9]{6}$/.test(prior)||
    ![parent,prior].every(p=>lstatSync(p).isDirectory()))throw new Error("Invalid lineage");
  const data=library();
  const s=loadApple(parent,setup(data,192),"best");
  const hash=(dir:string)=>readFileSync(dir+"/best.bin").subarray(0,32).toString("hex");
  configure(s,hash(parent));loadApple(prior,s,"best");
  const rows=[...original.map(line),...training.attributes.filter((_,i)=>i%8===0),...training.relations.filter((_,i)=>i%40===0)];
  const prose=windows(data.train,s.lex).slice(0,600);
  const corpus=[...data.train,...rows].join("\n").toLowerCase();
  if(qualification.some(([,q])=>corpus.includes(q.toLowerCase())))throw new Error("Evaluation overlap");
  const batches=windows(rows,s.lex,true);
  if(batches.length!==rows.length)throw new Error("Long example");
  for(const [i,b] of prose.entries())batches.splice(Math.floor(i*(rows.length+prose.length)/prose.length),0,b);
  s.training=batches;
  s.validation=tasks.flatMap(t=>windows(validation.filter(([k])=>k===t).map(line),s.lex,true).slice(0,16));
  s.optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:0.0001});
  s.identity=checkpointHash({version:1,base:s.identity,prior:hash(prior),rows,validation,suiteId,options:s.optimizer.options,
    order:batches.map(b=>[...b.inputs])});
  s.best=s.anchor=Infinity;s.stale=0;
  return s;
}
