# PLATFORM-005 Controlled patches and multi-fact study

Approved on task/platform-005-controlled-patches from master. Preview a scoped diff, require explicit approval, test in isolation, bound retries and demonstrate rollback. Keep unrelated edits intact. Train a separate two-hop pointer within two hours per run. Freeze unfamiliar questions and missing facts before evaluation.

## Implementation and limits

The repo:patch CLI offers two deterministic single-module fixes. Approval covers exact bytes, path, file identity, timestamps, mode, direction and assertions. Both forward and reverse changes require preview confirmation. No automatic retries. The candidate is tested before atomic replacement and checked afterward. A forced post-check failure on a disposable fixture restored the original bytes. The process runner accepts exact project-authored code only. It cannot safely execute untrusted repositories. Use a stable local directory without concurrent writers. Crash recovery, extended attributes and general patches remain open.

## Training and replay

The TypeScript two-hop study trains a span selector over frozen representations and explicit features. It joins the first and last words of two statements through a common object. Only a unique second value is marked. Its null candidate supports abstention. This shortcut ignores verb meaning and negation. The synthetic study is not evidence of general reasoning.

Used 128 training examples, 16 validation examples and 32 test examples with new nouns, colors, question phrasing and reversed facts. Exploratory paraphrases and conflicts were added after the initial result. Replacing a fixed third-token lookup with the last token improved the shorter paraphrase from 0/16 to 16/16. Longer examples exceeded the context limit and remain untested. Earlier experimental checkpoints are incompatible with version 3.

Ran the compiled equivalent of `pnpm research:hops PARENT VARIED` and replayed with the run directory appended. The final run took 13.4 seconds, peak 401 MiB rounded up, within the two-hour ceiling. Replay matched 16/16 answers, 16/16 missing-fact abstentions, 16/16 paraphrases and 16/16 conflict abstentions. In output order the controls after the full model remove the explicit second hop and decoder attention respectively. Removing the join reduced answers to zero. Removing attention had no effect. No checkpoint promoted. Next test negation and unrelated relations on a fresh split.

COMMITTED 791c4ea. Lint and typecheck passed. Clean verification passed 150 tests each on Node 22.16.0 and 26.1.0, Go tests and 14 integration checks. Release remains blocked.
