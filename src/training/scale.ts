import {windows} from "./prose.js";
import {AdamW,DEFAULT_ADAM} from "./optimizer.js";
import {checkpointHash} from "./checkpoint.js";
import type {State} from "./prose-state.js";

export const colors=["red","blue","green","white","black","yellow"];
const items="cup boat hat bag tree wall ball coat door fish car book jar mug bell desk pot shoe bed pan key plate chair lamp kite leaf box stone ring pen clock fork spoon coin dish tray bin drum sock tent flag pear shell star bike train jug rope".split(" ");
const positions=["above","below","near","behind"];
export function corpus(objects:string[]){
  const attributes:string[]=[],relations:string[]=[];
  for(const [i,item] of objects.entries()){
    for(const color of colors){
      const fact="The "+item+" is "+color+". ";
      for(const question of ["What color is it?","Which color is the "+item+"?","What is its color?"])
        attributes.push(fact+question+" "+color+".");
      for(const guess of colors){
        attributes.push(fact+"Is it "+guess+"? "+(guess===color?"yes":"no")+".");
        if(guess!==color)attributes.push(fact+"Is the "+item+" "+color+" or "+guess+"? "+color+".",
          fact+"Is the "+item+" "+guess+" or "+color+"? "+color+".");
      }
    }
    for(const other of objects)if(other!==item){
      for(const [j,pos] of positions.entries()){
        const fact="The "+item+" is "+pos+" the "+other+". ";
        const wrong=positions[(j+1+i%3)%4]!;
        relations.push(fact+"Where is the "+item+" relative to the "+other+"? "+pos+".",
          fact+"Is it "+pos+" the "+other+"? yes.",fact+"Is it "+wrong+" the "+other+"? no.");
      }
    }
  }
  return {attributes,relations};
}
export const training=corpus(items);
const validation=corpus(["can","rug","rock","brush"]);
export const probes=Object.freeze(["vase","flute","drill","crown","ladder","shelf"].flatMap((item,i)=>{
  const c=colors[i]!,wrong=colors[(i+1)%6]!,pos=positions[i%4]!;
  return [
    ["color",`The ${item} is ${c}. What color is it?`,c],
    ["choice",`The ${item} is ${c}. Is the ${item} ${i%2?c:wrong} or ${i%2?wrong:c}?`,c],
    ["spatial",`The ${item} is ${pos} the gate. Where is the ${item} relative to the gate?`,pos],
    ["verify",`The ${item} is ${pos} the gate. Is it ${i%2?pos:positions[(i+1)%4]} the gate?`,i%2?"yes":"no"],
    ["reworded",`I painted the ${item} ${c}. Name its color?`,c],
    ["negation",`The ${item} is ${c}. Is it not ${i%2?c:wrong}?`,i%2?"no":"yes"]
  ] as const;
}));
export const benchmark=checkpointHash(probes);
export function configure(s:State,parent:string){
  const rows=[...training.attributes,...training.relations];
  if(new Set(rows).size!==rows.length||rows.some(t=>probes.some(([,q])=>t.startsWith(q))))throw new Error("Overlap");
  s.training=windows(rows,s.lex,true);
  if(s.training.length!==rows.length)throw new Error("Context limit");
  s.validation=[...windows(validation.attributes,s.lex,true).slice(0,24),...windows(validation.relations,s.lex,true).slice(0,24)];
  s.optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:0.0002});
  s.identity=checkpointHash({version:"scale-1",base:s.identity,parent,training,validation,benchmark,options:s.optimizer.options});
  s.best=s.anchor=Infinity;s.stale=0;
}
