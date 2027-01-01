# PLATFORM-027 Independent generation and semantic transfer

Compare continuations of the two selected Phase 26 checkpoints. Choose weights using answers generated from prompts alone and report results on the unchanged 120-prompt benchmark only after selection.

## Reproduce locally

Use Node 26.1 with Apple Accelerate and retained local checkpoints. Substitute the new run directories printed by training in the last two commands.

```sh
pnpm research:transfer-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 control data/pointer-rW8FE5
pnpm research:transfer-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c
pnpm research:transfer-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 control data/pointer-rW8FE5 data/transfer-qwwN4Z
pnpm research:transfer-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c data/transfer-V2p4Pz
```

## Experiment

The [training examples](../../../src/training/transfer-data.ts) contain 1,920 unique prompts. Each of 80 constants occurs in 20 existing families and four two-step families. Alternate familiar instructions and two paraphrases, with two formulations for each compound operation. All use x as the argument. Unfamiliar identifiers remain an evaluation challenge. Reset AdamW at 0.00015 and shuffle once with seed 27. Both models use identical examples, two passes, the Phase 25 alignment objective, a 192-token context and a 96-token generation limit. The models inherit different Phase 26 weights. This comparison does not isolate architecture effects.

The [selector](../../../src/training/transfer.ts) compares the original checkpoint with each completed pass. Each candidate generates 58 answers without reference prefixes. The checker requires compilation and matching normalized syntax. Equivalent implementations can miss this measure. Reject candidates below their own parent's familiar count. Rank eligible checkpoints by total exact matches, then lower teacher-forced validation loss, keeping the earlier checkpoint on a full tie. This retains the familiar count, not necessarily the same individual successes. Recompute the parent floor and selected score before running the frozen benchmark. No answer correction is enabled.

Validation includes 20 familiar requests, 20 held-out paraphrases, ten three-digit tasks and eight two-step tasks in that order. The 58 prompts and solutions are disjoint from the Phase 24–27 training sets. The tests check prompt isolation from the frozen suite and compile all new references. A separate diagnostic counts standalone integer occurrences and single-digit deletions or duplications. It does not establish that a number was used correctly.

## Recovery experiment

Both initial continuations missed their familiar floors. Retry from the same parents with AdamW at 0.00005. Use 960 original two-digit rows and 1,100 plain examples covering constants 10–64 per pass, including repeated examples. This changes both the distribution and learning rate. It was chosen using validation results before accessing the frozen test scores. Compare each model's eligible candidates across runs by the same ranking rule, keeping the parent on a tie.

```sh
pnpm research:transfer-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 control data/pointer-rW8FE5 replay
pnpm research:transfer-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay
pnpm research:transfer-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 control data/pointer-rW8FE5 replay data/transfer-xavciA
pnpm research:transfer-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj
```

| Validation candidate | Familiar /20 | Paraphrase /20 | Digits /10 | Two steps /8 | Eligible |
| --- | ---: | ---: | ---: | ---: | --- |
| Control parent | 19 | 2 | 0 | 0 | Yes |
| Control pass 1 | 4 | 4 | 6 | 0 | No |
| Control pass 2 | 14 | 1 | 1 | 0 | No |
| Pointer parent | 16 | 2 | 0 | 0 | Yes |
| Pointer pass 1 | 9 | 4 | 3 | 0 | No |
| Pointer pass 2 | 8 | 3 | 7 | 3 | No |
| Control replay pass 1 | 20 | 2 | 0 | 0 | Yes, selected |
| Control replay pass 2 | 19 | 2 | 0 | 0 | Yes |
| Pointer replay pass 1 | 20 | 3 | 0 | 0 | Yes |
| Pointer replay pass 2 | 20 | 4 | 0 | 0 | Yes, selected |

The control selected step 2060 despite lower token loss at step 4120. The pointer selected step 4120. Both scores were reproduced on reload. Initial runs took 248 and 266 seconds and replay took 259 and 288 seconds respectively. All stayed within two hours per run, with peak RSS below 487 MiB per process.

## Frozen benchmark results

| Metric | Control phase 26 → 27 | Pointer phase 26 → 27 |
| --- | ---: | ---: |
| Familiar matches /20 | 19 → 20 | 2 → 20 |
| New wording matches /20 | 1 → 4 | 0 → 4 |
| Standalone 71 /40 | 38 → 33 | 8 → 37 |
| Combined functions compiled /20 | 15 → 15 | 18 → 7 |
| Behavioral checks /600 | 18 → 72 | 37 → 26 |
| Complete combined tasks /20 | 0 → 0 | 0 → 0 |
| Unfamiliar names repeated /40 | 1 → 0 | 7 → 8 |
| Three-digit number present /60 | 1 → 0 | 0 → 0 |

Neither model matched any of the 60 three-digit reference functions. The control produced an integer consistent with one deleted digit on 42 requests and the pointer on 39. Remaining cases contained other integers. This is a string comparison, not evidence of an internal deletion mechanism. The selected replay runs trained only two-digit variable constants. Next test a length-balanced curriculum with explicit three-digit and multi-operation retention criteria. No promotion. The small reused benchmark and one seed per model limit conclusions about general coding ability.

Implementation a86dbb5 passed lint, type checking, clean verification on Node 26.1 and 22.16 with 235 tests each, Go tests and 15 bridge checks. Release remains blocked.
