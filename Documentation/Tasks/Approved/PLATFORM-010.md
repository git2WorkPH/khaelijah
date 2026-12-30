# PLATFORM-010 Local model routing and broad English continuation

Approved on task/platform-010-routing from master. Require per-task evaluation, explicit promotion, fallback and tested rollback. Only synthetic English tasks are eligible. No automatic promotion. Preserve unrelated edits and prior checkpoints. Train the decoder locally within two hours.

## Results and decision

I selected 22 exact answers out of 24 as the experimental minimum per task before scoring. Each suite has 12 examples per label with held-out subjects and familiar wording. This small test measures template transfer. It cannot establish general reasoning, coding ability or free-form English quality.

| Task | JC best | Local Qwen 2.5 7B | JC eligible |
| --- | ---: | ---: | --- |
| order (which event came first) | 11/24 | 22/24 | No |
| state (earlier or current) | 23/24 | 18/24 | Yes |
| effect (wet or dry) | 24/24 | 24/24 | Yes |

No standing promotion. The coding assistant is unchanged. Next, test event reversals and unseen phrasing on a new holdout before expanding the routes.

## Training record

The local Phase 9 decoder continued with a fresh optimizer, 4,760 new project-authored English exercises, 1,361 earlier synthetic examples and 600 prose windows from the existing hash-checked public-domain training split (see [Apple corpus](../../Acceptance/APPLE-001.md)). No new downloads. An initial run stopped at 81 updates for a wording correction. The clean restart from Phase 9 stopped at 7,000 updates after six checks without 1% improvement, within the two-hour cap. Runtime was 27m43s and peak RSS was 504 MiB. Validation loss on 48 synthetic examples went from 3.0371 to 0.0496 at step 5,500 and ended at 0.1328. Scores above use the best checkpoint.

## Local walkthrough

Use Node 26 with experimental FFI on Apple Silicon. Retain data/prose-v1 and all three run directories locally. These examples use this experiment's IDs. A new training run prints its own directory.

```sh
pnpm research:broad data/apple-P3FdT5 data/scale-H1v1Cf
pnpm model:route evaluate state data/apple-P3FdT5 data/scale-H1v1Cf data/broad-nkEvR3
pnpm model:route status state
pnpm model:route list state
pnpm model:route ask state 0
```

Replace state with order or effect to test another task. Only fixed synthetic prompt IDs are accepted. For reference scores use `pnpm model:route reference state` with the pinned Qwen model served locally on 127.0.0.1 port 11593 with cloud disabled. Missing selection, unreadable checkpoints and invalid labels fall back to that model. If neither produces a valid label the command reports none and exits 2. A valid but wrong label is still returned.

After explicit human review only, use `pnpm model:route promote state data/apple-P3FdT5 data/scale-H1v1Cf data/broad-nkEvR3 APPROVAL` with the evaluation's approval digest. Promotion repeats the gate. The digest binds the selection and score, assumes trusted local files and provides no user authentication. SQLite stores one previous selection per task in data/routes.sqlite. Use `pnpm model:route rollback state` to restore it, or clear selection when no previous entry remains. Verify with status and ask.

## Verification

Implementation b2e012a passed pnpm lint, typecheck and local CI. An isolated archive passed 168 tests each on Node 22.16 and 26.1, Go tests and 15 bridge integration checks. A temporary database demonstrated promotion, persisted JC inference and rollback to null. With no promotion, live offline Qwen answered the same synthetic state question correctly. The temporary server was stopped. Release remains blocked pending independent review.
