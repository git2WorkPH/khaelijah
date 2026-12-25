# Phase 5 — local operations runbook

**Release blocked.** The owner chose measurement only and deferred service targets. Independent review, clearance of high-impact findings, B11 human evidence and release authority sign-off are outstanding. No real data or deployment is authorized.

## B14 — isolated recovery

1. Use a disposable local checkout with locked dependencies and the [Phase 2 walkthrough](PHASE-2.md). Include `"backup"` in the grant before importing. Every represented case requires current backup and read rights. The selected case also needs draft and reference rights. Keep all original private files and grants in place.
2. Stop writers and publishers for the entire exercise. Use a clean synthetic pilot containing only the current inputs and grants, key, two SQLite stores and registered public fixtures. Exports, quarantined inputs, journals, unregistered files, unsafe permissions and withdrawn catalogs block capture. Never discard evidence to make a check pass.
3. Run `pnpm recovery backup A 1`. The command holds SQLite write reservations during inventory, checks both databases and the authenticated ledger, checks release references and writes a private snapshot with per-file hashes and an authenticated manifest under .jc-recovery. The last seal marks a completed copy.
4. Run `pnpm recovery restore A 1`. The command needs the live key, unchanged current grants and eligible public catalog. It never replaces live files. It validates the inventory, copies to a new isolated directory, checks evidence references and counts and replays the selected draft there. The replay adds an isolated event after comparison. A failed or existing destination is never reused.
5. Inspect the aggregate counts, replay status and elapsed milliseconds. Zero lost captured records refers only to the snapshot boundary. Later writes are excluded. An isolated copy is historical and must never become a serving workspace.

Scope is the local synthetic case pilot. Each database is limited to 64 MiB. This exercise does not recover total device loss, a lost key, historical rights changes, separate knowledge or training stores or external model files. The same trusted owner controls the local key and copies. No off-device replication or encryption is provided.

### Retention and incidents

Keep snapshot, manifest, key, withdrawal markers and isolated workspace private together through review. Never commit or upload them. Retire the disposable workspace including recovery copies after the authorized exercise unless under investigation. No automated deletion or approved production retention period exists. Start each subsequent drill in a new workspace.

On a nonzero exit or `ALERT recovery_failed`, stop writers, preserve the entire workspace and notify the local operator without including input details. Check grants, catalog withdrawals, permissions, capacity and audit availability. Treat an unexplained mismatch as an integrity incident. Do not regenerate a seal or roll back withdrawal state. Resume only after independent investigation and a fresh successful isolated drill.

## B15 — local CI and review

Use `pnpm ci:local` on the trusted laptop for each candidate on both supported runtimes. It verifies the reviewed lock digest, package declarations and installed tool versions, compiles from empty output directories and runs all tests. It uses existing node_modules, no fresh installation or hosted runner. It reports aggregate results and exits nonzero on drift or failures. Route local stderr alerts to the operator at the terminal. No external telemetry or notifications. Lint still duplicates the compiler check.

Dependency inventory covers pnpm 12.21.0, TypeScript 5.7.3, @types/node 26.6.2 and undici-types 8.9.0. No declared production npm dependencies. The reviewed [pnpm advisory CVE-2026-82393](https://www.cve.org/CVERecord?id=2026-82393) lists earlier affected ranges. This spot check is incomplete. Before release independently check current runtime and package advisories for all locked versions, record findings and fixes, review the lock change and rerun clean checks. A lock digest checks drift only.

Tests cover damaged or missing audit state, manifest and database changes, grant removal, withdrawal, unsafe permissions, unexpected files, redacted alert delivery and refusal to overwrite. The load trial measures 100 sequential drafts in one synthetic case. Timings exclude CLI startup. The existing suite also exercises cancellation. No parallel or production load claim.

Independent reviewer record remains empty. Required evidence includes the candidate revision, scope, findings and resolutions, recovery and load results, advisory disposition and explicit independent decision. Keep personal details out of Git. A successful CI job never changes release authority.

## Measured synthetic runs

| Node | Backup ms | Isolated restore ms | Draft p95 ms | Captured loss | Clean CI |
| --- | ---: | ---: | ---: | --- | --- |
| 26.1.0 | 13.47 | 12.23 | 10.93 | 0 of 104 events and 1 evidence record | 116/116 |
| 22.16.0 | 17.47 | 18.01 | 5.03 | 0 of 104 events and 1 evidence record | 116/116 |

Both runs replayed the selected manual-2 report. Single observations under test-suite load, with no service targets applied.
