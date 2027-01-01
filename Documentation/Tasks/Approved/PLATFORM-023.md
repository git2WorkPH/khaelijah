# PLATFORM-023 Code tokens and context length

Measure whether code-aware tokenization or more context improves complete TypeScript functions. Start each run from Phase 22 step 960. Keep the 320 training examples, 20 validation examples, seed, answer masks, optimizer reset and learning rate of 0.0005 fixed. Select the lowest validation loss across step zero and three passes of 320 updates. Each run has a two-hour ceiling and a 1 GiB training memory guard.

The experimental lexicon preserves existing word IDs and assigns unused slots to TypeScript keywords, common Math names and operators. Unknown identifiers fall back to individual printable ASCII characters. Strings, comments and Unicode are outside this tokenizer experiment. Rotary positions allow a larger window without changing the shared weights. All four models used 515 vocabulary slots.

## Reproduce locally

Use Node 26.1 with Apple Accelerate. Repeat for each mode and width below. Replace the final argument with the directory printed by training.

```sh
pnpm research:context-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG code 192
pnpm research:context-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG code 192 data/context-oDGCYg
```

| Mode | Window | Local run | Best step | Validation loss | Seconds | Peak MiB |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| legacy | 96 | context-B7XQva | 320 | 0.00551 | 42.1 | 336 |
| legacy | 192 | context-5hhuAV | 320 | 0.00787 | 47.6 | 363 |
| code | 96 | context-YCXsb2 | 960 | 0.02860 | 30.9 | 341 |
| code | 192 | context-oDGCYg | 960 | 0.02860 | 31.4 | 322 |

Compare loss within each tokenizer only. Timings are observations from local runs with some overlap. The Phase 22 sample function shrank from 33 tokens to 16. The longest training sequence shrank from 120 to 80, making both code training windows equivalent. The old 96-token setup drops the beginning of longer prompts to preserve all answer targets.

## Evaluation

Repeat the Phase 22 single-return benchmark with 256 generated tokens, strict compilation and restricted interpretation. A separate diagnostic appends 96 spaces to each prompt. This deliberately erases the task at the start of generation in the short window. The larger window sees the full prompt initially and may lose parts as generation proceeds. This artificial stress test measures sensitivity to padding, not realistic long-program comprehension. The 12 reused tasks and a single seed limit generalization claims.

## Walk through one example

1. [Build the examples](../../../src/training/codebench.ts) with constants 1 through 32 for training and 34 and 39 for validation. No web fetch is involved.
2. [Construct the supervised sequence](../../../src/training/functions.ts). For example, the prompt is `TS function f(x:number), one return only. Add 7 to x?` and the answer is ` function f(x:number){return x + 7;}` followed by an end token.
3. During training, the model sees the correct preceding tokens and predicts the next token. A mask excludes prompt targets. Cross-entropy penalizes low probability assigned to the correct answer tokens. Backpropagation and AdamW update the weights once per example.
4. [Validate after each pass](../../../src/app/context-train.ts) without updating weights. Keep the checkpoint with the lowest validation loss. For example, legacy 192 reached 0.00787 after one pass, then worsened to 0.01997 and 0.02856. The last checkpoint would be a worse choice by this measure.
5. [Generate from the prompt alone](../../../src/app/context-bench.ts). The model now sees its own previous predictions. A small token error can change the entire remaining answer.
6. [Check an unfamiliar task](../../../src/evaluation/code-tasks.ts) such as clamping x to [2, 9]. A correct example is `function f(x:number){return Math.min(9,Math.max(2,x));}`. For inputs -4, 5 and 12 the expected values are 2, 5 and 9. The function must satisfy the contract and all 30 checks. The grader interprets a small set of permitted expressions without executing model code.

Read the JSON output in task order. The first record covers ordinary prompts and the second covers padding. A compiled answer can still be wrong. Hits count individual successful cases out of 360, while passed counts complete tasks out of 12. The grader tests include a reference implementation for every task.

## Results on ordinary prompts

| Tokenizer | Window | Prompt tokens including start | Compiled | Hits | Passed |
| --- | ---: | ---: | ---: | ---: | ---: |
| legacy | 96 | 61–93 | 0 | 0/360 | 0/12 |
| legacy | 192 | 61–93 | 2 | 8/360 | 0/12 |
| code | 96 | 44–71 | 1 | 0/360 | 0/12 |
| code | 192 | 44–71 | 1 | 0/360 | 0/12 |

Legacy 192 got eight clamp cases right and returned the wrong type for distance. Both code runs returned the wrong type for wrap. Legacy 96 truncated step. Remaining ordinary answers failed compilation. Compression improved, but this experiment provides no evidence of better complete-function correctness. No checkpoint promoted.

Verified implementation 17af3b1 from a clean archive with 218 tests on each of Node 26.1 and 22.16, Go tests and 15 bridge checks. A deliberate code 192 checkpoint load into code 96 was rejected. Release remains blocked.

On padded prompts no answer compiled. Both 96-token trials truncated all 12 responses. At 192 tokens, legacy truncated nine and code truncated eleven. The other four responses failed compilation. Future experiments should use real longer examples with dependencies spanning the window.
