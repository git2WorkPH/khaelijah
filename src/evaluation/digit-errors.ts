// Occurrence diagnostic only. Do not mutate or repair candidate code.
export function classify(answer:string|null,expected:string){
  if(answer===null)return "truncated";
  const values=answer.match(/\b\d+\b/g)??[];
  if(values.some(v=>v===expected))return "present";
  for(let i=0;i<expected.length;i++){
    const before=expected.slice(0,i),after=expected.slice(i+1);
    if(values.some(v=>v===before+expected[i]!.repeat(2)+after))return "repeated";
    if(values.some(v=>v===before+after))return "deleted";
  }
  return values.length?"other":"absent";
}
