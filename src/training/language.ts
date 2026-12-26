import { expandedDataset } from "./defense-v2.js";
import { Subword } from "../model/trainable/subword.js";
import { BOS,EOS,PAD } from "../model/trainable/tokenizer.js";
import type { Batch } from "../model/trainable/decoder.js";

export const english=[
  "The sun rises over the hill.","Rain fills the pond.","A child reads a book.","Birds fly above the trees.",
  "The train arrives at noon.","We walk home after class.","A small boat crosses the lake.","The wind moves the leaves.",
  "What is on the table? A cup.","Who is singing? The choir.","Where is the key? In the drawer.","When do we eat? At noon.",
  "The blue door is open.","The red door is closed.","She writes a short letter.","He sends a reply.",
  "If it rains, take a coat.","If you are tired, rest.","When the bell rings, wait.","Before you leave, check the time.",
  "First read the note. Then reply.","Some books are old.","The box holds three pens.","One pen is missing.",
  "We compare two maps.","Both roads lead home.","The bridge crosses a river.","A path leads to the garden.",
  "Which bag is empty? The green one.","Why stop? The light is red.","How do we agree? Ask both sides.","Who can help? Ask a teacher."
];
export function prepare() {
  const docs=expandedDataset().documents;
  const train=docs.filter(d=>d.split==="train").map(d=>d.text);
  const validation=docs.filter(d=>d.split==="validation").map(d=>d.text);
  const tokenizer=Subword.fit([...english,...train]);
  return {tokenizer,train,validation};
}
export function makeBatches(texts:string[],tokenizer:Subword,instruction:boolean):Batch[] {
  const result:Batch[]=[];
  for(let i=0;i<texts.length;i+=4) {
    const rows=texts.slice(i,i+4).map(text=>{
      const split=instruction?text.indexOf("?")+1:0;
      if (instruction&&!split) throw new Error("Question required");
      const prefix=tokenizer.encode(text.slice(0,split));
      return {start:prefix.length,ids:[BOS,...prefix,...tokenizer.encode(text.slice(split)),EOS]};
    });
    const n=Math.max(...rows.map(r=>r.ids.length-1));
    if(n>64) throw new Error("Context exceeded");
    const inputs=new Int32Array(n*rows.length).fill(PAD),targets=inputs.slice(),targetMask=new Uint8Array(inputs.length);
    rows.forEach(({ids,start},j)=>{
      inputs.set(ids.slice(0,-1),j*n);
      targets.set(ids.slice(1),j*n);
      targetMask.fill(1,j*n+start,j*n+ids.length-1);
    });
    result.push({inputs,targets,targetMask,batchSize:rows.length,sequenceLength:n});
  }
  return result;
}
