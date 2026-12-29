# Apple Silicon trial

VERIFIED. See [measurements and limitations](../Acceptance/APPLE-001.md). Training stopped at the validation plateau. Language quality failed. Local comparison completed and the temporary runtime was stopped.

Approved on task/apple-language-benchmark from master c7a35a2. Implement native acceleration and compare full-step throughput, memory and gradients. Add three separately pinned US public-domain works to the prose experiment, hold out whole chapters and test a million-parameter candidate. Compare raw greedy output against a local open-weight model with identical prompts and scoring. Two hours maximum per training session, 1 GiB RSS training limit, retain best checkpoint, stop on sustained validation plateau. No model promotion.
