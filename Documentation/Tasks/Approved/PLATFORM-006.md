# PLATFORM-006 Defensive evidence review and reasoning

Approved on task/platform-006-defensive-review from master. Use supplied canonical synthetic observations only. Distinguish uncertainty, propose remediation and verify fixture regressions without targeting applications. Compare reasoning with frozen decoder and learned relation features, including negation and unrelated statements. Two-hour maximum per run.

## Defensive workflow

Run `pnpm build` then `pnpm cases summary A 1` after the synthetic import. The CLI requests the same authorized and audited draft as before and projects that result without changing the approved report format. The summary links component, rule, observed and required builds to evidence spans, advisory and comparable prior observation. It withholds remedies when premises are uncertain. Only adjacent, unambiguous observations with supported premises qualify for regression comparison. Unmatched observations cannot prove a fix. The synthetic catalog date is pinned. No network, application scanning, automatic closure or model inference is added to the pilot.

Tests cover missing grants, stale revisions, verified draft identity, matching and regressed builds, ambiguity, backports, disputed and stale evidence. These are regression tests of the review logic, not proof of application security.

## Reasoning study

Use `pnpm research:polarity PARENT VARIED` or the compiled Node entry point with experimental FFI. Append the saved directory to replay version 3. The frozen decoder feeds a trained pointer with six additional path features including explicit relation, negation and competing-value flags. All training content is synthetic. No assessment evidence is used.

80 training and 20 validation prompts. The final run reached 100 epochs in 10.3 seconds, peak 417 MiB rounded up, within the two-hour budget. Replay reproduced 8/8 positive, 16/16 negative, 16/16 unrelated, 24/24 noisy and 16/16 conflicting held-out prompts. The 80 reworded examples initially scored 48, then 80 after explicit vocabulary changes for keeps and never. Treat these as development probes. A fresh 80 examples varying colors and using carries and lacks scored 48, the always-abstain baseline. Each group contains 32 answerable and 48 unanswerable cases. With decoder attention removed results matched the full run. Without the six features accuracy was 48/80 on each set. This demonstrates a narrow rule-assisted improvement, not general learned negation. No promotion. Next investigate learned relation representations and more varied independent evaluation.

Lint, typecheck and clean CI passed on Node 22.16.0 and 26.1.0 with 154 tests each. Release remains blocked pending independent review.

COMMITTED 1cb5a11. Isolated verification repeated both Node suites, Go tests and 14 integration checks. Next PLATFORM-007 opt-in project memory.
