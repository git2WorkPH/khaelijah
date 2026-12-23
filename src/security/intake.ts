import { Denied, type CaseId } from "./scope.js";

// Construct the entire permitted SARIF shape again to reject extra fields,
// duplicate keys, untrusted prose and external references.
export function parseReport(raw: string, id: CaseId) {
  const input = JSON.parse(raw);
  const rows = input?.runs?.[0]?.results;
  if (!Array.isArray(rows) || !rows.length || rows.length > 16) throw new Denied("invalid");
  const results = rows.map(row => {
    const ruleId = row?.ruleId, level = row?.level;
    const {component, build, backport} = row?.properties ?? {};
    if (!["JC-1","JC-2","JC-3","JC-4","JC-10"].includes(ruleId)
      || !["warning","error"].includes(level)
      || !["ui","store",null].includes(component)
      || !["Red","Green","Blue",null].includes(build)
      || typeof backport !== "boolean") throw new Denied("invalid");
    return {ruleId: String(ruleId), level: String(level), message:{text:"Synthetic observation"},
      properties:{component:component as string|null, build:build as string|null, backport}};
  });
  const report = {version:"2.1.0",runs:[{tool:{driver:{name:"Fixture"}},properties:{case:id},results}]};
  if (JSON.stringify(report) !== raw) throw new Denied("invalid");
  return results;
}
