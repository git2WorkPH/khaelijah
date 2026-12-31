# PLATFORM-013 Matched objective comparison

IN_PROGRESS on task/platform-013-matched from master 66bbd49. Use Phase 11 step 400 twice with fresh identical optimizers and Phase 12 paired data. Compare conventional answer cross entropy and contrastive loss at equal exposure. Fix two full passes, check every half pass. Select only if validation accuracy holds, complete pairs increase or tie with lower loss, and loss stays within 10% of baseline. Evaluate final and selected states separately. Probe positional sensitivity on unseen events. Two hours per run, no production changes.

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
