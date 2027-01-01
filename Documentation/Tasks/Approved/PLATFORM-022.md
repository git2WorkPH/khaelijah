# PLATFORM-022 Complete TypeScript functions

Compare the Phase 21 best checkpoint, its continuation and pinned offline Qwen 2.5 7B on identical requests for a complete function f(x:number) with one return. Reuse the 12 previously evaluated problems and 30 checks each. These are held out from this continuation but are not fresh independent tasks. One greedy attempt, 256 generated tokens instead of 64. Prompt and grading changed too, so this does not isolate the budget effect.

## Results

| Model | Truncated | Format rejected | Compile failed | Compiled | All checks passed |
| --- | ---: | ---: | ---: | ---: | ---: |
| JC parent | 0 | 0 | 11 | 1 | 0/12 |
| JC step 960 | 0 | 0 | 11 | 1 | 0/12 |
| Qwen | 5 | 4 | 1 | 2 | 2/12 |

The parent produced compilable text for step but missed the function contract. The continuation compiled distance and got 0/30. Qwen passed simplify and refactor with prose around a single fenced answer. Packs, fee, wrap, outside and step truncated. Discount failed compilation. Remaining responses failed format extraction. A rejected or truncated response earns zero credit without assessing its underlying algorithm.

The checker accepts raw code or one plain, ts or typescript fence. It uses strict TypeScript with ES5 declarations in memory, then checks the signature and interprets only supported pure return expressions. No generated code runs. Valid alternative implementations may be rejected. No promotion or release.

## Reproduction

Use retained local roots on Apple Silicon with Node 26.1.0 and the Phase 21 pinned offline server on loopback port 11593. Substitute the newly printed directory for the last benchmark argument.

```sh
pnpm research:function-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB
pnpm research:function-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG
pnpm research:function-bench reference
```

Frozen task and budget digest 5ba5b0d5eb46f89a7728d84fc0aa904a4643381e6918099750f41e9b436ea1dd. Qwen uses seed 11 and context 1024. JC uses a sliding 96-token context. Its printable ASCII tokenizer takes 33 tokens for `function f(x:number){return x+1;}`. Token counts are model-specific.

Phase 21 step 640 supplied weights. Reset AdamW at 0.0005. Train on 320 project examples rewritten as functions, mask prompts and retain all answer targets. Select by 20 same-template validation examples including a step-zero baseline. Six passes took 83.5 seconds within the two-hour ceiling, peak 343 MiB. Validation loss fell from 7.679 to 0.01334 at epoch three then rose to 0.02047. Template learning did not transfer. Next compare code-aware tokens and longer contexts on a fresh split, tracking syntax separately from behavior.

Verified implementation d14f7dc in a clean archive with 215 tests each on Node 26.1 and 22.16, Go tests and 15 bridge integration checks. Release remains blocked.
