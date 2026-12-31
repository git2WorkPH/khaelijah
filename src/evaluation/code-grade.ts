import ts from "typescript";
import type {Task,Kind} from "./code-tasks.js";

type Value=number|boolean;
type Expr={kind:Kind,read:(x:number)=>Value};
const num=(read:(x:number)=>number):Expr=>({kind:"number",read});
const bool=(read:(x:number)=>boolean):Expr=>({kind:"boolean",read});
const K=ts.SyntaxKind;
function reject():never{throw new Error("Unsupported expression");}

// Only interpret the listed pure nodes. Never emit or run model text.
export function parse(text:string){
  const source=text.trim().replace(/;$/,"");
  if(!source||source.length>256||!/^[a-zA-Z0-9_ \t\r\n()+*/%!,.:?&|=<>-]+$/.test(source)||/\/[*\/]/.test(source))reject();
  const file=ts.createSourceFile("answer.ts",source,ts.ScriptTarget.ES2022,true,ts.ScriptKind.TS);
  if((file as ts.SourceFile&{parseDiagnostics:readonly ts.Diagnostic[]}).parseDiagnostics.length||file.statements.length!==1)reject();
  const statement=file.statements[0]!;
  if(!ts.isExpressionStatement(statement))reject();
  let count=0,conditional=false,absolute=false;
  function visit(node:ts.Expression):Expr{
    if(++count>64)reject();
    if(ts.isParenthesizedExpression(node))return visit(node.expression);
    if(ts.isIdentifier(node)&&node.text==="x")return num(x=>x);
    if(ts.isNumericLiteral(node)&&Number.isFinite(Number(node.text)))return num(()=>Number(node.text));
    if(node.kind===K.TrueKeyword||node.kind===K.FalseKeyword)return bool(()=>node.kind===K.TrueKeyword);
    if(ts.isPrefixUnaryExpression(node)){
      const a=visit(node.operand);
      if(node.operator===K.ExclamationToken&&a.kind==="boolean")return bool(x=>!a.read(x));
      if(node.operator===K.MinusToken&&a.kind==="number")return num(x=>-Number(a.read(x)));
    }
    if(ts.isConditionalExpression(node)){
      conditional=true;
      const c=visit(node.condition),a=visit(node.whenTrue),b=visit(node.whenFalse);
      if(c.kind!=="boolean"||a.kind!==b.kind)reject();
      return {kind:a.kind,read:x=>c.read(x)?a.read(x):b.read(x)};
    }
    if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)){
      const f=node.expression;
      if(!ts.isIdentifier(f.expression)||f.expression.text!=="Math"||node.typeArguments||node.questionDotToken||f.questionDotToken)reject();
      const args=node.arguments.map(visit);
      if(args.some(a=>a.kind!=="number"))reject();
      const name=f.name.text;
      if(name==="abs")absolute=true;
      if((name==="max"||name==="min")&&args.length>=2)return num(x=>Math[name](...args.map(a=>Number(a.read(x)))));
      if((name==="abs"||name==="ceil"||name==="floor"||name==="round")&&args.length===1)
        return num(x=>Math[name](Number(args[0]!.read(x))));
    }
    if(ts.isBinaryExpression(node)){
      const a=visit(node.left),b=visit(node.right);
      if(a.kind!==b.kind)reject();
      const op=node.operatorToken.kind;
      if(op===K.EqualsEqualsEqualsToken)return bool(x=>a.read(x)===b.read(x));
      if(op===K.ExclamationEqualsEqualsToken)return bool(x=>a.read(x)!==b.read(x));
      if(a.kind==="boolean"){
        if(op===K.AmpersandAmpersandToken)return bool(x=>Boolean(a.read(x)&&b.read(x)));
        if(op===K.BarBarToken)return bool(x=>Boolean(a.read(x)||b.read(x)));
        reject();
      }
      const l=(x:number)=>Number(a.read(x)),r=(x:number)=>Number(b.read(x));
      switch(op){
        case K.PlusToken:return num(x=>l(x)+r(x));
        case K.MinusToken:return num(x=>l(x)-r(x));
        case K.AsteriskToken:return num(x=>l(x)*r(x));
        case K.SlashToken:return num(x=>l(x)/r(x));
        case K.PercentToken:return num(x=>l(x)%r(x));
        case K.LessThanToken:return bool(x=>l(x)<r(x));
        case K.GreaterThanToken:return bool(x=>l(x)>r(x));
        case K.LessThanEqualsToken:return bool(x=>l(x)<=r(x));
        case K.GreaterThanEqualsToken:return bool(x=>l(x)>=r(x));
      }
    }
    return reject();
  }
  const expr=visit(statement.expression);
  return {...expr,conditional,absolute};
}
export function grade(task:Task,text:string){
  let expr:ReturnType<typeof parse>;
  try{expr=parse(text);}catch{return {id:task.id,status:"unsupported",hits:0};}
  if(expr.kind!==task.output)return {id:task.id,status:"type",hits:0};
  if(task.id==="simplify"&&expr.conditional||task.id==="refactor"&&(!expr.absolute||expr.conditional))
    return {id:task.id,status:"structure",hits:0};
  const hits=task.cases.filter(([x,want])=>{
    const got=expr.read(x);
    return typeof want==="number"?Math.abs(Number(got)-want)<1e-9:got===want;
  }).length;
  return {id:task.id,status:hits===task.cases.length?"pass":"wrong",hits};
}
