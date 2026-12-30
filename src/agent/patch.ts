import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {chmodSync,lstatSync,realpathSync,readFileSync,writeFileSync,mkdtempSync,renameSync,rmSync} from "node:fs";
import {join,resolve} from "node:path";
import {tmpdir} from "node:os";
import ts from "typescript";

const recipes={
  trim:{
    before:"export function valid(text: string): boolean { return text.length > 0; }",
    after:"export function valid(text: string): boolean { return text.trim().length > 0; }",
    checks:'assert.equal(valid("  "),false); assert.equal(valid(""),false); assert.equal(valid(" item "),true);'
  },
  queue:{
    before:"export function fits(count: number): boolean { return count <= 32; }",
    after:"export function fits(count: number): boolean { return count < 32; }",
    checks:"assert.equal(fits(31),true); assert.equal(fits(32),false); assert.equal(fits(33),false);"
  }
};
type Recipe=keyof typeof recipes;

function isolated(source:string,checks:string){
  const temp=mkdtempSync(join(tmpdir(),"jc-check-"));
  try{
    // Only exact project-authored modules reach this runner. No project scripts or configuration.
    const output=ts.transpileModule(source,{reportDiagnostics:true,compilerOptions:{
      target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});
    if(output.diagnostics?.length)return false;
    const script='import assert from "node:assert/strict";\n'+output.outputText+"\n"+checks;
    const child=spawnSync(process.execPath,["--input-type=module","--max-old-space-size=64","-"],{
      cwd:temp,env:{},input:script,timeout:5000,maxBuffer:8192,killSignal:"SIGKILL",shell:false});
    return !child.error&&child.status===0;
  }finally{rmSync(temp,{recursive:true,force:true});}
}

function inspect(root:string,file:string,recipe:Recipe,undo:boolean){
  if(!root.trim()||!Object.hasOwn(recipes,recipe)||!/^([A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.ts$/.test(file))
    throw new Error("Invalid target");
  const base=resolve(root);
  if(lstatSync(base).isSymbolicLink()||!lstatSync(base).isDirectory())throw new Error("Invalid root");
  const path=join(realpathSync(base),file);
  const stat=lstatSync(path);
  if(realpathSync(path)!==path||!stat.isFile()||stat.nlink!==1||stat.size>512||
     (stat.mode&0o7111)!==0||stat.uid!==process.getuid?.())throw new Error("Unsafe file");
  const rule=recipes[recipe];
  const before=undo?rule.after:rule.before,after=undo?rule.before:rule.after;
  const bytes=readFileSync(path);
  const newline=bytes.at(-1)===10?"\n":"";
  if(!bytes.equals(Buffer.from(before+newline)))throw new Error("Unexpected content");
  const checks=undo?(recipe==="trim"?'assert.equal(valid("  "),true); assert.equal(valid(""),false);':'assert.equal(fits(32),true); assert.equal(fits(33),false);'):rule.checks;
  const approval=createHash("sha256").update(JSON.stringify([path,stat.dev,stat.ino,stat.mode,stat.mtimeMs,
    recipe,undo,before,after,newline,checks])).digest("hex");
  return {path,mode:stat.mode&0o777,approval,checks,before:before+newline,after:after+newline,
    diff:["--- a/"+file,"+++ b/"+file,"@@ -1 +1 @@","-"+before,"+"+after].join("\n")};
}

export function patch(root:string,file:string,recipe:Recipe,approval?:string,undo=false,additionalCheck?:()=>boolean){
  const state=inspect(root,file,recipe,undo);
  if(approval===undefined)return {status:"preview",diff:state.diff,checks:state.checks,approval:state.approval};
  if(approval!==state.approval)throw new Error("Approval mismatch");
  if(!isolated(state.after,state.checks))throw new Error("Candidate rejected");
  const temp=mkdtempSync(state.path+".stage-");
  try{
    const stage=join(temp,"candidate.ts");
    writeFileSync(stage,state.after,{flag:"wx",mode:state.mode});
    chmodSync(stage,state.mode);
    if(inspect(root,file,recipe,undo).approval!==approval)throw new Error("Changed target");
    renameSync(stage,state.path);
    try{
      const current=inspect(root,file,recipe,!undo);
      if(!isolated(current.before,state.checks)||(additionalCheck&&!additionalCheck()))throw new Error("Verification failed");
      return {status:undo?"restored":"applied",tests:"passed"};
    }catch{
      const current=inspect(root,file,recipe,!undo);
      if(current.before!==state.after)throw new Error("Manual review required");
      writeFileSync(stage,state.before,{flag:"wx",mode:state.mode});
      chmodSync(stage,state.mode);
      renameSync(stage,state.path);
      throw new Error("Verification failed and change rolled back");
    }
  }finally{rmSync(temp,{recursive:true,force:true});}
}
