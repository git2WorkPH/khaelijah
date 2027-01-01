# PLATFORM-031 Reviewed compiler examples

## What enters training

Use the installed TypeScript 5.7.3 compiler, specifically lib/typescript.js, copyright Microsoft Corporation, distributed under Apache-2.0. The original notice and license remain in the installed package. The local experiment extracts a small allowlist of pure predicates, changes signatures to f(x:number), removes comments and normalizes parameter names. It keeps the original boolean expressions. Generated datasets, review records and weights stay local. No external repository crawl, new dependency or web export is involved.

[Source checks](../../../src/training/compiler-material.ts) require explicit local approval, package name, version, license identifier and SHA-256 digests of the compiler and license text. This is a project decision for a fixed artifact. A changed file or license requires fresh review. It does not establish permission for arbitrary repositories, embedded third-party material or redistribution. The loader trusts the existing installed TypeScript dependency, which is also the project compiler. Each normalized function must compile and agree with the corresponding installed export on 174 integer inputs including boundary values. The checker interprets restricted expressions without executing generated code.

## Quality review

[Local Qwen review](../../../src/training/quality.ts) uses pinned qwen2.5:7b via the cloud-disabled loopback runtime on port 11593. It receives only the fixed request and adapted code, with no filesystem paths, chats or model weights. It checks logical correspondence to the specified codes, not licensing. Only PASS candidates are eligible. Invalid responses or a different model fail closed. Training and benchmarking recheck source identity and review integrity. The receipt is a local checksum, not an authenticated signature. Protect the local data directory. A person able to rewrite receipts and recompute checksums could forge a decision.

Qwen accepted all eight correct examples and rejected one of two deliberately incorrect controls. It caught the substituted comment token but missed an exclusive lower bound that should be inclusive. Independent checks caught both. Controls cannot enter the training set even with PASS. These ten examples do not establish general reviewer accuracy.

The eight examples cover path separators, quotes, comments, binary logical operators, keywords, trivia, punctuation and assignment operators. Line breaks and logical or coalescing assignment operators were excluded from Qwen review, training and checkpoint selection. The held functions use the same small predicate domain. Previously unseen wording of a trained operation is a separate metric.

## Reproduction

Use Node 26.1 on Apple Silicon with pnpm and the retained local roots. Start the verified offline Qwen runtime for the first command only. Substitute the printed review and run directories into the later commands.

```sh
pnpm research:quality-review
pnpm research:compiler-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/quality-rsCIkS
pnpm research:compiler-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/quality-rsCIkS data/compiler-GY1bDD
```

Training continues Phase 30 step 5060. Each pass shuffles 320 reviewed rows (eight distinct functions repeated 40 times) with 1,265 prior synthetic replay examples in the same seed-31 order. AdamW starts at 0.00005. The selection gate requires 18/20 familiar syntax matches on each of three constants and 6/8 each on evidence and multi-turn prompts. Rank eligible checkpoints by total misses, including one validation wording per reviewed function. Break ties by validation loss. The held functions and final wording variants are never used to select weights.

## Results and handover

Local Qwen accepted all eight eligible examples. It rejected a wrong equality check but accepted an off-by-one error. Both negative controls failed deterministic checks and were excluded. Keep executable checks mandatory.

Two passes took 338 seconds and peaked at 519 MiB RSS. Validation counts follow the five retention checks above, then compiler wording.

| Step | Counts | Loss |
| --- | --- | --- |
| 0 | 20,20,20,8,8,0 | 3.0743 |
| 1585 | 19,18,20,8,8,3 | 0.2930 |
| 3170 | 18,18,20,8,8,3 | 0.2466 |

Step 1585 won the tie with the parent on loss. After reloading it, the comparison showed the following results.

| Behavioral check | Phase 30 | Phase 31 |
| --- | --- | --- |
| Training prompts, 174 inputs per function | 0/8 | 8/8 |
| Independent wording | 0/8 | 0/8 |
| Unseen compiler functions | 0/2 | 0/2 |
| Familiar functions | 20/20 | 18/20 |
| Paraphrases | 7/20 | 5/20 |
| Complete combined tasks | 4/20 | 3/20 |
| Individual checks | 183/600 | 141/600 |
| Three-digit copying | 0/60 | 0/60 |

Only two independent wordings compiled. Neither unseen function compiled. Both models passed 16/16 synthetic grounded cases with evidence, zero without it, 16/16 resolved turns and 0/2 real project policies.

Keep Phase 30 as default. Test more distinct implementations and descriptions per function before increasing repetitions. Reserve fresh wording and function families for evaluation.

Local CI passed on Node 26.1 and 22.16, including clean archive verification with 255 tests per version. Go and bridge integration checks passed. Review records and weights remain local.
