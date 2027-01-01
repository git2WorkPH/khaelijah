import ts from "typescript";
import {compile} from "./function-grade.js";

// Compare parsed syntax, ignoring whitespace and comments. Never execute output.
const printer=ts.createPrinter({removeComments:true});
export function match(answer:string|null,reference:string){
  if(answer===null)return "truncated";
  if(!answer.trim()||answer.length>1024||/@ts-|\/\/\//i.test(answer))return "invalid";
  const source=compile(answer,true);
  if(!source)return "compile";
  const expected=ts.createSourceFile("reference.ts",reference,ts.ScriptTarget.ES2022,true);
  return printer.printFile(source)===printer.printFile(expected)?"match":"different";
}
