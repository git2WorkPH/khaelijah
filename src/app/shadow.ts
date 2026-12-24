import { evaluate, trial } from "../evaluation/shadow.js";
import { catalog } from "../security/review.js";

try {
  const args=process.argv.slice(2);
  if (args.length===0) console.log(JSON.stringify(evaluate([]),null,2));
  else if (args.length===1 && args[0]==="blind")
    console.log(JSON.stringify(trial.map(({ruleId,requiredBuild})=>({ruleId,requiredBuild,
      asOf:JSON.parse(catalog).asOf,records:JSON.parse(catalog).records.filter((r:{id:string})=>r.id===ruleId)})),null,2));
  else if (args.length===1 && args[0]==="measure") {
    let raw="";
    for await (const chunk of process.stdin) {
      if (raw.length+chunk.length>1024) throw new Error();
      if (chunk.some((byte:number)=>byte>127)) throw new Error();
      raw+=chunk.toString("ascii");
    }
    const rows=JSON.parse(raw);
    if (!Array.isArray(rows)||!rows.length) throw new Error();
    console.log(JSON.stringify(evaluate(rows),null,2));
  } else throw new Error();
} catch {
  console.error("Invalid or incomplete synthetic exercise.");
  process.exitCode=1;
}
