# PLATFORM-008 VS Code review and contextual probes

Approved on task/platform-008-vscode from master. Provide local repository plans, evidence, opt-in memory, preview, approval and cancellation. No automatic edits. Verify in a disposable workspace. Train a contextual classifier on paired synthetic sentences with held-out verbs and contexts under the two-hour ceiling.

## Implementation and evidence

The root extension manifest and CommonJS entry load the compiled local review controller. It requires one trusted local folder. Plans show file-level evidence and optionally approved decisions or a reviewed source. The virtual diff uses the existing two fixture recipes. Approval rechecks the preview and displays a CLI value only. Cancellation invalidates outstanding results and clears the channel. Existing diff tabs can remain open. No automatic edits or extension installation.

Ran an isolated VS Code 1.151.1 Extension Development Host using a temporary profile, synthetic notes fixture, disabled telemetry and compiled dist/ide/smoke.cjs. Verified activation, command registration, cancel invocation and native diff. Plan and preview inputs were simulated via the controller. No manual click-through or marketplace packaging. Tests cover cancellation during input, stale approval, stale citation, opt-in recall and unchanged target bytes.

## Context study

Ran the compiled equivalent of `pnpm research:context PARENT VARIED` and replayed the version 2 output. Trained linear classifiers on frozen final normalized decoder states. Labels distinguish concrete from abstract objects in paired project-authored sentences. The 288 training sentences balance each verb across both classes. Validation uses 12 sentences. Stopped after 11 epochs per classifier, 12.6 seconds total with 382 MiB peak, within the two-hour ceiling.

| Readout | Familiar objects, new verbs | New objects and verbs | Both sentences correct on new pairs |
| --- | ---: | ---: | ---: |
| Through verb | 32/64 | 64/128 | 0/64 |
| Final punctuation | 39/64 | 79/128 | 22/64 |
| Last object token | 57/64 | 80/128 | 23/64 |

The object readout was added after inspecting punctuation results. These are exploratory probes of object category, not proof of verb comprehension. Templates and nouns repeat. No underlying Transformer update or checkpoint promotion. Next evaluate a fresh vocabulary with context-dependent meanings and a lexical baseline.

COMMITTED afdeaf5. Isolated verification passed Go tests, 15 integration checks and 163 tests on each of Node 22.16.0 and 26.1.0. Release remains blocked.
