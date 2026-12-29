# Apple Silicon and local language comparison

**Decision.** Training a 1,106,819-parameter model fits the laptop. The checkpoint did not qualify for use. No model was promoted and no case data was accessed.

## Reproduce

Use a trusted checkout with the existing dependencies, arm64 macOS and Node 26.1.0. Only the Apple profile and trainer opt into experimental Node FFI. They call the system Accelerate framework for double-precision matrix multiplication and its two derivatives. This is native BLAS acceleration. No Metal GPU or Neural Engine execution was measured. Existing commands retain the TypeScript kernel and Node 22 compatibility.

Follow the [fable import](AI-008-014.md) if needed. In the same ignored data/prose-v1 directory place the following unchanged UTF-8 files. These editions are listed as US public domain. Check local rights before reuse elsewhere. The [loader](../../src/training/books.ts) checks hashes before extracting body text. A revised edition needs review.

| Catalog | File |
| --- | --- |
| [Alice's Adventures in Wonderland](https://www.gutenberg.org/ebooks/11) | [pg11.txt](https://www.gutenberg.org/cache/epub/11/pg11.txt) |
| [The Time Machine](https://www.gutenberg.org/ebooks/35) | [pg35.txt](https://www.gutenberg.org/cache/epub/35/pg35.txt) |
| [A Study in Scarlet](https://www.gutenberg.org/ebooks/244) | [pg244.txt](https://www.gutenberg.org/cache/epub/244/pg244.txt) |

The last section of each novel goes to test and the previous section to validation. Other chapters join the training fables and original examples. The resulting 121,223 training words form 5,291 windows. These works expand genre coverage but remain historical English fiction. Chapters share characters and style. No claims of whole-book independence or modern conversational coverage.

```sh
pnpm apple:profile
pnpm apple:train
pnpm apple:compare RUN
```

Replace RUN with the printed data/apple-* directory. Resume with `pnpm apple:train RUN` to create a new directory from latest.bin and retain best.bin. Resume requires the original Node runtime and corpus. Checksums detect accidental changes only. The two-hour ceiling reserves 20 seconds for stopping. The trainer checks 1 GiB RSS at step boundaries. It checks 16 fixed validation windows every 250 updates, keeps the lowest loss and stops after six checks without a cumulative 1% improvement. Resume resets that counter. Do not interrupt atomic checkpoint publication or use untrusted files.

## Observations

Each short profile uses one warmup and five timed full updates. Two width-48 comparisons measured 17.42 vs 29.83 and 17.63 vs 28.85 steps/s for TypeScript vs Accelerate. Maximum absolute discrepancy across a rectangular product, both gradients and five losses was 2.67e-15 or less. Peak RSS in the profiler is cumulative across candidates. Width 192 ran at 6.13 and 6.45 steps/s. This is a local sample, not a sustained speed guarantee.

The large model has two blocks, four heads, 768 feed-forward units, context 96 and 515 token IDs. It stopped on plateau after 8,000 steps, about 1.51 passes. Its timer recorded 3,624 seconds including a large gap after step 7,750. Peak training RSS was 468.2 MiB. Validation loss fell from 6.728 to 2.314 at step 7,500. Full held-out loss was 2.391. The changed vocabulary and books prevent direct loss comparison with the earlier trial.

## Local comparison

The optional `pnpm apple:compare RUN local` uses an already installed, digest-pinned Qwen2.5 7B Q4_K_M model. The trial used Ollama 0.18.1 on 127.0.0.1 port 11593 with OLLAMA_NO_CLOUD=1. Start a dedicated loopback server with that configuration only if the model is already installed. Shut it down after use. No model pull or cloud API is part of the command. The local server uses additional memory separate from the training ceiling.

Both models received the same 14 fictional raw prompts, greedy decoding, a maximum of 32 model-specific tokens and first-sentence truncation. No chat template, retrieval or tools. The scorer uses exact normalized reading answers and an allowlist of story endings. Token lengths differ and Qwen's pretraining exposure is unknown. The overlap filter uses only the JC training texts. This compares behavior on fixed prompts, not training efficiency or a fair estimate of general intelligence.

| Model | Reading exact | Accepted endings |
| --- | ---: | ---: |
| JC | 0/8 | 0/6 |
| Qwen | 0/8 | 4/6 |

JC produced repetitive fragments. Qwen correctly identified the dog as the recipient of a pear and explained that no apples remained, but full sentences failed the exact scorer. Its thirsty-wolf ending about going to a stream also fell outside the answer list. Keep strict results unchanged. A future evaluation should add blinded meaning-based judgments before drawing conclusions about comprehension.

Verification included native parity checks, exact optimizer resume, truncated-state rejection, compiler checks and 130 passing clean CI tests on Node 26.1.0 and 22.16.0. Clean CI uses synthetic fixtures without native opt-in. Browser downloads, local model weights and run artifacts are not tracked.
