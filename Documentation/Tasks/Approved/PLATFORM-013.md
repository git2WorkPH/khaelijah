# PLATFORM-013 Matched objective comparison

Completed on task/platform-013-matched from master 66bbd49. Use Phase 11 step 400 twice with fresh identical optimizers and Phase 12 paired data. Compare conventional answer cross entropy and contrastive loss at equal exposure. Fix two full passes, check every half pass. Select only if validation accuracy holds, complete pairs increase or tie with lower loss, and loss stays within 10% of baseline. Evaluate final and selected states separately. Probe positional sensitivity on unseen events. Two hours per run, no production changes.

## Reproduction

Use the pinned local Apple Silicon Node 26.1.0 runtime, Phase 11 lineage and retained prose files. Run each method once. Replace the example output directories below when repeating.

```sh
pnpm research:matched conventional data/apple-P3FdT5 data/scale-H1v1Cf data/broad-nkEvR3 data/temporal-VbrOwv
pnpm research:matched contrastive data/apple-P3FdT5 data/scale-H1v1Cf data/broad-nkEvR3 data/temporal-VbrOwv
pnpm research:matched-eval conventional data/conventional-ZDEIcj latest data/apple-P3FdT5 data/scale-H1v1Cf data/broad-nkEvR3 data/temporal-VbrOwv
pnpm research:matched-eval contrastive data/contrastive-vPnLdf latest data/apple-P3FdT5 data/scale-H1v1Cf data/broad-nkEvR3 data/temporal-VbrOwv
```

Replace latest with best for the guarded selection or base for the unmodified parent. Compare only matching common and digest fields. Latest requires the full schedule. Each run uses the same 208 pairs in seeded order, batch size two, AdamW at 0.00005, and a fresh optimizer. Both mask prompts and padding. Only the contrastive arm adds the Phase 12 ranking penalty. Each process checks RSS against 1 GiB between steps and reserves one minute of the two-hour budget. Two passes give equal exposure and include the first Phase 12 validation gain. This single seed and short schedule cannot establish the best achievable performance of either objective.

The 80 new reversal pairs use eight events across three correlated categories. Score free generation with malformed answers counted wrong. Check retention separately. For two-link prompts, count normalized output changes under premise reordering (32 comparisons). Also move the learned position table one row forward in memory, keeping tokens fixed. Compare the first yes versus no token preference after a forced space across 64 prompts. Restore the table even on failure. The initial free-generation version exceeded its answer length guard, so the position test measures a single decision. It is distinct from full answer accuracy.

## Observed results

Both completed 416 updates in about 124 seconds with matching starting identity and suite digest. Peak process RSS was 526 MiB conventional and 540 MiB contrastive. The conventional selection was step zero, verified by exact parameter comparison. Contrastive step 208 passed selection with 21/36 validation answers and loss 0.13892. Step 416 reached 0.15630, exceeding the 0.14664 ceiling. The parent scored 18/36 with loss 0.13331.

| Checkpoint | Order /48 | Wording /48 | Chain /64 | Total /160 | Complete pairs /80 | Premise changes /32 | Position flips /64 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Parent and conventional selection | 24 | 25 | 32 | 81 | 6 | 8 | 15 |
| Conventional 416 | 24 | 21 | 32 | 77 | 7 | 14 | 16 |
| Contrastive 416 | 26 | 24 | 32 | 82 | 14 | 18 | 18 |
| Contrastive selection 208 | 25 | 23 | 32 | 80 | 8 | 8 | 14 |

Phase 10 order replay scored 13, 13, 10 and 14 out of 24 respectively. State and effect retained 24/24 each throughout. No malformed answers. The ranking penalty improved complete pairs at equal updates but gave only one extra correct answer over the parent. Neither selection improved aggregate accuracy. No promotion.

## Architecture finding

The decoder has 1,106,819 parameters, two blocks, four heads per block, width 192, feed-forward width 768 and learned absolute positions. The longest chain input used 78 of 96 positions including BOS. The decision probe fits without truncation. Shifting positions alone flipped 18 of 64 preferences at the contrastive endpoint. Reordering equivalent premises changed over half of its generated answers. These observations show position sensitivity. They cannot isolate depth, tokenizer fragmentation or dataset shortcuts as causes. Next compare absolute and relative position schemes from matched initial training with multiple seeds and varied premise orders. Keep the benchmark separate from selection.

Implementation 574cb51 passed pnpm lint, typecheck and ci:local. The isolated commit passed 179 tests each on Node 22.16 and 26.1, Go tests and 15 bridge checks. Local run files remain outside Git.
