// Original synthetic TypeScript. The last wording of each family is reserved.
export type Example={prompt:string,answer:string};
export const prefixes=["","Please ","Implement this: ","Write code to "];
export function families(n:number){
  const rows:[string,string,string,string][]=[
    ["number","x + N","add N to x","increase x by N"],
    ["number","x - N","subtract N from x","decrease x by N"],
    ["number","x * N","multiply x by N","scale x by a factor of N"],
    ["number","x % N","return x modulo N","give the remainder of x divided by N"],
    ["number","x > N","test if x exceeds N","is x strictly above N"],
    ["number","x <= N","test if x is at most N","is x no greater than N"],
    ["number","Math.min(x, N)","cap x at N","pick the lesser of N and x"],
    ["number","Math.max(x, N)","give x a lower bound of N","pick the greater of N and x"],
    ["number","Math.abs(x) + N","add N to the magnitude of x","raise the absolute value of x by N"],
    ["number","x === 0 ? N : x","replace zero with N","keep x unless zero, then use N"],
    ["string","x.length + N","add N to string length","increase the character count by N"],
    ["string","x.length > N","test if length exceeds N","are there more than N characters"],
    ["string","x.slice(0, N)","take the first N characters","keep a prefix of length N"],
    ["number[]","x.length <= N","test if array length is at most N","are there N or fewer entries"],
    ["number[]","x.slice(N)","drop the first N entries","skip N items from the start"],
    ["number[]","x.map(v => v + N)","add N to each item","increase every element by N"],
    ["number[]","x.filter(v => v > N)","retain items above N","keep values strictly exceeding N"],
    ["{value:number}","x.value * N","multiply the value field by N","scale the value property by N"],
    ["{value:number}","{value:x.value + N}","return a new object adding N to value","copy with value increased by N"],
    ["number[]","let s=0;for(const v of x){if(v>N)s+=v;}return s","sum items above N with a loop","loop and total entries greater than N"]
  ];
  return rows.map(([type,body,plain,novel])=>{
    const sub=(s:string)=>s.replaceAll("N",String(n));
    const signature="f(x:"+type+")";
    return {plain:sub(plain),novel:sub(novel),signature,
      answer:" function "+signature+"{"+(body.startsWith("let " )?"":"return ")+sub(body)+";}"};
  });
}
export function example(row:ReturnType<typeof families>[number],prefix:string,novel=false):Example{
  return {prompt:"TS function "+row.signature+". "+prefix+(novel?row.novel:row.plain)+".",answer:row.answer};
}
function split(start:number,count:number,variants:string[]){
  return Array.from({length:count},(_,i)=>families(start+i).flatMap(row=>variants.map(p=>example(row,p)))).flat();
}
export const training=split(1,64,prefixes);
export const validation=split(65,4,[""]);
