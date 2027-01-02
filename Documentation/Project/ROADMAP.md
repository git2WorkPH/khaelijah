# Local AI engineering platform roadmap

## Phase 37 constrained TypeScript comparison

[Results and reproduction](../Tasks/Approved/PLATFORM-037.md). On both selected checkpoints the constrained decoder compiled 36/36 and passed 13/36 behavioral checks versus 0/36 independent successes. Both new runs lost retention. Keep Phase 30 active. Next improve operation selection on unfamiliar wording.

## Phase 36 capability checks and practical behavior

[Results and reproduction](../Tasks/Approved/PLATFORM-036.md). Both candidates improved new range and triple probes but lost an array validation case. Both selectors kept Phase 35. Phase 30 remains the coworker default. Next address malformed method calls and test on fresh wording.

## Phase 35 mixed checkpoint selection

[Results and reproduction](../Tasks/Approved/PLATFORM-035.md). Both seeds reached 17/24 independent compiler prompts and 9/10 pairs. Explicit ranges regressed and practical syntax matches remained 0/18. Phase 30 stays active. Next add range validation and practical behavioral checks.

## Phase 34 range learning and checkpoint routing

[Results and reproduction](../Tasks/Approved/PLATFORM-034.md). Both seeds retained 76/76 validation cases. Compiler regression and inconsistent triples keep the experiment out of the default workflow. Phase 30 remains active. Next address these gaps and practical task wording.

## Phase 33 balanced copying across seeds

[Results and reproduction](../Tasks/Approved/PLATFORM-033.md). Both seeds improved copying and lost familiar skills. Phase 30 remains the default. Next validate the experimental two-checkpoint rule on fresh mixed requests and investigate ranges.

## Phase 32 compiler transfer and local reviewer comparison

[Verified results and reproduction](../Tasks/Approved/PLATFORM-032.md). The blend passed 1/4 unseen functions and retained 19/20 familiar tasks. Keep Phase 30 as default. Next balance the predicate families across seeds.

## Phase 31 reviewed TypeScript compiler material

[Review and training results](../Tasks/Approved/PLATFORM-031.md). The experimental model passed 8/8 training prompts but 0/8 new wordings and 0/2 unseen functions. Phase 30 remains the local default.

## Phase 30 evidence and checked correction

[Try multi-turn requests and see benchmark results](../Tasks/Approved/PLATFORM-030.md). The local CLI passed the narrow batch-rule exercise. Real project rules failed and three-digit copying regressed. Corrections must pass retained checks.

## Phase 29 local follow-ups and reviewed knowledge

[Use pnpm jc:draft with follow-ups, checks and SQLite excerpts](../Tasks/Approved/PLATFORM-029.md). The selected pointer matched 19/20 familiar functions and solved 4/20 combined tasks. Variable-length copying remains unreliable.

## Phase 28 local JC-Model drafting

[Try pnpm jc:draft and review results](../Tasks/Approved/PLATFORM-028.md). The experimental pointer solved one frozen combined task. Familiar accuracy regressed to 10/20. No automatic edits or promotion.

## Phase 27 independent generation

[Selection, training and results](../Tasks/Approved/PLATFORM-027.md). Both replay models matched 20/20 familiar functions and 4/20 paraphrases. Neither solved a complete combined task or copied the three-digit values. No promotion.

## Phase 26 learned copying and retention

[Controlled comparison and reproduction](../Tasks/Approved/PLATFORM-026.md). The pointer improved validation loss but matched 2/20 familiar functions versus 19/20 for the control. Neither solved a combined task. No promotion. Next add independent free-generation retention checks.

## Phase 25 copy attention and paraphrases

[Results and reproduction](../Tasks/Approved/PLATFORM-025.md). Attention improved, but unfamiliar three-digit copying still failed. The trained model lost some prior accuracy. No promotion.

## Phase 24 TypeScript generalization

[Dataset, reproduction and results](../Tasks/Approved/PLATFORM-024.md). After training, 44 of 60 answers compiled, up from one. No complete combined task passed. Test number copying and paraphrase transfer next. No promotion.

## Phase 23 tokenization and context

[Training walkthrough and comparison](../Tasks/Approved/PLATFORM-023.md). The sample shrank from 33 tokens to 16. All four configurations passed 0/12 ordinary tasks. No promotion. Next investigate diverse functions and longer examples with independent tests.

## Phase 22 complete TypeScript functions

[Results and reproduction](../Tasks/Approved/PLATFORM-022.md). JC passed 0/12 before and after training. Local Qwen passed 2/12. No promotion. Next investigate code tokenization and context length.

## Phase 21 TypeScript expression benchmark

[Offline comparison and limitations](../Tasks/Approved/PLATFORM-021.md). All primary Qwen responses hit the token limit. Neither JC checkpoint passed a task. No promotion.

## Phase 20 task interference

[Current capabilities and gaps](CURRENT-STATE.md) and [comparison across three seeds](../Tasks/Approved/PLATFORM-020.md). Progressive scored 54.2% on held-out pairings. No promotion.

## Phase 19 multi-task replay

[Three-seed results](../Tasks/Approved/PLATFORM-019.md). Spatial, stated cause and weight comparisons remain unreliable under wording changes. No promotion.

## Phase 18 mixed replay and retention

[Runs and selection results](../Tasks/Approved/PLATFORM-018.md). Mixed replay improved joint accuracy to 61.6% while retaining 88.9% on new pairings with familiar wording. No promotion.

## Phase 17 paraphrase transfer

[Matched results](../Tasks/Approved/PLATFORM-017.md). Hybrid joint accuracy improved to 57.9% while familiar wording regressed. No promotion.

## Phase 16 compositional generalization

[Results and reproduction](../Tasks/Approved/PLATFORM-016.md). Hybrid reached 88.9% on unseen pairings with familiar questions. Changing the wording reduced accuracy sharply. No promotion.

## Phase 15 memorization and tokenization

[Results and diagnostics](../Tasks/Approved/PLATFORM-015.md). Perfect tiny-set recall, 92/192 on unseen combinations. No promotion.

## Phase 14 rotary positions and depth

[Multi-seed comparison](../Tasks/Approved/PLATFORM-014.md). Rotary attention eliminated uniform offset flips. Two-link accuracy remained near chance. No promotion.

## Phase 13 matched comparison

[Experiment and position probes](../Tasks/Approved/PLATFORM-013.md). Contrastive training solved more reversal pairs, but two-link accuracy remained at chance. No promotion.

## Phase 12 contrastive training

[Training and comparison](../Tasks/Approved/PLATFORM-012.md). More complete pairs, lower overall accuracy. No promotion.

## Phase 11 temporal reasoning

[Experiment and results](../Tasks/Approved/PLATFORM-011.md). Unseen wording improved on the sample, but event reversal accuracy regressed. Keep the current routes.

## Phase 10 local routing

[Training results and commands](../Tasks/Approved/PLATFORM-010.md). State and effect qualified on synthetic prompts. Event order failed. No active promotion.

## Phase 9 training comparison

See [the benchmark and run instructions](Documentation/Tasks/Approved/PLATFORM-009.md). The custom decoder scored 16/36 after 4,250 updates against 33/36 for local Qwen. Training used original synthetic English and stopped at 4,500 updates. No promotion.

The [Phase 1 bridge](../Tasks/Approved/PLATFORM-001.md) connects TypeScript to an optional Go worker. [Phases 2–10](../Tasks/Proposed/PLATFORM-002-010.md) cover reviewed knowledge, repository indexing, natural-language planning, controlled edits, defensive review, memory, VS Code, training and qualification. Model experiments continue in parallel.

The [earlier security pilot](../../docs/engineering-review/09-engineering-roadmap.md) uses separate phase numbers. Production release remains blocked. The following website training roadmap is historical.

Status: TASK-015–020 explicitly approved for implementation. TASK-015 and TASK-016 are verified; see session memory for Git closeout. Approval does not bypass source rights, laptop-only compute limits, quality gates or workspace-action permissions.

## Goal and current baseline

Accept a user-selected eligible website, store attributable knowledge, train our own TypeScript model on separately approved content, and produce useful learned explanations grounded in retrieved evidence. Controlled application building is a subsequent capability.

TASK-001–016 are verified. Eligible single HTML pages can be registered after review, previewed, stored and queried with source-backed templates. The custom model now has reviewed immutable snapshots and supervised recorded jobs, demonstrated on original application-architecture examples. Neither path is yet useful general-domain learned explanation. See the [ingestion guide](../Knowledge/SOURCE-OPERATIONS.md) and [training guide](../Training/JOBS.md).

## Execution order and deliverables

Task numbers are stable identifiers, not execution order:

**015 → 016 → 019 → 020 → 017 → 018**

| Task | Deliverable | Completion evidence |
| --- | --- | --- |
| [015: website onboarding/operations](../Tasks/Approved/TASK-015-knowledge-operations.md) | Submit an eligible HTML URL, review rights/profile, register without code edits, ingest/refresh/withdraw | Reopened DB answers with provenance; pending/denied sources and private-network bypass fixtures blocked; recovery tests pass |
| [016: datasets and training jobs](../Tasks/Approved/TASK-016-domain-dataset-evaluation.md) | Explicit knowledge-version export, immutable manifests/splits, run registry and bounded job lifecycle | Repeatable snapshot hashes, source lineage, restart/resume/cancel tests, candidate checkpoint and recorded metrics |
| [019: model capability](../Tasks/Approved/TASK-019-model-capability.md) | Benchmark current model, justify context/data/architecture/compute, train/evaluate reviewed candidates | Frozen realistic benchmark and human-scored capability gate; report failure as no-go rather than promising useful answers |
| [020: checkpoint promotion](../Tasks/Approved/TASK-020-checkpoint-promotion.md) | Accept/reject candidates, atomically select active model, rollback | Failed candidates cannot promote; pointer failure recovery and output-reproducible rollback |
| [017: learned grounded explanations](../Tasks/Approved/TASK-017-learned-grounded-inference.md) | Accepted model generates explanations using retrieved evidence | Reviewed correctness/support/uncertainty gates, model/evidence identity, stale/invalid-citation rejection |
| [018: controlled app changes](../Tasks/Approved/TASK-018-application-agent-safety.md) | Reviewed workspace diffs and bounded test execution | Independent tests on three disposable application fixtures; permission/escape/recovery checks |

TASK-019 establishes capability before TASK-017 integration. TASK-020 does not manufacture quality: it enforces the reviewed acceptance policy. Infrastructure can be implemented while capability remains blocked by inadequate data or compute.

## Separate the two paths

Approved website content → versioned knowledge DB → retrieval is the immediate-search path.

Selected training-approved document versions → reviewed immutable dataset → explicit training job → candidate checkpoint → evaluation/review/promotion → learned inference is the learning path.

A refresh does not automatically retrain or promote a model. Withdrawing source text blocks future use/exports under policy and triggers checkpoint review; it does not erase knowledge from trained weights.

## Proposed quality targets

Before experiments, approve the task-level rubric and thresholds: at least 20 explanation cases plus 10 insufficient/conflicting-evidence cases; >=80% explanation cases at >=5/6 with no zero correctness score; >=90% appropriate uncertainty on insufficient cases; TASK-017 additionally targets >=95% supported material claims. Deterministic safety/schema/citation tests must all pass. These small-benchmark targets are provisional acceptance criteria, not guarantees across arbitrary websites or domains.

Freeze splits before training, select on validation, and evaluate the sealed test once after candidate selection. Never relax thresholds or repeatedly tune against test results to make a run pass.

## Owner decisions still required

1. First narrow technology domain and example sources. Start with ordinary HTML; PDFs/rendered sites need separate extraction tasks.
2. Retrieval versus training reuse evidence, source-review authority and withdrawal/retention policy.
3. Resource policy is now specified in [TRAINING-BUDGET.md](TRAINING-BUDGET.md): local MacBook Pro M3, 18 GB RAM, 512 GB total storage, no paid cloud and at most two hours/run. Calibrate the proposed 6 GiB RSS cap and choose the free-disk reserve from actual laptop measurements before larger runs.
4. Benchmark questions/reference evidence, human reviewer and predeclared acceptance rubric.
5. Training registry schema/storage ADR and manual job/promotion workflow. A separate logical registry is planned; exact DB architecture is not silently finalized here.
6. Workspace/tool permissions only when considering TASK-018.

## Definition of goal achieved
The broader goal, clarified on 2026-10-03, is an application for building and improving an owned model that works as a coworker across coding and research, including medical research. The [future coworker roadmap](FUTURE-CODING-AGENT-ROADMAP.md) records shared research/tool capabilities, domain-specific evaluation, medical research boundaries and reviewed continual improvement. These future tracks do not change the current approved execution order.


Demonstrate one reproducible end-to-end run: submit and approve an eligible source, retrieve it, export approved versions, train within budget, accept a checkpoint using frozen evaluation, and answer new questions with useful learned explanations and supported citations. TASK-018 additionally demonstrates safe tested application changes if that capability is in scope.

The number of completed tasks is not the success criterion. If model quality fails, record the evidence and seek approval for a new data/architecture/compute experiment.

Next action: implement approved TASK-019 using project-development. Application architecture, the original corpus and the 30-case rubric are frozen; evaluate capability honestly before selecting improvements. The initial loss-test split has already been inspected once, so do not silently reuse it for candidate tuning. See [technical handover](../SessionMemory/TECHNICAL-HANDOVER.md) for code and preservation instructions.
