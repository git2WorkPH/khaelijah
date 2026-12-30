import test from "node:test";
import assert from "node:assert/strict";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from "node:fs";
import {controller,type UI} from "../dist/ide/review.js";
import {change} from "../dist/agent/project-memory.js";
import {train,novel,valid,familiar} from "../dist/training/contextual.js";

function fixture(t:import("node:test").TestContext){
  const root=mkdtempSync(join(tmpdir(),"jc-ide-"));
  t.after(()=>rmSync(root,{force:true,recursive:true}));
  mkdirSync(join(root,".git"),{mode:0o700});
  const file=join(root,"notes.ts");
  const original="export function valid(text: string): boolean { return text.length > 0; }";
  writeFileSync(file,original);
  const messages:string[]=[],diffs:string[]=[],choices:string[]=[];
  const ui:UI={
    root:()=>({scheme:"file",fsPath:root}),file:()=>({scheme:"file",fsPath:file}),
    show:text=>messages.push(text),close:()=>{messages.length=0;},
    diff:async(a,b)=>{diffs.push(a,b);},ask:async()=>"Review valid",choose:async()=>choices.shift()
  };
  return {ui,root,file,original,choices,messages,diffs,review:controller(ui)};
}
test("plan includes citations and only selected memory",async t=>{
  const f=fixture(t);
  change(f.root,["save","typing","strict","3"]);
  f.choices.push("Plan without memory","Use approved project decisions");
  await f.review.start("plan");
  assert.match(f.messages[0]!,/notes.ts:1/);
  assert.doesNotMatch(f.messages[0]!,/strict/);
  await f.review.start("plan");
  assert.match(f.messages[0]!,/strict TypeScript/);
  f.ui.root=()=>undefined;
  await assert.rejects(f.review.start("plan"));
});
test("approval and cancellation never edit the fixture",async t=>{
  const f=fixture(t);
  f.choices.push("trim","Cancel","trim","Approve for manual CLI application");
  await f.review.start("preview");
  assert.deepEqual(f.messages,[]);
  assert.equal(f.diffs[0],f.original);
  assert.match(f.diffs[1]!,/trim/);
  await f.review.start("preview");
  assert.match(f.messages.at(-1)!,/Approval value: [a-f0-9]{64}/);
  assert.equal(readFileSync(f.file,"utf8"),f.original);
});
test("cancel suppresses pending plan and stale approval is rejected",async t=>{
  const f=fixture(t);
  f.ui.ask=async()=>{f.review.cancel();return "Review valid";};
  await f.review.start("plan");
  assert.deepEqual(f.messages,[]);
  f.ui.diff=async()=>writeFileSync(f.file,f.original+"\n");
  f.choices.push("trim","Approve for manual CLI application");
  await assert.rejects(f.review.start("preview"),/Stale/);
  assert.deepEqual(f.messages,[]);
});
test("contextual probes balance labels and separate vocabulary",()=>{
  const words=(rows:typeof train)=>new Set(rows.map(r=>r.text.split(" ").at(-1)));
  for(const group of [train,valid,novel,familiar]){
    assert.equal(group.filter(r=>r.physical).length,group.length/2);
    assert.equal(new Set(group.map(r=>r.text)).size,group.length);
  }
  assert.ok(novel.every(r=>!train.some(t=>t.verb===r.verb)));
  for(const word of words(novel))assert.ok(!words(train).has(word));
});
