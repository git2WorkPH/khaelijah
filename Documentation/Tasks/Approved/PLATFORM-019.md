# PLATFORM-019 Multi-task reasoning with replay

Completed on task/platform-019-relations from master 35f4b0e. Continue the three Phase 18 mixed selections. Balance temporal replay with spatial, causal and comparative facts. Reserve unordered combinations, new labels and new wording. Preserve the parent when retention or new task validation fails. Two hours per local run, no promotion.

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

## Results

The three runs completed 1,536 steps each. The longest recorded elapsed time was 275 seconds and peak trainer RSS was below 402 MiB. Each table cell below counts correct answers out of 192. Each condition tests held-out combinations. Labels and wording identify additional changes.

| Task | Checkpoint | Familiar labels and wording | New wording | New labels | Both new |
| --- | --- | ---: | ---: | ---: | ---: |
| Spatial | Parent | 98 | 96 | 91 | 94 |
| Spatial | Final | 98 | 92 | 95 | 94 |
| Spatial | Selected | 97 | 91 | 93 | 99 |
| Stated cause | Parent | 94 | 99 | 97 | 93 |
| Stated cause | Final | 105 | 76 | 125 | 69 |
| Stated cause | Selected | 102 | 91 | 111 | 79 |
| Weight | Parent | 95 | 95 | 94 | 96 |
| Weight | Final | 95 | 99 | 95 | 108 |
| Weight | Selected | 95 | 97 | 94 | 102 |

| Temporal retention | New pairings /144 | New pairings and wording /432 |
| --- | ---: | ---: |
| Parent | 128 | 266 |
| Final | 125 | 235 |
| Selected | 127 | 256 |

Seeds 11 and 37 retained their parent. Seed 23 selected step 1,536. Its temporal paraphrase validation score passed the guard but its held-out joint temporal score fell from 93 to 83 out of 144. The guard reduced aggregate losses without guaranteeing retention on new cases. Final causal accuracy with unfamiliar labels fell from 125/192 to 69/192 when wording changed too. No final model solved a full four-answer causal group under both changes. No reliable multi-task generalization gain. Keep the active routes unchanged.

Next compare single-task controls against mixed replay with identical exposure per new task. Test whether the decoder can first memorize both relation directions with short prompts, then vary predicates and labels independently.

Implementation 3f1c0c5 passed pnpm lint, typecheck and ci:local. An isolated archive passed 203 tests each on Node 22.16 and 26.1, Go tests and 15 bridge checks. Rechecked all 12 post-baseline selection decisions and exact selected parameters. All nine parent, final and selected evaluations completed. No model files committed or promoted.
