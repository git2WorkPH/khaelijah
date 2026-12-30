import {constants,closeSync,fstatSync,lstatSync,openSync,readFileSync,readdirSync,realpathSync} from "node:fs";
import {join,posix,resolve,parse} from "node:path";
import ts from "typescript";

const blocked=/secret|credential|passwd|auth[-_]?key|connection[-_]?string|client[-_]?id|access[-_]?key|password|private[-_]?key|api[-_]?key|token|\.env|certificate|personal|\.local\./i;
const exclude=new Set(["node_modules","vendor","build","dist","coverage","data","out","target","generated"]);
const safe=/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,119}$/;
export interface Entry {file:string;symbols:{name:string;line:number;kind:string}[];dependencies:string[]}

export function indexRepository(selected:string):Entry[]{
  if(!selected.trim())throw new Error("Select a repository");
  const root=resolve(selected);
  if(root===parse(root).root||lstatSync(root).isSymbolicLink()||!lstatSync(root).isDirectory())
    throw new Error("Invalid repository");
  const base=realpathSync(root);
  const files=new Map<string,Entry>();
  let budget=8*1024*1024,remaining=10000;
  function visit(dir:string,depth:number){
    if(depth>16)throw new Error("Directory depth limit");
    for(const name of readdirSync(join(base,dir)).sort()){
      if(--remaining<0)throw new Error("Entry limit");
      if(/^(config|settings|environment|sensitive)([._-]|$)/i.test(name)||!safe.test(name)||blocked.test(name)||exclude.has(name.toLowerCase()))continue;
      const file=posix.join(dir,name),path=join(base,file),stat=lstatSync(path);
      if(stat.isSymbolicLink()||realpathSync(path)!==path)continue;
      if(stat.isDirectory()){visit(file,depth+1);continue;}
      if(!stat.isFile()||stat.nlink!==1||stat.size>256*1024||! /\.(?:ts|tsx|js|jsx|mts|cts)$/.test(name))continue;
      if((budget-=stat.size)<0)throw new Error("Repository size limit");
      const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);
      let source:string;
      try{
        const current=fstatSync(fd);
        if(current.dev!==stat.dev||current.ino!==stat.ino||current.size!==stat.size||current.nlink!==1)throw new Error("File changed");
        source=readFileSync(fd,"utf8");
      }finally{closeSync(fd);}
      if(blocked.test(source)||/[\x00\uFFFD]|-----BEGIN |[\w.+-]+@[\w.-]+\.[a-z]+|[A-Za-z0-9+/=_-]{48,}/i.test(source))continue;
      const tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,false);
      const entry:Entry={file,symbols:[],dependencies:[]};
      function add(node:ts.Node,kind:string){
        if(ts.isIdentifier(node)&&safe.test(node.text))
          entry.symbols.push({name:node.text,kind,line:tree.getLineAndCharacterOfPosition(node.getStart(tree)).line+1});
      }
      for(const node of tree.statements){
        if(ts.isVariableStatement(node))for(const d of node.declarationList.declarations)add(d.name,"variable");
        if((ts.isClassDeclaration(node)||ts.isFunctionDeclaration(node)||ts.isInterfaceDeclaration(node)||
          ts.isTypeAliasDeclaration(node)||ts.isEnumDeclaration(node))&&node.name)add(node.name,ts.SyntaxKind[node.kind]!);
        if((ts.isImportDeclaration(node)||ts.isExportDeclaration(node))&&node.moduleSpecifier&&ts.isStringLiteral(node.moduleSpecifier)){
          const spec=node.moduleSpecifier.text;
          if(/^\.\.?\//.test(spec))entry.dependencies.push(posix.join(posix.dirname(file),spec));
        }
      }
      files.set(file,entry);
    }
  }
  visit("",0);
  for(const entry of files.values()){
    const resolved=new Set<string>();
    for(const dep of entry.dependencies){
      const stem=dep.replace(/\.jsx?$/,"");
      const match=[dep,...[".ts",".tsx",".js",".jsx",".mts",".cts"].flatMap(ext=>[stem+ext,dep+"/index"+ext])].find(f=>files.has(f));
      if(match)resolved.add(match);
    }
    entry.dependencies=[...resolved].sort();
  }
  return [...files.values()];
}
