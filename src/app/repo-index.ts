import {indexRepository} from "../knowledge/repository.js";
try{
  const [root,symbol]=process.argv.slice(2);
  if(!root||process.argv.length>4)throw new Error();
  const files=indexRepository(root);
  const result=symbol?files.flatMap(f=>{
    const symbols=f.symbols.filter(s=>s.name===symbol);
    return symbols.length?[{...f,symbols}]:[];
  }):files;
  console.log(JSON.stringify(result,null,2));
}catch{
  console.error("Index unavailable. Select one stable, cleared repository within the size limits.");
  process.exitCode=1;
}
