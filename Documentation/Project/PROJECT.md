# Project Profile

Status: ACTIVE

## Project name
JC Model

## Project type
Developer-focused AI platform (model runtime, knowledge layer, and application-building agent)

## Product stage
PROTOTYPE

## Technology stack
- Languages: TypeScript (strict mode) and Go for local workers; no Python runtime in product code.
- Framework: Custom Transformer implementation; framework selection is deferred.
- Platform: Local development first; service deployment later.
- Backend: TypeScript service layer, deferred until the first vertical slice is designed.
- Database: SQLite for the first persistent knowledge store and FTS5 index (ADR-002); vector retrieval deferred.
- Infrastructure: Reproducible local development and evaluation environment.
- Package manager: pnpm.
- Third-party services: None required for the core model path; curated source connectors are deferred.

## Target platforms
- Local development environment
- Server-side runtime (future)

## Current phase
Bounded toy-model training, checkpoint/resume, generation, synthetic held-out evaluation, and curated internet ingestion into SQLite are implemented and verified. Persistent source-backed template prompts are implemented; learned answer integration remains separate.

## Current active task
TASK-016 is delivered. [Phase 0](../Tasks/Approved/PHASE-0.md) now prioritises offline cybersecurity evidence review. Research and coding tasks 019, 020, 017 and 018 are deferred. Source rights and capability gates remain required.

## High-level repository structure
- `Documentation/` — governed project context, requirements, decisions, tasks, and evidence.
- Product source directories will be introduced only by approved implementation tasks.

## Git workflow

### Repository
- Default/base branch: master.
- Integration branch: None.
- Remote: origin.
- Task branch required: Yes.

### Branch naming
- Task: `task/TASK-ID-short-description`
- Fix: `fix/TASK-ID-short-description`
- Documentation: `docs/TASK-ID-short-description`

Adjust these conventions for the project if needed.

### Commit convention
Default:
`type(scope): description [TASK-ID]`

Examples:
- `feat(auth): add password reset flow [TASK-014]`
- `fix(api): reject expired access tokens [TASK-021]`
- `test(auth): cover reset-token expiry [TASK-014]`
- `docs(project): record authentication decision [TASK-014]`

### Remote and merge policy
- Push task branches automatically: No.
- Pull request required: To be decided when a remote exists.
- Verification required before merge: Yes.
- Merge strategy: Merge each completed task into master after verification, then push origin/master (standing owner instruction).
- Protected branches: [main]
- Branch deletion after merge: [MANUAL / ALLOWED]

Unless explicitly configured otherwise, development may create a local task branch and commit approved work, but pushing and merging require explicit authorization.

## Project constraints

- Local resource policy: [TRAINING-BUDGET.md](TRAINING-BUDGET.md). Owner's M3 MacBook Pro, 18 GB RAM, 512 GB total storage; no paid cloud or remote compute, at most two hours/run, preserve resources for other applications. Proposed initial RSS cap: 6 GiB, subject to downward adjustment and memory-pressure measurements.
- The custom Transformer, retrieval system, and agent are separate subsystems with explicit interfaces.
- The model must not depend on training over the entire internet to stay current.
- The knowledge layer must preserve source, retrieval time, version, and access/licensing metadata.
- A technology or medical corpus must be selected per knowledge profile; medical output must not be represented as clinical diagnosis or treatment advice without separate safety work.
- TypeScript owns orchestration and model training. Optional Go workers use versioned local interfaces.

## Owner decisions
- Separate durable model capabilities from continuously updated external knowledge (ADR-001).
- Start with an auditable, narrow vertical slice before general-domain ingestion or autonomous application changes.
