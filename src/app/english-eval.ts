import { completeEnglish,evaluateEnglish,loadEnglish } from "../evaluation/english-run.js";

const [root,prompt]=process.argv.slice(2);
if(!root||process.argv.length>4) throw new Error("Expected run directory and optional quoted prompt");
const run=loadEnglish(root);
console.log(JSON.stringify(prompt===undefined?evaluateEnglish(run):completeEnglish(run,prompt),null,2));
