import { mkdtempSync,copyFileSync,mkdirSync,rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { rankLocal } from "../knowledge/go-ranker.js";
const hits = rankLocal("storage local storage", [
  "Storage options",
  "Local storage",
  "Local queue",
  "Other",
]);
assert.deepEqual(hits, [
  { index: 1, score: 2 },
  { index: 0, score: 1 },
  { index: 2, score: 1 },
]);
assert.deepEqual(rankLocal("missing", ["Local storage"]), []);
console.log(JSON.stringify({ version: 1, hits }));
// Verify missing worker handling without touching the built executable.
const root=mkdtempSync(join(tmpdir(),"jc-bridge-"));
try {
mkdirSync(join(root,"knowledge"));
const isolated=join(root,"knowledge","go-ranker.mjs");
copyFileSync(new URL("../knowledge/go-ranker.js",import.meta.url),isolated);
const missing=await import(pathToFileURL(isolated).href);
assert.throws(()=>missing.rankLocal("local",["local"]),/^Error: Local ranker unavailable or invalid$/);
} finally { rmSync(root,{recursive:true,force:true}); }
