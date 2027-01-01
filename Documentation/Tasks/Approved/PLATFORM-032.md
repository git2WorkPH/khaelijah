# PLATFORM-032 • Compiler transfer and reviewer comparison

COMPLETED on task/platform-032-compiler-transfer from master at 36678e3.

Expand the pinned compiler corpus, compare local Qwen reviewers on identical examples and malformed controls, and train with varied wording under a two-hour cap. Compare reloaded weights with Phase 30 and the Phase 31 report. Keep final wording and unseen functions out of selection. Require retention before changing defaults.

## Method

Implementation 51b3db1 extends compiler-material, compiler-run, quality, the training and benchmark commands, package scripts and compiler tests. The new panel command scores the same 32 cases with each reviewer separately. The fixed primary is Qwen 2.5 7B. Qwen 3.5 9B runs with thinking disabled for comparison only. Only the primary receipt can feed training. Receipt hashes check consistency, not authorship.

Use the existing local permit for the hash-pinned Apache-2.0 TypeScript 5.7.3 compiler. Adapt simple node.kind comparisons to integer inputs and compare each normalized predicate to the original export on 174 integers. Public availability alone grants no additional permissions. The underlying predicates come from real compiler code. The six instruction templates and eight deliberately wrong answers are project-generated.

Hold out isLineBreak and isLogicalOrCoalescingAssignmentOperator from Phase 31 plus isDotDotDotToken and isEqualsGreaterThanToken. Keep all four out of the review pool and gradients. Compare the original and two independent wording templates separately. Evaluate the final step for diagnosis only if selection picked an earlier step.

Start from Phase 30 step 5060. Each of three passes contains 24 functions × six phrasings × four repeats plus 1,265 replay examples. Use AdamW at 0.000025 with seed 31. Reject any drop on the three familiar validation groups, grounded evidence or resolved turns. Maximize successes on the validation wording, breaking ties by lower loss. Keep step zero eligible. The training budget is two hours per run.

## Reproduction

Run on Apple Silicon with Node 26.1. Verify manifest and layer hashes first. Run Ollama on 127.0.0.1 port 11593 with cloud disabled during review only. Use the printed primary panel and compiler run directories in place of the local examples below.

```sh
pnpm research:panel
pnpm research:panel second
pnpm research:compiler-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz
pnpm research:compiler-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz data/compiler-fV30Q6
```

Verification passed with pnpm lint, pnpm typecheck, pnpm build and pnpm ci:local. A clean archive passed node --experimental-strip-types scripts/ci.ts on 22.16 and 26.1 (258 tests each), go test ./... in bridge and 15 integration tests with the Go ranker. Independent release sign-off is still pending.

## Local reviewer comparison

Both pinned models accepted all 24 correct examples. Qwen 2.5 rejected 6/8 faults, missing trivia and compound assignment. Qwen 3.5 rejected 5/8, missing comment, trivia and token kind. Even agreement would have admitted the trivia error. The executable checks rejected all eight. Keep Qwen 2.5 as the primary for this pipeline. This single fixed prompt and small sample cannot establish broader model superiority.

## Training results

| Step | Familiar groups | Evidence and turns | Validation wording | Loss |
| --- | --- | --- | --- | --- |
| 0 | 20,20,20 | 8,8 | 0/24 | 2.4292 |
| 1841 | 19,19,19 | 8,8 | 14/24 | 0.2447 |
| 3682 | 19,19,19 | 8,8 | 17/24 | 0.1192 |
| 5523 | 19,19,20 | 8,8 | 19/24 | 0.0625 |

Training took 485 seconds and peaked at 674 MiB RSS. No trained step passed the strict retention gate. Step zero remained the saved best. Commit dfb6d82 adds an inference-only comparison of 25%, 50% and 75% final weights mixed with the starting weights. Select using the same validation gate and report final test results separately. The benchmark recreates the blend in memory. It does not save interpolated optimizer state or change the default.

All three blends retained 76/76 validation cases. They solved 0, 1 and 11 compiler validation prompts respectively. The 75% blend won before independent scoring.

| Independent evaluation | Phase 30 | Final step | 75% blend |
| --- | --- | --- | --- |
| Canonical training prompts | 0/24 | 22/24 | 12/24 |
| Classify wording | 0/24 | 13/24 | 5/24 |
| Determine wording | 0/24 | 19/24 | 7/24 |
| Held functions | 0/4 | 1/4 | 1/4 |
| Familiar coding | 20/20 | 18/20 | 19/20 |
| Coding paraphrases | 7/20 | 5/20 | 7/20 |
| Combined tasks | 4/20 | 3/20 | 4/20 |
| Individual checks | 183/600 | 118/600 | 195/600 |

All retained 16/16 grounded and 16/16 resolved turns, failed both real policy tasks and copied zero of 60 three-digit numbers. The held success came from the two newly held single-code checks. On the eight Phase 31 classify prompts the final step solved one and the blend solved zero. The larger totals mostly reflect simpler examples. Keep Phase 30 as default because independent familiar performance fell. Next compare balanced equality, range and multi-value groups with fresh validation and independent tests across seeds.
