// Original fictional text authored for JC Model. No external material.
import { SeededRandom } from "../model/trainable/parameters.js";
import { Subword } from "../model/trainable/subword.js";

export class WordBoundary extends Subword {
  override encode(text:string) {
    return (text.match(/[A-Za-z]+|[^A-Za-z]/gu)??[]).flatMap(piece=>super.encode(piece));
  }
}
export function englishTokenizer(texts:string[],version:string) {
  if(version==="english-v1") return Subword.fit(texts);
  if(version!=="english-v2") throw new Error("Unknown English tokenizer");
  const words=texts.flatMap(text=>text.match(/[A-Za-z]+/g)??[]);
  return new WordBoundary(Subword.fit(words).merges);
}

const animals=["rabbit","fox","dog","cat","mouse","squirrel","duck","goat"];
const people=["baker","gardener","farmer","teacher","painter","sailor","cook","shopkeeper"];
const times=["At dawn","After lunch","One morning","Before sunset","At noon","When the storm ended","On Sunday","Later that day"];
const places=["by the river","near the gate","under the tree","beside the path","behind the barn","in the garden","on the hill","near the pond"];
const colors=["red","green","blue","yellow","white","brown","black","purple"];
const objects=["basket","box","bag","cup","book","hat","ball","kite"];
const weather=[
  ["The rain stopped","the sun came out"],["The wind blew","the leaves danced"],
  ["The sky grew dark","the stars appeared"],["The snow melted","the path was clear"],
  ["The sun rose","the birds began to sing"],["The clouds parted","the moon came out"],
  ["The day grew warm","the children went outside"],["The fog lifted","the hills came into view"]
];

export function corpus() {
  const rows=new Set<string>();
  for(let i=0;i<8;i++) for(let j=0;j<8;j++) for(let k=0;k<8;k++) {
    const a=animals[i],p=people[i],t=times[k],place=places[j],item=colors[j]+" "+objects[k];
    const friend=animals[(i+j+1)%8];
    const [cause,effect]=weather[j]!;
    const sentences=[
      t+", the "+a+" rested "+place+".",
      t+", the "+p+" walked home from the "+["park","market","lake","beach","farm","village","shop","school"][j]+".",
      "The "+a+" found a "+item+". It was lying on the grass.",
      "The "+p+" carried a "+item+" home.",
      "The "+p+" put a "+item+" on the table.",
      "A little "+a+" sat "+place+". It watched the clouds.",
      "The "+a+" saw a "+friend+" "+places[k]+".",
      "The "+p+" saw a "+animals[j]+" "+places[k]+".",
      "Where was the "+a+"? It was "+place+".",
      "What did the "+p+" find? A "+item+".",
      "The "+a+" was tired. It fell asleep "+place+".",
      "The "+p+" was thirsty. The "+p+" drank some water.",
      cause+", and "+effect+".",
      "The "+p+" opened the door. A "+animals[j]+" came in.",
      "A little bird landed on the "+colors[i]+" "+objects[k]+".",
      "The "+p+" lost a "+item+". A child found it.",
      "The "+a+" ran "+place+". Then it stopped to rest.",
      "The "+p+" looked for a "+item+" "+places[i]+"."
    ];
    for(const line of sentences) rows.add(line);
  }
  const random=new SeededRandom(2026);
  const all=[...rows];
  for(let i=all.length-1;i>0;i--) {
    const j=Math.floor(random.next()*(i+1));
    [all[i],all[j]]=[all[j]!,all[i]!];
  }
  return {train:all.slice(96),validation:all.slice(0,96)};
}
