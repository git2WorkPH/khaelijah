# PLATFORM-028 Variable-length copying and two-step functions

## Try JC-Model locally

From this checkout on Apple Silicon with Node 26.1, run `pnpm jc:draft`. Wait for the checkpoint check to finish. Enter one short synthetic request per line and type `/quit` to exit.

```text
add 37 to x
multiply x by 23
increase x by 17 then double
square the input then add 58
TS function f(qexi:number). add 971 to qexi.
```

The CLI defaults to a numeric parameter x. Use the full signature form for other names. Requests must be printable ASCII, up to 150 characters. The local 192-token decoder generates up to 96 tokens. The CLI prints raw answers and an in-memory TypeScript compilation check. It never executes, repairs or applies generated code. Check the operation, constants and boundary cases yourself. No Qwen or remote service is used. This is an experimental prompt loop, with no repository context or conversation history.

Model files and the local configuration stay outside Git. To configure a checkout with the same retained checkpoints, put the following single line in `data/jc-draft.txt`. Replace directory names with corresponding local runs as needed. A fresh clone alone has no trained weights.

```text
data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I
```

## Reproduction

```sh
pnpm research:length-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 control data/pointer-rW8FE5 replay data/transfer-xavciA
pnpm research:length-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj
pnpm research:length-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 control data/pointer-rW8FE5 replay data/transfer-xavciA data/length-mr18bR
pnpm research:length-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I
```

Use the new run directories for evaluation. Both models train for two passes with seed 28, learning rate 0.00008, a two-hour ceiling per run and a 1 GiB RSS guard. The [corpus](../../../src/training/length-data.ts) mixes 1,000 copying rows (40 per cell of the 5 by 5 digit and parameter length grid), 800 familiar examples, 400 paraphrases and 600 two-step examples. The 2,800 rows contain 2,546 distinct prompts. Both arms inherit different Phase 27 weights.

## Independent selection

Require at least 19 of 20 familiar syntax matches plus at least one two-step task passing all 12 cases. Among eligible checkpoints maximize total successes across familiar functions, 25 copying functions, ten paraphrases and six two-step functions. Lower validation loss breaks ties. Generation is greedy with no answer hints. The benchmark checks the selected score on reload. If no checkpoint qualifies it reports the latest for diagnosis only.

| Candidate | Familiar | Copy | Paraphrase | Two-step | Eligible |
| --- | ---: | ---: | ---: | ---: | --- |
| Control parent | 20 | 0 | 3 | 0 | No |
| Control pass 1 | 18 | 0 | 3 | 3 | No |
| Control pass 2 | 18 | 2 | 4 | 6 | No |
| Pointer parent | 20 | 1 | 3 | 0 | No |
| Pointer pass 1 | 20 | 5 | 5 | 4 | Selected |
| Pointer pass 2 | 19 | 4 | 4 | 5 | Yes |

Control elapsed 332 seconds and peaked at 467 MiB. Pointer elapsed 362 seconds and peaked at 454 MiB. Runs overlapped. The research CLI uses pointer step 2800. No application default changed.

## Held-out results

| Frozen metric | Control latest (rejected) | Pointer selected | Phase 27 pointer |
| --- | ---: | ---: | ---: |
| Familiar syntax matches /20 | 15 | 10 | 20 |
| Paraphrase matches /20 | 3 | 6 | 4 |
| Complete combined tasks /20 | 3 | 1 | 0 |
| Behavioral cases /600 | 159 | 117 | 26 |
| Three-digit number present /60 | 9 | 17 | 0 |
| Unfamiliar parameter repeated /40 | 8 | 18 | 8 |
| Exact copying functions /60 | 1 | 6 | 0 |

On the separate new test set, the pointer improved from 0 to 2 exact copying functions out of 25 and from 1 to 4 paraphrase matches out of ten. Number presence by width was 5, 5, 1, 0, 0 out of five each. Parameter repetition by length was 3, 0, 0, 0, 0. The Phase 25 binding helper achieved 25/25 assisted matches. That helper is excluded from raw scores and the CLI. The six new two-step requests with unfamiliar wording yielded no complete passes and 7/72 cases versus 9/72 before. The control latest also solved none. These small tests reuse operation families with different values and wording. They do not demonstrate arbitrary coding ability.

The familiar validation floor failed to predict accuracy on the frozen value 71. Next expand independent retention checks across multiple constants and wording variants. Do not promote either model for automatic edits.

Verified f28ad9c with 240 tests each on Node 26.1 and 22.16, Go tests and 15 bridge checks. The local draft smoke test produced the expected expressions for the first four examples above. The last request produced inconsistent identifiers and the CLI reported compilation failure. Release remains blocked.
