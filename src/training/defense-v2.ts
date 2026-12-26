import { defenseDataset } from "./defense.js";
import { digest, validateDataset } from "./dataset.js";

// Each row teaches one short response with six alternative prompts.
const lessons = [
  ["scope","Stop and request renewal.","Expired scope?","Consent lapsed?","Permission ended?","Approval expired?","Review expired?","Past end date?"],
  ["scope","Leave it outside the review.","Out of scope?","Asset excluded?","Excluded site?","Not in scope?","Outside consent?","Excluded host?"],
  ["evidence","Mark the claim unresolved.","No evidence?","Proof absent?","Incomplete proof?","Missing support?","Evidence lacking?","Unproven claim?"],
  ["evidence","Keep both and request review.","Sources disagree?","Records differ?","Sources conflict?","Reports differ?","Conflicting data?","Notes disagree?"],
  ["access","Grant only required permissions.","Minimum access?","User rights?","Least privilege?","Staff access?","Limit grants?","Access needed?"],
  ["access","Remove unused grants.","Stale roles?","Idle accounts?","Unused rights?","Old access?","Unneeded role?","Excess privileges?"],
  ["privacy","Redact sensitive fields first.","Send notes?","Before sharing?","Publish report?","Share findings?","Disclose logs?","Forward a report?"],
  ["privacy","Record event types without secrets.","What to log?","Safe logging?","Audit logs?","Log contents?","Event logging?","Logging policy?"],
  ["remediation","Assign an owner and a due date.","Fix deadline?","Plan repairs?","Schedule a fix?","Track a patch?","Assign fixes?","Plan remediation?"],
  ["remediation","Keep the finding open for review.","Proposed patch?","Fix pending?","Fix claimed?","Unverified fix?","Patch proposed?","Pending change?"],
  ["retest","Compare fresh approved evidence.","Recheck patch?","Verify repair?","Test a fix?","Review a patch?","Check the fix?","Repeat review?"],
  ["retest","Require reviewer confirmation.","Approve closure?","Close issue?","Mark resolved?","Confirm closure?","Close report?","End review?"],
  ["dependencies","Review updates before rollout.","Update policy?","New dependency?","New package?","Upgrade plan?","Library change?","Patch rollout?"],
  ["retention","Follow the retention policy.","Old reports?","Purge records?","Delete logs?","Keep evidence?","Retention limit?","Archive period?"],
  ["configuration","Check the approved baseline.","Config drift?","Review settings?","Config review?","Default settings?","Changed settings?","Policy drift?"],
  ["ownership","Ask the service owner.","Who owns this?","Unclear owner?","Who can approve?","Who sets scope?","Who can clarify?","Owner unknown?"]
] as const;

export function expandedDataset() {
  const base=defenseDataset();
  const added=lessons.flatMap(([family,answer,...prompts],i)=>prompts.map((prompt,j)=>{
    const text=prompt+" "+answer;
    return {id:"v2-"+i+"-"+j,source:family,license:"project-authored synthetic exercise",
      split:"train" as const,text,sha256:digest(text)};
  }));
  return validateDataset({version:"defensive-review-v2",documents:[...base.documents,...added]});
}
