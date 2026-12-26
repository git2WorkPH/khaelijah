import { digest, validateDataset } from "./dataset.js";

// Original synthetic examples only. Each family belongs to one partition.
const examples = {
  train: {
    scope: [
      "Before review? Confirm written scope and consent.",
      "Expired permission? Stop and request renewal.",
      "Excluded asset? Leave it outside the review.",
      "Unclear scope? Ask the owner before proceeding."
    ],
    evidence: [
      "Report a finding? Cite the evidence and its limits.",
      "Missing proof? Mark the claim unresolved.",
      "Conflicting records? Keep both and request review.",
      "Observation or inference? Label each separately."
    ],
    access: [
      "Limit access? Grant only required permissions.",
      "Protect a record? Check ownership before access.",
      "Unknown role? Deny access by default.",
      "Review privileges? Remove unused grants."
    ],
    privacy: [
      "Share a report? Redact sensitive fields first.",
      "Safe logs? Record event types without secrets.",
      "Collect evidence? Keep only required details.",
      "Store reports? Restrict access to reviewers."
    ],
    remediation: [
      "Plan a fix? Assign an owner and a due date.",
      "Track remediation? Record the change and owner.",
      "Fix proposed? Keep the finding open for review.",
      "Temporary control? Document the residual risk."
    ],
    retest: [
      "Retest a fix? Compare fresh approved evidence.",
      "Close a finding? Require reviewer confirmation.",
      "Record a retest? Link the prior finding.",
      "No retest evidence? Keep the finding open."
    ]
  },
  validation: {
    recovery: [
      "Check a backup? Restore in isolation.",
      "Verify recovery? Compare restored records.",
      "Restore failed? Preserve the failed copy."
    ],
    incident: [
      "Report an incident? Notify the response lead.",
      "Suspected incident? Follow the response plan.",
      "Record an incident? Maintain a timeline."
    ]
  }
};

export function defenseDataset() {
  const documents = (["train","validation"] as const).flatMap(split =>
    Object.entries(examples[split]).flatMap(([family,rows])=>rows.map((text,i)=>({
      id:family+"-"+i, source:family, license:"project-authored synthetic exercise",
      split,text,sha256:digest(text)
    }))));
  return validateDataset({version:"defensive-review-v1",documents});
}
