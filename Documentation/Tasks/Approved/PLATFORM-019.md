# PLATFORM-019 Multi-task reasoning with replay

IN_PROGRESS on task/platform-019-relations from master 35f4b0e. Continue the three Phase 18 mixed selections. Balance temporal replay with spatial, causal and comparative facts. Reserve unordered combinations, new labels and new wording. Preserve the parent when retention or new task validation fails. Two hours per local run, no promotion.

## Reproduction

Use the retained Phase 16 and 18 directories on Apple Silicon with Node 26.1.0 and pnpm. Rebuild missing inputs using [Phase 18](PLATFORM-018.md). Replace directory IDs with the local run outputs as needed.

```sh
pnpm research:multitask data/composition-CpfaiK data/replay-l9OX8w
pnpm research:multitask-eval data/composition-CpfaiK data/replay-l9OX8w data/multitask-8xFpOx
```

Append a trial index 0, 1 or 2 to evaluate one seed. Optionally follow it with base, latest or best. The full evaluator checks checkpoint identity, validation loss and update schedule. It reports each seed and totals for the starting, final and selected checkpoints. The trainer writes curve.jsonl with all selection decisions.

## Task design

The synthetic examples describe two boxes or signals with explicit facts. Spatial cases ask which box is higher or lower. Comparative cases ask which is heavier or lighter. Causal cases state a directed link between two signals and ask for the cause or effect. They test reading a stated relationship, with no inference about real-world causation. Each case has an inverse statement, two query directions, both targets and reversed facts. Labels and question templates repeat across examples.

Start each seed from its Phase 18 mixed selection, retaining the hybrid vocabulary and resetting AdamW at 0.00025. Each shuffled block of four steps includes one update per new task plus one temporal replay update. The 384 replay updates divide evenly between original and paraphrased questions. Each new task sees 384 reversal pairs once, covering 48 unordered label pairs. The 1,536 updates per seed use the existing contrastive objective. Checks between steps enforce a 1 GiB trainer RSS ceiling and reserve one minute of the two-hour budget.

## Validation and evaluation

Every 384 updates, generate answers for six separate validation pairs of labels per new task (96 questions each) and the two Phase 18 temporal validation sets. Keep the starting checkpoint eligible. Reject a candidate if any new task loses correct answers relative to the parent or if familiar temporal accuracy, complete familiar combinations or temporal validation paraphrase accuracy decline. Rank eligible checkpoints first by the weakest new task, then complete combinations and total hits, then temporal performance and loss.

For each new task test four held-out unordered pairs under familiar wording, new wording, new labels and both changes. Each condition has 64 prompts per seed. Complete groups require all four answers for two target choices and both fact orders given one statement and question direction. A label change uses new colors. New wording changes the question predicate only. Temporal retention uses Phase 18 prompts with unseen pairings, with and without wording changes. All results pool repeated prompts across three seeds. These small tests cannot establish general reasoning or isolate cross-task transfer without a matched single-task control.
