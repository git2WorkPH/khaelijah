import {lstatSync,realpathSync,openSync,constants,closeSync,readFileSync,fstatSync,writeFileSync,renameSync,unlinkSync} from "node:fs";
import {join,resolve} from "node:path";
import {randomUUID} from "node:crypto";

export const decisions={
  architecture:{"ports-adapters":"Keep external integrations behind ports and adapters.",layered:"Keep dependencies directed from presentation to domain to storage."},
  typing:{strict:"Use strict TypeScript and explicit boundary types."},
  testing:{"node-test":"Plan regression checks with node:test.",vitest:"Plan regression checks with Vitest."},
  workflow:{"test-first":"Specify a failing regression test before proposing an edit.","review-first":"Request a design review before implementation."},
  focus:{compatibility:"Preserve existing public interfaces.",performance:"Measure the baseline before optimizing."}
} as const;
type Key=keyof typeof decisions;
type RecordValue={key:Key;value:string;expires:number};
const day=86400000;
function allowed(key:string,value:string){
  return typeof key==="string"&&Object.hasOwn(decisions,key)&&typeof value==="string"&&Object.hasOwn(decisions[key as Key],value);
}
function checkFile(path:string){
  const s=lstatSync(path,{throwIfNoEntry:false});
  if(s&&(!s.isFile()||s.nlink!==1||s.uid!==process.getuid?.()||(s.mode&0o777)!==0o600||s.size>4096))throw new Error("Unsafe memory");
  return s;
}
function location(root:string){
  const dir=resolve(root);
  if(!root.trim()||lstatSync(dir).isSymbolicLink())throw new Error("Invalid root");
  const git=join(realpathSync(dir),".git");
  const stat=lstatSync(git);
  if(!stat.isDirectory()||stat.uid!==process.getuid?.()||(stat.mode&0o022)!==0)throw new Error("Invalid storage");
  return join(git,"jc-decisions-v1.json");
}
function read(path:string,now:number){
  const stat=checkFile(path);
  if(!stat)return [];
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);
  try{
    const actual=fstatSync(fd);
    if(actual.ino!==stat.ino||actual.dev!==stat.dev)throw new Error("Storage changed");
    const text=readFileSync(fd,"utf8");
    const rows=JSON.parse(text);
    if(!Array.isArray(rows)||rows.length>Object.keys(decisions).length)throw new Error("Invalid memory");
    const clean:RecordValue[]=rows.map(({key,value,expires})=>{
      if(!allowed(key,value)||!Number.isSafeInteger(expires)||expires>now+90*day)throw new Error("Invalid decision");
      return {key,value,expires};
    });
    if(new Set(clean.map(r=>r.key)).size!==clean.length||JSON.stringify(clean)!==text)throw new Error("Invalid memory");
    return clean.filter(r=>r.expires>now);
  }finally{closeSync(fd);}
}

export function recall(root:string,now=Date.now()){
  return read(location(root),now).map(r=>({...r,guidance:(decisions[r.key] as Record<string,string>)[r.value]}));
}

export function change(root:string,args:string[],now=Date.now()){
  const [action,key,value,days]=args;
  const save=action==="save"&&args.length===4&&allowed(key!,value!)&&/^[1-9][0-9]?$/.test(days!)&&Number(days)<=90;
  const forget=action==="forget"&&args.length===2&&Object.hasOwn(decisions,key!);
  const clear=action==="clear"&&args.length===1;
  if(!save&&!forget&&!clear)throw new Error("Invalid command");
  const path=location(root);
  const lock=path+".lock";
  const fd=openSync(lock,"wx",0o600);
  try{
    const rows=clear?[]:read(path,now).filter(r=>r.key!==key);
    if(save)rows.push({key:key as Key,value:value!,expires:now+Number(days)*day});
    if(!rows.length){
      if(checkFile(path))unlinkSync(path);
    }else{
      const tmp=path+"."+randomUUID();
      writeFileSync(tmp,JSON.stringify(rows),{flag:"wx",mode:0o600});
      try{renameSync(tmp,path);}catch{unlinkSync(tmp);throw new Error("Write failed");}
    }
  }finally{closeSync(fd);unlinkSync(lock);}
}
