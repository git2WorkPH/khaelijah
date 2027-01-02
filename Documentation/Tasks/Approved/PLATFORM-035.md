# PLATFORM-035 • Mixed checkpoint selection

COMPLETED from master b2973d0 on task/platform-035-mixed-selection. Continue each Phase 34 checkpoint using its matching seed, recover compiler behavior, expand practical TypeScript work and multi-value training. Compare the starting point and two passes under the 76-case retention gate with distinct validation and final suites. Two hours per run maximum.

## Design

The mixed-code training module and CLI add six project-authored operations on strings, arrays and value objects. Examples include trimming and truncation, suffix extraction, score filtering, score adjustment, numeric caps and minimum checks. Each of the two passes shuffles 4,570 examples in the same seed-specific order. Each includes 2,530 replay rows, 720 reviewed compiler exposures (24 functions × six phrasings × five repeats), 360 prior predicate rows, 480 new list exposures and 480 practical exposures. No new external sources. Continue the matching Phase 34 weights with fresh AdamW at 0.000012. Preserve operand alignment for boolean expressions.

Evaluate step zero and both passes. Retain all 76 earlier validation cases before comparing compiler passes out of 24, pair and triple passes out of 12 together, and practical syntax matches out of 12. Equalize the three categories by doubling the latter two counts. Lower compiler validation loss breaks ties. This combined score can trade gains in one category against losses in another. Keep best and latest locally and verify the selected checkpoint after reload. The training loop reserves a minute from the two-hour limit for shutdown. Evaluation is separate from optimizer steps.

Independent prompts use 20 new membership requests and 18 practical requests with different wording and constants. Membership is behaviorally checked on integers from -1 to 109. Practical grading requires typechecked syntax matching the reference, so alternative correct implementations can be missed. The separate compiler wording uses 24 known predicates. Four held functions and earlier regression groups are repeated for comparison. The CLI reports raw model generation without checkpoint routing or literal replacement.

## Reproduction

Use Node 26.1 on Apple Silicon with the approved local Phase 32 panel. Append the matching mixedcode directory to re-evaluate without training.

```sh
pnpm research:mixed-code 33 data/range-v6p2Jj data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz
pnpm research:mixed-code 34 data/range-fd2g6E data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz
```

## Results

Implementation 2bb60bc. Both runs selected the second pass at 9,140 updates. Local roots are data/mixedcode-xqAvSS (33) and data/mixedcode-CHwt9h (34). Training including setup and validation took 656 and 649 seconds with peak RSS of 578 and 677 MiB. The checkpoint reload reproduced both selection scores.

| Validation | Seed 33 start / first / second | Seed 34 start / first / second |
| --- | --- | --- |
| Retention of 76 | 76 / 75 / 76 | 76 / 76 / 76 |
| Compiler of 24 | 2 / 16 / 17 | 3 / 16 / 18 |
| Pairs of 6 | 0 / 2 / 6 | 3 / 6 / 6 |
| Triples of 6 | 0 / 0 / 3 | 0 / 0 / 2 |
| Practical of 12 | 2 / 2 / 4 | 2 / 4 / 4 |

| Independent checks | Seed 33 parent → selected | Seed 34 parent → selected |
| --- | --- | --- |
| Compiler wording | 1 → 17 of 24 | 4 → 17 of 24 |
| Held functions | 0 → 1 of 4 | 1 → 2 of 4 |
| New pairs | 0 → 9 of 10 | 0 → 9 of 10 |
| New triples | 0 → 3 of 10 | 0 → 3 of 10 |
| Strings, arrays, objects | 0 → 0 of 18 | 0 → 0 of 18 |
| Earlier explicit ranges | 4 → 0 of 6 | 4 → 0 of 6 |
| Earlier plain ranges | 2 → 4 of 6 | 3 → 3 of 6 |
| Earlier pairs and triples | 6 → 6 of 12 | 1 → 6 of 12 |
| Familiar functions | 19 → 19 of 20 | 20 → 19 of 20 |

Both stayed at 5/20 coding paraphrases and 3/20 combined tasks. The retention gate misses explicit range regression and unfamiliar practical wording. Keep Phase 30 as default. Next introduce disjoint range validation, practical behavioral checks and more paraphrases with held-back templates before reconsidering promotion.

Verification passed with pnpm lint, pnpm typecheck, pnpm build, pnpm exec tsc -p tsconfig.test.json and node --test .test-dist/mixed-code.test.js. A clean archive passed go test ./... in bridge, 15 Go integration tests and node --experimental-strip-types scripts/ci.ts with 270 tests each on Node 22.16 and 26.1. Release still awaits independent review. Six unrelated working-tree changes excluded.
