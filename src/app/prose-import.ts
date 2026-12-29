import { mkdirSync,writeFileSync } from "node:fs";
import { parseFables,partition,sourceHash } from "../training/prose.js";

// Read only a user-supplied local copy on stdin. Reject drift before persistence.
if(process.argv.length!==2) throw new Error("Expected the pinned edition on stdin");
const chunks:Buffer[]=[];
let bytes=0;
for await(const chunk of process.stdin) {
  bytes+=chunk.length;
  if(bytes>1_000_000) throw new Error("Source too large");
  chunks.push(chunk);
}
const source=Buffer.concat(chunks);
const rows=parseFables(source.toString("utf8"));
const data=partition(rows);
mkdirSync("data/prose-v1",{recursive:true,mode:0o700});
writeFileSync("data/prose-v1/pg21.txt",source,{flag:"wx",mode:0o600});
console.log(JSON.stringify({sourceHash,stories:rows.length,train:data.train.length,
  validation:data.validation.length,test:data.test.length}));
