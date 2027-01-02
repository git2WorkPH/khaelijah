import test from "node:test";
import assert from "node:assert/strict";
import {plan,family,groups} from "../dist/training/balanced.js";
import {split} from "../dist/training/quality.js";
import {align} from "../dist/training/copy.js";
import {Lexicon} from "../dist/training/prose.js";
import {probes} from "../dist/evaluation/copy-tasks.js";
import {normalized} from "../dist/evaluation/balanced.js";
import {match} from "../dist/evaluation/diverse-grade.js";
import {row} from "../dist/training/copy-data.js";

test("balanced seeds permute identical data and exclude benchmark examples",()=>{
  const {pool,held}=split();
  const first=plan(pool,33),second=plan(pool,34);
  assert.deepEqual(first,plan(pool,33));
  assert.notDeepEqual(first,second);
  const keys=(rows:typeof first)=>rows.map(r=>JSON.stringify(r)).sort();
  assert.deepEqual(keys(first),keys(second));
  assert.equal(first.length,2369);
  for(const group of groups){
    const answers=new Set(pool.filter(r=>family(r.rule)===group).map(r=>r.answer));
    assert.equal(first.filter(r=>answers.has(r.answer)).length,168);
  }
  const prompts=new Set(first.map(r=>r.prompt));
  for(const r of held)assert.ok(!first.some(t=>t.answer===r.answer));
  for(const p of probes)for(const r of Object.values(p))assert.ok(!prompts.has(r.prompt));
  assert.throws(()=>plan(pool,35));
  assert.throws(()=>plan(pool.filter(r=>family(r.rule)!=="range"),34));
});
test("aligned updates point to original prompt tokens for both names and numbers",()=>{
  const lex=new Lexicon(["function number return add"]);
  const copies=plan(split().pool,33).filter(r=>r.n!==undefined);
  assert.equal(copies.length,600);
  for(const r of copies){
    const b=align({...r,name:r.name!,n:r.n!},lex);
    assert.ok(b.copyPairs.length>=3+2*r.name!.length);
    for(const [q,k] of b.copyPairs){
      assert.ok(k<=lex.encode(r.prompt).length);
      assert.equal(b.inputs[k],b.targets[q]);
    }
  }
});
test("normalized assistance preserves generated operation and refuses ambiguous inputs",()=>{
  const item=row(0,853,"zav",-1);
  const text=normalized(item.prompt,p=>{
    assert.equal(p,row(0,37,"x",-1).prompt);
    return row(0,37,"x",-1).answer;
  });
  assert.equal(match(text,item.answer),"match");
  assert.equal(match(normalized(item.prompt,()=>row(1,37,"x",-1).answer),item.answer),"different");
  assert.equal(normalized(item.prompt+" then add 2",()=>assert.fail()),null);
  assert.equal(normalized(item.prompt,()=>null),null);
});

import {specialist} from "../dist/evaluation/balanced.js";
import {familiar} from "../dist/training/consistency.js";
import {validation} from "../dist/training/ground-data.js";
test("experimental routing protects earlier validation families",()=>{
  for(const r of [...familiar.flat(),...validation.flatMap(t=>[...t.evidence,...t.turns])])assert.equal(specialist(r.prompt),false);
  for(const r of split().pool)assert.equal(specialist(r.prompt),true);
  assert.equal(specialist("TS function f(rate:number). add 435 to rate."),true);
  assert.equal(specialist("TS function f(rate:number). add 435 then subtract 3."),false);
  assert.equal(specialist("Reference 435"),false);
});
