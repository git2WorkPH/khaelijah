import { createHash, createHmac } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execute, inspectRecovery } from "./custody.js";
import { createPrivate, directory, privateFile, readBounded, reference, requireCatalog } from "./files.js";
import { authorize, Denied, isCase } from "./scope.js";

const hash=(data:Buffer|string)=>createHash("sha256").update(data).digest("hex");
const cases=".jc-cases", pub=".jc-public";
const required=["cases.sqlite","audit.sqlite","key"];


// Fixed inventory only. Never copy arbitrary paths supplied by a manifest.
function inventory(base:string, destination?:string) {
  const entries:Record<string,string>={};
  for (const folder of [cases,pub]) {
    const root=directory(join(base,folder));
    if (destination) directory(join(destination,folder),true);
    const names=readdirSync(root).sort();
    if (folder===cases && required.some(name=>!names.includes(name))) throw new Denied("invalid");
    for (const name of names) {
      if (folder===cases) {
        if (!required.includes(name) && !/^[AB](\.grant)?\.json$/.test(name)) throw new Denied("invalid");
      } else if (name==="fixture-v1.json") reference(root);
      else if (name==="catalog-v1.json") requireCatalog(root);
      else throw new Denied("invalid");
      const path=join(root,name);
      privateFile(path);
      if (lstatSync(path).size>(name.endsWith(".sqlite") ? 64*1024*1024 : 4096)) throw new Denied("invalid");
      const bytes=readFileSync(path);
      const relative=join(folder,name);
      entries[relative]=hash(bytes);
      if (destination) writeFileSync(join(destination,relative),bytes,{mode:0o600,flag:"wx"});
    }
  }
  return entries;
}

function fresh(root:string) {
  mkdirSync(root,{mode:0o700});
  return directory(root);
}

export function recover(base:string, args:readonly string[]) {
  const start=performance.now();
  const [action,id,revision]=args;
  if (args.length!==3 || !isCase(id) || !revision || !["backup","restore"].includes(action!))
    throw new Denied("invalid");
  const live=directory(join(base,cases));
  const store=directory(join(base,".jc-recovery"),true);
  const snapshot=join(store,"snapshot");
  const key=readBounded(join(live,"key"),64);
  const sign=(value:string)=>createHmac("sha256",key).update(value).digest("hex");
  const draft=(root:string)=>hash(execute(root,["draft",id,revision]));
  const seal=join(snapshot,"seal");
  const selected={id,revision};
  if (action==="backup") {
    const expected=draft(live);
    execute(live,["backup",id,revision]);
    fresh(snapshot);
    const record=inspectRecovery(live,counts=>{
      const files=inventory(base,snapshot);
      if (JSON.stringify(files)!==JSON.stringify(inventory(base))) throw new Denied("revision");
      return {version:1,selected,expected,counts,files};
    });
    const encoded=JSON.stringify(record);
    createPrivate(join(snapshot,"manifest"),encoded);
    createPrivate(seal,sign(encoded));
    return {action,counts:record.counts,elapsedMs:performance.now()-start};
  }
  directory(snapshot);
  const encoded=readBounded(join(snapshot,"manifest"),8192);
  if (sign(encoded)!==readBounded(seal,64)) throw new Denied("unavailable");
  const record=JSON.parse(encoded);
  if (record.version!==1 || JSON.stringify(record.selected)!==JSON.stringify(selected))
    throw new Denied("invalid");
  // Never use an old backup to bypass a later withdrawal or grant change.
  requireCatalog(join(base,pub));
  const checkLive=()=>{
    requireCatalog(join(base,pub));
    for (const code of ["A","B"] as const) {
      const grant=join(cases,code+".grant.json");
      if (!record.files[grant]) continue;
      const text=readBounded(join(base,grant));
      if (record.files[grant]!==hash(text)) throw new Denied("scope");
      const policy=JSON.parse(text);
      for (const action of ["backup","read"] as const)
        authorize(policy,code,action,policy.revision,Date.now());
    }
  };
  checkLive();
  if (JSON.stringify(inventory(snapshot))!==JSON.stringify(record.files)) throw new Denied("unavailable");
  const restored=fresh(join(store,"isolated"));
  const files=inventory(snapshot,restored);
  if (JSON.stringify(files)!==JSON.stringify(record.files) ||
      JSON.stringify(inventory(restored))!==JSON.stringify(record.files)) throw new Denied("unavailable");
  const root=join(restored,cases);
  const counts=inspectRecovery(root,value=>value);
  if (JSON.stringify(counts)!==JSON.stringify(record.counts) || draft(root)!==record.expected)
    throw new Denied("unavailable");
  checkLive();
  return {action,counts,lostCapturedRecords:0,replay:true,elapsedMs:performance.now()-start};
}
