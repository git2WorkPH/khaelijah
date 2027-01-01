import test from "node:test";
import assert from "node:assert/strict";
import {training,validation} from "../dist/training/diverse-data.js";
import {batch} from "../dist/training/diverse.js";
import {Lexicon} from "../dist/training/prose.js";
import {CodeLexicon} from "../dist/training/code-context.js";
import {paired,combinations,digest} from "../dist/evaluation/diverse-tasks.js";
import {match} from "../dist/evaluation/diverse-grade.js";
import {score,compile} from "../dist/evaluation/function-grade.js";
import {EOS} from "../dist/model/trainable/tokenizer.js";

test("frozen unfamiliar prompts and answers are outside both splits",()=>{
  assert.equal(digest,"6f15b3cc9e6523abec93419d2312471489e03959261edb505ca29ea651bcfc70");
  assert.equal(training.length,5120);
  assert.equal(validation.length,80);
  const questions=[...paired.flatMap(t=>[t.known,t.novel]),...combinations.map(t=>t.task.prompt)];
  assert.equal(questions.length,60);
  const all=[...training,...validation];
  assert.equal(new Set([...all.map(r=>r.prompt),...questions]).size,5260);
  assert.equal(new Set([...all,...paired,...combinations].map(r=>r.answer)).size,1280+80+40);
});
test("complete examples preserve all targets and exclude prompts",()=>{
  const lex=new CodeLexicon(new Lexicon([]));
  for(const r of [...training,...validation]){
    const b=batch(r,lex),start=lex.encode(r.prompt).length;
    assert.ok(b.sequenceLength<=192);
    assert.equal(b.targetMask.indexOf(1),start);
    assert.ok(b.targetMask.slice(start).every(v=>v===1));
    assert.deepEqual([...b.targets.slice(start)],[...lex.encode(r.answer),EOS]);
  }
  assert.throws(()=>batch({prompt:"x".repeat(193),answer:" y"},lex));
});
test("all distinct training and validation solutions compile in isolated modules",()=>{
  const answers=[...new Set([...training,...validation].map(r=>r.answer))];
  for(let i=0;i<answers.length;i+=200){
    const source=answers.slice(i,i+200).map((a,j)=>"namespace Case"+j+"{"+a+"}").join("\n");
    assert.ok(compile(source,true));
  }
});
test("paired solutions compile and syntax comparison rejects substitutions",()=>{
  for(const t of paired)assert.equal(match(t.answer.trim(),t.answer),"match");
  assert.equal(match("function f(x:number){return x+72;}",paired[0]!.answer),"different");
  assert.equal(match(null,paired[0]!.answer),"truncated");
  assert.equal(match("// @ts-ignore",paired[0]!.answer),"invalid");
});
test("all 600 composition checks accept references and catch identity",()=>{
  for(const {task,answer} of combinations){
    assert.equal(score(task,answer).hits,30);
    assert.notEqual(score(task,"function f(x:number){return x;}").status,"pass");
  }
});
