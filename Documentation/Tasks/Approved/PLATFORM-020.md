# PLATFORM-020 Task interference

Completed from master 1c30276 on task/platform-020-interference. Compare isolated spatial, causal and comparative training with mixed and progressive replay from the same three Phase 18 parents. Match 384 pairs per target. Use final weights only. Track within-run validation, recall, unseen pairs, wording and temporal retention. Two hours per run maximum. No promotion.

## Reproduction

Use the retained [Phase 18](PLATFORM-018.md) lineage, Apple Silicon Node 26.1.0 and pnpm. The first command runs all trials sequentially and prints a local output directory. Use that directory as the final argument of the second command.

```sh
pnpm research:interference data/composition-CpfaiK data/replay-l9OX8w
pnpm research:interference-eval data/composition-CpfaiK data/replay-l9OX8w data/interference-XXXXXX
```

For the recorded experiment, three local training processes ran in parallel with optional seed indices 0, 1 and 2. To evaluate those files, supply the three output directories in index order instead of one. Append --seed-index=0 to evaluate only the first group.

## Design

Start each model from the same seed's Phase 18 selection. Reset AdamW at 0.00025. Each isolated model receives the 384 reversal pairs for one relation in Phase 19 order. Mixed and progressive models each receive those same three streams plus 384 temporal replay pairs. The mixed schedule repeats Phase 19. Progressive adds one task per stage. Stages contain 192/0/0, 96/192/0 and 96/192/384 relation updates with one replay update per three relation updates. First task rotates from spatial to causal to comparative across seeds 11, 23 and 37. A task's internal order stays fixed. The experiment matches target exposure. Isolated runs have fewer total optimizer steps and no replay, so differences cannot identify interference independently of those factors. Stage order is confounded with seed.

Check RSS against 1 GiB per trainer and reserve one minute of each two-hour limit. Log validation loss at initialization and each sixth of training. Use final endpoints without selection or promotion. Each relation test covers two training label pairs for recall, four held-out pairs with familiar language, then two pairs with changed wording and two with both new labels and wording. Each includes both fact directions, query polarities and target choices. A complete group means four correct answers across both fact orders and both targets. Temporal retention uses 48 Phase 19 prompts per seed. Isolated results come from separate specialists. Causal questions ask about a supplied directed relationship.

## Results

All 15 runs completed. Maximum recorded elapsed time was 303 seconds and peak per-process trainer RSS was below 394 MiB. The retained seed directories in order are data/interference-61tFPO, data/interference-EQeL8y and data/interference-l2GdZG. All three mixed endpoints exactly reproduced the corresponding Phase 19 final model parameters.

| Schedule | Relation | Seen /96 | New pair /192 | Complete /48 | New wording /96 | Both changes /96 | Temporal /144 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Isolated | Spatial | 50 | 91 | 0 | 52 | 51 | 120 |
| Isolated | Causal | 70 | 107 | 5 | 48 | 19 | 113 |
| Isolated | Weight | 49 | 96 | 0 | 48 | 48 | 130 |
| Mixed | Spatial | 47 | 98 | 3 | 44 | 49 | 125 |
| Mixed | Causal | 71 | 105 | 7 | 49 | 21 | 125 |
| Mixed | Weight | 48 | 95 | 0 | 46 | 58 | 125 |
| Progressive | Spatial | 55 | 101 | 0 | 51 | 51 | 127 |
| Progressive | Causal | 71 | 113 | 8 | 50 | 27 | 127 |
| Progressive | Weight | 51 | 98 | 2 | 48 | 42 | 127 |

Temporal scores repeat for a shared model. Parent temporal accuracy was 128/144. Across all new pairings, the three isolated specialists scored 294/576, mixed replay scored 298/576 and progressive scored 312/576. Complete groups were 5, 10 and 10 out of 144. No malformed relation answers. These are repeated measurements over three seeds. Isolation did not recover spatial or weight recall even on seen examples. Interference alone is unlikely to explain the errors. Progressive had a modest lead on new pairings but scored only 27/96 on causal questions with both new wording and labels. Keep all models experimental.

Next diagnose single-relation learning with repeated short examples and separate inverse predicates. In parallel, measure the actual coworker goal with small held-out programming tasks as described in [current state](../../Project/CURRENT-STATE.md).

Implementation 7884f92 passed pnpm lint, typecheck and ci:local. The isolated build passed 206 tests on each of Node 22.16 and 26.1, Go tests and 15 bridge checks. The first evaluation reached unfinished training outputs. Reran all 15 evaluations successfully after training and checked trial identities and benchmark digest. No weights committed or promoted.
