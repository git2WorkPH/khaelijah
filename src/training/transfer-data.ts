import {row} from "./copy-data.js";

// Each group has two training formulations and one validation-only formulation.
const phrases=[
 ["increase x by adding N","sum of x and N","raise the input by N"],
 ["decrease x by subtracting N","remove N from x","lower the input by N"],
 ["scale x with factor N","times N on x","multiply the input by N"],
 ["remainder after dividing x by N","x modulo N","compute the modulus of x with N"],
 ["is x greater than N","does x go above N","is N smaller than x"],
 ["is x no larger than N","test x at most N","is N at least x"],
 ["the lesser of x and N","choose minimum of x and N","use N as the upper limit for x"],
 ["the greater of x and N","choose maximum of x and N","use N as the lower limit for x"],
 ["absolute value of x plus N","increase absolute x by N","take magnitude then add N"],
 ["use N when x is zero","keep x except replace zero by N","swap a zero input for N"],
 ["character count plus N","add N to length of x","offset string size by N"],
 ["more than N characters","is character count above N","is the string longer than N"],
 ["prefix of N characters","first N characters of x","truncate string to N characters"],
 ["at most N entries","are there at most N items","is list size below or equal to N"],
 ["skip N entries","discard the first N items","remove an initial N elements"],
 ["increase each item by N","add N to every element","increment all elements by N"],
 ["filter values greater than N","only entries above N","select elements exceeding N"],
 ["scale value by N","value property times N","product of value and N"],
 ["copy with N added to value","new object with value raised by N","return object after incrementing value by N"],
 ["loop to sum values greater than N","total items above N using a loop","loop over elements and sum those exceeding N"]
];
function single(i:number,n:number,variant:number){
  const r=row(i,n,"x",-1);
  return {...r,prompt:variant<0?r.prompt:r.prompt.split(". ")[0]+". "+phrases[i]![variant]!.replace("N",String(n))+"."};
}
function compound(i:number,n:number,alternate:boolean){
  const [request,expression]=[
    [alternate?"increase by N before tripling":"add N then triple","(x + N) * 3"],
    [alternate?"multiply by N then add six":"scale x by N and add 6","x * N + 6"],
    [alternate?"subtract N before squaring":"square the difference x minus N","(x - N) * (x - N)"],
    [alternate?"is x greater than one but below N":"is x strictly between 1 and N","x > 1 && x < N"]
  ][i]!;
  return {prompt:"TS function f(x:number). "+request!.replace("N",String(n))+".",
    answer:" function f(x:number){return "+expression!.replaceAll("N",String(n))+";}",name:"x",n};
}
export const examples=Array.from({length:80},(_,k)=>{
  const n=k<40?k+20:100+((k-40)*17)%797;
  return [...phrases.map((_,i)=>single(i,n,(k+i)%3-1)),
    ...Array.from({length:4},(_,i)=>compound(i,n,k%2===0))];
}).flat();
export const groups={
  familiar:phrases.map((_,i)=>single(i,i%2?73:84,-1)),
  paraphrase:phrases.map((_,i)=>single(i,i%2?76:89,2)),
  digits:Array.from({length:10},(_,i)=>single(i,961+i,-1)),
  sequence:Array.from({length:8},(_,i)=>compound(i%4,991+i,i>=4))
};

// Recovery keeps the two-digit distribution while training new wordings.
export const recovery=examples.filter(r=>r.n<100);
for(let n=10;n<=64;n++)for(let i=0;i<20;i++)recovery.push(row(i,n,"x",-1));
