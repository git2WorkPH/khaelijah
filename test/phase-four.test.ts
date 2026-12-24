import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { TrainingRegistry } from "../dist/training/registry.js";
import { digest } from "../dist/training/dataset.js";
import { familyPlan, profile } from "../dist/training/research.js";

test("fixture family boundaries, repeatable balanced batches and greedy parity",()=>{
  const documents=(["train","validation","test"] as const).map(split=>({
    split,id:split,license:"project",source:"fixture",text:split,sha256:digest(split)}));
  const dataset={version:"fixture",documents};
  assert.throws(()=>familyPlan(dataset,new Map(documents.map(d=>[d.id,"same"])),8),/crosses/);
  assert.throws(()=>familyPlan(dataset,new Map(),8),/Missing/);
  const a=profile(), b=profile();
  assert.equal(a.orderHash,b.orderHash);
  assert.equal(a.tokenParity,true);
  assert.equal(a.tokens,8);
  assert.equal(new Set(a.firstFour).size,4);
  assert.deepEqual(Object.values(a.exposure),[6,6,6,6]);
});

test("failure between run and reservation writes rolls back, then recovery is durable",t=>{
  const root=mkdtempSync(join(tmpdir(),"phase-four-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  {
    using registry=new TrainingRegistry(root);
    using db=new DatabaseSync(join(root,"registry.sqlite"));
    const run={id:"fixture",kind:"test",status:"running",endedAt:null,result:null};
    db.prepare("INSERT INTO runs VALUES('fixture','running',?)").run(JSON.stringify(run));
    db.exec(`INSERT INTO final_tests VALUES('fixture','fixture','fixture','reserved',NULL);
      CREATE TRIGGER interrupt BEFORE UPDATE ON final_tests BEGIN SELECT RAISE(ABORT,'interruption'); END`);
    assert.throws(()=>registry.finish("fixture","failed","fault",null),/interruption/);
    assert.equal(registry.run("fixture").status,"running");
    assert.equal(registry.testStatus()[0]!.status,"reserved");
    db.exec("DROP TRIGGER interrupt");
  }
  using reopened=new TrainingRegistry(root);
  assert.deepEqual(reopened.recover(()=>false),["fixture"]);
  assert.equal(reopened.run("fixture").status,"failed");
  assert.equal(reopened.testStatus()[0]!.status,"incomplete");
  assert.deepEqual(reopened.recover(()=>false),[]);
});
