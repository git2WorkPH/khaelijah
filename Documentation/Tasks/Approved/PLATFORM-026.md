# PLATFORM-026 Learned copying and retention

Test whether a learned pointer improves free generation compared with continuing the same Phase 25 model without a pointer. Keep evaluation prompts out of checkpoint selection.

## Mechanism

The [decoder](../../../src/model/trainable/decoder.ts) optionally learns a scalar gate from each final hidden state. Its initial bias is -3 and its weights start at zero. The [mixture](../../../src/model/trainable/pointer.ts) assigns each token its vocabulary probability times one minus the gate, plus its copy probability times the gate. Copy probability sums final-block head-zero attention over matching token IDs in the visible sequence, including earlier generated text. Training differentiates through both distributions and the gate. The pointer is limited to one sequence per batch. Earlier models retain the original decoder path.

## Local reproduction

Use Node 26.1 on Apple Silicon with pnpm and the retained local roots. Substitute the two directories printed during training for evaluation.

```sh
pnpm research:pointer-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 control
pnpm research:pointer-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer
pnpm research:pointer-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 control data/pointer-rW8FE5
pnpm research:pointer-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c
```

Both arms start from Phase 25 step 4800 with fresh AdamW at 0.00025. Seed 26 shuffles 2,400 Phase 25 examples with 640 Phase 24 replay examples. The replay subset rotates through offsets within groups of eight. Both use the same order, copy attention supervision, 192-token context and two passes. The training loop reserves one minute for overhead within two hours per run and checks 1 GiB RSS between updates. Runs overlap, so elapsed times are descriptive.

## Selection

[Retention policy](../../../src/training/pointer-generator.ts) evaluates step zero and each completed pass. Reject prior-task loss above 105% of the Phase 25 parent's loss on 80 Phase 24 validation examples. Among eligible checkpoints minimize the equal-weight mean of this loss and loss on 60 Phase 25 validation examples. Ties retain the earlier checkpoint. Recheck both metrics on load. This guards teacher-forced token prediction only. It does not guarantee retention on free generation.

Use the [unchanged 120 prompts](../../../src/evaluation/copy-tasks.ts) with one greedy attempt and up to 96 new tokens. No Phase 25 assistance or answer repair. The first 40 prompts measure normalized TypeScript matches and reproduction of 71. Twenty combined tasks require all 30 behavioral checks each. The remaining 60 measure number presence, identifier repetition and exact syntax matches. A copied token alone does not establish correctness.

## Observations

The parent prior loss was 0.15325. The initial pointer failed the retention limit at 0.19244. Both models qualified after one pass and selected step 6080 after two. Selection scores were recomputed from stored checkpoints before benchmarking.

| Metric | Control | Pointer |
| --- | ---: | ---: |
| Elapsed seconds | 463.0 | 509.5 |
| Peak RSS MiB | 391 | 368 |
| Copy validation loss | 0.54524 | 0.28606 |
| Prior validation loss | 0.00486 | 0.01018 |
| Mean selection loss | 0.27505 | 0.14812 |
| Familiar syntax matches | 19/20 | 2/20 |
| Paraphrase syntax matches | 1/20 | 0/20 |
| Standalone 71 present | 38/40 | 8/40 |
| Combined tasks compiled | 15/20 | 18/20 |
| Behavioral cases correct | 18/600 | 37/600 |
| Complete combined tasks | 0/20 | 0/20 |
| Unfamiliar names repeated at least twice | 1/40 | 7/40 |
| Three-digit number present | 1/60 | 0/60 |
| Exact new probe solutions | 0/60 | 0/60 |

The control also received replay and continued attention training. Its familiar matches exceeded the Phase 25 parent's 2/20. The pointer had lower mean loss with correct preceding tokens, yet failed to reproduce 71 in most free generations. On joint prompts its mean attention on aligned positions was 78.8% versus 64.3% for control. This is one seed and a small fixed suite. More attention and better validation loss did not establish better end-to-end copying.

No promotion. Keep both checkpoints locally. Next use separate free-generation validation examples with unseen two- and three-digit values, score exact copying and prior task correctness before ranking by loss, and investigate repeated or missing digits. Keep the frozen evaluation out of selection.

Implementation 36adf91 passed lint, type checking, 231 tests on each of Node 26.1 and 22.16, Go tests and 15 bridge checks in clean verification. Release remains blocked.
