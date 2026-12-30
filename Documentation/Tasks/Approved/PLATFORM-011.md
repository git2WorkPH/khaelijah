# PLATFORM-011 Temporal reasoning

Implemented on task/platform-011-temporal from master 3691db6. Train locally for up to two hours. Compare Phase 10 and the validation-selected candidate on fixed event reversals, unseen questions and two-link inference. Check earlier tasks for regression. Keep checkpoints local and routes unchanged. Report failures as well as gains.

## Reproduce the experiment

Use the same local Node 26.1.0 Apple Silicon runtime and the retained Phase 10 lineage and prose files. The training command creates a new directory. Replace the final argument in the last command with that directory to evaluate a new run.

```sh
pnpm research:temporal data/apple-P3FdT5 data/scale-H1v1Cf data/broad-nkEvR3
pnpm research:temporal-eval data/apple-P3FdT5 data/scale-H1v1Cf data/broad-nkEvR3
pnpm research:temporal-eval data/apple-P3FdT5 data/scale-H1v1Cf data/broad-nkEvR3 data/temporal-VbrOwv
```

The decoder starts at Phase 10 step 5,500 with a fresh AdamW optimizer. Each pass has 520 original synthetic examples plus 580 replay examples from Phase 10, including four exact repeats across the two sources. No external dataset or generated teacher answers. Answer-only updates use a seeded shuffle and a learning rate of 0.00008. The trainer checks process memory against 1 GiB between updates and reserves 20 seconds of the two-hour budget for shutdown. Every 200 steps it evaluates 36 validation examples. Six checks without a 1% improvement stop training. The best loss selects the checkpoint, including the unmodified starting point.

## Interpreting the benchmark

Each pair asks an identical yes/no question twice with opposite facts. Report both individual accuracy and pairs with both answers correct. Constant yes earns half the answers and zero pairs. Order uses unseen event combinations with familiar wording. Questions uses two held-out phrasings of those same comparisons. Chain combines two before or after statements with variable premise order. The three groups share events and are correlated. A model can exploit wording or position shortcuts. Even a perfect score would not establish general reasoning. The original 72 Phase 10 prompts are regression checks only.

The evaluator checks checkpoint identity and validation loss, generates without answer constraints and counts malformed answers as errors. The suite digest is pinned in test/temporal.test.ts. No changes to model selection, coding assistance or security functionality.

## Outcome

The training run stopped at the plateau after 1,600 updates in 230 seconds at 481 MiB peak RSS. Validation loss fell from 0.18939 to 0.13906 at step 400 and ended at 0.15602.

| Suite | Phase 10 correct | Phase 11 correct | Phase 10 complete pairs | Phase 11 complete pairs |
| --- | ---: | ---: | ---: | ---: |
| Event order | 26/48 | 24/48 | 4/24 | 2/24 |
| Unseen questions | 46/96 | 53/96 | 5/48 | 9/48 |
| Two links | 31/64 | 32/64 | 4/32 | 0/32 |

The Phase 10 checks changed from 11 to 13 for order, 23 to 24 for state and stayed at 24 for effect, each out of 24. The candidate gave a valid label for every new question, yet failed every two-link reversal pair. Reject this candidate for deployment. The small paraphrase gain does not establish generalization. Next test paired contrastive training with a balanced validation set scored by complete pairs and a fresh independent benchmark.

## Verification

Implementation d65082f adds training and evaluation commands, a shared continuation loop for broad and temporal training, synthetic pairs and scoring tests. pnpm lint, pnpm typecheck and pnpm ci:local passed. The isolated commit passed 171 tests on each of Node 22.16 and 26.1, Go tests and 15 bridge integration checks. The local training and both decoder evaluations completed. No checkpoint or local database is included in Git.
