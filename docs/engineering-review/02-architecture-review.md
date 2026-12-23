# Architecture and component decisions

**Keep the modular TypeScript application and partially redesign the workflow.** ADR-001's separation of durable weights and changing evidence remains appropriate. ADR-002 and ADR-003 give a useful single-operator store. ADR-004's experiment registry has different retention and permission needs from an engagement. Avoid using either the training queue or a technology profile as a case manager.

## Where boundaries hold and where they leak

The planner depends on two small ports and checks freshness around asynchronous generation (`src/rag/grounded-planner.ts:5–21`). That makes deterministic fallback feasible. The inference contract still hardcodes an implementation plan and the profile domain only accepts technology (`src/core/contracts.ts:15–22,80–115`). A new security report needs evidence for individual claims, disputed states and release controls. Keep common passage metadata and introduce separate domain contracts.

The 639-line SQLite adapter combines migrations, source policy, leases, preview lifecycle, indexing, search and backup. The snapshot exporter reads knowledge tables directly (`src/training/snapshot.ts:77–116`). A migration can change eligibility semantics in two places. Put a versioned read interface beside the store and contract-test rights, provenance and historical versions. Keep transactions inside the adapter. Split by ownership as changes arrive.

An immediate write transaction and a two-minute content lease serialize refreshes. A 15-second deadline applies per request, with redirects and a possible retry. The lease can expire before a slow sequence finishes. Stage checks reject expiry, protecting publication but potentially wasting work. Add an overall deadline shorter than the lease, and measure expiry counts. Network awaits can interleave with policy changes. Keep the transactional publication check.

[Node's SQLite documentation](https://nodejs.org/api/sqlite.html#class-databasesync) describes synchronous calls. Snapshot validation does pairwise shingle comparisons and eligibility opens a database per knowledge lineage. The supervisor repeats these checks on its polling path (`src/training/snapshot.ts:69–75,107–119`, `supervisor.ts:74–88`). Delayed timer handling is plausible. Profile event-loop delay before attributing the historical overrun to one cause. Separate immutable validation from batched live rights checks without weakening revocation. Keep an independent deadline guard for long jobs.

## Disposition

| Decision | Component and reason |
| --- | --- |
| Keep | TypeScript, Node, pnpm, existing SQLite/FTS5 store, transactional history, explicit source permissions, checkpoint validation and deterministic fixtures. They support local reproducibility at low operational cost. |
| Improve | Source adapters, provenance, measured retrieval, currentness, backup, telemetry and release verification. HTML flattening loses structured fields and version qualifiers. |
| Refactor | Split policy from persistence, centralise scoped reads and publication, extract domain-dependent evaluation rules. Keep demo and research entry points identifiable. |
| Replace | Replace the plan schema as the proposed security output with a claim-based report and deterministic renderer. Retain the old schema for application planning. |
| Remove | Remove the synthetic encoder and toy training from the proposed production command surface. Preserve them as research fixtures. No file deletion is recommended. |
| Build new | Engagement policy, evidence custody, findings, decisions, reviewer queue, reports, remediation verification and audit integrity. Existing source events cannot reconstruct these decisions. |

## Alternatives and cost

A single local workflow has one deployment and transaction owner. A service API adds identity, availability and tenant obligations before any team requirement has been verified. Reconsider after measuring concurrent operator demand, write contention and recovery needs. Benchmark exact identifiers plus FTS first. Add semantic retrieval only if adjudicated recall improves without weakening scope filters. Separate workers help isolate expensive computation but require actual OS enforcement to constrain privileges. There are no observed paid inference charges. Track analyst minutes, source upkeep, storage growth, CPU time, latency and backup cost before estimating savings.
