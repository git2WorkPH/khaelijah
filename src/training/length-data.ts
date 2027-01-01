import {row} from "./copy-data.js";
import {SeededRandom} from "../model/trainable/parameters.js";
import type {Task} from "../evaluation/code-tasks.js";

const words=[
 ["increase x by another N","increment x by N units","raise x by exactly N"],
 ["decrease x by another N","deduct N units from x","lower x by exactly N"],
 ["multiply x by factor N","scale x by the factor N","use N times x"],
 ["compute remainder of x divided by N","modulo N of x","get the residue of x modulo N"],
 ["is x strictly greater than N","does x exceed N units","is x beyond N"],
 ["is x no more than N","is x less than or equal to N","does x fit under or equal N"],
 ["choose the lesser of x and N","return minimum of x and N","take the lower of x and N"],
 ["choose the greater of x and N","return maximum of x and N","take the higher of x and N"],
 ["increase the absolute value of x by N","offset the magnitude of x by N","add N after taking absolute x"],
 ["return N for zero input","keep x unless it is zero then use N","substitute N for a zero input"]
];
export function single(i:number,n:number,name:string,v:number){
  const r=row(i,n,name,-1);
  if(v<0)return r;
  const q=words[i]![v]!.replace("N",String(n)).replace(/\bx\b/g,name);
  return {...r,prompt:"TS function f("+name+":number). "+q+"."};
}
export function sequence(i:number,n:number,v:number){
  const types:[string,string[],(x:number)=>number|boolean][]=[
    ["(x + N) * 2",["increase x by N then double","double the sum of x and N","twice the result of adding N to x"],x=>2*x+2*n],
    ["x * N - 4",["multiply x by N then subtract 4","scale by N then deduct four","take four away from N times x"],x=>n*x-4],
    ["x * x + N",["square the input then add N","add N to x squared","increase the square of x by N"],x=>x**2+n],
    ["Math.max(0, x - N)",["subtract N then clamp at zero","subtract N with a lower bound of zero","return zero if x minus N is negative else that difference"],x=>x<n?0:x-n],
    ["Math.min(Math.abs(x), N)",["cap absolute x at N","limit the magnitude of x to N","smaller of N and the absolute value of x"],x=>Math.abs(x)>n?n:Math.abs(x)],
    ["x > 0 && x < N",["is x strictly between 0 and N","is x positive and below N","is x above zero but less than N"],x=>x<=0?false:x<n]
  ];
  const [expr,prompts,oracle]=types[i]!;
  const prompt="TS function f(x:number). "+prompts[v]!.replace("N",String(n))+".";
  const task:Task={id:"op"+i,prompt,output:i===5?"boolean":"number",
    cases:[-101,-n,-3,-1,0,1,2,5,n-1,n,n+1,101].map(x=>[x,oracle(x)])};
  return {name:"x",n,prompt,answer:" function f(x:number){return "+expr.replace("N",String(n))+";}",task};
}
const rng=new SeededRandom(28);
const pick=(n:number)=>Math.floor(rng.next()*n);
const alphabet="bcdghjklmpqrtuwyz";
function sample(width:number){
  const low=10**(width-1);
  let n;
  do n=low+pick(low*9);while([3,7,71,73,76,84,89,93,95].includes(n)||n>=901&&n<=999);
  return n;
}
export const balanced=Array.from({length:1000},(_,k)=>{
  const width=1+k%5,length=1+Math.floor(k/5)%5;
  const name=Array.from({length},()=>alphabet[pick(alphabet.length)]).join("");
  return single(Math.floor(k/25)%10,sample(width),name==="try"?"qrz":name,Math.floor(k/250)%3-1);
});
const replay=Array.from({length:800},(_,k)=>row(k%20,10+Math.floor(k/20),"x",-1));
const semantic=Array.from({length:400},(_,k)=>single(k%10,sample(2),"x",Math.floor(k/10)%2));
const combined=Array.from({length:600},(_,k)=>sequence(k%6,k<120?sample(2):sample(1+Math.floor(k/6)%2),Math.floor(k/12)%2));
export const corpus=[...balanced,...replay,...semantic,...combined];
const unseen=[
  "what is x increased by 95","take 95 off x","compute the product of x with 95",
  "find what remains dividing x by 95","is x higher than 95","is x at most ninety five (95)",
  "return whichever is smaller, x or 95","return whichever is larger, x or 95",
  "first get absolute x then add 95","only change x if zero, replacing it with 95"
];
export function suite(test:boolean){
  const values=test?[7,95,997,6704,57623]:[3,93,996,8451,30258];
  const names=test?["a","af","afe","afen","afens"]:["s","se","sef","sefa","sefan"];
  return {
    copy:Array.from({length:25},(_,i)=>single(i%10,values[i%5]!,names[Math.floor(i/5)]!,-1)),
    semantic:words.map((_,i)=>{
      const r=single(i,test?95:93,"x",2);
      return test?{...r,prompt:"TS function f(x:number). "+unseen[i]+"."}:r;
    }),
    operations:Array.from({length:6},(_,i)=>sequence(i,test?95:93,test?2:0))
  };
}
