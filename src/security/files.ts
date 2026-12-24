import { constants, closeSync, fstatSync, lstatSync, mkdirSync, openSync, readSync, realpathSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { Denied, exact, type CaseId } from "./scope.js";
import { parseReport } from "./intake.js";
import { catalog } from "./review.js";
import { renameSync } from "node:fs";
import { randomUUID } from "node:crypto";

export function directory(path: string, create = false) {
  const full = resolve(path);
  if (create && !lstatSync(full, { throwIfNoEntry: false })) mkdirSync(full, { mode: 0o700 });
  const stat = lstatSync(full);
  if (!stat.isDirectory() || stat.uid !== process.geteuid?.() || (stat.mode & 0o077)
    || realpathSync(full) !== full) throw new Denied("unavailable");
  return full;
}

export function privateFile(path: string) {
  const stat = lstatSync(path);
  if (!stat.isFile() || stat.nlink !== 1 || stat.uid !== process.geteuid?.() || (stat.mode & 0o077))
    throw new Denied("unavailable");
}

export function readBounded(path: string, max = 1024) {
  privateFile(path);
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > max || stat.nlink !== 1 || stat.uid !== process.geteuid?.()
      || (stat.mode & 0o077)) throw new Denied("invalid");
    const data = Buffer.alloc(max + 1);
    let n = 0;
    while (n <= max) {
      const count = readSync(fd, data, n, data.length - n, null);
      if (!count) break;
      n += count;
    }
    if (n > max || n !== stat.size) throw new Denied("invalid");
    return new TextDecoder("utf8", { fatal: true, ignoreBOM:true }).decode(data.subarray(0, n));
  } finally { closeSync(fd); }
}

export function createPrivate(path: string, data: string) {
  const fd = openSync(path, "wx", 0o600);
  try { writeFileSync(fd, data); } finally { closeSync(fd); }
}

// Accept only one canonical representation. Unknown fields, duplicate keys,
// extra bytes and arbitrary text cannot enter custody, search or exports.
export function artifact(root: string, id: CaseId, quarantine = false) {
  const path = join(root, id + ".json");
  privateFile(path);
  try {
    const raw = readBounded(path, 4096);
    if (raw.startsWith('{"version":')) {
      parseReport(raw, id);
      return raw;
    }
    return legacy(raw, id);
  } catch {
    if (quarantine) renameSync(path, join(root, id + "-" + randomUUID() + ".quarantine"));
    throw new Denied("invalid");
  }
}

function legacy(raw: string, id: CaseId) {
  const value: unknown = JSON.parse(raw);
  if (!exact(value, ["case", "build"]) || value.case !== id
    || !["Red", "Blue", "Green"].some(b => b === value.build)
    || raw !== JSON.stringify({ case: id, build: value.build })) throw new Denied("invalid");
  return raw;
}

// Public maintenance can publish only this registered synthetic version.
// A case read has no updater, URL, free-text search or network fallback.
const registered = '{"source":"fixture-v1","requiredBuild":"Green"}';
export function publish(root: string, source: string) {
  if (source === "revoke-catalog-v1")
    return createPrivate(join(directory(root),"catalog-v1.revoked"),"withdrawn");
  if (source === "catalog-v1") return createPrivate(join(directory(root), "catalog-v1.json"), catalog);
  if (source !== "fixture-v1") throw new Denied("invalid");
  createPrivate(join(directory(root), "fixture-v1.json"), registered);
}
export function requireCatalog(root:string) {
  if (lstatSync(join(directory(root),"catalog-v1.revoked"),{throwIfNoEntry:false}))
    throw new Denied("revoked");
  if (readBounded(join(directory(root),"catalog-v1.json"),4096)!==catalog) throw new Denied("invalid");
}
export function reference(root: string) {
  const text = readBounded(join(directory(root), "fixture-v1.json"));
  if (text !== registered) throw new Denied("invalid");
  return text;
}
