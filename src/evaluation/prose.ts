// Frozen synthetic reading and completion probes. No training dependency.
export const reading=[
  ["A bee sat on a rose. Where did it sit?","on a rose"],
  ["The milk went sour. What went sour?","milk"],
  ["A goose hid under the cart. What hid there?","a goose"],
  ["The cup fell and broke. What broke?","the cup"],
  ["A fox gave the dog a pear. Who received it?","the dog"],
  ["The sailor slept until noon. When did he wake?","noon"],
  ["The crow flew away before the rain. Which came first?","the crow flew away"],
  ["A horse ate the last apple. How many were left?","none"]
] as const;
export const endings=[
  ["The wolf was thirsty, so he","water"],
  ["A branch snapped and the nest","fell"],
  ["The boy shut his eyes and went to","sleep"],
  ["A fox ran from the hunters to save his","life"],
  ["When the wind blew, the leaves began to","move"],
  ["The dog barked so loudly that the child woke","up"]
] as const;
