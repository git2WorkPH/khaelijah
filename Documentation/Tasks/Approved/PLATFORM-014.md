# PLATFORM-014 Position and depth comparison

IN_PROGRESS on task/platform-014-rope from master 1a73f05. Compare learned absolute and rotary positions from scratch at two and four blocks, seeds 11, 23 and 37. Fix width 48 for this local screen, four heads, 192 feed-forward units and 96 context. Use Phase 12 paired data for two passes per run and the Phase 13 suite. Compare full generated answers, complete reversal pairs, premise ordering and one-position offsets. Two hours per run maximum. No promotion.

## Reproduce locally

Use Node 26.1.0 on Apple Silicon, pnpm and the retained reviewed prose files under data/prose-v1 for the tokenizer. Run `pnpm research:architecture` once to create a directory containing all twelve trials. Then run `pnpm research:architecture-eval data/architecture-eDP6Fx` substituting the new directory. Supply an optional zero-based index from 0 through 11 for one result. The full evaluator checks model identity, checkpoint integrity, step count and validation loss before aggregating all seeds. Raw weights stay local.

## Controls

Each run trains a fresh decoder on the same 208 synthetic pairs in the same order twice, using the Phase 12 contrastive objective, AdamW at 0.001 and a fixed endpoint of 416 updates. The tokenizer uses the retained vocabulary. No prose examples enter the training batches. The cap reserves a minute for finalization and checks process RSS against 1 GiB between updates. Runs are sequential with evaluation in parallel. Seeds vary initialization only. The four-block decoder has more parameters and compute per step. RoPE removes the learned absolute table and rotates adjacent query and key channels independently in each head and layer. Shared weights start identically for the two position schemes within each depth and seed. Existing callers default to learned absolute positions.

The fixed Phase 13 benchmark has 160 prompts per run. A complete pair requires correct answers to both opposite fact patterns. The position probe counts changes in yes/no first-token preference after adding one to all positions with tokens unchanged. The premise probe compares generated answers after swapping the order of equivalent facts. Stability by itself can reward constant predictions. Read it alongside accuracy and complete pairs. Comparing from scratch at width 48 isolates these choices within this screen. It does not predict the effect of changing the width-192 pretrained model.
