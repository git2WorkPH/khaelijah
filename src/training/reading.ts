import { windows } from "./prose.js";
import { AdamW,DEFAULT_ADAM } from "./optimizer.js";
import { checkpointHash } from "./checkpoint.js";
import type { State } from "./prose-state.js";

function examples(objects:string[]) {
  return objects.flatMap(object=>["red","blue","green","black","white","yellow"].flatMap(color=>[
    [`The ${object} is ${color}. What color is the ${object}?`,color],
    [`I saw a ${color} ${object}. What color was it?`,color],
    [`The ${object} is ${color}. What is ${color}?`,"the "+object]
  ] as const));
}
export const curriculum={
  train:examples(["door","wall","box","cup","hat","boat","book","ball","stone","coat","bag","car"]),
  validation:examples(["bell","bed"]),
  test:examples(["chair","lamp"])
};
export function adapt(s:State,parent:string) {
  const lines=(rows:typeof curriculum.train)=>rows.map(([q,a])=>q+" "+a+".");
  s.training=windows(lines(curriculum.train),s.lex,true);
  s.validation=windows(lines(curriculum.validation),s.lex,true);
  s.optimizer=new AdamW(s.model.parameters(),{...DEFAULT_ADAM,learningRate:0.0003});
  s.identity=checkpointHash({version:"reading-v1",base:s.identity,parent,curriculum,options:s.optimizer.options});
  s.best=s.anchor=Infinity;
  s.stale=0;
}
