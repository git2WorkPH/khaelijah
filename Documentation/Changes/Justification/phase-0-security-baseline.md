# Phase 0 security baseline

[B01 and B02](../../../docs/engineering-review/10-engineering-backlog.md) VERIFIED on task/phase-0-security-baseline from master 40f0296.

## Problem and approach

Cached test results cannot establish source reproducibility. Application planning has no security review baseline. Pin the reference tools, document the trust model and provide a timed synthetic manual exercise. Selecting master preserves the released CLI while leaving experimental evaluation and training on the separate TASK-019 branch. Preserve the review as branch-specific historical evidence.

## Impact and verification

The owner subsequently approved installing locked dependencies and verifying Node 22.16.0. Direct test parsing on that runtime failed on explicit resource management syntax. Compile tests for ES2022 with the existing compiler and adapt three call signatures for strict checking. Keep all assertions and test cases. Ignore generated test output. Retain pnpm-generated package manager metadata in the lock. No runtime dependency or global runtime change.

The [verification record](../../Acceptance/PHASE-0.md) documents the 84-test starting point, 86-test result, synthetic terminal checks and remaining acceptance items. Review citations to research-only reports use revision-qualified paths. Existing test assertions are preserved.

The owner approved the initial untimed aggregate, deferred timing and authorised AI-assisted adjudication for this exercise only. All five discrepancies stand. Recovery can use the original master revision in a separate checkout. See [Phase 0](../../Tasks/Approved/PHASE-0.md) for closeout.
