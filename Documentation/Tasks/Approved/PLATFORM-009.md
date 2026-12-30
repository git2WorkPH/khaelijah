# PLATFORM-009 Scaled decoder training and local comparison

Approved on task/platform-009-scale from master. Freeze evaluation before training. Use original generated English only for new training, with the existing Apple parent and fixed vocabulary. No web ingestion, private material, paid compute or promotion. Compare greedy first answers on identical prompts against the pinned local reference. Report actual exposure, validation, time and memory. Stop after six validation checks without a 1% gain or at the two-hour ceiling.

## Reproduce

Use the same Node 26.1.0 arm64 setup, Accelerate and pinned parent files as [the Apple trial](../../Acceptance/APPLE-001.md). Replace PARENT with the local Apple run directory and RUN with the printed scale directory.

```sh
pnpm research:scale PARENT
pnpm research:compare PARENT
pnpm research:compare PARENT RUN
pnpm research:compare reference
```

The last command requires the offline loopback model setup in the README. It checks the existing Qwen2.5 7B digest, refuses redirects and never downloads a model. Only frozen synthetic questions and a one-word format instruction go to the reference. Stop the temporary server afterward.

## Dataset record and protocol

The new datasets are original deterministic English exercises authored for this project in src/training/scale.ts. They use combinations of common nouns, colors and spatial relations. Recreate locally without copying a third-party collection. No new external content, scraped sources, user material or reference model outputs enter training. The four pinned books are still required for parent identity and vocabulary. Their earlier edition and jurisdiction limitations remain. Do not treat this as clearance to redistribute source editions or weights.

- Attributes contains 5,472 questions about 48 objects and six colors, including choice and yes/no forms.
- Relations contains 27,072 questions about ordered object pairs and four positions. Some incorrect alternatives are distractors for textual matching rather than logical opposites.
- Each update trains all decoder parameters on the masked answer of one shuffled row. AdamW starts fresh at 0.0002. Validation uses 24 examples per dataset with four separate objects. Validation loss is mean cross-entropy over scored tokens. Best and latest checkpoints and curve.jsonl stay local.
- The frozen benchmark has six tasks of six prompts each. SHA-256 identity f119e9594d1e227a7f9cdad0cd79bcc36e8e4b4193b9b0a07addcf3c0c1eebde. Test nouns were excluded from fine-tuning, not necessarily pretraining. Rewording and negation are absent from the generated training templates.
- Both systems receive the same question text. JC uses direct greedy completion through its first sentence terminator. Qwen uses its chat template with an explicit one-word instruction. Maximum 32 generated tokens. Normalize case, surrounding whitespace and one terminal punctuation mark. Score exact one-word answers. Negative questions use literal logical negation and may be ambiguous conversationally. This is a small task comparison, not a general intelligence or speed benchmark.

## Results

The 192-wide custom Transformer was fine-tuned directly, without the pointer, semantic classifiers or retrieval. The local run stopped at 4,500 updates in 665.91 seconds with peak trainer RSS 486.47 MiB. Each step used a distinct example, so exposure was 4,500 of 32,544 available rows. The selected checkpoint reflects 4,250 rows. The last six checks did not beat the improvement anchor by 1%. The absolute best at step 4,250 replayed with loss 0.264888 versus 3.525832 before training. The final step's loss was 0.315108.

| Exact matches | Parent | Fine-tuned JC | Qwen2.5 7B |
| --- | ---: | ---: | ---: |
| Color | 0 | 1 | 6 |
| Two choices | 0 | 3 | 6 |
| Spatial | 0 | 4 | 6 |
| Verify position | 0 | 4 | 6 |
| Reworded | 0 | 1 | 6 |
| Negative question | 0 | 3 | 3 |
| Total | 0/36 | 16/36 | 33/36 |

The reference ran locally with cloud disabled. The parent, fine-tuned and reference commands completed in 145.12, 22.84 and 16.25 seconds respectively. These include different setup costs, generation lengths and concurrent work. No speed ranking is warranted. Qwen weights and training data were not modified. The gap on unfamiliar wording is large. Keep the custom checkpoint experimental. Before routing any work to it, freeze more diverse tasks and test alternate phrasing and distractors. Production release remains blocked.

COMMITTED 8e34de9. Lint and typecheck passed. Isolated checks passed 165 tests each on Node 22.16.0 and 26.1.0, Go tests and 15 integration checks.
