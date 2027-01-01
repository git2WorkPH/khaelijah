import {lstatSync} from "node:fs";
import {CausalDecoder} from "../model/trainable/decoder.js";
import {Lexicon} from "./prose.js";
import {build,prepare} from "./functions.js";
import {loadApple} from "./apple-state.js";
import {evaluateLoss} from "./trainer.js";
import {checkpointHash} from "./checkpoint.js";

const pieces=["function","return","number","boolean","const","let","if","else","true","false","Math","min","max","abs","ceil","floor","round","===","!==","==","!=","<=",">=","&&","||","=>"];
export class CodeLexicon extends Lexicon {
  private readonly lookup:Map<string,number>;
  constructor(base:Lexicon){
    super([]);
    this.words.push(...new Set([...base.words,...pieces]));
    this.lookup=new Map(this.words.map((word,i)=>[word,259+i]));
  }
  override encode(text:string){
    if(/[^ -~]/.test(text))throw new Error("Printable ASCII only");
    return (text.match(/[a-zA-Z_$][a-zA-Z0-9_$]*|===|!==|==|!=|<=|>=|&&|\|\||=>|./g)??[]).flatMap(word=>{
      const id=this.lookup.get(word);
      return id===undefined?[...word].map(c=>c.charCodeAt(0)):[id];
    });
  }
}

// Preserve every old token row and output column, including the original bias.
export function extend(base:CausalDecoder,context:number,size:number){
  if(base.config.position!=="rope"||size<base.vocabularySize)throw new Error("Invalid expansion");
  const model=new CausalDecoder({...base.config,context},size);
  for(const p of model.parameters()){
    const old=base.parameters().find(v=>v.name===p.name)!;
    const cols=old.shape[1]!;
    for(let i=0;i<old.shape[0]!;i++)p.values.set(old.values.subarray(i*cols,(i+1)*cols),i*p.shape[1]!);
  }
  return model;
}

export function trial(first:string,replay:string,parent:string,root:string,code:boolean,context:96|192){
  if(!/^data\/functions-[a-zA-Z0-9]{6}$/.test(root)||!lstatSync(root).isDirectory())throw new Error("Invalid checkpoint");
  const s=build(first,replay,parent);
  loadApple(root,s,"best");
  const loss=evaluateLoss(s.model,s.validation);
  if(!Number.isFinite(loss)||Math.abs(loss-s.best)>1e-7)throw new Error("Checkpoint mismatch");
  const lex=code?new CodeLexicon(s.lex):s.lex;
  const model=extend(s.model,context,Math.max(s.model.vocabularySize,259+lex.words.length));
  const identity=checkpointHash({base:s.identity,code,context,words:lex.words,version:1});
  return prepare({...s,identity,lex,model},root,context);
}
