# Phase 4 — manual releases and research fixtures

## B12 walkthrough

Use a fresh disposable workspace following [Phase 2](PHASE-2.md). Before creating the grant add `"impact","activate","rollback"` to its allow array. These actions also require read and reference permissions. Keep the ten-minute grant and single trusted operator. Do not run publishers concurrently with case review.

```sh
pnpm cases draft A 1
pnpm cases activate A 1 manual-2
pnpm cases draft A 1
pnpm cases rollback A 1 manual-1
pnpm cases draft A 1
pnpm cases impact A 1
```

Manual-1 queues exceptions and high-impact observations. Manual-2 queues all observations. Both are built-in synthetic policies pinned to catalog-v1 by SHA-256, renderer 2 and rule 1. The manifest excludes prompts, models, training, external release and automation. Activation is an explicit scoped operator decision. The active version is the latest committed transition for that case in the authenticated ledger. A transition clears prior approval. Replaying the original policy reproduces the same unapproved draft on identical inputs. Older drafts require fresh review.

Only in a disposable workspace, run `pnpm public:fixture revoke-catalog-v1`. This withdraws the entire catalog for every case in that workspace. Run `pnpm cases impact A 1` again. Expect eligibility false, both affected releases and the case's distinct report digests. Repeat under each authorized case grant. Pre-manifest reports are marked legacy. Draft, approval and release changes now fail. Raw evidence and the unrelated Phase 1 reference remain separate. No prior files are recalled. Keep the withdrawal marker with the public directory. The trusted filesystem owner can undo filesystem state. There is no reinstatement command, external signature service or protection against coordinated rollback.

Tests inject a ledger write failure, verify unchanged state, compare eligible rollback byte for byte, reject an old approval digest and confirm withdrawal prevents rollback, drafting and approval.

## B13 bounded research

After `pnpm build`, run `pnpm research:profile`. The command generates twelve synthetic records in six explicitly assigned families. It rejects cross-partition family reuse, cycles through training families in stable order and reports actual batch counts. Four training families contribute six single-row batches each. The first four include every training family. Validation and test families are excluded. This isolated planner does not alter existing snapshots, training schedules or resumable jobs.

Greedy generation is checked against an independent linear token selection loop using the same seeded decoder. The command measures generation and reference forward time separately. Single-run timings are diagnostic only. No cache, speedup, quality improvement or benchmark result is claimed. No sealed benchmark is used by this command. Existing registry regression tests use disposable test stores. TASK-019 stays paused.

Worker status, terminal event and test reservation now finalize together. Failed, interrupted and cancelled reservations remain consumed and incomplete. The injected SQLite failure rolls back both writes. Reopening and recovering marks the abandoned run failed exactly once. An older prematurely recorded result on a running job is retained for inspection when recovered. Existing terminal records are not migrated. The supervisor reports maximum observed polling delay in milliseconds on its normal exit path.

[Phase 3](PHASE-3.md) independent evaluation is still outstanding. Manual mode remains mandatory. Phase 5 operations require separate approval.
