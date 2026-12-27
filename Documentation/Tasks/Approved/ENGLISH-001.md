# English coherence trial

Completed on task/english-coherence. [Results and reproduction](../Acceptance/ENGLISH-001.md). Two runs stayed within the combined timer budget. Local CI passed 123 tests on both supported runtimes. No promotion.

Approved on task/english-coherence from master daa5acf. Train a fresh decoder locally with a two-hour ceiling, 1 GiB RSS limit and best-validation checkpoint. Every 500 steps check held-out loss. Stop early after five checks without a 0.5% improvement to avoid wasting compute on a plateau. Preserve best weights even for smaller improvements. Use only original synthetic English. Freeze twelve prompts before fitting. Review every continuation for grammar, meaning in context and completion. Count verbatim training overlap separately. No deployment or data ingestion.
