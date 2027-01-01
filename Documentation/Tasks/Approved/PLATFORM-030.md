# PLATFORM-030 Evidence, instruction edits and checked correction

## Local walkthrough

Run `pnpm jc:draft` with Node 26.1 and the retained Apple Silicon checkpoints. Allow time to verify the selected models. Use short printable ASCII requests.

```text
add 37 to x
use 42 instead
then double
/check 0=84 2=88
replace 42 with 23
/check 0=46 2=50
/undo
/reset
```

The session holds five earlier requests in memory. Replacement targets one unambiguous integer. Undo regenerates the prior request under the currently active evidence, without restoring older evidence or checks. These commands rewrite requests before prediction. They do not imply arbitrary conversation understanding.

For a registered, ingested technology source with current review, use `/find SOURCE_ID keywords` then inspect the preview before `/use`. For example, if a reviewed excerpt says “For batches add 42 to x.”, ask “apply the batch rule”. Use `/detach` to remove the evidence. Source version and fingerprint are checked around generation and correction. The CLI uses only a short quoted excerpt and cannot establish that its answer faithfully implements the source.

## Behavioral feedback

Checks accumulate for the current draft. Supply up to 20 distinct integer inputs with uniformly integer or boolean expectations. A conflicting expectation is rejected. Use `/again` to regenerate and clear checks. For wrong values or return types on supported single-return f(x:number) functions with at least two distinct cases, the model receives one retry per failed check command with the expected pairs and original prompt. If that fails, plain single-positive-constant requests may use the existing literal binder. The CLI names the method. Only a candidate passing every retained case replaces the draft. Unsupported code and syntax errors receive no repair. No generated program is executed or applied. Passing a few examples does not prove correctness.

## Training and evidence rights

The run used original synthetic examples. The SQLite [review schema](../../../src/knowledge/source-policy.ts) records separate retrieval and training decisions. A reviewer checks source terms and the applicable license, then records the rationale and permissions. The [snapshot exporter](../../../src/training/snapshot.ts) checks approval, both permissions, active status, withdrawals and content integrity, recording document and rights hashes. A retrieval-only review blocks export. The exporter cannot determine licensing rights. This trainer does not import those snapshots, chats or live web pages. Local Qwen could flag ambiguities in a future review stage. It did not review or generate this dataset.

## Reproduction

```sh
pnpm research:ground-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa
pnpm research:ground-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o
```

Use the printed run directory for benchmarking. The ignored data/jc-draft.txt stores the benchmark arguments in one line. Weights stay local. Phase 28 and 29 configurations remain supported.

Two passes of 2,530 rows each continued Phase 29 with AdamW reset at 0.00005, shuffle seed 30, a 192-token context and up to 96 generated tokens. The 355-second run peaked at 462 MiB under the two-hour and 1 GiB limits. Require at least 18/20 familiar matches at each of three constants and one complete two-step behavioral pass. Rank by total validation successes then token loss. Selected step 5060 with 60/60 familiar, 8/8 evidence, 8/8 resolved instructions, 0/16 feedback syntax matches and 5/6 combined functions. Training feedback supplies expected observations, not a previous generated program.

## Measurements

| Test | Phase 29 | Phase 30 |
| --- | ---: | ---: |
| Batch rule with quoted evidence | 0/16 | 16/16 |
| Same generic request without evidence | 0/16 | 0/16 |
| Resolved two-operation prompts | 8/16 | 16/16 |
| Real project policy tasks | 0/2 | 0/2 |
| Frozen familiar matches | 19/20 | 20/20 |
| Frozen paraphrase matches | 7/20 | 7/20 |
| Frozen complete combinations | 4/20 | 4/20 |
| Frozen individual checks | 222/600 | 183/600 |
| Standalone three-digit number present | 22/60 | 0/60 |

The new held set changes constants across four evidence patterns and four resolved instruction patterns. Each function must pass all eight inputs. The generic no-evidence control lacks enough information to solve the tasks. Results cover a narrow template family. The two practical tasks use integer boundaries from validateSubmission and requireDiskSpace. Both models failed compilation on both tasks. Seven parent retries yielded no accepted repairs. The new model had no failures on these 32 held tasks, so no retries were exercised there.

In the actual CLI, the instructions above produced (x + 42) * 2 and (x + 23) * 2, each passing two checks. Undo restored the earlier request. The synthetic reviewed SQLite batch excerpt produced x + 42 and passed two checks. Asking for addition of 971 initially generated x + 91. The literal fallback corrected it to x + 971 after two failed checks and passed a third independent check. This demonstrates software-assisted correction only. Learned repair remains unproven.

The selected checkpoint is configured only for the experimental local CLI. To reproduce that configuration, set data/jc-draft.txt to the benchmark arguments shown above. Remove the final grounded run argument to return to Phase 29. No production promotion. Next add explicit three-digit retention and evaluate diverse rights-reviewed project examples. Implementation 1b93db3 passed lint and type checking, 252 tests on each of Node 26.1 and 22.16, Go tests and 15 bridge checks.
