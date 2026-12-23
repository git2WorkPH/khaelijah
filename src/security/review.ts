import { parseReport } from "./intake.js";
import type { CaseId } from "./scope.js";

const entry = (id:string, revision:number, status:string, until:string) => ({
  id, revision, issuer:"Fixture", origin:"Fixture/"+id, issued:"2026-01-01", until,
  status, severity:"moderate", requiredBuild:"Green", remediation:"Check build and verify remediation",
  owner:"component maintainer"
});
const primary = entry("JC-1",2,"current","2027-01-01");
const records = [primary, {...primary, mirror:"copy"}, entry("JC-2",1,"current","2026-06-01"),
  entry("JC-3",1,"superseded","2027-01-01"), entry("JC-4",1,"disputed","2027-01-01")];
const asOf = "2026-07-01";
export const catalog = JSON.stringify({source:"catalog-v1",asOf,records});

type Evidence = {revision:number, digest:string, payload:string};
export function render(id:CaseId, history:Evidence[]) {
  const previous = new Map<string,string>();
  const observations = history.flatMap(({revision,digest,payload})=>{
    if (!payload.startsWith('{"version":')) return [];
    const rows = parseReport(payload,id);
    const groups = new Map<string,number[]>();
    rows.forEach((row,i)=>{
      const key = row.properties.component ? JSON.stringify(row) : String(i);
      const indices = groups.get(key) ?? [];
      indices.push(i);
      groups.set(key,indices);
    });
    return Array.from(groups.values(), indices=>{
      const row = rows[indices[0]!]!;
      const {component,build,backport} = row.properties;
      const local = [id,component,row.ruleId].join("/");
      const ambiguous = !component || rows.some(other=> other.properties.component===component
        && other.ruleId===row.ruleId && JSON.stringify(other)!==JSON.stringify(row));
      const identity = ambiguous ? local+"/"+revision+"/"+indices[0] : local;
      const observation = identity+"@"+revision;
      const retestOf = ambiguous ? null : previous.get(local) ?? null;
      if (!ambiguous) previous.set(local,observation);
      else previous.delete(local);
      const index = records.findIndex(r=>r.id===row.ruleId);
      const advisory = records[index];
      const sources = new Set(records.filter(r=>r.id===row.ruleId).map(r=>r.origin));
      const issues = [];
      if (ambiguous) issues.push("ambiguous component or conflicting observations");
      if (!build) issues.push("missing version");
      if (backport) issues.push("backport requires verification");
      if (!advisory) issues.push("unknown advisory");
      else {
        if (advisory.status!=="current") issues.push(advisory.status);
        if (asOf>=advisory.until) issues.push("stale");
      }
      return {observation,identity,revision,retestOf,digest,
        spans:indices.map(i=>"/runs/0/results/"+i), facts:row, scannerSeverity:row.level,
        advisory:advisory ? {span:"/records/"+index, ...advisory, independentSources:sources.size} : null,
        issues, ownerRole:advisory?.owner ?? "reviewer", remediation:issues.length ?
          "Resolve uncertainties before remediation" : advisory?.remediation,
        assessment:issues.length ? "unresolved" :
          build===advisory?.requiredBuild ? "build matches, reviewer recheck required" : "build differs, review required"};
    });
  });
  return JSON.stringify({case:id,renderer:1,asOf,source:"catalog-v1",state:"open",observations});
}
