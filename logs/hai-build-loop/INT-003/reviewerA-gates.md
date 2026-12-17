# INT-003 M1 — independent reviewer A gate report

- source_root: /Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments
- worktree_root: /Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-003-rendered-sidebar-comments
- branch/base_commit/HEAD: hai/INT-003-rendered-sidebar-comments / 51c4a84545f38abc6ae93d4e622ce584dbe05f1c / 44f598fe0790794d90498ee326a92fbf651ac913
- session_id: session-766a1f34-7972-46ab-9776-5bafe428d564
- Environment: macOS sandbox-exec deny network-outbound; runtime node bin on PATH; npm_config_offline=true, npm_config_audit=false, npm_config_fund=false; CHROME_BIN=Google Chrome; approvals disabled.
- Retries/failures: none. No product edits, commits, pushes, or live GUI/model calls.

## Identity and digests
- worktree.py verify: rc 0; source_root/worktree_root/branch/base_commit match; `"source_changes": []`.
- sha256 state.yaml: a465925525e73c368a142e170c5b09bbf991cd4293b1787ec208b32f4c8dcaa2
- sha256 spec.md: e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061
- sha256 client.js: 21f546983744761c7500d030739135af221e14510ddfbf767b41f2808d0eab98 (unchanged after both gates)
- review-input-M1.json: 22 tracked, 0 untracked; seal-before matches (tracked drift: none).

## T-009
- Command: exported runtime PATH, offline/audit/fund flags and CHROME_BIN; `/usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))' /bin/bash -ec 'npm run check && npm run build && npm test' > logs/hai-build-loop/INT-003/reviewer-t009.log 2>&1`.
- Result: exit 0; tests 87, suites 0, pass 87, fail 0, cancelled 0, skipped 0, todo 0 (reviewer-t009.log:100-106).
- Log: logs/hai-build-loop/INT-003/reviewer-t009.log

## I-007
- Command: `/usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))' bash logs/hai-build-loop/INT-003-prior-behavior.sh > logs/hai-build-loop/INT-003/reviewer-i007.log 2>&1`.
- Result: exit 0; I-003 tests 4/pass 4; I-004 tests 7/pass 7; I-005 suite tests 5/4/18/6 (pass 5,4,18,6).
- All six TAP summaries: fail 0, cancelled 0, skipped 0, todo 0 (reviewer-i007.log:46,524,600,658,945,1047).
- Lines 1056-1057: `I-007 complete` with SHA-256 21f546... and `Removed verified`; all prior suites ran on that SHA.
- Log: logs/hai-build-loop/INT-003/reviewer-i007.log

## Deltas after tests
- seal-after: 22 tracked, 0 untracked; tracked drift after-vs-before: none; after-vs-sealed: none; untracked counts equal.
- `git status --short` exactly the 12 expected modified files: README.md, client.js, devlogs.md, src/client.tsx, src/comments.ts, src/locations.ts, src/selection.ts, test/bundle.test.ts, test/comments.test.ts, test/draft.test.ts, test/locations.test.ts, test/selection.test.ts.
- HEAD unchanged at 44f598fe0790794d90498ee326a92fbf651ac913.
- Evidence: logs/hai-build-loop/INT-003/reviewerA-verify.log; logs/hai-build-loop/INT-003/reviewerA-seal-before.json; logs/hai-build-loop/INT-003/reviewerA-seal-after.json; this file.

T-009: PASS. I-007: PASS.
