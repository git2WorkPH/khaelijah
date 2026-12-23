# Tasks

[Phase 0](Approved/PHASE-0.md) is verified. Phase 1 awaits approval. The previous application roadmap below is historical.

## Task lifecycle
`PROPOSED -> APPROVED -> IN_PROGRESS -> IMPLEMENTED -> VERIFIED`

Alternative: `BLOCKED`, `CANCELLED`.

## Git lifecycle
Track Git state separately from task state:

`NOT_STARTED -> BRANCH_CREATED -> CHANGES_UNCOMMITTED -> COMMITTED -> PUSHED -> MERGED`

A task may be `VERIFIED` while Git is only `COMMITTED`; verification does not imply merge.

Only tasks under `Approved/` may authorize implementation.

Every task should reference:
- requirement(s);
- related finding(s);
- architecture decision(s), when applicable;
- scope;
- out-of-scope items;
- acceptance criteria;
- verification expectations;
- base branch;
- task branch;
- Git status;
- commit hash when committed;
- acceptance evidence when verified.

Use `Documentation/Templates/TASK-TEMPLATE.md` for new tasks.

## Current task register — 2026-09-27

Completed records remain in Approved/ to preserve existing references; Completed/ is not a second source of truth. Historical verification counts are retained; current baseline is 84 tests.

| Task | Status | Next action |
| --- | --- | --- |
| [TASK-001](Approved/TASK-001-first-grounded-vertical-slice.md) | VERIFIED / delivered | Maintain regression coverage; see technical handover in record |
| [TASK-002](Approved/TASK-002-bootstrap-typescript.md) | VERIFIED / delivered | Maintain regression coverage; see technical handover in record |
| [TASK-003](Approved/TASK-003-governed-ingestion.md) | VERIFIED / delivered | Maintain regression coverage; see technical handover in record |
| [TASK-004](Approved/TASK-004-lexical-retrieval.md) | VERIFIED / delivered | Maintain regression coverage; see technical handover in record |
| [TASK-005](Approved/TASK-005-custom-transformer.md) | VERIFIED / delivered | Maintain regression coverage; see technical handover in record |
| [TASK-006](Approved/TASK-006-grounded-rag.md) | VERIFIED / delivered | Maintain regression coverage; see technical handover in record |
| [TASK-007](Approved/TASK-007-read-only-agent-evaluation.md) | VERIFIED / delivered | Maintain regression coverage; see technical handover in record |
| [TASK-008](Approved/TASK-008-training-design.md) | VERIFIED / delivered | Maintain regression coverage; see technical handover in record |
| [TASK-009](Approved/TASK-009-training-kernels.md) | VERIFIED / delivered | Maintain regression coverage; see technical handover in record |
| [TASK-010](Approved/TASK-010-causal-decoder.md) | VERIFIED / delivered | Maintain regression coverage; see technical handover in record |
| [TASK-011](Approved/TASK-011-training-loop.md) | VERIFIED / delivered | Maintain regression coverage; see technical handover in record |
| [TASK-012](Approved/TASK-012-checkpoints-generation.md) | VERIFIED / merged | Maintain checkpoint/resume/generation gates; see acceptance report |
| [TASK-013](Approved/TASK-013-internet-knowledge.md) | VERIFIED / delivered | Maintain regression coverage; see technical handover in record |
| [TASK-014](Approved/TASK-014-persistent-rag.md) | VERIFIED / merged | Source-backed SQLite template prompts |
| [TASK-015](Approved/TASK-015-knowledge-operations.md) | VERIFIED | Reviewed onboarding/refresh/recovery; see acceptance evidence |
| [TASK-016](Approved/TASK-016-domain-dataset-evaluation.md) | VERIFIED | Reviewed snapshots, supervised recorded jobs and frozen architecture benchmark |
| [TASK-017](Approved/TASK-017-learned-grounded-inference.md) | APPROVED | Integrate learned generation behind the RAG boundary |
| [TASK-018](Approved/TASK-018-application-agent-safety.md) | APPROVED | Design and gate application-building workspace actions |
| [TASK-019](Approved/TASK-019-model-capability.md) | PAUSED | Research branch retained after unsuccessful development evaluation |
| [TASK-020](Approved/TASK-020-checkpoint-promotion.md) | APPROVED | Evaluate/review/promote checkpoints with rollback |

Implementation order is **015 → 016 → 019 → 020 → 017 → 018**, not numeric order. Read the [remaining roadmap](../Project/ROADMAP.md) for goals, expected results, quality gates and owner decisions. Owner explicitly approved all six tasks; TASK-015 and TASK-016 are implemented.

All remaining tasks reference the [laptop-only training budget](../Project/TRAINING-BUDGET.md): owner's M3/18 GB laptop, no paid cloud, at most two hours/run, memory headroom and disk preflight. TASK-015 enforces bounded fetching/disk reserve; TASK-016 adds supervised training/evaluation budgets and telemetry. Larger-model safety/capability remains unproven.

Read [technical handover](../SessionMemory/TECHNICAL-HANDOVER.md) before resuming. TASK-013 was deliberately implemented before TASK-012. New proposals do not inherit prior blanket approval.
