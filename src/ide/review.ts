import {realpathSync} from "node:fs";
import {relative,join} from "node:path";
import {patch} from "../agent/patch.js";
import {recall} from "../agent/project-memory.js";
import {indexRepository} from "../knowledge/repository.js";
import {developmentPlan} from "../agent/development-plan.js";

type Root={scheme:string;fsPath:string};
export interface UI {
  root():Root|undefined;
  file():Root|undefined;
  ask(prompt:string):PromiseLike<string|undefined>;
  choose(options:string[]):PromiseLike<string|undefined>;
  show(text:string):void;
  diff(before:string,after:string,title:string):PromiseLike<unknown>;
  close():void;
}
export function controller(ui:UI){
  let generation=0;
  function cancel(){generation++;ui.close();}
  async function start(kind:"plan"|"preview"){
    cancel();
    const ticket=generation;
    const root=ui.root();
    if(!root||root.scheme!=="file")throw new Error("Select one trusted local folder");
    const current=()=>ticket===generation&&ui.root()?.scheme==="file"&&ui.root()?.fsPath===root.fsPath;
    if(kind==="plan"){
      const request=await ui.ask("Review, refactor or test one symbol in this cleared local project");
      if(!request||!current())return;
      const mode=await ui.choose(["Plan without memory","Use approved project decisions","Include pinned source"]);
      if(!mode||!current())return;
      const files=indexRepository(root.fsPath);
      const plan=async()=>{
        if(mode!=="Include pinned source")return developmentPlan(files,request);
        const source=await ui.ask("Reviewed source ID in this workspace database");
        if(!source||!current())return;
        const query=await ui.ask("Search words from the approved preview");
        if(!query||!current())return;
        const pin=await ui.ask("Current reviewed passage pin");
        if(!pin||!current())return;
        const {SqliteKnowledgeStore}=await import("../knowledge/sqlite-store.js");
        const db=join(realpathSync(root.fsPath),"data","knowledge.sqlite");
        if(!current()||realpathSync(db)!==db)throw new Error("Invalid database");
        using store=new SqliteKnowledgeStore(db,{readOnly:true});
        return await developmentPlan(files,request,{store,source,query,pin});
      };
      const result=await plan();
      if(!result)return;
      if(!current())return;
      if(result.status==="clarify"){
        ui.show([result.question,...result.choices].join("\n"));return;
      }
      const {file,line,symbol}=result.scope;
      const memory=mode==="Use approved project decisions"?recall(root.fsPath):[];
      ui.show([
        result.intent.toUpperCase()+"  /  "+symbol,
        file+":"+line,"",
        ...(result.citation?["Source · "+result.citation.source+" v"+result.citation.version,JSON.stringify(result.citation.quote),"Pin · "+result.citation.pin,""]:[]),
        ...memory.map(m=>"Decision · "+m.key+"    "+m.guidance),
        ...result.steps.map((step,i)=>(i+1)+". "+step.action+"\n   Evidence · "+step.evidence.join(", ")),
        "",...result.limitations
      ].join("\n"));
      return;
    }
    const file=ui.file();
    if(!file||file.scheme!=="file")throw new Error("Select a saved local file");
    const name=relative(root.fsPath,file.fsPath);
    const recipe=await ui.choose(["trim","queue"]);
    if(!current()||(recipe!=="trim"&&recipe!=="queue")||ui.file()?.fsPath!==file.fsPath)return;
    const preview=patch(root.fsPath,name,recipe);
    const lines=preview.diff!.split("\n");
    await ui.diff(lines[3]!.slice(1),lines[4]!.slice(1),"JC Model · "+name);
    if(!current())return;
    ui.show("PROPOSED CHECKS\n"+preview.checks+"\nNo files changed.");
    const decision=await ui.choose(["Cancel","Approve for manual CLI application"]);
    if(!current())return;
    if(decision!=="Approve for manual CLI application"){cancel();return;}
    const checked=patch(root.fsPath,name,recipe);
    if(checked.approval!==preview.approval){cancel();throw new Error("Stale preview");}
    ui.show(["APPROVED FOR MANUAL APPLICATION",name+" · "+recipe,
      "Approval value: "+checked.approval,"No files changed. Use repo:patch apply separately."].join("\n"));
  }
  return {start,cancel};
}
