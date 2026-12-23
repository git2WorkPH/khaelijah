# AI, orchestration and human decisions

## Three paths with different evidence

| Path | What happens | Consequence |
| --- | --- | --- |
| Demo | `src/model/transformer.ts:21–88` hashes words, truncates to 256 IDs, runs fixed seeded attention and checks finite activations. The adapter copies passages and supplies fixed prose. | Numerical output cannot change the recommendation. The demo is a plumbing test. |
| Persistent ask | `src/app/ask.ts:12–17` selects `PassagePlanAdapter` which quotes evidence and sets a fixed warning. | Useful inspection baseline. There is no learned inference or semantic conflict check. |
| Experimental decoder | `src/model/trainable/{tokenizer,parameters,operations,decoder,generation}.ts` implement 259 symbols, seeded Float64 tensors, masked attention, learned positions, feed-forward blocks and greedy or sampled byte generation. `training/{dataset,loss,optimizer,trainer}.ts` implement masked next-byte loss, gradients, clipping and AdamW. | Real weight updates and reproducible synthetic patterns. No demonstrated security reasoning, calibrated confidence or production model selector. |

The read-only agent validates length and invokes a planner once, logging successful returns in memory (`src/agent/planning-agent.ts:7–15`). There is no tool selection, durable plan, conversation recall, retry controller, task decomposition or multi-agent protocol. Exceptions propagate to callers. Knowledge records persist independently. No system prompt or provider SDK appeared. Capability evaluation formats question, evidence and answer fields. Reference answers remain outside generation. Development checks context fit and permits 192 output bytes. Capability policy still specifies 64 output bytes and 60 seconds for all variants (`src/training/development.ts:8–22`, `capability.ts:7–41`). The two budgets are unsuitable for extrapolating one result into the other.

## Interpretation of TASK-019

The original diagnostic (`deccb27:Documentation/Acceptance/TASK-019-model-capability.md`) recorded truncation across 30 cases. C1 (`deccb27:Documentation/Acceptance/TASK-019-C1-calibration.md`) still produced fragments after addressing truncation. C2 lines 41–51 (`deccb27:Documentation/Acceptance/TASK-019-C2-calibration.md`) record 266,243 parameters, 512 context, validation loss reaching 3.040489 at step 27, and only one completed development answer out of ten. Its 192 bytes took 75.745 seconds, about 2.53 bytes/s. The 120-second run failed. No complete pass rate can be estimated.

A local aggregate check filtered `datasets/architecture-c2.json` in stored order. All examples fit one window at context 512. With batch one, `dataset.ts:33–55` and `trainer.ts:90` imply 27/220 training documents seen, including 21 instructions. Only boundaries and transactions appear in that prefix. This is a reconstruction from the recorded configuration, without replaying the checkpoint. Ten of 50 authoring families span splits when grouped by principle ID. The compiler assigns each derivative its own project (`c2-corpus.ts:24–30`). This weakens evidence about unseen principles even if lexical duplicate checks pass. It does not establish final benchmark leakage.

Generation recomputes the full retained context at each byte. Forward allocates a tape, gradient matrices and per-head tensors even in evaluation mode (`generation.ts:13–16`, `decoder.ts:22–32,111–154`). Peak memory and throughput need profiling. For future research, require a deterministic balanced schedule, logged category exposure and family-grouped splits. Benchmark forward-only parity and cache correctness including sliding positions before considering hardware. Keep C2 sealed.

## What human review does

- Source reviewers inspect metadata, robots and licence pages, then record reasons and separate retrieval/training flags. Preview confirmation controls publication. Policy downloads alone grant nothing (`src/knowledge/source-operations.ts:7–38`, `sqlite-store.ts:223–250`).
- Dataset operators inspect corpus audits, snapshots, exclusions and lineage. Registry freeze and approval store attestations and check eligibility (`src/training/registry.ts:51–89`). These decisions determine which inputs may be trained.
- Capability export produces report, run/events and pending template (`src/app/jobs.ts:28–36`). Reviewers see prompts, references, retained context, outputs, token IDs and timings for learned, untrained and passage controls. The schema requires 90 distinct judgments with support notes and a report hash. At least 16/20 learned explanations need 5/6, none may score zero correctness and nine of ten uncertainty cases must pass. Registry stores the verdict once (`capability.ts:60–85`, `registry.ts:144–158`). Attestation cannot establish reviewer independence.
- No feedback path updates prompts, retrieval rankings or weights after scoring. No operational assessment feedback dataset exists. Preserve human judgments as separate labels. Use automation for reproducible checks, with independent adjudication for ambiguous and consequential decisions.

Start with one workflow and an optional local drafting port. Compare rules alone against assisted drafting on the same held-out cases, including reviewer time and error costs. Add another agent only for a measured independent gain that survives the added latency, correlated errors and permission surface.
