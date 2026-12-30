// Narrow structural types for the VS Code host API. No runtime package installation.
type Disposable={dispose():void};
type Uri={fsPath:string;scheme:string;toString():string};
interface Host {
  Uri:{parse(value:string):Uri};
  workspace:{isTrusted:boolean;workspaceFolders?:{uri:Uri}[];
    registerTextDocumentContentProvider(s:string,p:{provideTextDocumentContent(uri:Uri):string}):Disposable};
  commands:{registerCommand(id:string,fn:()=>unknown):Disposable;
    executeCommand(id:string,...args:unknown[]):PromiseLike<unknown>};
  window:{activeTextEditor?:{document:{uri:Uri;isDirty:boolean}};
    showInputBox(o:{prompt:string;ignoreFocusOut:boolean}):PromiseLike<string|undefined>;
    showQuickPick(options:string[]):PromiseLike<string|undefined>;
    showErrorMessage(text:string):unknown;
    createOutputChannel(name:string):Disposable&{show(preserveFocus:boolean):void;clear():void;appendLine(text:string):void}};
}
export async function activate(context:{subscriptions:Disposable[]}){
  const host=require("vscode") as Host;
  const {controller}=await import("./review.js");
  const output=host.window.createOutputChannel("JC Model Review");
  const documents=new Map<string,string>();
  let sequence=0;
  context.subscriptions.push(output,host.workspace.registerTextDocumentContentProvider("jc-review",{
    provideTextDocumentContent(uri){return documents.get(uri.toString())??"";}
  }));
  const review=controller({
    root:()=>host.workspace.isTrusted&&host.workspace.workspaceFolders?.length===1?host.workspace.workspaceFolders[0]?.uri:undefined,
    file:()=>{const doc=host.window.activeTextEditor?.document;return doc&&!doc.isDirty?doc.uri:undefined;},
    ask:prompt=>host.window.showInputBox({prompt,ignoreFocusOut:false}),
    choose:items=>host.window.showQuickPick(items),
    show:text=>{output.clear();output.appendLine(text);output.show(true);},
    close:()=>{documents.clear();output.clear();},
    diff(before,after,title){
      const ids=[before,after].map((text,i)=>{
        const uri=host.Uri.parse("jc-review:/"+(++sequence)+(i?"-proposed.ts":"-original.ts"));
        documents.set(uri.toString(),text);return uri;
      });
      return host.commands.executeCommand("vscode.diff",...ids,title,{preview:true});
    }
  });
  for(const id of ["plan","preview","cancel"] as const){
    context.subscriptions.push(host.commands.registerCommand("jcModel."+id,async()=>{
      try{if(id==="cancel")review.cancel();else await review.start(id);}
      catch{review.cancel();host.window.showErrorMessage("Review unavailable. Check workspace trust, selected fixture and saved file state.");}
    }));
  }
}
