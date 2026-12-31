# PLATFORM-014 Position and depth comparison

Completed on task/platform-014-rope from master 1a73f05. Compare learned absolute and rotary positions from scratch at two and four blocks, seeds 11, 23 and 37. Fix width 48 for this local screen, four heads, 192 feed-forward units and 96 context. Use Phase 12 paired data for two passes per run and the Phase 13 suite. Compare full generated answers, complete reversal pairs, premise ordering and one-position offsets. Two hours per run maximum. No promotion.

## Reproduce locally

Use Node 26.1.0 on Apple Silicon, pnpm and the retained reviewed prose files under data/prose-v1 for the tokenizer. Run `pnpm research:architecture` once to create a directory containing all twelve trials. Then run `pnpm research:architecture-eval data/architecture-eDP6Fx` substituting the new directory. Supply an optional zero-based index from 0 through 11 for one result. The full evaluator checks model identity, checkpoint integrity, step count and validation loss before aggregating all seeds. Raw weights stay local.

## Controls

Each run trains a fresh decoder on the same 208 synthetic pairs in the same order twice, using the Phase 12 contrastive objective, AdamW at 0.001 and a fixed endpoint of 416 updates. The tokenizer uses the retained vocabulary. No prose examples enter the training batches. The cap reserves a minute for finalization and checks process RSS against 1 GiB between updates. Runs are sequential with evaluation in parallel. Seeds vary initialization only. The four-block decoder has more parameters and compute per step. RoPE removes the learned absolute table and rotates adjacent query and key channels independently in each head and layer. Shared weights start identically for the two position schemes within each depth and seed. Existing callers default to learned absolute positions.

The fixed Phase 13 benchmark has 160 prompts per run. A complete pair requires correct answers to both opposite fact patterns. The position probe counts changes in yes/no first-token preference after adding one to all positions with tokens unchanged. The premise probe compares generated answers after swapping the order of equivalent facts. Stability by itself can reward constant predictions. Read it alongside accuracy and complete pairs. Comparing from scratch at width 48 isolates these choices within this screen. It does not predict the effect of changing the width-192 pretrained model.

## Results

All 12 runs finished with the same training identity and suite digest. The longest recorded elapsed time was 776 seconds. Peak trainer RSS was 399 MiB. Columns pool three seeds on the same prompts, so 480 answers represent repeated measurements of 160 prompts.

| Position | Blocks | Parameters | Correct /480 | Complete pairs /240 | Two links /192 | Premise changes /96 | Offset flips /192 | Invalid |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Absolute | 2 | 111203 | 238 | 25 | 95 | 23 | 97 | 2 |
| RoPE | 2 | 106595 | 245 | 21 | 97 | 13 | 0 | 0 |
| Absolute | 4 | 167747 | 246 | 35 | 96 | 34 | 80 | 5 |
| RoPE | 4 | 163139 | 242 | 25 | 96 | 24 | 0 | 3 |

| Configuration | Seed 11 correct /160 | Seed 23 | Seed 37 |
| --- | ---: | ---: | ---: |
| Absolute 2 | 78 | 79 | 81 |
| RoPE 2 | 82 | 80 | 83 |
| Absolute 4 | 81 | 86 | 79 |
| RoPE 4 | 79 | 76 | 87 |

RoPE removed offset flips as expected from relative rotations and reduced premise changes at each depth. Four blocks increased complete pairs for both schemes but also increased premise sensitivity. Accuracy stayed close to chance. The four-block RoPE spread across seeds exceeds the difference between configuration means. No model promoted. Next test whether each architecture can overfit a tiny balanced reversal set before scaling or adding pretraining.

Implementation 305cf85 passed pnpm lint, typecheck and ci:local. The isolated commit passed 183 tests each on Node 22.16 and 26.1, Go tests and 15 bridge checks. Tests cover numerical gradients, uniform offsets, causality, shared initialization, legacy defaults and incomplete comparisons. All checkpoints reloaded locally and reproduced their validation losses.
