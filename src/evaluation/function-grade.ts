import ts from "typescript";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {grade} from "./code-grade.js";
import type {Task} from "./code-tasks.js";

const library=readFileSync(createRequire(import.meta.url).resolve("typescript/lib/lib.es5.d.ts"),"utf8");
const iterable=["symbol","iterable"].map(name=>readFileSync(createRequire(import.meta.url).resolve("typescript/lib/lib.es2015."+name+".d.ts"),"utf8")).join("\n");
export function compile(source:string,arrays=false){
  const options:ts.CompilerOptions={strict:true,noEmit:true,noResolve:true,noLib:true,types:[],skipLibCheck:true,target:ts.ScriptTarget.ES2022};
  const files=new Map([["answer.ts",source],["lib.d.ts",arrays?library+"\n"+iterable:library]]);
  const program=ts.createProgram([...files.keys()],options,{
    getSourceFile(name){
      const value=files.get(name);
      return value===undefined?undefined:ts.createSourceFile(name,value,ts.ScriptTarget.ES2022,true);
    },
    fileExists:name=>files.has(name),readFile:name=>files.get(name),writeFile(){},
    getDefaultLibFileName:()=>"lib.d.ts",getCurrentDirectory:()=>"",getDirectories:()=>[],
    getCanonicalFileName:n=>n,useCaseSensitiveFileNames:()=>true,getNewLine:()=>"\n"
  });
  if(!ts.getPreEmitDiagnostics(program).length)return program.getSourceFile("answer.ts");
}

export function score(task:Task,answer:string|null){
  const fail=(status:string,format="none",compiled=false)=>({id:task.id,status,format,compiled,hits:0});
  if(answer===null)return fail("truncated");
  const raw=answer.trim();
  if(!raw||raw.length>4096)return fail("format");
  const fence=raw.match(/```(?:ts|typescript)?[ \t]*\r?\n([^`]+?)```/i);
  if(raw.includes("```")&&(!fence||raw.split("```").length!==3))return fail("format");
  const format=!fence?"raw":fence[0]===raw?"fenced":"mixed";
  const source=fence?.[1]??raw;
  if(source.length>1024||/@ts-|\/\/\//i.test(source))return fail("format",format);
  const file=compile(source);
  if(!file)return fail("compile",format);
  const f=file.statements[0],bad=fail("shape",format,true);
  if(file.statements.length!==1||!f||!ts.isFunctionDeclaration(f)||f.name?.text!=="f"||
    f.modifiers?.some(m=>m.kind!==ts.SyntaxKind.ExportKeyword)||f.asteriskToken||f.typeParameters||
    f.parameters.length!==1||f.body?.statements.length!==1)return bad;
  const x=f.parameters[0]!,stmt=f.body.statements[0]!;
  if(!ts.isIdentifier(x.name)||x.name.text!=="x"||x.type?.kind!==ts.SyntaxKind.NumberKeyword||
    x.questionToken||x.initializer||x.dotDotDotToken||!ts.isReturnStatement(stmt)||!stmt.expression)return bad;
  return {...grade(task,stmt.expression.getText(file)),format,compiled:true};
}
