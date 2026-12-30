# Platform backlog

Approved direction. Implement in sequence after PLATFORM-001 verification. Each row is a separate task. Keep local execution, reviewed inputs and human control of consequential actions throughout.

| Task | Deliverable | Acceptance test |
| --- | --- | --- |
| PLATFORM-002 | Connect ranking to reviewed knowledge refresh and SQLite retrieval | Compare rankings on fixed questions. Preserve source and version citations. Exclude withdrawn chunks and separate training rights. |
| PLATFORM-003 | Index an explicitly selected repository locally | On a synthetic repository resolve symbols to files, skip sensitive files and external symlinks and remove deleted entries. |
| PLATFORM-004 | Interpret natural-language development requests | Produce a scoped plan with linked evidence and clarify ambiguous requests without taking actions. |
| PLATFORM-005 | Propose patches and run approved isolated tests | Preview diff, require approval before applying, bound retries and demonstrate rollback on a fixture. |
| PLATFORM-006 | Support defensive security review | Summarize supplied synthetic assessment evidence, distinguish uncertainty, propose fixes and verify regression tests. No operational penetration testing. |
| PLATFORM-007 | Persist opt-in project decisions | Demonstrate scoped recall, deletion, expiry and exclusion of sensitive material. |
| PLATFORM-008 | Provide VS Code review UI | Demonstrate local plan, citations, patch preview and cancellation without automatic edits. |
| PLATFORM-009 | Scale custom-model training | Freeze new held-out tasks, track loss, correctness, time and memory, compare against the local reference model. |
| PLATFORM-010 | Route qualified capabilities to JC checkpoints | Require per-task evaluation, explicit promotion, fallback and tested rollback. |
