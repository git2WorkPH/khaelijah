import type { Entry } from "../knowledge/repository.js";
import type { SqliteKnowledgeStore } from "../knowledge/sqlite-store.js";
import { reviewed } from "./reviewed.js";

const intents={
  refactor:/\b(refactor(?:ing)?|restructure|simplify|split|reorganize)\b/i,
  test:/\b(test(?:ing|s)?|coverage)\b/i,
  review:/\b(assess|explain|review|inspect|trace|identify|map|describe|analyze|analyse)\b/i
};
const clarify=(question:string,choices:string[]=[])=>({status:"clarify" as const,question,choices});
const terms=(s:string)=>s.replace(/([a-z])([A-Z])/g,"$1 $2").toLowerCase()
  .split(/[^a-z0-9]+/).map(w=>/^(authentication|authenticat[e]|login)$/.test(w)?"auth":w.replace(/s$/,""))
  .filter(w=>w.length>1&&!/^(the|for|and|an|of|to|in|my|on|with|application|component|plan|review|please|refactor|test|architecture|function|class|file|module)$/.test(w));

export interface Reference {store:SqliteKnowledgeStore;source:string;query:string;pin:string}
export async function developmentPlan(files:Entry[],request:string,reference?:Reference){
  if(!request.trim()||request.length>500||/\b(run|execute|delete|deploy|push|commit|install|apply|write|modify|ignore|not|never)\b/i.test(request))
    return clarify("Which single review, refactoring or test plan do you want? This command only plans.");
  const matches=Object.entries(intents).filter(([,pattern])=>pattern.test(request)).map(([name])=>name);
  if(!matches.length||matches.includes("test")&&matches.includes("refactor"))
    return clarify("Choose one outcome: review, refactor or test.");
  const intent=matches[0]!;
  const words=new Set(terms(request));
  const exact=new Set(request.toLowerCase().match(/[a-z_$][a-z0-9_$]*/g));
  const paths=request.split(/\s+/).map(w=>w.replace(/[.,?!]$/,"")).filter(w=>/\.[cm]?[jt]sx?$/i.test(w));
  const named=files.filter(f=>paths.includes(f.file));
  if(paths.length&&(paths.length!==1||named.length!==1))return clarify("Provide one indexed relative file path.");
  const candidates=(named.length?named:files).flatMap(f=>f.symbols.map(s=>{
    const name=s.name.toLowerCase();
    const overlap=terms(s.name).filter(t=>words.has(t)).length;
    return {file:f.file,line:s.line,symbol:s.name,score:exact.has(name)?100:overlap};
  })).filter(c=>c.score);
  const explicit=candidates.filter(c=>c.score===100);
  const selected=explicit.length?explicit:candidates;
  if(!selected.length)return clarify("Which indexed declaration should the plan cover? Include its exact symbol name.");
  if(selected.length!==1)return clarify("Which declaration should I focus on? Include the relative file and symbol.",
    selected.slice(0,8).map(c=>c.file+" "+c.symbol+" (line "+c.line+")"));
  const {file,line,symbol}=selected[0]!;
  const location=file+":"+line;
  const dependencies=files.find(f=>f.file===file)!.dependencies;
  const importers=files.filter(f=>f.dependencies.includes(file)).map(f=>f.file);
  let citation;
  if(reference){
    try{
      const preview=await reviewed(reference.store,[reference.source,reference.query],async()=>{throw new Error();},process.env.JC_RANKER==="go");
      if(preview.status!=="preview"||!preview.pin||preview.pin!==reference.pin)
        return clarify("Preview the current passage and provide its exact review pin.");
      citation={source:preview.sourceId,version:preview.version,pin:preview.pin,quote:preview.text};
    }catch{return clarify("Select an active reviewed source and preview the passage again.");}
  }
  const steps=[
    {action:"Inspect "+symbol+" and document inputs, outputs and failure behavior.",evidence:[location]},
    ...(dependencies.length?[{action:"Trace the file's local dependencies and identify which affect this declaration.",evidence:dependencies}]:[]),
    ...(citation?[{action:"Check the quoted guidance for applicability before using it as a constraint.",evidence:[citation.source+"@"+citation.version]}]:[]),
    {action:intent==="test"?"Design normal, boundary and failure cases with expected outcomes for "+symbol+".":
      intent==="refactor"?"Specify a behavior-preserving change to "+symbol+" and define regression tests before editing.":
      "Summarize responsibilities and flag dependencies that need closer review.",evidence:[location]},
    ...(importers.length?[{action:"Check importing files for compatibility and integration test coverage.",evidence:importers}]:[])
  ];
  return {status:"plan" as const,intent,scope:{file,line,symbol},steps,citation,
    limitations:["Imports are file-level evidence. Calls and runtime behavior are unverified."]};
}
