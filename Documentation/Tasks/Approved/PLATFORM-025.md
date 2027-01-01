# PLATFORM-025 Copy attention and paraphrases

Continue Phase 24 step 5120 with supervised attention, varied parameter names and broader wording. Retain the earlier 60 prompts and evaluate copying separately from code correctness. Research only. Do not promote this checkpoint.

## Reproduce

Use the retained local roots on Apple Silicon with Node 26.1. Substitute the directory printed during training in the last command.

```sh
pnpm research:copy-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo parent
pnpm research:copy-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo
pnpm research:copy-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0
```

[Seeded examples](../../../src/training/copy-data.ts) include 2,400 rows, 2,382 distinct prompts, 1,790 parameter names, 20 families and three extra wordings for each of ten numeric families. Sample constants from 10–899 excluding 71. Validate on 60 examples with constants 901–960. All references compile. Seed 25, AdamW reset at 0.0003, 192 tokens, two passes under a two-hour ceiling and 1 GiB RSS guard. Elapsed time reported by trainer 1,135.5 seconds, peak 369 MiB. Validation token loss fell from 4.655 to 1.029 to 0.766. Best step 4800.

[Alignment labels](../../../src/training/copy.ts) point from the position predicting each copied token to its corresponding position in the first matching prompt span. During training only, final-block head zero receives the gradient of mean negative log attention on these positions weighted by 0.2. The decoder forward path is unchanged. The test suite checks the gradient numerically. Attention is measured with correct previous tokens. Free generation has only its own previous predictions.

## Results

[New probes](../../../src/evaluation/copy-tasks.ts) cover ten operations twice, constants 971–990 and five held-out names. Greedy generation has a 96-token cap. Each group has 20 prompts. Digest f213cfb7fd0d0ecc653cff0c4a56b7f61f8d727a104a5301636b2107a0690bc1.

| Group | Mean aligned attention before → after | Raw syntax matches | Assisted matches before → after |
| --- | ---: | ---: | ---: |
| Number with x | 0.11% → 72.26% | 0 → 0 | 18 → 10 |
| New name and number | 0.73% → 53.69% | 0 → 0 | 18 → 10 |
| Same with new wording | 0.80% → 53.52% | 0 → 0 | 2 → 4 |

Neither model emitted the requested three-digit number or repeated an unfamiliar name twice. These are token occurrence diagnostics. The separate [post-hoc helper](../../../src/evaluation/copy-bind.ts) normalizes the parameter to x before prediction and restores the name and a single positive integer in parsed code. It cannot fix the operation. It uses the same normalized requests for the first two groups. Assisted scores are exploratory and do not count as learned copying.

On the Phase 24 prompts, standalone 71 appeared in 12/40 trained answers versus zero before. Familiar reference matches rose from 0 to 2/20. Paraphrase matches stayed at zero. Compilation across all 60 dropped from 44 to 39. Combined tasks stayed at 0/20 with individual cases falling from 10 to 6/600. More attention did not translate to reliable generation. The single run changes both data and gradients. Next isolate these factors and test a learned output copy mechanism with retention checks.

Clean implementation 8b55556 passed 227 tests on each of Node 26.1 and 22.16, Go and 15 bridge checks. Release remains blocked.
