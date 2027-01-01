# PLATFORM-024 TypeScript generalization

Can the Phase 23 code-aware model learn a broader set of TypeScript functions and use them with new wording or combinations? Compare the same 192-token model before and after supervised continuation. This local experiment does not promote a checkpoint.

## Reproduction

Use Apple Silicon, Node 26.1 and the retained Phase 16, 18, 21, 22 and 23 roots in that order. Replace the last directory in the third command with the one printed by training.

```sh
pnpm research:diverse-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg parent
pnpm research:diverse-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg
pnpm research:diverse-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo
```

## Data and training

[Original examples](../../../src/training/diverse-data.ts) cover 20 families including arithmetic, comparisons, a conditional, string slicing, array map and filter, object updates and one loop. Four request prefixes share each solution. Constants 1–64 yield 5,120 prompts and 1,280 distinct answers. Validation uses 65–68 with one prompt per family and constant. These are short synthetic tasks. No external code or website data was used.

The [training setup](../../../src/training/diverse.ts) loads the best code 192 checkpoint, resets AdamW at 0.0004 and shuffles once with seed 24. It supervises only answer tokens and the stop token. No examples are cropped. Compare step zero and two full passes by mean validation token loss. Each run reserves a minute within two hours for overhead and checks a 1 GiB RSS guard between updates. Keep best and latest locally.

## Reading the benchmark

[The frozen evaluation](../../../src/evaluation/diverse-tasks.ts) uses greedy generation up to 96 new tokens per request. Its digest is 6f15b3cc9e6523abec93419d2312471489e03959261edb505ca29ea651bcfc70. The shorter generation cap and different tasks prevent a direct score comparison with Phase 23.

- The first two groups use the same 20 unseen solutions with constant 71. For example, compare “add 71 to x” with “increase x by 71”. A match requires strict compilation and identical TypeScript printer output after removing comments. Different valid implementations may miss this metric.
- The last group tests ten combinations at two constants each. For example, adding three then doubling should return 2 for input -2 and 16 for input 5. The [restricted grader](../../../src/evaluation/function-grade.ts) requires a complete single-return numeric-input function and checks 30 cases against independent expected values. Only supported expressions are interpreted. Generated code is never executed.
- The 60 prompts correspond to 40 distinct references. Tests check separation from this continuation, compile every distinct training and validation function and verify all 600 behavioral reference cases. Earlier checkpoints have seen related arithmetic. This small single-seed benchmark cannot establish general software engineering ability.

## Measured results

Training completed 10,240 updates in 366.5 seconds at 364 MiB peak RSS. Validation loss went from 4.76435 to 0.11590 at step 5,120 and 0.20418 at step 10,240. The benchmark therefore loaded step 5,120.

| Group | Compiled before | Compiled after | Primary result before | Primary result after |
| --- | ---: | ---: | ---: | ---: |
| Familiar wording | 0/20 | 19/20 | 0 matches | 0 matches |
| New wording | 1/20 | 12/20 | 0 matches | 0 matches |
| Combined operations | 0/20 | 13/20 | 0/600 cases | 10/600 cases |

Neither checkpoint passed a complete combined task. In a separate post-hoc diagnostic, none of the 40 trained paired outputs contained the standalone number 71. Replacing every standalone decimal integer with 71 before syntax comparison recovered 16 familiar matches and one paraphrase match. This diagnostic changes answers and gets no benchmark credit. It suggests testing literal copying across a larger range of numbers and training with varied phrasing before scaling. It does not establish that all failures share one cause.

Implementation 2ac175d passed lint, type checking, 223 tests on each of Node 26.1 and 22.16, Go tests and 15 bridge checks. Release remains blocked. Checkpoints are local only.
