import { hopRows } from "./hops.js";
import type { State } from "./prose-state.js";

export function scenarios(
  keys: string[],
  item: string,
  color: string,
  ask: string,
) {
  return keys.flatMap((key) =>
    [false, true].flatMap((reverse) => {
      const a = key + " holds " + item,
        b = item + " is " + color;
      const cases: [string, string[], string][] = [
        ["positive", [a, b], color],
        ["negative", [key + " does not hold " + item, b], ""],
        ["negative", [a, item + " is not " + color], ""],
        ["unrelated", [key + " sees " + item, b], ""],
        ["unrelated", [a, item + " likes " + color], ""],
        ["noise", [a, b, item + " likes tan"], color],
        ["noise", [a, b, "cup is tan"], color],
        ["noise", [a, b, item + " is not tan"], color],
        ["conflict", [a, b, item + " is not " + color], ""],
        ["conflict", [a, b, item + " is tan"], ""],
      ];
      return cases.map(([kind, lines, answer]) => ({
        kind,
        q:
          (reverse ? lines.reverse() : lines).join(". ") +
          ". " +
          ask.replace("X", key),
        a: answer,
      }));
    }),
  );
}
export const training = scenarios(
  ["box", "jar", "can", "tin"],
  "ring",
  "gold",
  "What shade in X?",
);
export const validation = scenarios(["bag"], "book", "blue", "Which hue in X?");
export const held = scenarios(
  ["rack", "desk", "tub", "sack"],
  "coin",
  "red",
  "Tell me the color in X?",
);

export function polarityRows(s: State, q: string, relation?: (word:string)=>boolean) {
  const rows = hopRows(s, q);
  const parts = q.toLowerCase().split(". ");
  const query = new Set(parts.pop()!.match(/[a-z]+/g));
  const facts = parts.map((p) => p.split(" "));
  const links = facts.flatMap((left) =>
    query.has(left[0]!)
      ? facts
          .filter((right) => right[0] === left.at(-1))
          .map((right) => ({
            value: right.at(-1)!,
            negative: [...left,...right].some(w=>w==="not"||w==="never"),
            holds: relation ? relation(left.at(-2)!) : left.some(w=>["holds","hold","keeps","contains"].includes(w)),
            is: right.includes("is"),
          }))
      : [],
  );
  const positive = links.filter((l) => l.holds && l.is && !l.negative);
  return rows.map((row) => {
    const paths = links.filter((l) => l.value === row.text);
    const flags = [
      paths.length > 0,
      paths.some((l) => l.negative),
      paths.some((l) => !l.holds),
      paths.some((l) => !l.is),
      paths.some((l) => l.holds && l.is && !l.negative),
      positive.some((l) => l.value !== row.text) && !!paths.length,
    ];
    return { text: row.text, x: [...row.x, ...flags.map(Number)] };
  });
}

export const shifted = held.map(({ kind, q, a }) => ({
  kind,
  a,
  q: q
    .replaceAll("does not hold", "never holds")
    .replaceAll("is not", "is never")
    .replaceAll("holds", "keeps")
    .replaceAll("likes", "sees")
    .replaceAll("Tell me the color in", "Hue for"),
}));

// Final diagnostic only. Vary both the color and the containment verb.
export const fresh=held.map(({kind,q,a},i)=>{
  const color=Math.floor(i/20)%2?"blue":"gold";
  return {kind,q:q.replaceAll("red",color).replaceAll("does not hold","lacks")
    .replaceAll("holds","carries").replaceAll("Tell me the color in","Shade of"),a:a?color:""};
});
