import ts from "typescript";
import {compile} from "./function-grade.js";
import type {Example} from "../training/diverse-data.js";

// Interpret only a small expression grammar. Never execute generated source.
function interpret(expr:ts.Expression,x:unknown,local?:{id:string,value:number}):unknown{
  const read=(e:ts.Expression)=>interpret(e,x,local);
  if(ts.isParenthesizedExpression(expr))return read(expr.expression);
  if(ts.isNumericLiteral(expr))return Number(expr.text);
  if(ts.isIdentifier(expr)){
    if(expr.text===local?.id)return local.value;
    if(expr.text==="x")return x;
  }
  if(ts.isPrefixUnaryExpression(expr)&&expr.operator===ts.SyntaxKind.MinusToken){
    const n=read(expr.operand);
    if(typeof n==="number")return -n;
  }
  if(ts.isPropertyAccessExpression(expr)&&expr.name.text==="value"){
    const obj=read(expr.expression);
    if(obj&&typeof obj==="object"&&"value" in obj)return obj.value;
  }
  if(ts.isBinaryExpression(expr)){
    const a=read(expr.left),b=read(expr.right);
    if(typeof a==="number"&&typeof b==="number"){
      switch(expr.operatorToken.kind){
        case ts.SyntaxKind.PlusToken:return a+b;
        case ts.SyntaxKind.MinusToken:return a-b;
        case ts.SyntaxKind.GreaterThanEqualsToken:return a>=b;
        case ts.SyntaxKind.GreaterThanToken:return a>b;
        case ts.SyntaxKind.LessThanEqualsToken:return a<=b;
        case ts.SyntaxKind.LessThanToken:return a<b;
      }
    }
  }
  if(ts.isConditionalExpression(expr)){
    const condition=read(expr.condition);
    if(typeof condition==="boolean")return read(condition?expr.whenTrue:expr.whenFalse);
  }
  if(ts.isCallExpression(expr)&&ts.isPropertyAccessExpression(expr.expression)){
    const target=expr.expression.expression,op=expr.expression.name.text,args=expr.arguments;
    if(ts.isIdentifier(target)&&target.text==="Math"&&op==="min"&&args.length===2){
      const a=read(args[0]!),b=read(args[1]!);
      if(typeof a==="number"&&typeof b==="number")return Math.min(a,b);
    }
    const v=read(target);
    if(typeof v==="string"){
      if(op==="trim"&&!args.length)return v.trim();
      if((op==="slice"||op==="substring")&&args.length>=1&&args.length<=2){
        const a=read(args[0]!),b=args[1]?read(args[1]):undefined;
        if(typeof a==="number"&&(typeof b==="number"||b===undefined))return v[op](a,b);
      }
    }
    const fn=args[0];
    if(!local&&Array.isArray(v)&&args.length===1&&fn&&ts.isArrowFunction(fn)&&!fn.modifiers&&
      fn.parameters.length===1&&ts.isExpression(fn.body)){
      const param=fn.parameters[0]!,body=fn.body;
      if(ts.isIdentifier(param.name)&&!param.initializer&&!param.dotDotDotToken){
        const id=param.name.text;
        const apply=(value:number)=>interpret(body,x,{id,value});
        if(op==="map")return v.map(apply);
        if(op==="filter")return v.filter(apply);
      }
    }
  }
  throw new Error("Unsupported expression");
}
export function behavior(r:Example,answer:string|null){
  if(!answer||answer.length>800||/\/\/|\/\*/.test(answer))return false;
  try{
    const file=compile(answer,true),f=file?.statements[0];
    if(!file||file.statements.length!==1||!f||!ts.isFunctionDeclaration(f)||f.modifiers||f.asteriskToken||
      f.name?.text!=="f"||f.typeParameters||f.parameters.length!==1||f.body?.statements.length!==1)return false;
    const p=f.parameters[0]!,ret=f.body.statements[0]!;
    if(p.getText(file).replace(/\s/g,"")!==r.prompt.split("(")[1]!.split(")")[0]||
      !ts.isReturnStatement(ret)||!ret.expression)return false;
    const n=Number(r.prompt.match(/\d+/)![0]);
    const values=[-1,0,n-1,n,n+0.5,n+1,n+20];
    const inputs=r.prompt.includes(":string")?["","  hi "," a"+"b".repeat(n+8)+"c ","abc".repeat(n)]:
      r.prompt.includes("number[]")?[[],values,[n,n,-5]]:values.map(value=>({value}));
    const ref=ts.createSourceFile("expected.ts",r.answer,ts.ScriptTarget.ES2022,true);
    const expected=((ref.statements[0] as ts.FunctionDeclaration).body!.statements[0] as ts.ReturnStatement).expression!;
    for(const input of inputs){
      if(JSON.stringify(interpret(ret.expression,input))!==JSON.stringify(interpret(expected,input)))return false;
    }
    return true;
  }catch{return false;}
}
