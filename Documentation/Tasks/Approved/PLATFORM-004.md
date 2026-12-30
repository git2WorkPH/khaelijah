# PLATFORM-004 Evidence-linked planning and relative copying

Approved on task/platform-004-planning from master. Resolve natural-language development requests against an explicit repository and optional reviewed source. Clarify ambiguity without editing files or running code. Test on synthetic fixtures. Freeze new probes before training. Limit each run to two hours and retain the existing memory guard.

## Implementation

The CLI combines the local TypeScript index, deterministic intent and target selection, and optional pinned reviewed evidence. Exact symbol matches take precedence. Ambiguous targets, missing files, conflicting test/refactor requests and stale pins require clarification. The planner does not execute a proposed action. File-level dependencies do not prove calls. Output and input remain subject to local privacy rules. No repository contents go to the pointer experiment.

## Local experiment

Reused the frozen varied parent, 864 training examples including distractors and prefixes, and existing validation and memory guards. The relative mode replaces absolute span offsets with local word boundaries. Cross mode uses normalized exponential weights based on question terms present in each fact, in place of binary overlap. This is a hand-designed lexical attention feature with trained pointer weights. The Transformer stays frozen.

Ran `pnpm research:pointer PARENT VARIED MODE` via the equivalent compiled Node entry point for relative and cross, then replayed both saved checkpoints. Relative reached validation loss 0.00669 in three epochs (35 seconds, peak 497 MiB). Cross reached 0.00934 in two epochs (36 seconds, peak 552 MiB). Both stopped at the validation threshold within the two-hour budget.

Both scored 36/36 original and 24/24 each on novel nouns, one-, three- and five-word shifts, both distractor orders and swapped facts. Phase 3 aligned scored 0/24 on five-word shifts. On swapped facts cross scored 24/24 vs 11/24 when retrained without the lexical attention feature. Binary overlap matched cross and removing decoder attention did not hurt either model. No evidence of better general Transformer reasoning. These probes share templates. No model promotion or production release. Next compare on unrelated wording and unanswerable requests.

COMMITTED 412bb58. Lint and typecheck passed. Isolated verification passed 145 tests on Node 22.16.0 and 26.1.0, Go tests and 14 integration checks. Next platform task is controlled patch review.
