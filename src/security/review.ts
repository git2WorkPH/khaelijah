import { parseReport } from "./intake.js";
import type { CaseId } from "./scope.js";
import { createHash } from "node:crypto";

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
type Row = ReturnType<typeof parseReport>[number];
type Citation = {spans:string[], publicSpan:string, facts:Row, requiredBuild:string|null};

// Only canonical, parsed fixture values can be cited. Never echo untrusted text.
export function validate(id:CaseId, evidence:Evidence, citation:Citation) {
  const result = (status:"supported"|"insufficient"|"contradicted"|"stale"|"disputed", reason:string,
    against:string[] = []) => ({status,reason,against});
  const insufficient = result("insufficient","unverified citation");
  const unknown = {local:insufficient,publicFact:insufficient,inference:insufficient,recommendation:insufficient};
  try {
    if (createHash("sha256").update(evidence.payload).digest("hex")!==evidence.digest) return unknown;
    const rows = parseReport(evidence.payload,id);
    const {facts,spans,publicSpan,requiredBuild} = citation;
    const pointers = rows.map((_,i)=>"/runs/0/results/"+i);
    const positions = spans.map(span=>pointers.indexOf(span));
    if (!positions.length || positions.some(i=>i<0) || new Set(positions).size!==positions.length) return unknown;
    const row = rows[positions[0]!]!;
    if (positions.some(i=>JSON.stringify(rows[i])!==JSON.stringify(row))) return unknown;
    if (row.ruleId!==facts.ruleId || row.properties.component!==facts.properties.component) return unknown;
    if (JSON.stringify(row)!==JSON.stringify(facts))
      return {...unknown,local:result("contradicted","observation differs",spans)};
    const local = result("supported","exact observation");
    const source = records.find((r,i)=>publicSpan==="/records/"+i && r.id===row.ruleId);
    if (!source || source.issued>asOf) return {...unknown,local};
    const publicFact = source.status==="disputed" ? result("disputed","publisher dispute",[publicSpan]) :
      source.status!=="current" || source.until<=asOf ? result("stale","expired or superseded",[publicSpan]) :
      source.requiredBuild!==requiredBuild ? result("contradicted","requirement differs",[publicSpan]) :
      result("supported","exact registered requirement");
    const {component,build,backport} = row.properties;
    const conflicts = pointers.filter((_,i)=>rows[i]!.ruleId===row.ruleId &&
      rows[i]!.properties.component===component && JSON.stringify(rows[i])!==JSON.stringify(row));
    const inference = !component || !build || backport ? result("insufficient","missing context or possible backport") :
      conflicts.length ? result("disputed","conflicting observations",conflicts) :
      publicFact.status!=="supported" ? result("insufficient","unresolved requirement") :
      result("supported",build===requiredBuild ? "build matches" : "build differs");
    const recommendation = inference.status==="supported" && source.remediation ?
      result("supported","registered remedy with supported premises") : result("insufficient","review premises");
    return {local,publicFact,inference,recommendation};
  } catch { return unknown; }
}
function buildReport(id:CaseId, history:Evidence[]) {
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
      const spans = indices.map(i=>"/runs/0/results/"+i);
      const claims = validate(id,{revision,digest,payload},{spans,publicSpan:"/records/"+index,
        facts:row,requiredBuild:advisory?.requiredBuild ?? null});
      if (!issues.length && Object.values(claims).some(c=>c.status!=="supported")) issues.push("unverified claim");
      return {observation,identity,revision,retestOf,digest,claims,
        spans, facts:row, scannerSeverity:row.level,
        advisory:advisory ? {span:"/records/"+index, ...advisory, independentSources:sources.size} : null,
        issues, ownerRole:advisory?.owner ?? "reviewer", remediation:issues.length ?
          "Resolve uncertainties before remediation" : advisory?.remediation,
        assessment:issues.length ? "unresolved" :
          build===advisory?.requiredBuild ? "build matches, reviewer recheck required" : "build differs, review required"};
    });
  });
  const reviewQueue = observations.filter(o=>o.issues.length || o.scannerSeverity==="error")
    .map(o=>({observation:o.observation,reasons:o.issues.length ? o.issues : ["high impact"]}));
  return {case:id,renderer:2,ruleVersion:1,asOf,source:"catalog-v1",state:"open",
    mode:"manual",observations,reviewQueue};
}

export function render(id:CaseId,history:Evidence[]){
  return JSON.stringify(buildReport(id,history));
}

// Called only on the authorized, pinned draft returned by custody.
export function summarizeDraft(raw:string){
  const {report,digest}=JSON.parse(raw) as {report:ReturnType<typeof buildReport>;digest:string};
  const latest=report.observations.at(-1)!.revision;
  const current=report.observations.filter(o=>o.revision===latest);
  const findings=current.map(row=>{
    const prior=report.observations.find(o=>o.observation===row.retestOf);
    const required=row.advisory?.requiredBuild;
    const build=row.facts.properties.build;
    const unresolved=row.issues.length>0||!required||!build||
      Object.values(row.claims).some(c=>c.status!=="supported");
    const matches=build===required;
    const comparable=prior&&!prior.issues.length&&prior.advisory?.requiredBuild===required&&
      prior.revision===latest-1;
    const regression=unresolved?"inconclusive":!comparable?"no comparable prior revision":
      prior.facts.properties.build===required?
        matches?"still matches":"regressed":
        matches?"now matches":"still differs";
    const decision=unresolved?"uncertain":matches?"matches":"differs";
    const next=unresolved?
      "Resolve the listed evidence gaps and request a fresh observation before selecting a remedy.":
      matches?"Confirm the observed build with the maintainer and review behavior tests before closure.":
      "Ask the maintainer to align the component with build "+required+" and submit a new report.";
    return {observation:row.observation,component:row.facts.properties.component,rule:row.facts.ruleId,
      scannerLevel:row.scannerSeverity,decision,observed:build,required:unresolved?null:required,
      issues:row.issues,owner:row.ownerRole,next,regression,
      evidence:{revision:latest,spans:row.spans,advisory:row.advisory?.span??null,prior:comparable?prior.observation:null}};
  });
  const absent=report.observations.filter(o=>o.revision===latest-1&&
    !current.some(c=>c.retestOf===o.observation)).map(o=>o.observation);
  return JSON.stringify({case:report.case,revision:latest,draftDigest:digest,asOf:report.asOf,state:"open",
    counts:{observations:findings.length,uncertain:findings.filter(f=>f.decision==="uncertain").length,
      differing:findings.filter(f=>f.decision==="differs").length,regressed:findings.filter(f=>f.regression==="regressed").length},
    findings,unmatchedPriorObservations:absent,
    scope:"Synthetic build evidence only. Missing observations do not establish remediation. Application behavior needs separate tests."});
}
