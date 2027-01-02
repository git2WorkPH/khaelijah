# PLATFORM-036 • Capability checks for practical TypeScript

COMPLETED from master cc6519d on task/platform-036-capability-gates. Continue Phase 35 seeds 33 and 34 with two hours maximum per run. Restore explicit ranges, diversify practical instructions and triples, compare both passes with the starting model. Require no validation group regression. Keep independent wording and earlier test cases out of selection.

## Design and local reproduction

Use matching Phase 35 best checkpoints for shuffle seeds 33 and 34. The new training and benchmark commands use the existing pinned compiler panel, no new external sources. Two passes each replay the Phase 35 corpus (4,570 rows), add three paraphrases for each of 240 practical requests, and add 900 exposures covering explicit ranges, plain ranges and triples. AdamW starts at 0.000010. The time guard reserves a minute from the two-hour training budget. Independent evaluation runs separately.

```sh
pnpm research:capability-train 33 data/mixedcode-xqAvSS data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz
pnpm research:capability-train 34 data/mixedcode-CHwt9h data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz
pnpm research:capability-bench 33 data/mixedcode-xqAvSS data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz data/capability-apToGj
pnpm research:capability-bench 34 data/mixedcode-CHwt9h data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz data/capability-830HFm
```

Use Node 26.1 on Apple Silicon. Substitute new trial directories when repeating. In the benchmark, each candidate must equal or exceed its starting count in each of 14 validation groups. These cover five earlier retention groups, compiler, pairs, triples, explicit and plain ranges, additional triples and three practical types. Maximize the sum of normalized gains, keeping the earlier candidate on ties. Save and reload the selected weights and confirm validation metrics before scoring independent prompts. Pass zero is the Phase 35 parent. A group count can conceal changes to individual cases.

Practical grading compiles each response, requires a single return function with the requested parameter, and interprets a restricted set of TypeScript expressions on finite inputs without executing generated source. Compare against the reference expression on trim boundaries, long and short strings, empty arrays, repeats and values around thresholds. Unsupported implementations fail. Keep syntax and behavioral results separate. The familiar Phase 35 requests are reused for regression checks. New predicate tests use separate prompts and operands from the new training drills.

## Verification

Implementation 69b8852 initially omitted the two pass writes. The benchmark rejected those incomplete runs. Fix d39ebe6 saves, reloads and verifies each step and checks both paths before evaluating. Fresh runs each completed 12,380 updates in 589 and 592 seconds, peaking at 567 and 548 MiB RSS respectively. The original runs provide no results.

Passed pnpm build, pnpm lint, pnpm typecheck, pnpm exec tsc -p tsconfig.test.json and node --test .test-dist/capability.test.js. Clean archive verification after the fix passed go test ./... in bridge, 15 integration checks and node --experimental-strip-types scripts/ci.ts with 273 tests on each of Node 22.16 and 26.1. Independent release sign-off remains pending. Six unrelated local changes excluded.

## Results

Both second passes retained 76/76, passed 20 and 19 of 24 compiler prompts and passed all six cases in each membership and range validation group. Practical validation went from 0/4 strings, 2/4 arrays and 2/4 objects to 0/4, 1/4 and 2/4 on both passes and seeds. The array floor rejected both candidates for each seed. Reloaded selections matched the starting weights (pass zero). The following comparisons are diagnostic only.

| Independent checks | Seed 33 parent → final | Seed 34 parent → final |
| --- | --- | --- |
| New explicit ranges | 10 → 10 of 10 | 9 → 10 of 10 |
| New plain ranges | 5 → 10 of 10 | 5 → 8 of 10 |
| New triples | 7 → 9 of 10 | 3 → 7 of 10 |
| Earlier pairs | 9 → 8 of 10 | 9 → 8 of 10 |
| Earlier triples | 3 → 2 of 10 | 3 → 3 of 10 |
| Practical behavior and syntax | 0 → 3 of 18 | 0 → 3 of 18 |
| Compiler wording | 17 → 16 of 24 | 17 → 15 of 24 |
| Held compiler functions | 1 → 2 of 4 | 2 → 2 of 4 |
| Familiar coding | 19 → 20 of 20 | 19 → 20 of 20 |
| Coding paraphrases | 5 → 4 of 20 | 5 → 5 of 20 |

Only object tasks succeeded in practical evaluation. Earlier Phase 34 explicit ranges stayed at zero of six, while its triples improved from two to four of six for both seeds. The new gains depend on wording and numeric distribution. No checkpoint promotion. Phase 30 remains the coworker default.

A spot check of seed 33 on the first six validation prompts showed malformed method names (sle, filue), repeated operators and broken expressions, including a repeated slice expression. The object cap prompt produced a comparison. Next evaluate syntax-constrained generation against raw output and introduce separate short method exercises. Use fresh test wording before deciding whether to promote.
