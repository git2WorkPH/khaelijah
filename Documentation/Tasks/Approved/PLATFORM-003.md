# PLATFORM-003 Local repository indexing and copying study

Approved on task/platform-003-local-index from master. Resolve symbols and imports in an explicitly selected synthetic repository. Skip sensitive paths and links and remove deleted entries. Compare a trained pointer against frozen decoder attention on held-out questions. Maximum two hours per run, no promotion.

## Verification and limits

The TypeScript compiler API extracts top-level declarations and relative dependencies from selected JS and TS files. The CLI rebuilds on every request, with no persisted source. Test coverage includes symbol lookup, removal, sensitive fixtures, hard links, symlink cycles, external targets and sanitized CLI errors. The scanner is intended for a stable cleared directory. Filename and content heuristics are not a privacy guarantee.

The decoder optionally exposes a copy of each final attention row during inference. Tests check probability normalization and identical logits. A separate softmax pointer learns span selection over positions, question words and eight attention masses from a frozen varied checkpoint. It selects spans of one to three words. All 360 base examples come from the training split. Mixed adds prefixed examples. Scaled multiplies attention features by 0.1. Aligned adds sentence overlap and examples with distractors in both orders. No free-form generation or model promotion.

Run `pnpm research:pointer PARENT VARIED aligned` and repeat with the printed output directory appended for replay. Local runs took 15–41 seconds each under the two-hour ceiling, below 450 MiB peak trainer RSS. The original pointer missed every one-word shift. Mixed scored 0/24 there with attention and 24/24 without. Scaled recovered 24/24 but missed every reversed distractor. Aligned replay reproduced 36/36 original, 24/24 novel, 24/24 with one and three prefix words, and 24/24 in both distractor orders. It regressed from 24/24 to 0/24 on five prefix words. Repeated tests informed changes and are exploratory. Removing attention matched aligned performance. Raw summed attention alone scored zero and favors longer spans. No evidence of improved underlying Transformer attention. Next freeze an independent test set and study position-independent span scoring.

Verification commands include `pnpm lint`, `pnpm typecheck`, `pnpm ci:local`, the Go bridge and integration tests. Preserve the four unrelated app edits. Next platform task is natural-language planning.

COMMITTED 1cd5613. Isolated verification passed 141 tests on Node 22.16.0 and 26.1.0, Go tests and 13 bridge integration checks. Release remains blocked.
