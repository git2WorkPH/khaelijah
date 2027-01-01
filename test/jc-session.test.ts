import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { SqliteKnowledgeStore } from "../dist/knowledge/sqlite-store.js";

const id="batch-guide",url="https://example.org/batches";
const source={id,url,title:"Batch guide",publisher:"Project",profileId:"technology-demo",
  license:"Project original",licenseUrl:url,refreshSeconds:3600};
const review={reviewer:"fixture",reviewedAt:"2026-01-01T00:00:00Z",reason:"Synthetic exercise",
  retrievalAllowed:true,trainingAllowed:false,robotsAllowed:true,robotsUrl:"https://example.org/robots.txt",termsUrl:url};
function insert(db:SqliteKnowledgeStore,text="Split lists into batches of at most four items. Preserve item order and include the final partial batch."){
  db.ingest({...source,sourceId:id,canonicalUrl:url,text,chunks:[text],fetchedAt:new Date().toISOString(),
    contentHash:createHash("sha256").update(text).digest("hex")});
}
import {lookup,session} from "../dist/agent/jc-session.js";
import {corpus,familiar,rank} from "../dist/training/consistency.js";
import {suite} from "../dist/training/length-data.js";
import {paired,combinations} from "../dist/evaluation/diverse-tasks.js";
import {probes} from "../dist/evaluation/copy-tasks.js";
import {compile} from "../dist/evaluation/function-grade.js";

test("session follow-ups and checks use only the current request and draft",async()=>{
  const prompts:string[]=[];
  const turn=session(q=>{prompts.push(q);return "function f(x:number){return x+42;}"},async()=>assert.fail());
  await turn("add 37 to x");
  await turn("use 42 instead");
  assert.equal(prompts[1],"TS function f(x:number). add 42 to x.");
  assert.match((await turn("/check 0=42 -2=40"))[0]!,/pass.*2\/2/);
  assert.match((await turn("/check 0=44"))[0]!,/Conflicting/);
  await turn("multiply by 6 then add 2");
  assert.match((await turn("use 7 instead"))[0]!,/Restate/);
  await turn("/reset");
  assert.match((await turn("/again"))[0]!,/first/);
  assert.match((await turn("/check 1=43"))[0]!,/first/);
  assert.equal(prompts.length,3);
});
test("review is explicit and revalidated on every follow-up",async()=>{
  using db=new SqliteKnowledgeStore(":memory:");
  db.submitSource(source);
  const prompts:string[]=[];
  const turn=session(q=>{prompts.push(q);return null;},(id,q)=>lookup(db,id,q));
  const find="/find batch-guide batches";
  assert.match((await turn(find))[0]!,/No current/);
  db.reviewSource(id,review);insert(db);
  assert.match((await turn(find))[0]!,/Preview/);
  await turn("add 4 to x");
  assert.ok(!prompts[0]!.includes("Split lists"));
  await turn("/use");
  assert.match((await turn("/again"))[0]!,/batch-guide/);
  assert.ok(prompts[1]!.includes("Split lists"));
  db.withdrawSource(id,"fixture","exercise");
  assert.match((await turn("/again"))[0]!,/blocked/);
  assert.equal(prompts.length,2);
});
test("discard answer on changed passage and never run an unsupported expression",async()=>{
  let pin="first";
  const turn=session(()=>{pin="second";return "function f(x:number){return x++;}";},
    async(id,query)=>({id,query,version:1,pin,text:"Local"}));
  await turn("/find abc local");await turn("/use");
  assert.match((await turn("add 2 to x"))[0]!,/discarded/);
  await turn("add 2 to x");
  assert.match((await turn("/check 1=2"))[0]!,/unsupported/);
});
test("consistency floor applies to each constant and training excludes held prompts",()=>{
  assert.equal(rank([20,20,17,25,10,6],0.01),Infinity);
  assert.equal(rank([20,20,20,25,10,0],0.01),Infinity);
  assert.ok(Number.isFinite(rank([18,18,18,0,0,1],1)));
  const held=new Set([...familiar.flat().map(r=>r.prompt),...paired.flatMap(t=>[t.known,t.novel]),
    ...combinations.map(t=>t.task.prompt),...probes.flatMap(p=>Object.values(p).map(t=>t.prompt)),
    ...[true,false].flatMap(b=>Object.values(suite(b)).flat().map(r=>r.prompt))]);
  assert.ok(!corpus.some(r=>held.has(r.prompt)));
  for(let i=0;i<corpus.length;i+=100)assert.ok(compile(corpus.slice(i,i+100).map((r,j)=>"namespace T"+j+"{"+r.answer+"}").join("\n"),true));
});
test("chain an operation without reusing model output as an instruction",async()=>{
  const turn=session(p=>p.includes("then")?"second":"first",async()=>assert.fail());
  await turn("increase x by 17.");
  assert.deepEqual((await turn("then double")).slice(0,2),["Request: increase x by 17 then double","second"]);
  assert.equal((await turn("/again"))[0],"second");
});

import {readEvidence} from "../dist/agent/jc-session.js";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
test("read-only lookup completes before SQLite disposal",async()=>{
  const dir=mkdtempSync(join(tmpdir(),"jc-review-")),file=join(dir,"fixture.sqlite");
  try{
    {
      using db=new SqliteKnowledgeStore(file);
      db.submitSource(source);db.reviewSource(id,review);insert(db);
    }
    const ref=await readEvidence(file,id,"batches");
    assert.match(ref.text,/Split lists/);
    assert.equal(ref.version,1);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
