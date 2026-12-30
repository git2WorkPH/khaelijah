# PLATFORM-002 Reviewed retrieval and refresh

Approved on task/platform-002-reviewed-ranking from master. Compare Go coverage with SQLite on fixed queries, preserve source and version, exclude withdrawn chunks, require reviewed refresh and keep training separate. Investigate copying with controlled name diversity, held-out probes and the existing two-hour cap.

## Implementation and checks

SQLite remains the default. The optional Go second stage receives only the normalized search terms and eligible passage text. It ranks up to ten candidates by distinct term coverage, preserving SQLite ordering for ties. On the fixed queue size fixture SQLite preferred repeated queue while Go selected the passage containing both terms. This is a targeted comparison, not a general relevance benchmark. Updated the question and coworker paths, score contract, source CLI and refresh store. No persistent knowledge was used for verification.

Use `pnpm sources due`, then `pnpm sources preview-due ID` and the existing reviewed commit workflow. Run `pnpm ranking:verify` for Go and 13 integration checks. Ran `pnpm lint`, `pnpm typecheck` and `pnpm ci:local` with 139 tests on each of Node 22.16.0 and 26.1.0. Production release remains blocked.

## Copying study

Added 720 synthetic rows with 584 distinct generated labels to the varied curriculum. Same parent, learning rate and validation split. The local run stopped on plateau at 2300 steps after 365 seconds with 437 MiB peak trainer RSS. A duplicate startup from a package-manager retry was cancelled at step zero. Use `pnpm research:labels PARENT` then `pnpm research:replay PARENT TRIAL labels`. Replay the earlier baseline with mode varied.

Seen probes use the first four training nouns across six colors. Novel probes use four held-out nouns across the same colors. The tokenizer needs 66 pieces across 24 seen noun targets and 96 across 24 novel targets, excluding the article. Prefix measures the article plus space. Initial additionally requires the correct first noun letter. The varied checkpoint generated the prefix on 17 seen and 19 novel questions, the correct initial on 3 and 0, and no exact noun answers.

Replay confirmed step 1700 loss 0.556037, 17/36 original, 7/12 rephrased, 0/8 general reading and 0/6 endings. Prefix rose to 24/24 in both groups but initials reached only 4 seen and 0 novel, with no exact answers. The model learns the answer frame without reliable input-to-output copying. Longer tokenization alone cannot explain familiar-word failures. Retain the varied baseline. Next compare teacher-forced noun likelihood with shuffled input nouns and a dedicated copy mechanism. No promotion.

Next platform task is PLATFORM-003 local repository indexing.
