import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { SqliteKnowledgeStore } from "../dist/knowledge/sqlite-store.js";
import { reviewed } from "../dist/agent/reviewed.js";
import { expanded,varied } from "../dist/training/reading.js";

const id="batch-guide",url="https://example.org/batches";
const source={id,url,title:"Batch guide",publisher:"Project",profileId:"technology-demo",
  license:"Project original",licenseUrl:url,refreshSeconds:3600};
const review={reviewer:"fixture",reviewedAt:"2026-01-01T00:00:00Z",reason:"Synthetic exercise",
  retrievalAllowed:true,trainingAllowed:false,robotsAllowed:true,robotsUrl:"https://example.org/robots.txt",termsUrl:url};
function insert(db:SqliteKnowledgeStore,text="Split lists into batches of at most four items. Preserve item order and include the final partial batch."){
  db.ingest({...source,sourceId:id,canonicalUrl:url,text,chunks:[text],fetchedAt:new Date().toISOString(),
    contentHash:createHash("sha256").update(text).digest("hex")});
}

test("reviewed drafts require a current approval and exact preview",async()=>{
  using db=new SqliteKnowledgeStore(":memory:");
  const search=[id,"batches"];
  const block:typeof fetch=async()=>assert.fail("unexpected call");
  db.submitSource(source);
  await assert.rejects(reviewed(db,search,block),/unavailable/);
  db.reviewSource(id,review);
  assert.equal((await reviewed(db,search,block)).status,"insufficient_evidence");
  insert(db);
  const preview=await reviewed(db,search,block);
  assert.equal(preview.status,"preview");
  const args=[...search,"batch","number",preview.pin!];
  await assert.rejects(reviewed(db,[...search,"shell","string",preview.pin!],block),/Invalid/);
  await assert.rejects(reviewed(db,args,async()=>new Response("x".repeat(262145))),/too large/);
  const model="qwen2.5:7b";
  const mock:typeof fetch=async(url,init)=>{
    if(String(url).endsWith("tags"))return Response.json({models:[{name:model,
      digest:"845dbda0ea48ed749caafd9e6037047aa19acfcfd82e704d7ca97d631a0b697e"}]});
    assert.equal(url,"http://127.0.0.1:11593/api/generate");
    assert.match(String(init?.body),/at most four/);
    assert.doesNotMatch(String(init?.body),/fixture|batch-guide|example.org/);
    return Response.json({model,done:true,done_reason:"stop",response:JSON.stringify({
      citation:1,plan:"Use four",code:"const limit = 4;"})});
  };
  assert.equal((await reviewed(db,args,mock)).status,"draft");
  const stale=await reviewed(db,args,async(url,init)=>{
    if(init?.method==="POST")insert(db,"Make batches of three items.");
    return mock(url,init);
  });
  assert.equal(stale.status,"stale_evidence");
  await assert.rejects(reviewed(db,args,block),/Review required/);
  const next=await reviewed(db,search,block);
  await assert.rejects(reviewed(db,[...search,"batch","string",next.pin!],async(url,init)=>{
    assert.equal(init?.method,undefined);
    db.withdrawSource(id,"fixture","exercise");
    return mock(url,init);
  }),/Review changed/);
  await assert.rejects(reviewed(db,search,block),/unavailable/);
});
test("expanded exercise keeps all validation and test prompts separate",()=>{
  const rows=Object.values(expanded).flat();
  assert.equal(expanded.train.length,864);
  assert.equal(varied.train.length,1440);
  assert.ok(varied.train.every(([q])=>!/Which color is it|chair|lamp|bell|bed/.test(q)));
  assert.equal(new Set(rows.map(([q])=>q)).size,rows.length);
});
