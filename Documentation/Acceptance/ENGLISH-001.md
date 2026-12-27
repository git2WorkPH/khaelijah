# English coherence experiment

**Finding.** The selected word-bounded model reproduced familiar English passages but did not demonstrate reliable novel English. No model was promoted.

## Reproduce locally

Use Node 26.1.0 with the existing pnpm dependencies. Run one training command at a time. The default is the corrected tokenizer. Supply the printed data/english-* directory in place of RUN.

```sh
pnpm english:train
pnpm english:evaluate RUN
pnpm english:evaluate RUN "The cat carried"
```

To reproduce the initial tokenization separately use `pnpm english:train english-v1`. Each invocation has its own two-hour ceiling, a 15-second reserve and a 1 GiB RSS check at update boundaries. Five validation checks without a cumulative 0.5% improvement stop the run. Smaller improvements still update the best weights. Each private run directory holds an inference-only best.json and a curve.jsonl. Do not load untrusted weights. No internet, external data, new packages or paid compute are required.

## Corpus and protocol

The [original corpus generator](../../src/training/english.ts) creates fictional passages from project-authored sentences and word lists for unrestricted reuse in this experiment. No third-party text was imported. A fixed shuffle separates 5,424 training passages (48,957 space-separated words) from 96 validation passages. Templates overlap across splits. Validation measures prediction of similar examples, not broad language ability. Training uses the default 44,355-parameter decoder, seed 11, batch size four, context 64 and 128 learned subword merges. No security data or existing training checkpoint was used.

[Six familiar and six outside prompts](../../src/evaluation/english.ts) were fixed before training. The first model failed all twelve. None of the six familiar prefix token sequences matched the start of the corresponding training sequences. The second tokenizer learns and applies merges within words. All matching prefixes now agree. The second trial reused the probes after this diagnosis. [Six additional combinations](../../src/evaluation/english-transfer.ts) were added during the second run before scoring. These are exploratory checks. There was no independent human adjudication.

| Tokenization | Updates | Selected step | Validation loss at start → best | Elapsed seconds |
| --- | ---: | ---: | ---: | ---: |
| Unrestricted merges | 8,500 | 7,500 | 6.036 → 0.585 | 276.4 |
| Within words | 10,500 | 8,000 | 6.065 → 0.384 | 6,896.2 |

Both runs stopped on validation plateau. The timers totaled about 1 h 59 min 33 s including long gaps between updates. This is elapsed time, not sustained CPU time. Peak reported RSS was about 435 MiB. Loss is per token and cannot be compared directly between tokenizers. Selection used validation loss, never probe scores. The evaluator reloads weights, checks corpus and tokenizer identity, verifies the loss, then greedily completes each prompt. Exact overlap compares the entire prompt plus continuation.

## Review of the second model

Bold text was supplied. The remaining text came from the model. All six familiar passages match training verbatim.

- **At dawn, the rabbit** rested near the gate.
- **The fox found a** black bag. It was lying on the grass.
- **After lunch, the baker** walked home from the park.
- **The gardener carried** a white bag home.
- **A little bird** landed on the brown bag.
- **When the storm ended, the dog** rested near the gate.

None of the six outside prompts produced a grammatical, meaningful completion.

- **The library was closed because** the barn.
- **If the glass falls,** squirrel rested near the gate.
- **At the railway station, a stranger** the ppe.
- **We agreed to meet after**. as as as asf It walked It It the grass.
- **The scientist looked through** Then d the by ph.
- **I could not sleep because** the bar in.

The six new combinations below had no exact training match. Only the cat example clearly formed grammatical sentences, with a weak connection between events. The others have missing objects, malformed phrases or implausible meanings.

- **At dawn, the fox saw** behind the barn.
- **The baker found a** black bag kite. A child found it.
- **The cat carried** a black bag. A child found it.
- **After lunch, the farmer saw** beside the path.
- **The teacher rested** a rabbit near the gate.
- **A little dog found** by walked home from the park.

Next compare against a more varied, rights-reviewed prose corpus with whole story families held out. Keep new prompts independent of tokenizer development.
