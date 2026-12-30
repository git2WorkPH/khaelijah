# Parallel local research and coworker prototype

Approved for implementation and verification on the laptop. Keep the pilot release blocked.

## Research

Start with the best 192-wide Apple checkpoint and its vocabulary. Reset AdamW at 0.0003. Train on answers only using 216 project-authored combinations of three question forms, six colors and twelve objects. Reserve two other objects for validation and two for testing. These splits isolate objects within this exercise only. The parent may have encountered those nouns in books.

Use the two-hour ceiling, 1 GiB trainer RSS guard and six consecutive 100-step checks without a 1% validation improvement as the stopping rule. Save best and latest separately from the parent. Verify the best checkpoint with a portable replay, compare 36 held-out answers and repeat the eight reading and six ending probes. Successful execution does not grant model promotion.

## Coworker

Use the existing SQLite store, FTS retrieval, freshness checks and read-only planning agent with project-authored evidence. Limit the adapter to two reviewed exercises. Check the installed model digest before generation. Validate citation, syntax and stale evidence behavior. Test offline failure, malformed output and unreviewed passages. Verify both exercises live with cloud disabled and stop the server. Never execute the output.

## Next experiments

Measure performance on unseen question forms and distractors before expanding the corpus. Broader coworker use needs reviewed passage and prompt selection, bounded model output, semantic tests in isolation and separate approval for file changes. Keep general knowledge ingestion and model training separate.

## Verified prototype results

The trainer stopped at step 1,500 after 254 seconds at the plateau check, with 465 MiB peak RSS rounded up. Portable replay confirmed step 900 with validation loss 0.535885, down from 2.971775. Held-out answers rose from 0/36 to 16/36. The two color questions scored 7/12 and 9/12. Naming the object scored 0/12. General reading remained 0/8 and story endings 0/6. Keep the checkpoint experimental and local.

Both live Qwen exercises returned quoted evidence and syntactically valid drafts after adding structured generation. Manual inspection found a trimmed nonempty text check and a queue length comparison against 32. No generated code ran. Clean CI passed 133 tests on Node 22.16.0 and 26.1.0. This verifies synthetic paths only. Production release and independent review remain outstanding.
