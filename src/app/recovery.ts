import { recover } from "../security/recovery.js";

try {
  console.log(JSON.stringify(recover(process.cwd(),process.argv.slice(2))));
} catch {
  console.error("ALERT recovery_failed");
  process.exitCode=1;
}
