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

import { ReviewedRanking,SqliteRetriever,sqliteKnowledgeProfile } from "../dist/knowledge/sqlite-retrieval.js";
import { rankLocal } from "../dist/knowledge/go-ranker.js";
import { labels } from "../dist/training/reading.js";

test("reviewed refresh and coverage ranking preserve source version and permissions",async()=>{
  using db=new SqliteKnowledgeStore(":memory:");
  db.submitSource(source);
  assert.deepEqual(db.dueSources().filter(key=>key===id),[]);
  db.reviewSource(id,review);
  assert.deepEqual(db.dueSources().filter(key=>key===id),[id]);
  const chunks=["queue queue queue queue","queue size "+"details ".repeat(120),"size"];
  const text=chunks.join("\n");
  const doc={...source,sourceId:id,canonicalUrl:url,text,chunks,fetchedAt:review.reviewedAt,
    contentHash:createHash("sha256").update(text).digest("hex")};
  db.ingest(doc);
  const now=Date.parse(doc.fetchedAt);
  assert.deepEqual(db.dueSources(now+3599999).filter(key=>key===id),[]);
  assert.deepEqual(db.dueSources(now+3600000).filter(key=>key===id),[id]);
  db.recordFailure(id,new Date(now+3600000).toISOString(),"fixture");
  assert.deepEqual(db.dueSources(now+3600001).filter(key=>key===id),[id]);
  db.ingest({...doc,fetchedAt:new Date(now+3600000).toISOString()});
  assert.deepEqual(db.dueSources(now+3600001).filter(key=>key===id),[]);
  const profile={...sqliteKnowledgeProfile,id:source.profileId,allowedSourceIds:[id]};
  const baseline=new SqliteRetriever(profile,db);
  const ranked=new ReviewedRanking(db,profile,process.env.JC_REAL_BRIDGE==="1"?rankLocal:
    (q,rows)=>rows.map((row,index)=>({index,score:q.split(" ").filter(t=>row.includes(t)).length})).sort((a,b)=>b.score-a.score));
  const query={profileId:profile.id,query:"queue size",limit:1,retrievedAt:doc.fetchedAt};
  const first=(await baseline.retrieve(query)).passages[0]!;
  const result=await ranked.retrieve(query);
  const best=result.passages[0]!;
  assert.equal(first.chunk.ordinal,0);
  assert.equal(best.chunk.ordinal,1);
  assert.equal(best.chunk.sourceId,id);
  assert.equal(best.chunk.documentVersion,1);
  assert.equal(best.score,2);
  assert.equal((await ranked.retrieve({...query,query:"missing"})).passages.length,0);
  if(process.env.JC_REAL_BRIDGE==="1"){
    const preview=await reviewed(db,[id,query.query],async()=>assert.fail(),true);
    assert.equal(preview.text,chunks[1]);
  }
  insert(db,"queue size changed");
  assert.equal(await ranked.isCurrent(result.passages),false);
  assert.equal((await ranked.retrieve(query)).passages[0]?.chunk.documentVersion,2);
  assert.equal(db.registeredSource(id)?.review?.trainingAllowed,false);
  db.withdrawSource(id,"fixture","exercise");
  assert.deepEqual(db.dueSources().filter(key=>key===id),[]);
  assert.equal((await ranked.retrieve(query)).passages.length,0);
});
test("synthetic labels exclude evaluation objects",()=>{
  assert.equal(labels.train.length,2160);
  assert.ok(labels.train.every(([q])=>! /\b(desk|drill|mug|cake|chair|lamp|bed|bell)\b/.test(q)));
});

import {developmentPlan} from "../dist/agent/development-plan.js";
test("planning binds reviewed evidence and refuses superseded or withdrawn citations",async()=>{
  using db=new SqliteKnowledgeStore(":memory:");
  db.submitSource(source);db.reviewSource(id,review);insert(db);
  const preview=await reviewed(db,[id,"batches"],async()=>assert.fail());
  const files=[{file:"list.ts",symbols:[{name:"splitList",line:2,kind:"function"}],dependencies:[]}];
  const plan=()=>developmentPlan(files,"Refactor splitList",{store:db,source:id,query:"batches",pin:preview.pin!});
  const first=await plan();
  assert.equal(first.status,"plan");
  assert.equal(first.citation?.version,1);
  assert.equal(first.citation?.quote,preview.text);
  insert(db,"Keep batches under five items.");
  assert.equal((await plan()).status,"clarify");
  db.withdrawSource(id,"fixture","exercise");
  assert.equal((await plan()).status,"clarify");
});

import {controller} from "../dist/ide/review.js";
import {mkdtempSync,mkdirSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
test("IDE displays a reviewed citation only for the current pin",async t=>{
  const root=mkdtempSync(join(tmpdir(),"jc-ide-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  mkdirSync(join(root,"data"));
  writeFileSync(join(root,"list.ts"),"export function splitList(){}");
  using db=new SqliteKnowledgeStore(join(root,"data","knowledge.sqlite"));
  db.submitSource(source);db.reviewSource(id,review);insert(db);
  const preview=await reviewed(db,[id,"batches"],async()=>assert.fail());
  let output="";
  const replies=["Review splitList",id,"batches",preview.pin!];
  const args=[...replies,...replies];
  const panel=controller({root:()=>({scheme:"file",fsPath:root}),file:()=>undefined,
    ask:async()=>args.shift(),choose:async()=>"Include pinned source",show:v=>{output=v;},
    diff:async()=>assert.fail(),close:()=>{output="";}});
  await panel.start("plan");
  assert.ok(output.includes(preview.text!));
  assert.ok(output.includes(preview.pin!));
  insert(db,"Keep batches under five items.");
  await panel.start("plan");
  assert.ok(!output.includes(preview.text!));
  assert.match(output,/preview|pin/i);
});
