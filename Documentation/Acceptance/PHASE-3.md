# Phase 3 — manual review and shadow measurement

Run the [Phase 2 exercise](PHASE-2.md) after building. Draft renderer 2 binds validation rule 1, reasons, contrary pointers and a review queue into the existing approval digest. Prior draft approvals require fresh review. Owner approval remains an acknowledgement only. No report release or automatic closure is enabled.

## B10

The scoped draft checks each synthetic observation against the original case, digest and exact JSON pointers. It checks the public build requirement separately against catalog-v1 at the snapshot date. A recommendation needs a registered remedy and supported comparison. Missing context, backports, expired or disputed sources and conflicting evidence hold the conclusion for review. High-impact errors are also queued. Historical revisions stay visible. The queue is rebuilt on each draft. Tests cover empty, wrong, unrelated, instruction-bearing and contradictory evidence. Only the existing synthetic schema is supported.

## B11 exercise

Use a trusted local terminal. Run `pnpm build` then `pnpm shadow blind` before revealing any predictions. For each proposed required build ask whether the supplied records establish it at the pinned date. Obtain two independent binary labels without showing predictions. Resolve differences with a third blinded decision. Use separate matched manual and assisted sessions, balance their order, and record positive integer milliseconds per item. Run `pnpm shadow` to obtain the shadow decisions for assisted review. Never enter identities, case data or notes.

Run `pnpm shadow measure` and supply one JSON array over standard input, ending with EOF. Include six rows in blind display order. Each row is `[labelA,labelB,tiebreak,manualDecision,manualMs,assistedMs]`. Use 1 for supported and 0 otherwise. Tiebreak must be null on agreement. Manual decision also permits 2 for hold. Timing describes the matched sessions. Shadow decisions come from the validator. No labels are persisted. Independence and matching require human supervision.

The frozen v1 synthetic origin split in src/evaluation/shadow.ts reserves JC-2 for development and JC-3 for calibration. Evaluation uses JC-1, JC-4 and JC-10 with two assertions each. This public regression set has no time separation or independent hidden test partition. Repeated origins cannot count toward 300 independent acceptances. Scores, calibration and automation are disabled.

The exercise reports accepted fraction, precision, recall including omissions, unsupported acceptances, false dismissals, abstentions, median and nearest-rank p95 times. Wilson intervals are descriptive only because paired assertions share sources. Undefined ratios and unavailable times are null. Counts with n=0 provide no accuracy evidence.

## Decision

Synthetic replay proposed one acceptance, one rejection and four holds. Proposed coverage was 1/6 (16.7%). Independent labels and matched timings were unavailable. No measured precision, recall, material error rate or time saving is claimed. The [automation gates](../../docs/engineering-review/05-automated-validation-strategy.md) remain unmet. Keep manual mode and collect independent, time-separated evidence before any release decision. The Phase 0 AI-assisted exception does not apply.
