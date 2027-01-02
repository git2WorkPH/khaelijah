# PLATFORM-033 • Balanced compiler and copy training

COMPLETED on task/platform-033-balanced-copy from master 8bbdb0a.

Compare shuffle seeds 33 and 34 from identical Phase 30 weights with the Phase 32 reviewer receipt. Balance equality, range and alternative predicates, restore explicit copy alignment, retain all five validation groups and report held-out coding and copying separately. Limit each run to two hours. Keep unassisted generation distinct from constrained decoding.

## Method and reproduction

Implementation 8420304 adds balanced training and evaluation modules, train and bench commands, pnpm scripts and tests. Use the verified local Phase 32 panel for the pinned TypeScript compiler. Each pass contains 168 examples per predicate family (equality, ranges, alternatives), 600 original three-digit copying examples and 1,265 Phase 30 replay rows. Repetition balances exposures, not distinct functions. Copy supervision uses the existing final attention head and token alignment for parameters and positive operands. AdamW starts at 0.000025. The seeds change shuffle order only. Each repeats the same order for two passes.

On Apple Silicon with Node 26.1 use the following local roots, substituting the new run directories when repeating the experiment.

```sh
pnpm research:balanced-train 33 data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz
pnpm research:balanced-train 34 data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz
pnpm research:balanced-bench 33 data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz data/balanced-oPvjfS
pnpm research:balanced-bench 34 data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz data/balanced-blW4td
```

The first attempts stopped at the elapsed-time guard before completing a pass. Retries under caffeinate -i completed 4,738 updates per seed in about 74 minutes 22 seconds each including initialization. Peak RSS was 660.5 and 679.0 MiB respectively. Checkpoints remain local.

Compare the parent, a 75% trained blend and full training. Require 76/76 prior validation cases, then maximize compiler validation passes and break ties on validation loss. Independent reports use new predicate wording, four held compiler functions and prior coding tests. Copy reporting separates raw syntax matches from two assisted modes. The prior binder standardizes the name. The new helper also substitutes 37 before generation and restores the requested positive integer using the parsed function. Only single-operand prompts qualify. Neither helper is active by default.

## Results

| Measure | Parent | Seed 33 | Seed 34 |
| --- | --- | --- | --- |
| Prior validation | 76/76 | 60/76 | 65/76 |
| Compiler validation | 0/24 | 17/24 | 17/24 |
| New equality wording | 0/14 | 13/14 | 13/14 |
| New range wording | 0/6 | 0/6 | 0/6 |
| New alternative wording | 0/4 | 4/4 | 3/4 |
| Held functions | 0/4 | 1/4 | 1/4 |
| Familiar coding | 20/20 | 3/20 | 1/20 |
| Novel coding | 7/20 | 2/20 | 2/20 |
| Combined operations | 4/20 | 4/20 | 2/20 |
| Three-digit literal present | 0/60 | 26/60 | 20/60 |
| Unfamiliar identifier present twice | 5/40 | 14/40 | 8/40 |
| Independent copy syntax matches | 0/60 | 10/60 | 6/60 |
| Prior assisted matches | 54/60 | 51/60 | 52/60 |
| Normalized assisted matches | 54/60 | 56/60 | 54/60 |

The 75% blends retained 70/76 each with 9 and 11 compiler validation passes. Both selectors chose the parent. Both full models solved only isDotDotDotToken among held functions. Presence counts do not establish correct code. Independent matches require parsed syntax equivalence. Keep Phase 30 as default.

## Exploratory routing and verification

After observing regressions, commit 250e0fc added a benchmark-only prompt rule for parenthesized code lists and single three-digit requests. Across both seeds it preserved 20/20 familiar, 7/20 novel and 4/20 combined cases while matching the full weights on independent copy and compiler results. Normalized assistance gave 54/60 with routing for both seeds. Test the rule on fresh mixed prompts before considering deployment. Investigate range failures separately.

Verified with pnpm build, pnpm exec tsc -p tsconfig.test.json and node --test .test-dist/balanced.test.js. Clean archive go test ./... and 15 Go integration checks passed. Earlier isolated CI attempts intermittently reported tests_failed, once with a cleanup error. Cause unresolved. Unmodified node --experimental-strip-types scripts/ci.ts passed 262/262 on both Node 26.1 and 22.16 on final rerun. Independent release review remains pending. Six unrelated local changes remain outside this work.
