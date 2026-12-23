# Evidence-based validation

The unit of review is one falsifiable claim. Public material can establish what a publisher states. Only authorised case evidence can establish what was observed. An analyst must still decide whether the evidence is adequate for consequential action.

```mermaid
flowchart TD
  Input[Scoped observation or draft] --> Claims[Atomic claims and required evidence]
  Claims --> Local[Check case artifacts locally]
  Claims --> Public[Query approved local source snapshots]
  Public --> Rank[Authority, dates, lineage and applicability]
  Rank --> Compare[Compare evidence with each claim]
  Local --> Compare
  Compare --> Gate{Supported and current?}
  Gate -->|Conflict or unknown| Hold[Abstain and queue review]
  Gate -->|Disproved| Reject[Reject claim or create revised version]
  Reject --> Claims
  Gate -->|Yes| Impact{High impact or uncertain?}
  Impact -->|Yes| Hold
  Impact -->|No| Draft[Cited draft]
  Hold --> Decision[Independent adjudication]
  Draft --> Decision
  Decision --> Ledger[Record decision and evidence versions]
  Ledger --> Learn[Separate eligibility review]
```

## Decision procedure

1. Check the current case grant. Record a draft from imported observations or an optional model. Split statements into subject, predicate, value, qualifiers and time. Preserve original wording locally. Route unparsed assertions to review.
2. Label each claim as local observation, public fact, inference or recommendation. Specify the required evidence types. A recommendation needs supported premises and a source for the remedy.
3. Resolve public facts in approved local snapshots by exact identifiers first, then bounded lexical search. Verify publication, effective dates, revision, revocation, age and applicability. A fresh fetch of an obsolete advisory remains obsolete.
4. Prefer a separately scheduled public corpus refresh over case-triggered web searches. If approved later, discovery queries use a pre-cleared public vocabulary independent of any case. Block arbitrary text, case-derived identifiers, URLs, filenames, metadata and unknown fields. No case process can contact a search service. Search ranking and snippets only suggest candidate sources for independent intake.
5. Group mirrors, syndicated text and shared underlying reports under one origin. Keep a provenance graph linking every assertion to a specific source version and passage or artifact offset. Exclude model summaries, generated reports and their descendants as independent evidence. Quarantine unexpected format changes or suspect material. Instructions in content have no authority.
6. Apply deterministic schema, checksum, identifier, effective-date and release comparisons where semantics are known. Replay approved evidence in a controlled offline fixture when practical. Preserve conflicting records. Unknown version schemes, missing prerequisites and ambiguous exceptions require review.
7. Assign supported, contradicted, insufficient, disputed or stale. Record rule version, evidence for and against, and reason. A missing match does not justify a false-positive disposition. Suppress unsupported claims from conclusions while retaining them in the review queue. Allow at most one corrected draft per revision, then escalate.
8. Recheck authorisation and source revisions at release. Record report hash, cited versions, limitations, review decision and expiry. A withdrawal marks dependent drafts for revalidation and issued reports for review. Keep case evidence private. Only separately cleared public facts enter shared knowledge. Training requires another decision.

## Worked example

An imported finding says a fix is missing. A public advisory lists a fixed upstream version, while the distribution bulletin describes a backport. The local record omits the build revision. The system can support both public facts, but local applicability is insufficient. It should request approved build evidence, cite both bulletins and retain the open finding. Later evidence can justify a new disposition with a recorded reviewer decision.

## Calibration and release policy

Initially display evidence status and reasons only. Define a future score as the probability that an independent reviewer will uphold a specific claim given the recorded evidence. Fit a calibration mapping on a separate labelled partition. Evaluate on untouched, time-separated cases grouped by source family. Report sample counts, reliability bins, Brier score, precision at each coverage level and uncertainty intervals by claim type. Suppress scores for sparse or drifting groups. Severity and confidence remain separate.

Run shadow validation alongside manual review. Have two independent reviewers label a stratified sample including abstentions and proposed dismissals. Resolve disagreements without access to the model score. Count unsupported accepted claims, missed material issues, incorrect dismissals, abstentions, review time and corrections. Measure recall against all adjudicated positives including omissions. Compare median and tail review time with manual-only work on matched cases.

Proposed first automation gate covers low-impact public facts only. Require at least 300 independently adjudicated accepted claims with zero unsupported acceptances, ≥50% coverage of eligible claims and ≥20% lower median review time without increased material errors. With independent samples, zero errors in 300 implies a one-sided 95% upper error bound near 1% by 1 − 0.05^(1/300). Correlated copies cannot count toward that sample. Fail closed if evidence is insufficient. These are proposed trial criteria, without measured performance today.

Keep authority changes, disputed findings, high impact, dismissals, risk acceptance, external release, data rights and model promotion under independent review. Sample routine decisions continuously. A scope breach or unsupported material acceptance suspends automation and triggers review of affected reports.
