import { readFileSync } from "node:fs";
import { digest } from "./dataset.js";
import { proseData } from "./prose.js";

export const books=[
  [11,58,3407,"01b38ea4c710a84bc18d0bd41271a5a1a92b94e97b2812f4dece97d4a694725e"],
  [35,60,3203,"2892e919000e17c83e1dac51b30f4675db50536b644d7579fe8a89bb399a9bdc"],
  [244,78,4769,"8bbec71f9fa9c2acc9afe9be70560ca5f65c1bc95ef5af8252e9097f8d012497"]
] as const;
export function chapters(book:typeof books[number],raw:string) {
  const [id,start,end,hash]=book;
  if(digest(raw)!==hash) throw new Error("Edition changed");
  const body=raw.replaceAll("\r","").split("\n").slice(start-1,end).join("\n");
  const parts=body.split(id===35?/^ +[IVX]+\. *$/m:/^CHAPTER [IVX]+\. *$/m)
    .map(s=>s.normalize("NFKD").replace(/[“”]/g,'"').replace(/[’‘]/g,"'").replace(/[–—]/g," - ")
      .replace(/\s+/g," ").replace(/[^ -~]/g,"").trim()).filter(Boolean);
  if(parts.length<10||parts.some(p=>p.length<500||/gutenberg|@|https?:/i.test(p))) throw new Error("Unexpected chapters");
  return parts;
}
export function library() {
  const data=proseData();
  const groups=books.map(book=>chapters(book,readFileSync("data/prose-v1/pg"+book[0]+".txt","utf8")));
  // Keep each book represented in the validation sample by taking whole chapters.
  for(const parts of groups) {
    data.test.push(parts.pop()!);
    data.validation.push(parts.pop()!);
    data.train.push(...parts);
  }
  const all=[...data.train,...data.validation,...data.test];
  if(new Set(all).size!==all.length) throw new Error("Duplicate passage");
  return data;
}
