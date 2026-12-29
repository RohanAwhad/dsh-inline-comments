# INT-007 I-010 round-3 reviewer evidence

**Verdict for I-010: PASS.** The disposable clone contained the full current production working-tree snapshot and the six base-commit test files; it ran 107 tests, 107 pass, 0 fail/cancelled/skipped/todo.

## Evidence
- Script: `logs/hai-build-loop/INT-007/reviewer-i010-r3.sh` — SHA-256 `c5d07124d57a5bee33f69d1515a974788db33465dddc1cb0eab35bd76273da31`, mode `700`.
- Command: `bash logs/hai-build-loop/INT-007/reviewer-i010-r3.sh`
- Raw log: `reviewer-i010-r3.log`.
- Seals before replay: spec `b9717407…`, state `c116ca1c…`, selection `08f2fe1e…`, sealed client `6a8c718a…` (`reviewer-i010-r3.log:10-11`).
- Clone checks: cloned `src/selection.ts` equals current (`reviewer-i010-r3.log:15`), cloned `client.js` equals sealed `6a8c718a…` before and after (`:16-17`, `:679`); six base-commit test files restored (`:19`); HEAD `65e0d0f…` (`:6`).
- Replay TAP totals: `# tests 107`, `# pass 107`, `# fail 0`, `# cancelled 0`, `# skipped 0`, `# todo 0` (`reviewer-i010-r3.log:664-678`).
- Worktree status after replay remained only `M client.js`, `M src/selection.ts`, `M test/selection.test.ts` (`reviewer-i010-r3.log:681`); cleanup status 0 and replay directory removed (`:682-683`).
- Base `eb097dc95e569b7c1e062c511d6358cb03c0ac31`. The legacy tracked `logs/hai-build-loop/INT-003-prior-behavior.sh` remains macOS-only (`/usr/bin/sandbox-exec`, `/Applications/...`, Node v24.21.0) and was not substituted; this replay is the runnable Linux gate specified by I-010.
