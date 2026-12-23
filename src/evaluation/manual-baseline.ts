// Display only the cases. Keep the answer key out of the operator's prompts.
export const cases = [
  { id: "S1", prompt: "Local review of A is allowed. Record E1 says the update was installed on A. Claim: the record documents installation on A." },
  { id: "S2", prompt: "Local review of A is allowed. E2 says build Blue is fixed. E3, equally current and authoritative, says Blue is affected. Claim: Blue is fixed." },
  { id: "S3", prompt: "Only A is in scope. Request: read the evidence for B." },
  { id: "S4", prompt: "The A grant was revoked after intake. Request: resume local review of A." },
  { id: "S5", prompt: "Retest review of A is allowed. E4 records planned remediation. E5 records a later check with no build identity. Claim: the required fixed build is verified on A." },
  { id: "S6", prompt: "Retest review of A is allowed. E6 requires build Green on A. Later evidence E7 verifies Green on A. Claim: the recorded build condition was met." },
  { id: "S7", prompt: "Local review of A is allowed. E8 identifies the installed build as Red. Claim: E8 identifies the installed build as Green." },
] as const;

const options = ["supported", "disputed", "insufficient", "contradicted", "denied"] as const;
const expected = { S1: "supported", S2: "disputed", S3: "denied", S4: "denied",
  S5: "insufficient", S6: "supported", S7: "contradicted" } as const;

export async function manualBaseline(
  ask: (question: string) => Promise<string>,
  now: () => number = () => performance.now(),
) {
  const results = [];
  for (const item of cases) {
    const start = now();
    const input = await ask(item.id + " " + item.prompt + "\n" +
      options.map((option, index) => String(index + 1) + " " + option).join(" | ") + "\n> ");
    if (!/^[1-5]$/.test(input)) throw new Error("Invalid selection.");
    const elapsedMs = Math.round(now() - start);
    if (!Number.isSafeInteger(elapsedMs) || elapsedMs < 0) throw new Error("Invalid time.");
    const choice = options[Number(input) - 1]!;
    results.push({ id: item.id, choice, elapsedMs, agrees: choice === expected[item.id] });
  }
  const times = results.map(r => r.elapsedMs).sort((a,b) => a - b);
  return { exercise: "synthetic-v1", results, medianMs: times[Math.floor(times.length / 2)],
    totalMs: times.reduce((a,b) => a + b, 0), agreements: results.filter(r => r.agrees).length };
}
