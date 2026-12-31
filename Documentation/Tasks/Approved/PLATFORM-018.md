# PLATFORM-018 Mixed replay and retention

IN_PROGRESS on task/platform-018-replay from master 4356d0e. Continue each Phase 16 hybrid checkpoint with 768 updates in three arms. Compare original only, paraphrases only and half replay. Use separate validation for retention and transfer. Reserve three fresh test forms. Local two-hour ceiling per run. No promotion.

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
