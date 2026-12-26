import { select } from "../evaluation/language-run.js";
import { languagePlan } from "../rag/language.js";

const args=process.argv.slice(2);
if(!args[0]||args.length>2) throw new Error("Expected a run directory and optional quoted synthetic prompt");
const candidate=select(args[0]);
console.log(JSON.stringify(args.length===1 ? candidate.report : await languagePlan(args[1]!,candidate),null,2));
