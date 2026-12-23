# What runs today

Paths and line numbers refer to the task branch at `deccb27`. The checkout started clean. Recent Git history records evaluation budget changes, partial runs, failed development evidence and the broader coworker roadmap. The revised brief prioritises security. Existing [product requirements](../../Documentation/Requirements/Product/REQ-PROD-001-grounded-application-assistance.md), [knowledge requirements](../../Documentation/Requirements/Foundation/REQ-FND-001-governed-knowledge-layer.md) and [task register](../../Documentation/Tasks/README.md) still describe application assistance. Treat this review as a proposed change to those priorities.

## Current architecture

```mermaid
flowchart LR
  CLI[Local command] --> Demo[Demo and evaluate]
  Demo --> RAM[Markdown and memory index]
  RAM --> Agent[Read-only planner and fixed encoder]
  Agent --> JSON[Template JSON]
  CLI --> Sources[Source operations]
  Web[Reviewed HTML] --> Sources --> DB[(Knowledge SQLite and FTS5)]
  CLI --> Ask[Ask]
  DB --> Ask --> Plan[Planner and passage template] --> JSON
  DB --> Search[Raw search]
  DB --> Export[Explicit training export]
  Original[Original corpus] --> Registry[(Training registry)]
  Export --> Registry
  Registry --> Supervisor --> Worker[Decoder worker]
  Worker --> Files[Checkpoints]
  Worker --> Registry
  Registry --> Review[Report and human scoring]
```

## Review ledger

The inventory covers 45 TypeScript source files and 17 test files. Source review traced entry points and their dependencies. Test review combined inventory, selected assertions and execution. This was a design and defensive controls review. No external target was tested.

| Area | Evidence inspected and actual behaviour |
| --- | --- |
| Packaging | `package.json:1–29`, `tsconfig.json:1–15`, pnpm lock and ignore rules. Private ESM package, strict NodeNext, ES2022, Node ≥22.16 declared. TypeScript 5.7.3, Node types 26.6.2 and transitive undici-types 8.9.0 locked. No declared runtime packages. Tests load compiled JS and sit outside the compiler include. |
| Demo | `src/index.ts:1–10` exports the early library. `src/app/{cli,demo}.ts` assemble 12 named synthetic Markdown files with a fixed ingestion date. `knowledge/{ingest,retrieval}.ts` parse front matter, track in-memory lifecycle and rank lexical matches. Up to three go through the read-only agent. The five fixtures in `evaluation/{fixtures,metrics}.ts` measure a single relevant document per positive case, citation membership and one abstention. No persistent conversation. |
| Source lifecycle | `src/app/sources.ts:14–94`, `knowledge/{source-policy,source-operations,safe-http,internet-ingest,disk-budget}.ts`. Operator submits technology metadata, may inspect policy pages, records a rights decision, previews approved HTML, confirms its hash, then explicitly refreshes or withdraws. The seeded SQLite shortcut commits its preview directly. Only selected server errors get one retry. No crawler or scheduler. |
| Storage | `src/knowledge/sqlite-store.ts:47–143,288–378,422–559`. Version 1, WAL, full sync, foreign keys on writable opens. Sources, documents, chunks, trigger-maintained FTS5, refresh history, registry, events, lease and previews. Revision and 24-hour preview expiry checked on commit. Changed text supersedes prior rows in a transaction. Withdrawal retains history. Backup checks integrity and foreign keys. |
| Persistent output | `src/app/ask.ts:8–21` uses JC_KNOWLEDGE_DB and JC_KNOWLEDGE_PROFILE, read-only open, approved IDs, up to five FTS matches. `src/core/{contracts,result}.ts`, `knowledge/sqlite-retrieval.ts` and both RAG files implement pre/post checks, cloned inference input and structured statuses. `app/knowledge.ts:6–19` also offers raw search and an older ingestion path. |
| Experiments | `src/app/train.ts:6–19` and `app/model.ts:26–257` use synthetic data for overfit, train/resume and experiment commands. Generation can load a checkpoint directly. `model/transformer.ts` and the five trainable model files are separate implementations. See [model review](03-ai-agent-review.md). |
| Jobs | `src/app/jobs.ts:10–51`, all modules under `src/training/`. Explicit CLI commands freeze a benchmark, preview and approve snapshots, queue, start, cancel, recover, evaluate, export and score. Registry v2 uses JSON records in SQLite, hash checks, an immutable payload trigger, one running row per registry and separate final reservations. Optimizer state and weights live in files. No daemon drains the queue. |
| Operating context | Reviewed README, project roadmap and budget, ADRs 001–006, acceptance summaries, operator instructions, task dependencies and handover. No tracked browser UI, HTTP service, deployment manifest, CI workflow, external model provider or assessment integration found. Local process and filesystem permissions supply the trust boundary. No deprecated API annotation was established. |

## Checks and limits

- Node 26.1.0 ran `node --experimental-strip-types --test test/*.test.ts` against **pre-existing dist**. All 99 tests passed, zero skipped in 3.61 s. Includes numeric gradients, resume, failure injection, fixture HTTP, temporary SQLite migrations and backup, CLI reopen, cancellation, immutable reviews and worker deadline tests. Resource observations in job tests are injected. This does not verify a clean build or the declared minimum Node release.
- Attempts to run `pnpm test` and `pnpm typecheck` encountered package fetch DNS errors. Local compiler unavailable. Build, typecheck and subsequent lint remain unverified. Lint duplicates typecheck. No dependency installation was authorised. No dependency advisory clearance is claimed.
- Direct Node import of `src/core/result.ts` used one synthetic passage saying status unknown. A plan recommending closure passed with no citations and again with a claim of verified status citing the supplied ID. An unknown ID failed. A separate aggregate read of the compiled C2 corpus checked training order and family counts described in [03](03-ai-agent-review.md).
- Live databases, private configuration values, credentials, raw review identities, model files, sealed C2 benchmark contents, remote infrastructure and host protections were excluded. No live fetch through the app, training job, production load test, restore drill or external security assessment ran. Recorded historical measurements are attributed separately.

## Documentation drift

README describes a registry under training but denies one at line 134. Line 145 still says 64 tests. ADR-006 line 3 says runs have yet to start while C2 evidence (`deccb27:Documentation/Acceptance/TASK-019-C2-calibration.md`) records completed steps and failures. The [handover](../../Documentation/SessionMemory/TECHNICAL-HANDOVER.md) still labels an earlier queued run latest at line 9. The jobs usage string at `src/app/jobs.ts:48` omits development despite its switch case. Resolve these in the approved follow-up and keep historical results clearly dated.
