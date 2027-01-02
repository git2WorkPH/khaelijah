# PLATFORM-034 • Range learning and routing validation

COMPLETED on task/platform-034-range-routing from master 2eb68a2. Freeze fresh mixed tasks before training, compare the unchanged Phase 33 route with both individual checkpoints and a narrower policy. Train two shuffle seeds from Phase 30 with explicit operand alignment and replay, capped at two hours per run. Report standalone and routed retention separately. No automatic promotion.

## Protocol

The new range-trial command trains and evaluates on Apple Silicon. Training and evaluation modules, tests and package scripts are committed together. The evaluation suite was hashed before either run. Its 48 project-authored TypeScript prompts cover eight groups of six. They use the same single-number function signature as earlier phases. Each candidate is compiled and graded by the existing restricted interpreter, including endpoint neighbors. Passing these finite checks does not prove correctness on all numbers.

Compare the unchanged Phase 33 policy (parenthesized numeric lists or a single three-digit number) with a predeclared narrower policy (explicit lists and inclusive ranges, including plain wording). The benchmark routes cached raw predictions for each prompt. It does not use expected answers to choose a checkpoint. Compare the same-seed Phase 33 specialist and a new Phase 34 specialist against their shared Phase 30 parent. Tests confirm the narrow policy uses the parent for all earlier validation groups and independent coding prompts. No change to the default coworker.

Each pass has 2,530 replay rows, 144 compiler rows from the approved local panel and 720 synthetic rows (360 distinct prompts twice). Two passes with AdamW at 0.000015, seeds 33 and 34 for shuffling only. Explicitly supervise attention on numeric operands in conjunctions and disjunctions. No fresh test prompts occur in training. The new predicate operand combinations were also checked against the 360 synthetic rows.

## Reproduction

Use Node 26.1 with Apple Accelerate and the local roots below. Omit the final range directory to train. Append it to rerun evaluation without training.

```sh
pnpm research:range 33 data/balanced-oPvjfS data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz
pnpm research:range 34 data/balanced-blW4td data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz
```

## Results

Implementation 7ecd560. Local evaluation roots are data/range-v6p2Jj (33) and data/range-fd2g6E (34). Both runs finished 6,788 updates in about 373 seconds including initialization, with peak RSS of 576 and 538 MiB respectively. Reloaded checkpoints matched the expected experiment identity and step.

| Fresh tasks | Phase 30 | Phase 33 seed 33 / 34 | Phase 34 seed 33 / 34 |
| --- | --- | --- | --- |
| Explicit ranges | 0/6 | 0 / 0 | 4 / 4 |
| Plain ranges | 0/6 | 0 / 0 | 2 / 3 |
| Pairs | 0/6 | 0 / 0 | 4 / 1 |
| Triples | 0/6 | 0 / 0 | 2 / 0 |
| Queue caps | 0/6 | 0 / 0 | 0 / 0 |
| Offsets | 0/6 | 0 / 0 | 0 / 0 |
| Thresholds | 3/6 | 5 / 5 | 4 / 4 |
| Stock adjustments | 3/6 | 3 / 2 | 3 / 3 |
| Standalone total | 6/48 | 8 / 7 | 19 / 15 |
| Original routing | 6/48 | 8 / 8 | 17 / 12 |
| Narrow routing | 6/48 | 6 / 6 | 18 / 14 |

Each output array lists parent, standalone, original routing and narrow routing in that order. Narrow routing recovers plain ranges but sacrifices one threshold success per seed relative to standalone. Neither route consistently beats the standalone model across tasks.

Both Phase 34 seeds retained 76/76 validation cases versus 60 and 65 previously, but compiler validation dropped from 17/24 each to 2 and 3. Independent familiar coding improved from 3 and 1 to 19 and 20 of 20. Novel coding reached 5/20 per seed and combined operations 3/20, below the parent at 7 and 4. The narrow route keeps the parent for all those older coding prompts. Do not promote on this small suite. Next address unstable triples, practical task wording and compiler regression with separate validation before any new routing decision.

Verified pnpm build, pnpm lint, pnpm typecheck, pnpm exec tsc -p tsconfig.test.json and node --test .test-dist/range.test.js. Clean archive go test ./... and 15 bridge integration tests passed. Node --experimental-strip-types scripts/ci.ts passed 266 tests on each of 22.16 and 26.1. Release remains blocked pending independent review. Six unrelated working-tree edits are excluded.
