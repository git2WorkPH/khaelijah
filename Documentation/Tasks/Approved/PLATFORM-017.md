# PLATFORM-017 Paraphrase transfer

Completed on task/platform-017-paraphrases from master 319079a. Match Phase 16 seeds, optimizer, event split, pair order and 768 updates. Replace eight repetitions with eight training forms. Compare both tokenizers and rescore the Phase 16 controls on three reserved question families. Report familiar, wording-only, combination-only and joint scores. Local two-hour ceiling per training run. No promotion.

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

## Results

All six new trials finished within 68 seconds each, with peak trainer RSS below 337 MiB. All 12 new and control checkpoints reloaded and reproduced the recorded validation loss.

| Training and tokenizer | Recall /144 | New pairing /144 | New wording /432 | Both new /432 | Complete joint combinations /108 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Phase 16 bytes | 139 | 122 | 232 | 239 | 7 |
| Phase 17 bytes | 88 | 79 | 212 | 216 | 3 |
| Phase 16 hybrid | 138 | 128 | 213 | 205 | 0 |
| Phase 17 hybrid | 117 | 105 | 264 | 250 | 9 |

| Joint answers /144 | Seed 11 | Seed 23 | Seed 37 |
| --- | ---: | ---: | ---: |
| Phase 16 bytes | 89 | 73 | 77 |
| Phase 17 bytes | 72 | 69 | 75 |
| Phase 16 hybrid | 61 | 69 | 75 |
| Phase 17 hybrid | 76 | 102 | 72 |

| Joint answers /144 | Happen | Precede | Opening |
| --- | ---: | ---: | ---: |
| Phase 16 bytes | 75 | 79 | 85 |
| Phase 17 bytes | 80 | 68 | 68 |
| Phase 16 hybrid | 79 | 71 | 55 |
| Phase 17 hybrid | 84 | 83 | 83 |

Hybrid joint accuracy rose from 47.5% to 57.9% but fell on seed 37. New pairings with familiar wording fell from 88.9% to 72.9%. Bytes lost accuracy overall. One malformed Phase 17 byte answer on wording and 11 Phase 16 hybrid errors of format across wording and joint were counted wrong. The changes do not demonstrate robust language understanding. No promotion. Next compare mixed replay of the original wording plus paraphrases against a matched longer single-form schedule with retention checks and fresh wording families.

Implementation 04152f8 passed pnpm lint, typecheck and ci:local. The isolated archive passed 194 tests on each of Node 22.16 and 26.1, Go tests and 15 bridge checks. Coverage includes split isolation, seed and family completeness, balanced rotation, answer labels and shared initial weights.
