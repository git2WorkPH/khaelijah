import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { lstatSync } from "node:fs";

export interface Hit {
  index: number;
  score: number;
}
export function decodeRanking(raw: string, count: number): Hit[] {
  const response = JSON.parse(raw);
  if (
    response?.version !== 1 ||
    !Array.isArray(response.hits) ||
    response.hits.length > count
  )
    throw new Error("Invalid ranking");
  const seen = new Set<number>();
  let last = Infinity,
    previous = -1;
  return response.hits.map(({ index, score }: Hit) => {
    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= count ||
      seen.has(index) ||
      !Number.isInteger(score) ||
      score < 1 ||
      score > 256 ||
      score > last ||
      (score === last && index <= previous)
    )
      throw new Error("Invalid ranking");
    seen.add(index);
    last = score;
    previous = index;
    return { index, score };
  });
}

// One bounded, offline invocation. Only pass cleared public or synthetic text.
export function rankLocal(query: string, passages: readonly string[]): Hit[] {
  if (
    typeof query !== "string" ||
    !/[a-z0-9]/i.test(query) ||
    Buffer.byteLength(query) > 256 ||
    !Array.isArray(passages) ||
    !passages.length ||
    passages.length > 32 ||
    passages.some(
      (p) => typeof p !== "string" || !p.length || Buffer.byteLength(p) > 4096,
    )
  )
    throw new Error("Invalid ranking request");
  const input = JSON.stringify({ version: 1, query, passages });
  if (Buffer.byteLength(input) > 65536) throw new Error("Request too large");
  try {
    const path = fileURLToPath(new URL("../jc-rank", import.meta.url));
    if (!lstatSync(path).isFile()) throw new Error();
    const child = spawnSync(path, [], {
      input,
      encoding: "utf8",
      timeout: 3000,
      killSignal: "SIGKILL",
      maxBuffer: 8192,
      env: { GOMAXPROCS: "2" },
      shell: false,
    });
    if (child.error || child.status !== 0 || child.stderr) throw new Error();
    return decodeRanking(child.stdout, passages.length);
  } catch {
    throw new Error("Local ranker unavailable or invalid");
  }
}
