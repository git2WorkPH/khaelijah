import type { InferencePort,InferenceRequest,KnowledgeProfile } from "../core/contracts.js";
import { InMemoryKnowledgeStore } from "../knowledge/ingest.js";
import { LexicalRetriever } from "../knowledge/retrieval.js";
import { GroundedPlanner } from "./grounded-planner.js";
import { PassagePlanAdapter } from "./passage-plan.js";
import { eligible } from "../evaluation/language.js";

const cards=[
  ["Missing proof?","Mark the claim unresolved."],
  ["Retest a fix?","Compare fresh approved evidence."],
  ["Share a report?","Redact sensitive fields first."],
  ["Before review?","Confirm written scope and consent."]
] as const;
type Candidate={report:{scores:Parameters<typeof eligible>[0]},generate:(text:string)=>string};

export async function languagePlan(task:string,candidate:Candidate) {
  const at="2026-09-22T00:00:00.000Z";
  const store=new InMemoryKnowledgeStore();
  const ids=cards.map((_,i)=>"review-"+i);
  const profile:KnowledgeProfile={id:"technology-review",name:"Synthetic review",domain:"technology",
    allowedSourceIds:ids.map(id=>id+":source"),retrievalPolicy:{maxResults:3,minScore:0.1}};
  cards.forEach(([question,answer],i)=>{
    const id=ids[i]!;
    const markdown=["---","id: "+id,"title: Review card","sourceUrl: https://example.invalid/"+id,
      "publisher: JC Model","license: Internal evaluation content","publishedAt: 2026-09-22",
      "refreshPolicy: manual","status: active","---",question+" "+answer].join("\n");
    if(store.ingest(profile,{filename:id+".md",markdown},at).status==="failed") throw new Error("Fixture failed");
  });
  let used=false;
  const adapter:InferencePort={async generate(request:InferenceRequest) {
    const fallback=await new PassagePlanAdapter().generate(request);
    if(!eligible(candidate.report.scores)) return fallback;
    const card=cards.find(([question])=>question===task);
    if(!card || !request.evidence.passages.some(p=>p.chunk.text===card.join(" "))) return fallback;
    const answer=candidate.generate(card[0]);
    if(answer!==card[1]) return fallback;
    used=true;
    return {...fallback,recommendations:[answer],uncertainties:["Exact synthetic reference match. Human review required."]};
  }};
  const response=await new GroundedPlanner(profile,new LexicalRetriever(profile,store),adapter).plan(task,"trial",at);
  return {modelUsed:used&&response.status==="grounded",eligible:eligible(candidate.report.scores),response};
}
