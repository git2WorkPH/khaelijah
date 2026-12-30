// Each verb appears equally often with physical and abstract objects.
export function examples(verbs:string[],pairs:string[][],frames:string[]){
  return frames.flatMap(frame=>verbs.flatMap(verb=>pairs.flatMap(pair=>pair.map((object,i)=>({
    text:frame.replace("VERB",verb).replace("OBJECT",object),physical:i===0,verb
  })))));
}
const frames=["It VERB the OBJECT.","Today it VERB a OBJECT.","It still VERB one OBJECT."];
const objects=[["stone","thought"],["book","promise"],["key","idea"],["coin","secret"],["box","memory"],["ball","theory"],["cup","belief"],["bag","dream"]];
export const train=examples(["holds","keeps","carries","stores","contains","hides"],objects,frames);
export const valid=examples(["retains"],[["lamp","wish"],["ring","hope"]],frames);
export const familiar=examples(["bears","preserves","protects","loses"],objects,["Now it VERB the OBJECT."]);
export const novel=examples(["bears","preserves","protects","loses"],
  [["apple","opinion"],["shoe","plan"],["chair","feeling"],["bottle","fear"],["desk","doubt"],["pen","desire"],["hat","intention"],["spoon","concept"]],
  ["Now it VERB the OBJECT.","It VERB another OBJECT."]);
