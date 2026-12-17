# INT-004 M1 — independent build reviewer H report (review-feedback round)

- Workspace: `source_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`, `worktree_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-004-rendered-links`, `branch=hai/INT-004-rendered-links`, `base_commit=03346e0573dbbf1f4fe95217d177fa585302793c`; HEAD `f5ca44108b8faf4c2a60d87f39323681e8c6ca94`; `session_id=session-766a1f34-7972-46ab-9776-5bafe428d564`.
- Scope: uncommitted review-fix delta (`src/selection.ts` + rebuilt `client.js`), T-009, and I-007 on the new sealed client. **I-006 and I-008 are other reviewers' scope and were not run or claimed here.**
- No edits to product, tests, spec, or `.hai`. Only ignored `logs/hai-build-loop/INT-004/reviewerH-*` evidence was written. `npm run build` rewrote `client.js` to identical bytes. No commits, pushes, live GUI, model call, or Send.

## Authority and identity

| Check | Command / result | Evidence |
|---|---|---|
| Worktree identity | `python3 "$HOME/.dsh/skills/hai-build-loop/scripts/worktree.py" verify --worktree-root "$PWD"` → rc 0; four fields match, `source_changes: []` | `logs/hai-build-loop/INT-004/reviewerH-worktree-verify.json:1-27` |
| State validation | `npm --prefix .hai run validate-state -- state.yaml` → rc 0; `valid: ... 24 evidence, 0 open questions` | `logs/hai-build-loop/INT-004/reviewerH-validate-state.log:4-5` |
| State SHA-256 | `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5` | `reviewerH-gates.log:8` |
| Spec SHA-256 | `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`; prefix L1–278 `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061` | `reviewerH-gates.log:9-10` |
| Pins | `shasum -a 256 -c logs/hai-spec-loop/INT-004/pins.sha256` → rc 0, 3/3 OK | `reviewerH-pins.log:1-3` |
| Test file unchanged | `git show HEAD:test/selection.test.ts` and worktree both `5c0d90be...` | `reviewerH-delta-scope.log:14-16`; `reviewerH-test-integrity.log:13-14` |
| HEAD / branch | `f5ca44108b8faf4c2a60d87f39323681e8c6ca94` / `hai/INT-004-rendered-links` | `reviewerH-gates.log:6-7` |

## Review-fix delta scope

- At verification start `git status --short` was exactly `M client.js` and `M src/selection.ts`, with no untracked files. Current product/test diff names are exactly those two files; `git diff --stat HEAD -- src client.js test` is `8+ 8-` in each, 0 test changes (`reviewerH-delta-scope.log:4-13`). Test file is byte-identical to HEAD (`reviewerH-delta-scope.log:14-16`).
- `src/selection.ts` changes only the local `const visible` rect to `visibleRect` inside `resolveSelection`: declaration/guard at lines 490–491, assistant anchor fallback at line 498, and sidebar Markdown anchor fallback at line 508. It removes the local shadow of the module-level `visible()` predicate; `grep` finds 0 remaining `const visible` declarations and 10 unchanged module-level `visible(...)` calls (`reviewerH-delta-scope.log:17-20`, full diff in `reviewerH-delta.diff`).
- `client.js` contains the matching compiled rename (`visible2` → `visibleRect`) at exactly the same four expression sites (`reviewerH-delta.diff:1-25`). No other product or test lines changed. Contract and behavior are unchanged; this is the PR #9 review item 3 fix.
- Concurrent activity note: after this verification started, other reviewers updated the tracked I-006/I-008 runner scripts (`logs/hai-build-loop/INT-004-links.test.mjs` and `INT-004-live.mjs`) to the new sealed hash and ran a live I-008 workload. Those are outside this scope, are not my writes, and were not touched by me. The product/test delta remained exactly the two files above.

## T-009 (G-INT004-1)

Environment: bundled Node `v24.21.0`; `CHROME_BIN=/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`; `npm_config_offline=true npm_config_audit=false npm_config_fund=false`; each command run under `sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))'` (`reviewerH-gates.log:1-5`).

| Command | Result | Evidence |
|---|---|---|
| `npm run check` (`tsc --noEmit`) | rc 0 | `reviewerH-gates.log:15-20` |
| `npm run build` (`node build.mjs`) | rc 0 | `reviewerH-gates.log:21-26` |
| `npm test` (`node --test test/*.test.ts`) | rc 0; `tests 98`, `pass 98`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0` | `reviewerH-gates.log:29-140` |
| Extra rebuild ×2 stability | both rc 0 | `reviewerH-gates.log:143-148` |

- `client.js` SHA-256 before build, after build, after test, and after both extra builds is `9e2ac115065b78f194a68c01984741ef728a1789d249baca97d6326f8d0fbc27` at every checkpoint (`reviewerH-gates.log:14,28,142,145,148`). Matches the expected review-fix sealed digest.
- `src/selection.ts` SHA-256 unchanged before/after: `9c68f9a1f4383ddb1b8fe3c2b9003cf22a94f05a036d8c4bc83d3e3447f68129` (`reviewerH-gates.log:12,149`).
- Test integrity: per-file `test()` counts 9/21/17/8/8/35 = 98; no `.skip`/`.only`/todo markers; `test/selection.test.ts` (35 tests) is byte-identical to HEAD (`reviewerH-test-integrity.log:1-15`).
- All 20 new link/glyph/wrapper tests plus the 78 prior tests passed; no test changed in this delta.

## I-007 independent prior replay (spec.md:323)

Method: tracked `logs/hai-build-loop/INT-003-prior-behavior.sh` bytes left unchanged (`f54e9386e40b6a5e86f88091c3587132b3094aae8a8a5d692c2709d5ff47b008`); a disposable local clone at INT-004 HEAD `f5ca441e...` was checked out on local branch `hai/INT-003-rendered-sidebar-comments`; the sealed `client.js` was copied into the clone; worktree `node_modules` and `.hai/node_modules` were copied; the ignored fixture dependency was copied unmodified from sibling INT-003 worktree `logs/hai-build-loop/M1-r1/fixture-deps` (source and clone tree SHA-256 both `66eeba52e95cbeee4fbb0311e087e3441102b6b2dd537fe08713daf0cc4eb423`). `HAI_LEGACY_CLIENT` and `DSH_PINNED` were unset; no prior test/oracle/script/fixture bytes were edited.

- Failure-path trap check: intentional omission of fixture-deps made the tracked script exit 1 at the expected staging copy (`cp: ... fixture-deps/node_modules: No such file or directory`), its inner replay was removed, and the outer clone was removed with `exit=1`; no clone left behind (`reviewerH-i007-failprobe.log:30-37`).
- Success run: clone HEAD `f5ca441e...` on the asserted branch (`reviewerH-i007.log:10-11`); clone client before/after `9e2ac115...` (`:13,1072`); clone script before/after `f54e9386...` (`:14,1073`); worktree client after `9e2ac115...` (`:1074`).
- Suites, all with `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`:
  - I-003 4 tests: `# tests 4`, pass 4 (`reviewerH-i007.log:60-66`).
  - I-004 7 tests: `# tests 7`, pass 7 (`reviewerH-i007.log:537-543`).
  - I-005 5 tests: `# tests 5`, pass 5 (`reviewerH-i007.log:613-619`).
  - I-005 4 tests: `# tests 4`, pass 4 (`reviewerH-i007.log:671-677`).
  - I-005 18 tests: `# tests 18`, pass 18 (`reviewerH-i007.log:958-964`).
  - I-005 6 tests: `# tests 6`, pass 6 (`reviewerH-i007.log:1060-1066`).
- Script completion: `I-007 complete; all prior suites ran on SHA-256 9e2ac115...` (`:1069`); tracked script exit 0 (`:1071`); inner replay removed (`:1070`); outer clone removed with `exit=0` (`:1075`).
- Post-run check: zero `reviewerH-i007-clone.*` directories, zero replay leftovers under `logs/hai-build-loop/INT-003`, fixture source tree hash unchanged, client unchanged, tracked script unchanged, no reviewerH runner process leftovers (`reviewerH-i007-postcheck.log:1-18`).

## Findings

- No `CODE_BLOCKER`, `SPEC_CHANGE_REQUESTED`, `HAI_CHANGE_REQUESTED`, `WARN`, or `NIT` findings in reviewer H's scope.
- The review-fix delta is exactly the intended local-variable rename plus the corresponding rebuilt client; the shadowing issue is resolved without contract or behavior change. T-009 is green at 98/98 with zero failures/cancellations/skips/todos and a stable sealed build. I-007 is green at 4/7/5/4/18/6 with zero failures/cancellations/skips/todos, unchanged prior script/fixtures, and clean clone cleanup on both failure and success paths.

## Verified hashes

- `client.js`: `9e2ac115065b78f194a68c01984741ef728a1789d249baca97d6326f8d0fbc27` (before build, after build, after tests, after two extra builds, and after I-007)
- `src/selection.ts`: `9c68f9a1f4383ddb1b8fe3c2b9003cf22a94f05a036d8c4bc83d3e3447f68129`
- `test/selection.test.ts`: `5c0d90be3e07a086a3c1b0b083bc9dbf817c529cebbd56509477729584ef405f` (HEAD = worktree)
- `.hai/state.yaml`: `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5`
- `spec.md`: `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177` (prefix L1–278 `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061`)
- Review-fix delta diff: `d1975c09c2d5e377c9e0ba3cf841788d7de273bbf8a655feb245894635d4d48d`
- Tracked replay script: `f54e9386e40b6a5e86f88091c3587132b3094aae8a8a5d692c2709d5ff47b008`
- Fixture-deps tree: `66eeba52e95cbeee4fbb0311e087e3441102b6b2dd537fe08713daf0cc4eb423` (source = clone)
- HEAD: `f5ca44108b8faf4c2a60d87f39323681e8c6ca94` on `hai/INT-004-rendered-links`

## Verdict (reviewer H scope)

**PASS** — review-fix delta verified as the exact `visible` → `visibleRect` rename plus rebuilt client; no other product/test changes; T-009 98/98 zero skips with stable sealed `9e2ac115...` build; I-007 4/7/5/4/18/6 zero skips/failures with clean clone cleanup; no blocking or non-blocking findings.
