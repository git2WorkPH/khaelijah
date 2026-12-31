# PLATFORM-020 Task interference

IN_PROGRESS from master 1c30276 on task/platform-020-interference. Compare isolated spatial, causal and comparative training with mixed and progressive replay from the same three Phase 18 parents. Match 384 pairs per target. Use final weights only. Track within-run validation, recall, unseen pairs, wording and temporal retention. Two hours per run maximum. No promotion.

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
