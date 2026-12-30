import assert = require("node:assert/strict");
export async function run(){
  const api=require("vscode");
  if(api.workspace.workspaceFolders?.length!==1||!api.workspace.workspaceFolders[0].uri.fsPath.includes("/jc-host."))throw new Error("Synthetic workspace required");
  const extension=api.extensions.getExtension("jc-local.jc-model");
  assert.ok(extension);
  await extension.activate();
  const commands=await api.commands.getCommands(true);
  for(const id of ["plan","preview","cancel"])assert.ok(commands.includes("jcModel."+id));
  await api.commands.executeCommand("jcModel.cancel");
  const {controller}=await import("./review.js");
  const uri=api.workspace.workspaceFolders[0].uri;
  const answers=["Plan without memory","trim","Cancel"];
  const shown:string[]=[];
  const runner=controller({
    root:()=>uri,file:()=>api.Uri.joinPath(uri,"notes.ts"),
    ask:async()=>"Review valid",choose:async()=>answers.shift(),
    show:text=>shown.push(text),close:()=>{shown.length=0;},
    diff:async(a,b)=>{
      const left=await api.workspace.openTextDocument({language:"plaintext",content:a});
      const right=await api.workspace.openTextDocument({language:"plaintext",content:b});
      await api.commands.executeCommand("vscode.diff",left.uri,right.uri,"Synthetic review");
      assert.match(b,/trim/);
    }
  });
  await runner.start("plan");
  assert.match(shown[0]!,/notes.ts:1/);
  await runner.start("preview");
  assert.equal(shown.length,0);
  console.log("JC_HOST_PASS");
}
