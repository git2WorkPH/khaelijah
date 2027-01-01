import ts from "typescript";
import {compile} from "./function-grade.js";

// A separate constrained decoder for the single-parameter, single-positive-integer
// protocol. Infer the operation with the model. Bind only parsed parameter and
// literal spans, never a reference answer or a task-specific operation.
export function bind(prompt:string,predict:(text:string)=>string|null){
  const signature=/^TS function f\(([a-z]{1,8}):number\)\. /.exec(prompt);
  const numbers=prompt.match(/\d+/g);
  if(!signature||numbers?.length!==1||!/^[1-9]\d{0,5}$/.test(numbers[0]!)||/[-+.\w]\d|\d\.\d/.test(prompt.replace(numbers[0]!,"9")))return null;
  const name=signature[1]!;
  const input="TS function f(x:number). "+prompt.slice(signature[0].length).replace(new RegExp("\\b"+name+"\\b","g"),"x");
  const generated=predict(input)?.trim();
  if(!generated||generated.length>512||/@ts-|\/\/|\/\*/i.test(generated))return null;
  const source=compile(generated);
  const f=source?.statements[0];
  if(!source||source.statements.length!==1||!f||!ts.isFunctionDeclaration(f)||f.name?.text!=="f"||
    f.parameters.length!==1||f.parameters[0]!.name.getText(source)!=="x"||
    f.parameters[0]!.type?.kind!==ts.SyntaxKind.NumberKeyword||f.body?.statements.length!==1||
    !ts.isReturnStatement(f.body.statements[0]!))return null;
  const edits:{start:number,end:number,value:string}[]=[];
  let literals=0;
  function visit(node:ts.Node){
    if(ts.isIdentifier(node)&&node.text==="x")edits.push({start:node.getStart(source),end:node.end,value:name});
    if(ts.isNumericLiteral(node)&&node.text!=="0"){
      literals++;
      edits.push({start:node.getStart(source),end:node.end,value:numbers![0]!});
    }
    ts.forEachChild(node,visit);
  }
  visit(f);
  if(literals!==1)return null;
  let text=generated;
  for(const e of edits.reverse())text=text.slice(0,e.start)+e.value+text.slice(e.end);
  return text;
}
