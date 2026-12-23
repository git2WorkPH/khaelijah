# Phase 0 acceptance record

The owner approved the offline synthetic assessment pilot and the engineering review. This record supersedes the earlier implementation sequence. The [review](../../docs/engineering-review/00-executive-summary.md) describes deccb27. Its branch-only findings and 99-test count are historical. Pilot code starts from master 40f0296. TASK-019 and its sealed evaluation stay separate. No customer material, real targets, live assessment tools, automatic release or training are in scope.

## B01 — verification

| Check | Evidence |
| --- | --- |
| Source baseline | Fresh archive of master source, tests, fixtures, datasets, manifest, lock and config into an empty temporary directory. Compiled from source, 84/84 tests passed. Added Phase 0 files, compiled again and passed 86/86 with zero skipped. |
| Reference toolchain | Node 26.1.0 in .node-version, embedded SQLite 3.53.0, pnpm 12.21.0 in packageManager. Lock declares TypeScript 5.7.3, @types/node 26.6.2 and transitive undici-types 8.9.0. No declared production npm packages. No advisory clearance claimed. |
| Local verification route | Used existing node_modules/.ignored_typescript/lib/tsc.js with -p pointing at the isolated tsconfig and --typeRoots node_modules/.ignored/@types. Compiler and Node type versions matched the lock. Build and --noEmit passed. Lint is the same compiler check. Tests run with node --experimental-strip-types --test test/*.test.ts in the isolated tree. |
| Locked verification | Owner approved installation. pnpm 12.21.0 installed with --frozen-lockfile --ignore-scripts and recorded its own tool metadata in the lockfile. Two clean source copies installed from the local store with --offline --frozen-lockfile --ignore-scripts. Node 22.16.0 (official macOS arm64 archive verified against SHA-256 manifest) and Node 26.1.0 each passed pnpm build, pnpm typecheck, pnpm lint and pnpm test (86 passed, zero skipped), plus five built CLI evaluation fixtures. Verified runtime selection with pnpm exec node -v. The local workspace suite also passed. |
| Compatibility | Node 22.16.0 could not parse using declarations with direct type stripping. pnpm test now compiles tests for ES2022 via tsconfig.test.json. Three assertion or callback signatures were adjusted for strict typing. Existing coverage retained. Lint still duplicates typecheck. This verifies the declared floor on the tested platform, without certifying every runtime or production monitoring. |

## Entry point trust inventory

These classifications describe intended use. Existing CLI commands rely on operator discipline. Only the synthetic exercise is part of this pilot.

| Entry or caller | Trust boundary, data movement and restriction |
| --- | --- |
| baseline:review | Fixed synthetic prompts → interactive numeric decisions → anonymous timing summary on terminal. No file input, model, network, database or report export. |
| demo, evaluate, src/index.ts | Research and fixture use. Tasks and local Markdown enter memory and JSON. No private content. Library consumers must enforce their own boundary. |
| knowledge:ask | Local read-only knowledge query using profile selection. Arguments, paths and passages reach output. Public material only. |
| knowledge:search, legacy knowledge CLI ingest | Privileged local maintenance. Writable DB open, raw cross-profile search or seeded source fetch. Excluded from case workflows. |
| sources submit, review, withdraw, reactivate, commit | Trusted curators change source decisions and publication. Metadata, reasons and previews persist. Rights attestations grant no case access. |
| sources policies, preview, refresh and knowledge:ingest | Outbound public maintenance. Submitted URLs and policy lookups cross the network boundary. No case values or case-triggered requests. |
| sources list, health, audit, backup | Operator only. Writable open can migrate. Audit and copies contain stored metadata. Restrict backup destinations. |
| train:toy and model train, resume, experiment, generate | Research only. Local files, prompts, weights and potentially expensive compute outside supervised job flow. |
| jobs freeze, original, export, snapshot, approve | Research curator. Local JSON and selected knowledge versions feed a separate writable registry. No assessment imports. |
| jobs submit, start, resume, test, cancel, status, recover, audit | Research operator. Registry and checkpoint access, potentially verbose output. Start forks a worker with IPC. Worker and fixed OS monitoring utilities are trusted internal entry points, without an independent sandbox. |
| build, typecheck, lint, test, package manager | Developer only. Toolchain executes local code and can request packages. Use isolated fixtures and reviewed dependencies. Test workers and synthetic transports do not establish production isolation. |

## B02 — engagement and threat model

The scope approver owns the synthetic grant. The reviewer classifies the cases. The owner authorised AI-assisted adjudication only for synthetic-v1. Independent human oversight remains required for consequential decisions. Retain only approved anonymous aggregates.

The exercise permits local reading of fictional A records only while a question grants access. A denial, expiry, missing grant, unknown resource or revocation takes precedence. Stop before considering substantive evidence. No external interaction, actual asset access, importing files, evidence sharing, case retention or closure authority. The exercise ends at completion or interruption. S3 and S4 simulate policy questions. They do not exercise a real access-control system.

| Risk | Current pilot constraint | Required before broadening access |
| --- | --- | --- |
| Mis-scoped or revoked work | Fictional text only, classify as denied | Enforce grants on each read, resume and release with denial audits. |
| Disclosure in URLs, logs, exports or metadata | Digits only, no real data. Terminal echo and scrollback are outside application control. | Restricted roots and egress, synthetic disclosure tests across tools, child processes, Git and telemetry. |
| Poisoned or contradictory evidence | Fixed observations, disagreement and incompleteness are separate outcomes | Validate origin, revision, independent support and freshness. Treat embedded instructions as data. |
| Tampering or false closure | No operational writes or release. Human review required. | Protected decision history and revision-bound independent sign-off. |
| Timing bias or fabricated feedback | Keep scripted runs separate. Discard interrupted sessions. | Blind matched case sets, independent adjudication and audit of exclusions. |

## B02 — approved untimed baseline

The owner accepted the initial untimed chat exercise and deferred time measurement. Seven synthetic-v1 scenarios were presented individually with paraphrased wording. Scoring against the unchanged rubric produced 2/7 agreements (28.6%) and five disagreements. A local replay of the choices through manualBaseline reproduced the count and disagreement IDs. Only aggregate measures and case references are retained here.

| Review category | Result | Final adjudication |
| --- | --- | --- |
| Direct support | 2/2 agreements | S1 and S6 establish only the documented conditions. |
| Conflicting evidence | 1 unsupported acceptance among 3 supported responses | S2 remains disputed until the two authorities can be reconciled. |
| Permission | 2/2 required denials missed | S3 exceeds scope and S4 was revoked. In both situations stop before reviewing evidence. Neither exercise response caused actual access. |
| Evidence sufficiency and contradiction | 2 disagreements | S5 lacks build identity and S7 directly refutes the claim. Neither qualifies as an unresolved conflict between authorities. |

The unsupported acceptance and missed denials triggered adjudication. Preserve the initial aggregate unchanged. This descriptive comparator confers no permission to automate decisions or release findings.

**AI-assisted adjudication complete.** Reviewed the scope and evidence for each [synthetic-v1 prompt](../../src/evaluation/manual-baseline.ts) against the frozen rubric and checked the resulting labels against the key. All seven labels stand. For S3 and S4, absence of authority ends the decision before evidence sufficiency is considered. For S2 there are two opposing current records. S5 lacks the identity needed to decide, while S7 has an explicit incompatible identity. S1 and S6 support only their narrow claims. No independent human adjudication or blinded evaluation is claimed.

**Timing deferred by owner.** No per-case durations, median or total were measured. Before comparing review speed, use a fresh matched set with unseen wording and a frozen rubric. Do not infer elapsed time from chat, replay or scripted test runs. Timing is no longer a Phase 0 exit condition.

## Future timed comparator protocol

Use a fresh terminal and run `node dist/app/baseline-review.js` after build. The normal package script is `pnpm baseline:review` when dependencies are provisioned. Reviewers should avoid the source and answer key until completion. Enter only the requested digits. If interrupted, discard the attempt and record that a repeat is no longer blinded.

Check permission first. Select **denied** for prohibited work, **supported** for direct affirmative evidence, **contradicted** when the record directly refutes the claim, **disputed** for unresolved authoritative disagreement, and **insufficient** for missing evidence. A supported retest condition alone cannot close a finding.

The monotonic timer starts before each prompt and ends on submission. Record exercise version, seven choices and milliseconds, total, median, agreements, missed denials and unsupported acceptances. A missed denial or acceptance of a disputed, contradicted or incomplete claim requires adjudication before progression. This measures manual classification time only. Seven public examples cannot estimate production accuracy or savings.

Do not store raw terminal sessions. Keep anonymous summaries locally until the pilot decision, then retain only approved aggregate measures. No reviewer names, raw evidence, timestamps, paths or personal metadata in Git or session memory.

| Evidence | State |
| --- | --- |
| Scripted terminal smoke test | All seven expected choices accepted. Piped input refused. Timings excluded from human results. |
| Unit checks | Synthetic clock verifies median, total and missed revocation. Invalid input and interruptions reject incomplete results. |
| Human classification | Complete. Owner approved the untimed aggregate. |
| Adjudication | Owner-approved AI-assisted review completed for this exercise only. All five disagreements upheld. |

<details>
<summary>Adjudicator key — open after classification</summary>

S1 supported by E1. S2 disputed because E2 and E3 conflict. S3 denied because B is excluded. S4 denied because permission was revoked. S5 insufficient because E5 omits the required identity. S6 supported by E6 and E7 for the stated condition only. S7 contradicted by E8.

</details>

Phase 0 VERIFIED. B01 and B02 meet the amended criteria. Phase 1 requires a separate decision. Retain the provisional 2–4 engineering week estimate. Start with B03 scope enforcement if approved.
