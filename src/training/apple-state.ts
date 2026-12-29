import { createHash } from "node:crypto";
import { writeFileSync,renameSync,readFileSync,lstatSync } from "node:fs";
import { join } from "node:path";
import type { State } from "./prose-state.js";

function arrays(s:State) {
  return s.model.parameters().flatMap((p,i)=>[p.values,s.optimizer.moments[i]!.first,s.optimizer.moments[i]!.second]);
}
export function saveApple(root:string,s:State,slot:"best"|"latest") {
  const head=Buffer.from(JSON.stringify({identity:s.identity,step:s.optimizer.step,best:s.best,anchor:s.anchor,
    stale:s.stale,random:s.model.registry.random.state,format:"apple-v1"})+"\n");
  const payload=Buffer.concat([head,...arrays(s).map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))]);
  const path=join(root,slot+".bin");
  writeFileSync(path+".tmp",Buffer.concat([createHash("sha256").update(payload).digest(),payload]),{flag:"wx",mode:0o600});
  renameSync(path+".tmp",path);
}
export function loadApple(root:string,s:State,slot:"best"|"latest") {
  const path=join(root,slot+".bin"),stat=lstatSync(path);
  if(!stat.isFile()||stat.size>40_000_000) throw new Error("Invalid state file");
  const file=readFileSync(path),payload=file.subarray(32);
  if(!createHash("sha256").update(payload).digest().equals(file.subarray(0,32))) throw new Error("Checksum mismatch");
  let offset=payload.indexOf(10)+1;
  if(!offset||offset>1024) throw new Error("Invalid header");
  const h=JSON.parse(payload.subarray(0,offset).toString());
  const buffers=arrays(s);
  if(h.format!=="apple-v1"||h.identity!==s.identity||![h.step,h.stale].every(v=>Number.isSafeInteger(v)&&v>=0)||
    ![h.best,h.anchor].every(v=>Number.isFinite(v)&&v>0)||
    buffers.reduce((n,b)=>n+b.byteLength,offset)!==payload.length) throw new Error("State mismatch");
  for(const [i,a] of buffers.entries()){
    Buffer.from(a.buffer,a.byteOffset,a.byteLength).set(payload.subarray(offset,offset+a.byteLength));
    offset+=a.byteLength;
    if(!a.every(Number.isFinite)||(i%3===2&&a.some(v=>v<0))) throw new Error("Invalid state");
  }
  s.model.registry.random.restore(h.random);
  s.optimizer.step=h.step;s.stale=h.stale;s.anchor=h.anchor;s.best=h.best;
  return s;
}
