import {reviewed} from "./reviewed.js";
import {SqliteKnowledgeStore} from "../knowledge/sqlite-store.js";
import {draft} from "../evaluation/local-draft.js";
import {repair} from "./repair.js";
import {withEvidence} from "../training/ground-data.js";

export async function lookup(store:SqliteKnowledgeStore,id:string,query:string){
  const r=await reviewed(store,[id,query],async()=>{throw new Error("Offline only");});
  if(r.status!=="preview"||!r.text||!r.pin||!r.version)throw new Error("No current passage");
  const text=r.text.replace(/\s+/g," ").trim().slice(0,72);
  if(!text||/[^ -~]/.test(text))throw new Error("Unsupported excerpt");
  return {id,query,pin:r.pin,version:r.version,text};
}
type Evidence=Awaited<ReturnType<typeof lookup>>;
const help="Enter a TypeScript request, then 'use 42 instead', 'then double', /again or /check 2=44 0=42. Failed checks with two distinct inputs trigger one retry. Use replace 9 with 12 to edit one value. /undo restores the prior request. /find SOURCE keywords previews evidence. /use enables it, /detach removes it. /reset clears this session. /quit exits.";

export function session(predict:(q:string)=>string|null,search:(id:string,q:string)=>Promise<Evidence>){
  let previous="",answer:string|null=null,preview:Evidence|undefined,active=false;
  let prompt="",pin:string|undefined;
  const history:string[]=[];
  const checks=new Map<number,number|boolean>();
  async function current(){
    if(!preview)throw new Error();
    const fresh=await search(preview.id,preview.query);
    if(fresh.pin!==preview.pin||fresh.text!==preview.text||fresh.version!==preview.version)throw new Error();
    return fresh;
  }
  return async (input:string):Promise<string[]>=>{
    const line=input.trim();
    if(!line||line==="/help")return [help];
    if(line==="/reset"){
      history.length=0;checks.clear();prompt="";pin=undefined;previous="";answer=null;preview=undefined;active=false;
      return ["Session cleared."];
    }
    if(line==="/detach"){active=false;preview=undefined;return ["Evidence detached."];}
    if(line.startsWith("/find ")){
      active=false;preview=undefined;
      const [id,...terms]=line.slice(6).split(/ +/);
      try{
        preview=await search(id!,terms.join(" "));
        return ["Preview "+preview.id+" v"+preview.version+" "+JSON.stringify(preview.text),"Enter /use to include this excerpt in subsequent drafts."];
      }catch{return ["No current reviewed excerpt. Evidence detached."];}
    }
    if(line==="/use"){
      try{await current();active=true;return ["Evidence enabled. Enter a request or /again."];}
      catch{preview=undefined;active=false;return ["Preview a current source first."];}
    }
    if(line.startsWith("/check ")){
      if(!answer)return ["Generate a draft first."];
      const items=line.slice(7).split(/ +/);
      if(items.length>20||items.some(t=>!/^(-?\d{1,7})=(-?\d{1,7}|true|false)$/.test(t)))return ["Use /check 2=44 0=42 with up to 20 integer inputs."];
      const cases=items.map((item):[number,number|boolean]=>{
        const [x,y]=item.split("=");
        return [Number(x),y==="true"?true:y==="false"?false:Number(y)];
      });
      const output=typeof cases[0]![1]==="boolean"?"boolean":"number";
      if(cases.some(c=>typeof c[1]!==output))return ["Use one result type."];
      const merged=new Map(checks);
      for(const [x,y] of cases){
        if(merged.has(x)&&merged.get(x)!==y)return ["Conflicting expectations. Use /again to start fresh."];
        merged.set(x,y);
      }
      if(merged.size>20||[...merged.values()].some(y=>typeof y!==output))return ["Use up to 20 distinct checks of one type. Use /again to clear."];
      if(pin!==undefined){
        try{if(!active||(await current()).pin!==pin)throw new Error();}
        catch{answer=null;active=false;preview=undefined;return ["Original evidence unavailable. Check blocked."];}
      }
      const {before,after,replacement,method}=repair({id:"local",prompt,output,cases:[...merged]},answer,q=>{
        try{return predict(q);}catch{return null;}
      });
      if(pin!==undefined){
        try{if((await current()).pin!==pin)throw new Error();}
        catch{answer=null;active=false;preview=undefined;return ["Evidence changed. Correction discarded."];}
      }
      for(const [x,y] of merged)checks.set(x,y);
      const messages=["Last draft: "+before.status+" ("+before.hits+"/"+merged.size+"). Only supported f(x:number) expressions are checked."];
      if(replacement){
        answer=replacement;
        messages.push("Corrected draft passed all supplied checks ("+method+"). Review before use.",answer);
      }else if(after)messages.push("Retry did not pass. Original draft retained.");
      return messages;
    }
    let request=line;
    const undo=line==="/undo";
    if(undo){
      if(!history.length)return ["No earlier request."];
      request=history[history.length-1]!;
    }
    const edit=/^replace (\d{1,5}) with (\d{1,5})$/i.exec(line);
    const change=/^use (\d{1,5}) instead$/i.exec(line);
    const append=/^then (double|triple|subtract [1-9]\d{0,4}|add [1-9]\d{0,4})$/i.exec(line);
    if(edit||change||append||line==="/again"){
      if(!previous)return ["Enter a request first."];
      request=previous;
      if(edit){
        const pattern=new RegExp("\\b"+edit[1]+"\\b","g");
        if(previous.match(pattern)?.length!==1||/[-+]\d|\d\.\d/.test(previous))return ["Specify one existing unsigned integer."];
        request=previous.replace(pattern,edit[2]!);
      }
      if(append)request=previous.replace(/[.?]$/,"")+" then "+append[1]!.toLowerCase();
      if(change){
        if(previous.match(/\b\d+\b/g)?.length!==1||/[-+.\w]\d|\d\.\d/.test(previous.replace(/\b\d+\b/g,"1")))return ["Restate the request with one unsigned integer."];
        request=previous.replace(/\b\d+\b/,change[1]!);
      }
    }else if(!undo&&line.startsWith("/"))return [help];
    let ref:Evidence|undefined;
    if(active){
      try{ref=await current();}
      catch{active=false;preview=undefined;answer=null;return ["Evidence changed or unavailable. Draft blocked and source detached."];}
    }
    answer=null;
    const result=draft(request,q=>{
      prompt=ref?withEvidence(ref.text,q):q;
      return predict(prompt);
    });
    if(ref){
      try{await current();}
      catch{active=false;preview=undefined;return ["Evidence changed. Draft discarded."];}
    }
    if(undo)history.pop();
    else if(previous&&previous!==request){
      history.push(previous);
      if(history.length>5)history.shift();
    }
    checks.clear();
    pin=ref?.pin;
    previous=request;answer=result.answer;
    return [...(ref?["Context: "+ref.id+" v"+ref.version+" (influence unverified)"]:[]),
      ...(undo||edit||change||append?["Request: "+request]:[]),...(answer!==null?[answer]:[]),result.status];
  };
}

export async function readEvidence(path:string,id:string,query:string){
  using store=new SqliteKnowledgeStore(path,{readOnly:true});
  return await lookup(store,id,query);
}
