import { join } from "node:path";
import { directory, publish } from "../security/files.js";

try {
  if (process.argv.length !== 3) throw new Error();
  publish(directory(join(process.cwd(), ".jc-public"), true), process.argv[2]!);
} catch {
  console.error("Publication denied.");
  process.exitCode = 1;
}
