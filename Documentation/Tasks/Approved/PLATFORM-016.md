# PLATFORM-016 Compositional generalization

IN_PROGRESS from master 7d5b257 on task/platform-016-composition. Train both queries for each fact order. Compare byte prompts with training-word plus byte fallback on seeds 11, 23 and 37. Freeze unordered combination splits and independently test new question wording, then combine both changes. Eight passes per run, two-hour ceiling. No promotion.

## Local reproduction

On Apple Silicon with Node 26.1.0 and the installed project dependencies, run `pnpm research:composition`. Evaluate all six final checkpoints with `pnpm research:composition-eval data/composition-CpfaiK`, replacing the directory for a new experiment. An optional index 0 through 5 selects one trial. Training produces runs.jsonl and local checkpoint directories. Evaluation verifies the checksum, training identity, update count and validation loss before scoring. The full command reports totals only with all six configurations present.

## Experimental controls

Twelve original event phrases give 66 unordered combinations. Ring distances 1–4 provide 48 training combinations, distance 6 provides six validation combinations, and distance 5 provides 12 unseen combinations. Each combination generates four questions covering both event orders and both query targets. The 192 training prompts form 96 balanced reversal pairs. Each pass reshuffles those pairs identically across trials. No held-out combinations, reversed duplicates or novel questions enter training.

Each trial starts from scratch at width 48, two RoPE blocks, four heads, 96 context, 192 feed-forward units and a shared 515-way output layer. Phase 12 contrastive loss and AdamW at 0.001 run for 768 updates. Seeds vary initialization only. Byte prompts use printable ASCII. Hybrid prompts use whole words fitted only on training prompts with byte fallback. Both reserve the same yes and no labels. Process RSS is checked against 1 GiB between updates with a minute reserved for shutdown. Validation runs after each pass. Scores use the fixed endpoint without checkpoint selection.

## Interpreting the four tests

Recall covers 12 familiar combinations. Recombination changes only the event pairing, using familiar events. Wording changes only the question from “Was X first?” to “Did X happen first?” on the recall set. Joint changes both factors. Each test has 48 prompts per seed. A complete combination requires all four answers correct. Reversal pairs require correct answers after reversing the facts, while switched pairs require correct answers about both events with facts unchanged. Malformed responses count as wrong. All trials use the same questions, so pooled totals are repeated observations. This tests one relation and a single paraphrase. Phase 15 used different splits and budgets and is not a matched baseline.
