import { join } from "node:path";
import { execute, initialize } from "../security/custody.js";

try {
  const root = join(process.cwd(), ".jc-cases");
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "init") initialize(root);
  else console.log(execute(root, args));
} catch {
  console.error("Operation denied.");
  process.exitCode = 1;
}
