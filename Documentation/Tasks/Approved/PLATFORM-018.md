# PLATFORM-018 Mixed replay and retention

Completed on task/platform-018-replay from master 4356d0e. Continue each Phase 16 hybrid checkpoint with 768 updates in three arms. Compare original only, paraphrases only and half replay. Use separate validation for retention and transfer. Reserve three fresh test forms. Local two-hour ceiling per run. No promotion.

## Reproduce locally

Use Apple Silicon Node 26.1.0 with the retained Phase 16 directory. If missing, run `pnpm research:composition` and substitute its output path. The first command starts all nine runs. Replace the second directory in the evaluation command with the new experiment directory.

```sh
pnpm research:replay-mix data/composition-CpfaiK
pnpm research:replay-eval data/composition-CpfaiK data/replay-l9OX8w
```

The evaluator also accepts an optional trial index 0 through 8. Only the original arm reports the shared starting checkpoint per seed. The full summary requires all three parents and both saved slots for all nine trials. Each trial saves the latest and selected weights locally. The curve.jsonl file records selection decisions and validation metrics.

## Design

Use the three Phase 16 hybrid models because they performed best on familiar wording with new combinations. Keep the parent vocabulary fixed to avoid changing token meanings. Unrecognized words fall back to bytes. Keep both query targets, seed, pair order and contrastive objective matched. Each trial starts fresh AdamW moments at a learning rate of 0.00025. There are 768 additional updates, doubling total exposure to 1,536 updates. Original uses the familiar question throughout. Novel uses eight different paraphrases. Mixed replays the original wording on half the updates and four different paraphrases per combination on the rest. Each paraphrase appears equally often. New training text is project-authored. Check RSS against 1 GiB between updates and reserve one minute of each two-hour limit for shutdown.

## Retention rule

Score the parent and every 192 updates on six validation combinations using the original question and a separate “take place first” question. Both validation sets contain 24 prompts. Reject any candidate below its parent in original hits, original complete combinations or new wording hits. Rank eligible candidates by new wording complete combinations, new wording hits, familiar complete combinations, familiar hits and finally lower familiar loss. Keep the earlier checkpoint on exact ties. The parent remains eligible. This guard covers the validation sample only.

Evaluate the parent, selected and final checkpoints independently. The fixed test uses “occur before the other event”, “at the beginning” and “of the two ... come earlier” forms. The joint condition also changes event combinations. Neither training nor selection uses these test questions. A complete combination needs all four order and query variants correct. Invalid answers count as errors. Scores pool repeated prompts over three initialization seeds. Phase 17 used different tests and training from scratch, so compare within this experiment.

## Results

All nine runs completed 768 additional updates. Longest recorded elapsed time 3,871 seconds. Peak trainer RSS below 369 MiB. The evaluator checked 21 records and all 45 validation decisions were replayed against the selection rule.

| Checkpoint | Recall /144 | New pairing /144 | New wording /432 | Both new /432 | Complete joint /108 | Invalid joint |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Parent | 138 | 128 | 229 | 226 | 3 | 18 |
| Original final | 143 | 131 | 209 | 202 | 3 | 54 |
| Original selected | 140 | 128 | 237 | 228 | 2 | 1 |
| Novel final | 124 | 113 | 275 | 248 | 20 | 11 |
| Novel selected | 136 | 126 | 254 | 253 | 13 | 10 |
| Mixed final | 142 | 128 | 281 | 259 | 20 | 11 |
| Mixed selected | 142 | 128 | 289 | 266 | 20 | 11 |

| Seed | Original selected step | Novel selected step | Mixed selected step | Parent joint /144 | Mixed selected joint /144 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 11 | 576 | 192 | 384 | 65 | 78 |
| 23 | 192 | 0 | 768 | 85 | 93 |
| 37 | 0 | 384 | 768 | 76 | 95 |

Mixed selection improved joint answers on all three seeds and retained aggregate familiar-wording performance on unseen pairings. Seed 37 lost one familiar answer while seed 23 gained one. Selection added seven joint answers over the mixed final endpoints, all from seed 11. Complete joint combinations remain low. No promotion. Next evaluate more varied wording and relations with separate retention tests and a larger validation set.

Implementation 782f73e passed pnpm lint, typecheck and ci:local. The isolated archive passed 198 tests each on Node 22.16 and 26.1, Go tests and 15 bridge checks. Tests cover matched order and replay balance, retention rejection, evaluation isolation and completeness. All model artifacts remain local.
