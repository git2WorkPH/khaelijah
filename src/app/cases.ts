import { summarizeDraft } from "../security/review.js";
import { join } from "node:path";
import { execute, initialize } from "../security/custody.js";

try {
  const root = join(process.cwd(), ".jc-cases");
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "init") initialize(root);
  else if(args[0]==="summary"&&args.length===3)console.log(summarizeDraft(execute(root,["draft",...args.slice(1)])));
  else console.log(execute(root, args));
} catch {
  console.error("Operation denied.");
  process.exitCode = 1;
}
