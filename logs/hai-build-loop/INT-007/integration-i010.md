# INT-007 I-010 — reviewer base-107 replay (Linux)

**Verdict for I-010: PASS.** The disposable clone contained the full current production working-tree snapshot and the six base-commit test files; it ran 107 tests, 107 pass, 0 fail/cancelled/skipped/todo.

## Evidence
- Script: [reviewer-i010.sh](reviewer-i010.sh) — SHA-256 `a18f593f31828afe96ad26c7ec366b09e8cb6cd28ec4148552c23336c40b2335`, mode `700`.
- Command: `bash logs/hai-build-loop/INT-007/reviewer-i010.sh` (the script clones HEAD, overlays the tarred current tree excluding `.git`, `node_modules`, `.hai/node_modules`, copies the current `src/selection.ts`/`client.js`, restores `test/*.test.ts` from base `eb097dc95e569b7c1e062c511d6358cb03c0ac31`, copies both node_modules trees, verifies hashes, runs `node --test --test-reporter=tap test/*.test.ts`, checks exact counts, and removes the clone via `trap EXIT`).
- Raw log: [reviewer-i010.log](reviewer-i010.log) — clone source hash at line 13 (`9f91dc35…` equals current `src/selection.ts`), sealed client at line 15 (`db4be1d1…`), TAP totals at lines 662–676 (`# tests 107 / # pass 107 / # fail 0 / # cancelled 0 / # skipped 0 / # todo 0`), sealed client after replay at line 677, cleanup at lines 680–681 (`cleanup_status=0`, `replay_removed=yes`).
- Replay HEAD `3d7965f…`; base `eb097dc…`; 6 base test files. Worktree status remained only `M client.js`, `M src/selection.ts`, `M test/selection.test.ts`.
- The legacy tracked `logs/hai-build-loop/INT-003-prior-behavior.sh` is macOS-specific and was not substituted; this replay is the runnable Linux gate specified by I-010.
