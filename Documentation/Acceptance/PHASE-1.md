# Phase 1 — offline synthetic custody

B03–B06 extend [Phase 0](PHASE-0.md). Only the local OS owner of the private workspace can run the exercise. The owner provisions grants. Use one trusted operator and a clean local checkout with installed locked dependencies. Never use customer data. Keep the earlier knowledge and training commands separate.

## Try the exercise once

Build with `pnpm build`. In the repository root on macOS, use a fresh workspace without existing pilot directories. The example grant lasts ten minutes. Only use fixed operation names, case A or B and positive revision numbers as arguments. Shell history and package runners can echo arguments.

```sh
pnpm cases init
pnpm public:fixture fixture-v1
node --input-type=module <<'JS'
import { writeFileSync } from "node:fs";
const start = Date.now();
const grant = {case:"A",purpose:"synthetic-review",revision:1,from:start,until:start+600000,
  revoked:false,allow:["import","reference","read","export"],exclude:[]};
for (const [name, value] of [["A.grant", grant], ["A", {case:"A",build:"Red"}]]) {
  writeFileSync(".jc-cases/"+name+".json", JSON.stringify(value), {flag:"wx",mode:0o600});
}
JS
pnpm cases import A 1
pnpm cases read A 1
pnpm cases reference A 1
pnpm cases export A 1
```

Read returns the red build. The registered reference requires Green. Export writes the evidence once to `.jc-cases/A-1.export.json`. No conclusion or report is generated. Remove the grant to revoke access. Use a higher revision and reimport for a correction. Preserve the entire private directory together during the exercise. After review discard both pilot directories in the disposable checkout. There is no automatic expiry of files or backup service.

## Controls and evidence

- B03 checks owner permissions, case, purpose, validity in epoch milliseconds, exclusions, action and revision before work and before committing release. Missing, changed, expired, revoked, excluded and cross-case grants block export. The audit records sanitized decisions while available. An unavailable or untrusted ledger blocks work and cannot record its own outage.
- B04 uses separate Node permission profiles. Publication writes only the built-in fixture under .jc-public. Case access reads that exact snapshot. No public updater runs inside a case. The older research CLI remains outside this boundary.
- B05 requires private directories and single-link files, compact UTF-8 JSON grants up to 1024 bytes and canonical artifacts up to 128 bytes with case then build (Red, Blue or Green). Tests cover marker suppression, unsafe permissions, links, altered references and restricted imports. Git ignores both roots. The dependency check is a regression check. No system firewall, global Git hook, forced-add protection or general personal-data scanner is claimed. Run only trusted code. Node permissions vary by runtime and cannot isolate hostile code.
- B06 stores original bytes, digest and policy binding by case and revision. An HMAC chain binds events to an attached SQLite checkpoint. Duplicate deliveries add decisions and retain one evidence record. Tests interrupt an import before commit and verify replay, change evidence and history, truncate history and remove the checkpoint. Audit authorization commits before exclusive export. A later file error may leave an approved attempt without a complete export. Stop and inspect locally after an error.

The owner must protect grants, clock, key and both databases against concurrent edits or coordinated rollback. A privileged writer could replace them together. Stop at 10,000 events. No production retention, independent checkpoint service or real assessment approval exists.

## Verification

Node 22.16.0 and 26.1.0 on macOS with pnpm 12.21.0. Run `pnpm typecheck`, `pnpm lint` (same compiler check) and `pnpm test` (includes build). Both runtimes also exercised the package scripts' underlying Node commands in temporary directories from initialization through byte-identical export. No new dependencies. Next candidate is B07 after approval. TASK-019 stays sealed.
