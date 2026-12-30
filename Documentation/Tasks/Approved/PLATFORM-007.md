# PLATFORM-007 Opt-in project memory and vocabulary transfer

Approved on task/platform-007-project-memory from master. Persist only selected engineering decisions, isolate projects, support deletion and expiry, exclude sensitive material and demonstrate planner recall across processes. Keep training separate and local within two hours per run. Compare inflections and completely unfamiliar roots.

## Verification and limits

The memory CLI stores one choice per approved category under the selected checkout's private Git directory. Owner-only decision file, exclusive writer lock, same-directory atomic replacement and strict schema validation. The planner reads only with --memory and labels the guidance. It cannot grant extra capabilities. No free text, automatic history, network transfer or training integration. Expired rows are invisible on read and pruned on writes. Clear unlinks the file. Do not assume secure erasure, malicious local writer protection or linked-worktree support.

Tests use disposable synthetic directories to check cross-process recall, default exclusion, project separation, TTL boundary, replacement, deletion, linked files, tampered content, unapproved values and sanitized diagnostics. See README for commands.

## Vocabulary study

Used the compiled equivalent of `pnpm research:semantic PARENT VARIED`, followed by replay. Fit a binary relation classifier on eight positive and eight negative project-authored verb roots using character sequences of length two through five. Trained the pointer on the existing synthetic polarity set. Compared learned and fixed verb recognition with the same pointer weights and frozen decoder. The explicit two-step join, negation and conflict features remain. No project memory entered training.

100 pointer epochs, 48.7 seconds including evaluation, peak 411 MiB rounded up. Replay reproduced learned vs fixed scores of 80 vs 48 on the prior fresh set, 80 vs 80 on shifted phrasing, 240 vs 144 on three inflection pairs and 152 vs 96 on two unseen pairs. On unseen pairs the learned version answered 64/64 but correctly abstained on only 88/96. Repeated templates amplify single-word effects. A post-run diagnostic over eight positive and eight negative roots (including the two tested pairs) scored 7/8 and 4/8. This supports limited spelling transfer. It does not establish robust semantic understanding. Retain the baseline and test contextual disambiguation on independent roots next. No promotion or production release.

COMMITTED a1ee786. Lint, typecheck, Go tests, 14 integration checks and 158 tests each on Node 22.16.0 and 26.1.0 passed. Next PLATFORM-008 VS Code review UI.
