# PLATFORM-021 Local TypeScript comparison

IN_PROGRESS on task/platform-021-codebench from master 9ebea2f. Freeze 12 original expression tasks, identical user prompts and hidden edge cases. Compare an unchanged Phase 18 checkpoint, a TypeScript continuation and pinned offline Qwen. One attempt each. Evaluate only a bounded TypeScript expression subset with no generated code execution. Local two-hour ceiling, no promotion.

## Reproduction

Use Apple Silicon Node 26.1.0 and pnpm with the retained Phase 16 and Phase 18 directories. Substitute the new run ID after training.

```sh
pnpm research:code-train data/composition-CpfaiK data/replay-l9OX8w
pnpm research:codebench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB
pnpm research:codebench reference
```

The last command expects the pinned Qwen 2.5 7B model on the cloud-disabled loopback Ollama server at port 11593. No downloads are performed. A failed request is an incomplete benchmark and produces no score. The evaluator sends fixed prompts only, never checks or workspace contents. Both models get identical user prompts with greedy decoding and a 64-token limit. Tokenizers, model sizes and runtimes differ. A truncated answer fails. No repair or human intervention.

## Scope and scoring

Twelve project-authored tasks cover arithmetic, predicates, boundary fixes, negative remainders and refactoring. Exact prompts are excluded from the custom training and validation sets. Exposure in third-party pretraining is unknown. The small decoder has a 96-token context, so this first screen asks for single TypeScript expressions. It cannot establish repository editing or application development ability.

The grader uses the TypeScript parser and an allowlisted interpreter over numeric and boolean expressions. It rejects statements, arbitrary calls, assignments and unsupported syntax. It does not run generated JavaScript. Each task requires the requested output type and all 30 fixed integer cases, with numeric tolerance below 1e-9. Refactoring tasks also check syntax constraints. These checks are hidden from the prompts but visible in the repository. Valid alternatives outside the subset can fail. Handwritten positive controls passed all 360 checks. Negative controls include off-by-one errors, unsupported operations and wrong types.

## Custom model outcome

Continue the seed 11 Phase 18 mixed selection with fresh AdamW moments and 320 synthetic expression examples. Select by loss on 20 examples using different constants from the same templates. Six passes completed in 66.24 seconds with peak trainer RSS below 311 MiB. Initial validation loss 11.3393 fell to 0.5280 at step 640 and rose to 0.9590 at step 1,920. The initial and selected models both passed 0/12. The initial model produced no supported expressions. The selected model produced ten unsupported responses, one wrong type and one numeric expression that failed all distance cases. No promotion.

## Pending local comparison

The pinned Qwen manifest was present, but the 4,683,073,952-byte model layer was absent. The server rejected both generation and chat. No reference score is available. The temporary server was stopped. Restore the approved model before rerunning reference. Keep this task on its branch until the live comparison is verified.
