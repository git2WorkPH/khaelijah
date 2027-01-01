import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import ts from "typescript";
import {checkpointHash} from "./checkpoint.js";
import {score} from "../evaluation/function-grade.js";
import type {Task} from "../evaluation/code-tasks.js";

// Local-only allowlist. This does not authorize other versions, files or web sources.
export const permit=Object.freeze({
  package:"typescript",version:"5.7.3",license:"Apache-2.0",trainingAllowed:true,
  file:"lib/typescript.js",copyright:"Microsoft Corporation",
  sourceHash:"0fba5508ecbe50cd00a45f132a76582fb22a4ec55769fd3d794fd0e026f9fb67",
  licenseHash:"a7d00bfd54525bc694b6e32f64c7ebcf5e6b7ae3657be5cc12767bce74654a47"
});
const resolve=createRequire(import.meta.url).resolve;
function hash(file:string){return createHash("sha256").update(readFileSync(file)).digest("hex");}
export function checkRights(record:Record<keyof typeof permit,string|boolean>){
  if(!record.trainingAllowed||checkpointHash(record)!==checkpointHash(permit))throw new Error("Training source not approved");
}
const entries=[
  ["isAnyDirectorySeparator","directory separator","47 or 92"],
  ["isSingleOrDoubleQuote","quote character","39 or 34"],
  ["isComment","comment token","2 or 3"],
  ["isBinaryLogicalOperator","binary logical operator","56 or 57"],
  ["isKeyword","keyword token","83 through 165 inclusive"],
  ["isTrivia","trivia token","2 through 7 inclusive"],
  ["isPunctuation","punctuation token","19 through 79 inclusive"],
  ["isAssignmentOperator","assignment operator","64 through 79 inclusive"],
  ["isLineBreak","line break","10, 13, 8232 or 8233"],
  ["isLogicalOrCoalescingAssignmentOperator","logical or coalescing assignment","76, 77 or 78"]
] as const;

const extra=[
  ["isTokenKind","token kind","0 through 165 inclusive"],
  ["isCompoundAssignment","compound assignment","65 through 79 inclusive"],
  ["isCommaToken","comma token","28"],
  ["isColonToken","colon token","59"],
  ["isAsteriskToken","asterisk token","42"],
  ["isIdentifier","identifier","80"],
  ["isBigIntLiteral","big int literal","10"],
  ["isCaseKeyword","case keyword","84"],
  ["isDefaultModifier","default modifier","90"],
  ["isAsyncModifier","async modifier","134"],
  ["isImportKeyword","import keyword","102"],
  ["isAwaitKeyword","await keyword","135"],
  ["isExclamationToken","exclamation token","54"],
  ["isExportModifier","export modifier","95"],
  ["isAbstractModifier","abstract modifier","128"],
  ["isAccessorModifier","accessor modifier","129"],
  ["isDotDotDotToken","dot dot dot token","26"],
  ["isEqualsGreaterThanToken","equals greater than token","39"]
] as const;

export function material(expanded=false){
  const meta=JSON.parse(readFileSync(resolve("typescript/package.json"),"utf8"));
  checkRights({...permit,package:meta.name,version:meta.version,license:meta.license,
    sourceHash:hash(resolve("typescript")),licenseHash:hash(resolve("typescript/LICENSE.txt"))});
  return (expanded?[...entries,...extra]:entries).map(([id,label,rule])=>{
    const fn=(ts as unknown as Record<string,(x:number)=>boolean>)[id]!;
    const source=Function.prototype.toString.call(fn);
    const m=source.match(/^function \w+\((\w+)\) \{\s*return ([^;]+);\s*\}$/);
    if(!m)throw new Error("Unexpected compiler function");
    const node=m[2]!.startsWith(m[1]+".kind === ");
    const body=node?m[2]!.replace(m[1]+".kind","x"):m[2]!;
    const expr=body.replace(/\s*\/\*.*?\*\//g,"").replace(new RegExp("\\b"+m[1]+"\\b","g"),"x");
    const answer=" function f(x:number){return "+expr+";}";
    const request="is x a "+label+" ("+rule+")";
    const prompt="TS function f(x:number). "+request+".";
    const inputs=[...Array.from({length:170},(_,i)=>i-1),8231,8232,8233,8234];
    const invoke=node?(x:number)=>(fn as unknown as (n:{kind:number})=>boolean)({kind:x}):fn;
    const task:Task={id,prompt,output:"boolean",cases:inputs.map(x=>[x,invoke(x)])};
    if(score(task,answer).status!=="pass")throw new Error("Compiler equivalence failed");
    return {id,label,rule,answer,prompt,task};
  });
}
