import {recall,transfer,type build} from "../training/memorization.js";
import {paired} from "./temporal.js";
import {complete} from "./prose-score.js";
import type {Pair} from "../training/temporal.js";

// Keep the two events and ask about the other one. Reverse the answer key.
export function switched([yes,no]:Pair):Pair{
  const second=yes.split(". Then ")[1]!.split(". Was ")[0]!;
  const change=(q:string)=>q.replace(/"[^"]+"/,'"'+second+'"');
  return [change(no),change(yes)];
}
export function measure(s:ReturnType<typeof build>){
  const seen=recall.slice(0,s.training.length);
  const predict=(q:string)=>complete(s,q);
  const meanTokens=seen.flat().reduce((sum,q)=>sum+s.lex.encode(q).length,0)/(2*seen.length);
  return {meanTokens,recall:paired(seen,predict),switched:paired(seen.map(switched),predict),transfer:paired(transfer,predict)};
}
