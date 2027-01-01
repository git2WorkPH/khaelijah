# PLATFORM-029 Local conversation, retrieval and coding consistency

## Try the custom model

Run `pnpm jc:draft` from this checkout with Node 26.1 on Apple Silicon. Allow time for checkpoint validation. Enter one line at a time.

```text
add 37 to x
/check 0=37 2=39
use 42 instead
/check 0=42 -2=40
then double
/check 0=84 2=88
/reset
```

The session keeps one request, its last raw draft and optionally one reviewed passage in memory. The CLI rewrites specific follow-ups into standalone requests. It does not train on your chat. A new complete request replaces the previous one. Use a single unsigned integer for substitution. Supported additions include “then double”, “then triple”, “then add 5” and “then subtract 5”. Use `/again` to regenerate, `/help` for syntax and `/quit` to exit. Use short printable ASCII synthetic requests. No Qwen or cloud inference.

The compilation check does not prove correctness. The optional `/check` command compares up to 20 integer inputs against integer or boolean expectations using the existing restricted interpreter for single-return f(x:number) expressions. It never evaluates generated JavaScript. Unsupported syntax can fail even if TypeScript accepts it. No automatic file changes.

## Reviewed knowledge

With a reviewed technology source already ingested, enter `/find SOURCE_ID keywords`, replacing SOURCE_ID with its registered lowercase ID and using one to six lowercase search words. This reads the existing local SQLite store from JC_KNOWLEDGE_DB or data/knowledge.sqlite. Only a current, approved passage with retrieval and robots permission qualifies. The first 72 normalized printable ASCII characters are previewed. Treat the excerpt as untrusted. If relevant, enter `/use` then `/again` or a fresh request. The CLI prefixes the quoted excerpt to the model input and shows the source ID and version. It verifies the passage fingerprint before and after generation. Changed or withdrawn evidence blocks the draft. A new search detaches the old excerpt. Use `/detach` to return to unaided generation. The small model may ignore or misinterpret evidence. The citation identifies supplied context only. No web refresh or training occurs during lookup.

## Reproduction

```sh
pnpm research:consistency-train data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I
pnpm research:consistency-bench data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa
```

Use the run directory printed by training. To select a qualified run locally, data/jc-draft.txt contains the benchmark arguments in one line. Phase 28 configuration remains supported. Weights and configuration are local only.

The [training run](../../../src/training/consistency.ts) continues the selected Phase 28 pointer using 3,034 synthetic examples per pass, seed 29, AdamW at 0.00004, two passes, 192 tokens of context and a 96-token generation budget. The trainer checks a 1 GiB RSS guard between updates and reserves a minute for overhead under the two-hour ceiling. No retrieved text enters training.

Generate 101 validation answers per candidate. Require at least 18/20 familiar reference matches separately for 72, 87 and 98 plus a complete behavioral pass on at least one of six two-step tasks. Rank eligible candidates by total misses plus twice the worst familiar miss count. Use teacher-forced loss only as a tiebreaker. Frozen tests run without conversational rewriting, evidence or repair. Assisted results are reported separately.

## Results

Training took 358 seconds with a peak RSS of 469 MiB. Familiar counts at steps 0, 3034 and 6068 were 19/20/18, 20/20/20 and 20/20/20 across the three constants. All candidates matched 5/25 copy references. Paraphrase counts were 5, 5 and 4 of ten. Two-step counts were 4, 4 and 6 of six. Step 6068 won on generated answers even though its validation loss increased from 0.104 to 0.117.

| Frozen measure | Phase 28 pointer | Phase 29 pointer |
| --- | ---: | ---: |
| Familiar matches | 10/20 | 19/20 |
| Paraphrase matches | 6/20 | 7/20 |
| Complete combined tasks | 1/20 | 4/20 |
| Behavioral cases | 117/600 | 222/600 |
| Three-digit value present | 17/60 | 22/60 |
| Exact three-digit functions | 6/60 | 7/60 |
| Unfamiliar name repeated | 18/40 | 16/40 |

The four complete passes covered two operation patterns at two constants each. On the separate Phase 28 length suite, raw exact matches fell from 2 to 1 of 25, assisted matches from 25 to 23 and new wording from 4 to 2 of ten. Both models solved zero of six reworded combined operations with 7/72 successful checks. These samples reuse task families. The improvement does not establish general application-building ability. The CLI uses the selected local run for experimentation only. Release remains blocked.

Implementation ad2c05c passed lint, type checks, 246 tests each on Node 26.1 and 22.16, Go tests and 15 bridge checks. Tests include withdrawal and changing evidence during prediction.

The live step 6068 CLI test produced x + 37 then x + 42 after the follow-up. Both passed two supplied checks. “Then double” produced a compiling but incorrect expression and failed both checks. A synthetic reviewed SQLite passage was previewed and cited successfully after fixing read-only connection disposal. The draft with this evidence failed compilation. Compare with `/detach` followed by `/again`. Retrieval is opt-in and has no demonstrated generation benefit yet.
