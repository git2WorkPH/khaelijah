import { BOS,EOS } from "../model/trainable/tokenizer.js";
import { size,context } from "../training/prose.js";
import type { State } from "../training/prose-state.js";
import { reading,endings } from "./prose.js";

export function complete(s:State,prompt:string) {
  const ids=[BOS,...s.lex.encode(prompt)];
  if(ids.length>=context) throw new Error("Prompt too long");
  let answer="";
  for(let i=0;i<32;i++) {
    const inputs=Int32Array.from(ids.slice(-context)),n=inputs.length;
    const logits=s.model.forward({inputs,targets:new Int32Array(n),targetMask:new Uint8Array(n),
      batchSize:1,sequenceLength:n},false).logits.slice(-size);
    if(!logits.every(Number.isFinite)) throw new Error("Invalid logits");
    let best=EOS;
    for(let j=32;j<size;j++) if((j<=126||j>=259)&&logits[j]!>logits[best]!)best=j;
    if(best===EOS)break;
    answer+=s.lex.piece(best);
    ids.push(best);
    if(/[.!?]$/.test(answer))break;
  }
  return answer;
}
export function score(generate:(prompt:string)=>string,train:string[]) {
  const normalize=(s:string)=>s.toLowerCase().replace(/[.!?]$/,"").trim();
  const corpus=train.join("\n").toLowerCase();
  const comprehension=reading.map(([prompt,expected])=>{
    const answer=generate(prompt);
    return {prompt,expected,answer,pass:normalize(answer)===expected};
  });
  const stories=endings.map(([prompt,expected])=>{
    const answer=generate(prompt);
    const overlap=corpus.includes((prompt+answer).toLowerCase());
    // Require a complete ending, not merely a matching keyword in gibberish.
    const valid:Record<string,string[]>={
      water:["drank water","drank some water","went to find water","looked for water"],
      fell:["fell","fell down","fell to the ground"],sleep:["sleep"],life:["life"],
      move:["move"],up:["up"]
    };
    const pass=!overlap && /^ .+[.!]$/.test(answer) && valid[expected]!.includes(normalize(answer));
    return {prompt,expected,answer,overlap,pass};
  });
  const correct=comprehension.filter(r=>r.pass).length,coherent=stories.filter(r=>r.pass).length;
  return {correct,coherent,qualified:correct>=6&&coherent>=5,comprehension,stories};
}
