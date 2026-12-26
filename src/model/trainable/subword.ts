// Separate ASCII research vocabulary. Keep IDs 256–258 reserved for PAD/BOS/EOS.
export class Subword {
  private readonly vocab=Array.from({length:128},(_,i)=>String.fromCharCode(i));
  constructor(readonly merges:readonly (readonly [number,number])[]) {
    if (merges.length>128) throw new Error("Too many merges");
    for (const [a,b] of merges) {
      if (![a,b].every(n=>Number.isInteger(n)&&n>=0&&n<this.vocab.length)) throw new Error("Invalid merge");
      this.vocab.push(this.vocab[a]!+this.vocab[b]!);
    }
  }
  static fit(texts:string[]) {
    const merges:[number,number][]=[];
    let rows=texts.map(text=>new Subword([]).encode(text));
    while(merges.length<128) {
      const counts=new Map<number,number>();
      for (const row of rows) for(let i=1;i<row.length;i++) {
        const key=row[i-1]!*256+row[i]!;
        counts.set(key,(counts.get(key)??0)+1);
      }
      const best=[...counts].sort(([a,x],[b,y])=>y-x||a-b)[0];
      if (!best || best[1]<2) break;
      const pair:[number,number]=[best[0]>>8,best[0]%256];
      rows=rows.map(row=>replace(row,pair,128+merges.length));
      merges.push(pair);
    }
    return new Subword(merges);
  }
  encode(text:string) {
    if (/[^\x20-\x7e]/.test(text)) throw new Error("Expected printable ASCII");
    let row=Array.from(text,c=>c.charCodeAt(0));
    this.merges.forEach((pair,i)=>{ row=replace(row,pair,128+i); });
    return row;
  }
  decode(ids:number[]) {
    return ids.map(id=>{
      if (!Number.isInteger(id)||id<32||id===127||!this.vocab[id]) throw new Error("Invalid token");
      return this.vocab[id];
    }).join("");
  }
}
function replace(row:number[],[a,b]:readonly [number,number],id:number) {
  const out:number[]=[];
  for(let i=0;i<row.length;i++) {
    if(row[i]===a&&row[i+1]===b) {out.push(id);i++;}
    else out.push(row[i]!);
  }
  return out;
}
