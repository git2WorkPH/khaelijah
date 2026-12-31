# PLATFORM-017 Paraphrase transfer

IN_PROGRESS on task/platform-017-paraphrases from master 319079a. Match Phase 16 seeds, optimizer, event split, pair order and 768 updates. Replace eight repetitions with eight training forms. Compare both tokenizers and rescore the Phase 16 controls on three reserved question families. Report familiar, wording-only, combination-only and joint scores. Local two-hour ceiling per training run. No promotion.

## Reproduction

Use Apple Silicon Node 26.1.0 and the installed dependencies. The first command creates a fresh local directory. Replace the example directory with its output for a new experiment.

```sh
pnpm research:paraphrases
pnpm research:paraphrases-eval data/paraphrases-MouLOv
pnpm research:paraphrases-eval data/composition-CpfaiK
```

The last command scores retained Phase 16 checkpoints with the Phase 17 benchmark. If missing, recreate them with `pnpm research:composition`. Append an index 0 through 5 to score one checkpoint. The evaluator verifies identity, checksum, step count and validation loss. The complete command pools each family across seeds. Recall and recombination are shared controls repeated in each family report. Count them once.

## Design

Use the Phase 16 split of 48 training combinations, six validation combinations and 12 held-out combinations. All 12 events are familiar. Each training combination appears in both orders, with both query targets, for every paraphrase. Eight forms include direct questions, earlier and first synonyms, start-with wording and confirmation questions. The 1,536 prompts form 768 balanced reversal pairs. The control repeats the original 192 prompts eight times. Both approaches use identical fact and target order. Each pass assigns 12 pairs to each wording. Hybrid vocabulary is refitted on training prompts only, so it also changes between phases. Byte prompts keep fixed labels and encoding.

Each model starts from scratch with two width-48 RoPE blocks, four heads and the Phase 16 contrastive objective. Fixed endpoint at 768 AdamW updates, seeds 11, 23 and 37. The run checks RSS against 1 GiB between updates and reserves one minute of the two-hour limit for shutdown. No validation-based checkpoint selection.

## Scoring

Reserve “Did X happen first?”, “Did X precede the other event?” and “Was the opening event X?” from training. The first is the Phase 16 test phrasing. The latter two are new. Each family has 48 prompts using familiar pairings and 48 using unseen pairings. A complete combination requires answering all four order and query variants correctly. Invalid answers count as wrong. Repeated observations across seeds and related prompts are correlated. The test covers one ordering relation.
