# DUAL-002 Reviewed coworker and reading transfer

VERIFIED on task/dual-002-reviewed-coworker from master. CHANGES_UNCOMMITTED.

Extend DUAL-001 with reviewed SQLite evidence and composable TypeScript requests. Fail closed on stale, unreviewed or unmatched passages. Test live synthetic requests and negative cases. Compare an expanded curriculum against the same 36 probes, general language gates and a fresh phrasing. Preserve previous replay. Two hours maximum per run.

## Verification log

The read-only CLI uses a registered technology source and a fresh preview pin. Check status and passage at retrieval, immediately before sending evidence, and at return. The pin binds metadata, review and chunk. Only the excerpt, operation and type enter the fixed loopback prompt. No model tool access or execution. Limit response bodies to 256 KiB for tags and 64 KiB for generation.

Ran `node dist/app/coworker.js preview batch-guide batches`, then `node dist/app/coworker.js draft batch-guide batches batch TYPE PIN` for number and string with a temporary synthetic database. Both Qwen drafts used slices of four preserving order and the final partial batch by inspection. No private database or live website was used. Manual passage clearance remains essential. The pin cannot detect personal data, prove review, prevent prompt injection or validate semantic correctness.

Training used the same frozen Apple parent, six-check plateau rule, 1 GiB trainer guard and two-hour ceiling per run. Commands use the local run directories as PARENT and TRIAL. Run `pnpm research:transfer PARENT` or `pnpm research:varied PARENT`, then `pnpm research:replay PARENT TRIAL MODE` with the corresponding mode. Omit MODE for the prior trial.

The prior checkpoint scored 16/36 and 1/12 on the rephrased color probe. Transfer used 864 examples at 0.0002. It stopped at 1,600 updates after 262 seconds with 456 MiB peak RSS. Replay at step 1,000 confirmed validation loss 0.560459 and 15/36 (8, 7, 0), with 5/12 rephrased. Reading and endings stayed at zero. The second experiment uses 1,440 examples at 0.00015 and two additional training phrasings. Because the first result informed the second experiment, treat the repeated probes as exploratory.

Varied stopped at 2,700 updates after 433 seconds with 479 MiB peak RSS. Step 2,100 replay confirmed 0.533370 validation loss, 19/36 (11, 8, 0) and 9/12 rephrased. No object naming, general reading or ending successes. No promotion. Next investigate copying unseen nouns and evaluate on a newly frozen independent set.

Changed the coworker CLI, reviewed adapter, response bounds, Apple trainer, reading curriculum and replay, package scripts, tests and walkthrough. Ran `pnpm lint`, `pnpm typecheck` and `pnpm ci:local` with 135 passes each on Node 22.16.0 and 26.1.0. Release remains blocked pending independent review.
