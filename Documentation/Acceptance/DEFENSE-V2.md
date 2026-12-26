# Defensive review v2 — generalization experiment

Both checkpoints used the default decoder, seed 11, context 64, batches of four and Node 26.1.0. The new run started from scratch. It kept 24 original examples and added 96 original synthetic prompts covering 16 short responses. It retained the same six validation examples about recovery and incident reporting. No live reports, website imports or sealed architecture benchmark were used to train or score these models.

The [16 prompts](../../src/evaluation/defense.ts) were fixed before training (SHA-256 c7b7994e5638130f5b643b03944aafae4922c96f0806fe2b138dfbdd496699ed). One paraphrase was previously used to probe v1. All were absent from training. The four new-topic answers occur in validation only. This is a small diagnostic set, not an independent benchmark. Fixed greedy generation used up to 64 new bytes and exact matching after trimming. Inspection found no meaningful alternate answers.

| Measure | Original | Expanded |
| --- | ---: | ---: |
| Training examples | 24 | 120 |
| Updates | 600 | 1,200 |
| Passes through training | 100 | 40 |
| Validation negative log likelihood per token | 5.256 | 3.687 |
| Familiar controls | 3/3 | 0/3 |
| Unseen paraphrases | 0/6 | 0/6 |
| Unseen scenarios | 0/6 | 0/6 |
| New topics | 0/4 | 0/4 |

For “What if the evidence is incomplete?” v2 generated “couvintione.” The familiar “Missing proof?” previously produced “Mark the claim unresolved.” V2 generated “Requrdanth the? iethe tit fe.” Better next-byte prediction did not produce useful answers. Dataset size, composition and exposure changed together. No single cause of the regression is established.

The v2 trainer completed in 156 seconds with about 267 MiB peak RSS. Use pnpm train:defense and pnpm train:defense:v2 to create checkpoints, then pnpm evaluate:defense with their paths in that order. Each output line is a JSON result for one model. Keep checkpoints local. Do not promote either model. A future comparison should control exposure and use fresh independently written prompts.
