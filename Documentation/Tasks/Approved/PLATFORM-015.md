# PLATFORM-015 Tiny balanced memorization

Implemented on task/platform-015-memorization from master 63b6629. Compare byte fallback, reviewed prose lexicon and training-only word tokens with shared yes/no labels. Use one and eight reversal pairs, seeds 11 and 23, 256 updates per run. Measure gradients, attention, exact recall and transfer separately. Two hours per run, no deployment.

## Reproduce locally

Use the retained reviewed prose files and Apple Silicon Node 26.1.0. Run `pnpm research:memorization` to create a directory and `pnpm research:memorization-eval data/memorization-hvdlEo` with that directory. An optional index 0 to 11 selects one evaluation. The training directory contains runs.jsonl with diagnostics and local checkpoints. The evaluator verifies identity, checksum, step count and training loss before generating answers.

Each trial starts from scratch with two RoPE blocks, four heads, width 48, context 96 and a shared 515-way output layer. Token IDs 259 and 260 always represent yes and no. The three prompt encoders use printable ASCII bytes, a word list from retained prose with byte fallback, or words fitted only on training prompts with byte fallback. No held-out prompts fit the vocabulary. The word lists vary in coverage and the same words may receive different IDs. Each run uses AdamW at 0.001 and the Phase 12 ranking objective, cycling through paired prompts for 256 updates. This is 256 exposures per pair for one pair and 32 for eight. Each run checks a 1 GiB RSS limit between updates and reserves one minute for shutdown.

## Results

All 12 checkpoints reproduced their final diagnostics. Longest recorded run 1,071 seconds, peak trainer RSS 301 MiB rounded up. Counts pool two seeds on the same examples. Recall repeats training prompts. Switched keeps the facts fixed but asks about the other event. Transfer uses eight new event combinations with familiar wording. Invalid answers count as errors.

| Training pairs | Prompt tokens | Mean length | Recall | Switched | Transfer | Complete transfer pairs |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | Bytes | 56 | 4/4 | 0/4 | 13/32 | 1/16 |
| 1 | Prose | 49 | 4/4 | 1/4 | 15/32 | 1/16 |
| 1 | Local words | 24 | 4/4 | 0/4 | 11/32 | 1/16 |
| 8 | Bytes | 56.5 | 32/32 | 25/32 | 17/32 | 5/16 |
| 8 | Prose | 46.5 | 32/32 | 15/32 | 19/32 | 3/16 |
| 8 | Local words | 24 | 32/32 | 2/32 | 17/32 | 3/16 |

## Diagnostics and interpretation

At steps 0, 16, 64, 128 and 256, probe the same first pair before clipping. All recorded gradient group norms were finite and nonzero. Across runs, mean L2 norms fell from 7.85 to 0.00115 in block one and 4.86 to 0.00073 in block two as the pair was learned. The optimizer clipped 26 to 117 updates per run. These observations and perfect recall show that updates reach both blocks. They cannot rule out optimization issues on larger tasks.

Average attention over heads and both directions at the space before the answer. In the second block mean normalized entropy fell from 0.939 to 0.704 while attention mass on fact tokens rose from 54.4% to 61.1%. This measures concentration on a training pair. It does not establish that attention matched the requested event.

All 108 training answers were correct but only 92/192 transfer answers were correct. Byte prompts performed best on switched questions in the eight-pair condition. The shorter local word sequences did poorly there. No consistent winner on unfamiliar facts. Two seeds and repeated templates limit inference. Keep all models experimental. Next train on both queried events for every fact order and hold out entire event combinations, with independent wording tests.

Implementation 3bf1697 passed pnpm lint, typecheck and ci:local. The clean archive passed 186 tests on each of Node 22.16 and 26.1, Go tests and 15 bridge checks. Tests verify matched labels and weights, switched ground truth, active gradients and unchanged updates after diagnostics. No checkpoints committed or promoted.
