// Fixed contrasts. Swap the relation while keeping object order constant.
export const contrasts=["vase","tray","flute","drone"].flatMap((name,i)=>{
  const other=["tray","flute","drone","vase"][i]!;
  return ["lime","tan","gold"].flatMap(color=>[false,true].map(swap=>[
    `A day later the ${name} is ${swap?"gray":color}. The ${other} is ${swap?color:"gray"}. What is ${color}?`,
    "the "+(swap?other:name)
  ] as const));
});
