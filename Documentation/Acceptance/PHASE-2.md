# Phase 2 — synthetic finding review

Use a disposable, trusted local checkout with dependencies installed. The [Phase 1 operating limits](PHASE-1.md) still apply. The example uses a fresh private workspace and a fictional catalog. No real reports, arbitrary SARIF, network updates, automatic verification or closure are supported.

## Try one case

Run from the repository root. Skip initialization if already initialized. Publish the catalog once. Use a fresh case A with no prior grants or evidence.

```sh
pnpm build
pnpm cases init
pnpm public:fixture catalog-v1
node --input-type=module <<'JS'
import {writeFileSync} from "node:fs";
const from = Date.now();
const grant = {case:"A",purpose:"synthetic-review",revision:1,from,until:from+600000,
  revoked:false,allow:["import","read","reference","draft","approve"],exclude:[]};
const result = {ruleId:"JC-1",level:"warning",message:{text:"Synthetic observation"},
  properties:{component:"ui",build:"Red",backport:false}};
const report = {version:"2.1.0",runs:[{tool:{driver:{name:"Fixture"}},properties:{case:"A"},results:[result]}]};
for (const [name,value] of [["A.grant",grant],["A",report]]) {
  writeFileSync(".jc-cases/"+name+".json",JSON.stringify(value),{flag:"wx",mode:0o600});
}
JS
pnpm cases import A 1
pnpm cases draft A 1
```

Expect a warning from the scanner, moderate advisory severity, a build discrepancy and an open review. Inspect the JSON pointers and uncertainties. Only after reviewing, run `pnpm cases approve A 1 DIGEST` with the returned draft digest. Repeat the draft command to verify approval. This records an owner decision in the authenticated ledger. It confers no independent sign-off or release authority. Export remains raw evidence only.

For a retest, provision a higher grant revision and a corrected artifact in the same case, then import and draft that revision. Retain the current input on disk for comparison. A detected change blocks drafting. Failed draft, approval or import attempts conservatively invalidate recorded approval for that case. No background file watcher runs.

## Acceptance evidence

- B07 accepts compact UTF-8 SARIF 2.1.0 in exactly the shape and field order above, 1–16 results and up to 4096 bytes. Components are ui, store or null. Builds are Red, Blue, Green or null. Levels are warning or error. JC-1 through JC-4 and JC-10 are synthetic IDs. Malformed private input moves to an owner-only quarantine filename on import. Unsafe links or permissions block access in place. Quarantine holds original bytes and must stay local until workspace disposal.
- B07 replay uses 30 distinct synthetic reports in one case history, delivered twice each. It checks exact readback, one record per revision, audit lineage, duplicate pointers and separate ambiguous observations. Raw observations remain in immutable-by-workflow evidence. The renderer derives their case, component and rule identities on replay. Legacy build records remain readable.
- B08 uses one registered synthetic catalog pinned to 2026-07-01. It checks exact IDs, issuer lineage, mirror deduplication, stale, superseded, disputed, missing-version, backport and unknown cases. All require review. The catalog is a fixed test snapshot with no live freshness guarantee.
- B09 tests deterministic rendering, linked retests, conflict handling, permission checks, tampered catalog denial and stale approval rejection. Evidence pointers refer to the specified artifact revision and digest. Advisory pointers refer to catalog-v1. Recommendations and owner roles are review guidance. No finding is closed automatically.

Run `pnpm typecheck`, `pnpm lint` (same compiler check) and `pnpm test` from the repository root. The suite includes the build and CLI tests. No new dependencies or database migration. Next candidate is B10 after Phase 3 approval.
