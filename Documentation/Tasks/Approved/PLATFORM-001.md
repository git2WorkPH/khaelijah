# PLATFORM-001 Local interoperability and parallel training

VERIFIED on task/platform-001-local-bridge from master. Implement a dependency-free Go passage ranker called from strict TypeScript via bounded JSON over standard streams. Verify deterministic ranking, malformed input, process failures and the real binary. Preserve existing TypeScript commands. Continue local training with the existing two-hour ceiling and frozen probes plus a new noun split. No promotion or release.

## Verification

Go 1.27.4 via Homebrew. The bridge module, TypeScript adapter and CLI use one JSON v1 request per process. Caps are 32 passages, 4096 bytes each, 256 query bytes, 64 KiB request, 8 KiB output and three seconds. No external Go dependencies. Reviewed retrieval remains unchanged until PLATFORM-002.

Ran `pnpm bridge:verify`, `pnpm lint`, `pnpm typecheck`, `pnpm ci:local` and `node dist/app/bridge.js`. Go tests passed. Both Node 22.16.0 and 26.1.0 passed 137 tests and real ranking, no-match and missing-worker checks. No timeout simulation or production performance claims.

Ran `pnpm research:copy PARENT` with the original Apple parent. Replayed with `pnpm research:replay PARENT TRIAL copy` and the previous varied mode. Weighted noun questions increased the curriculum to 2304 rows including repetitions. Plateau after 2100 steps and 355 seconds, peak 440 MiB rounded up. Step 1600 replay loss 0.646211. Original accuracy declined from 19/36 to 11/36, rephrased from 9/12 to 1/12. Both trials scored 0/24 on new nouns, 0/8 on reading and 0/6 on endings. Keep previous baseline. Investigate token copying before increasing repetitions. No production release.

Implementation COMMITTED as bc79fb9. See the project roadmap and README for usage.
