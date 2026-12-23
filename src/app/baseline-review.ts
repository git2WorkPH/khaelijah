import { createInterface } from "node:readline/promises";
import { manualBaseline } from "../evaluation/manual-baseline.js";

if (!process.stdin.isTTY || !process.stdout.isTTY || process.argv.length !== 2) {
  console.error("Use an interactive terminal without arguments.");
  process.exitCode = 1;
} else {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const stop = new AbortController();
  terminal.on("SIGINT", () => stop.abort());
  terminal.on("close", () => stop.abort());
  try {
    console.log("Synthetic exercise only. Enter digits only. Check permission first. No external actions.");
    const ask = (text: string) => terminal.question(text, { signal: stop.signal });
    if (await ask("Press Enter when ready. ") !== "") throw new Error();
    console.log(JSON.stringify(await manualBaseline(ask), null, 2));
  } catch {
    console.error("Exercise incomplete. Discard partial timing and restart.");
    process.exitCode = 1;
  } finally {
    terminal.close();
  }
}
