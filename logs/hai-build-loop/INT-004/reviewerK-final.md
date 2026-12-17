# INT-004 M1 — final independent BUILD_REVIEWER report (PR #9 review-feedback round)

- Workspace: `source_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`, `worktree_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-004-rendered-links`, `branch=hai/INT-004-rendered-links`, `base_commit=03346e0573dbbf1f4fe95217d177fa585302793c`; HEAD `ba8ff3d5cb8cdeb34485dba93658cf8c2c526045`; `session_id=session-766a1f34-7972-46ab-9776-5bafe428d564`.
- Scope: final M1 verdict for INT-004 after PR #9 review feedback (logs on diff, INT-003 wrapper-fix scope disclosure, local variable shadowing). Verified the final tree, commit `ba8ff3d`, the review-fix delta vs `f5ca441`, ran T-009 independently, verified round-3 I-006/I-007/I-008 evidence and raw logs on sealed client `9e2ac115…`, and verified out-of-band evidence preservation.
- No edits to product, tests, spec, `.hai`, fixtures, or the installed app by this review. Only ignored `logs/hai-build-loop/INT-004/reviewerK-t009.log` and this report were written. `npm run build` rewrote `client.js` to identical bytes. No commit/push, no live GUI/model call, no Send.

## Verified authority and identity

| Check | Result | Evidence |
|---|---|---|
| Worktree helper | exit 0; four workspace fields match; `source_changes: []`; source inputs `.hai/state.yaml` `84c1730b…` and `spec.md` `e5d26d86…` unchanged | `reviewerK-t009.log:13-42` |
| `.hai/state.yaml` | `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5`; validation exit 0 (`valid: 4 intents, 11 decisions, 9 instructions, 3 research, 0 assumptions, 5 observations, 0 unapproved actions, 24 evidence, 0 open questions`) | `reviewerK-t009.log:8,46-47` |
| `spec.md` | `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`; prefix L1–278 `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061` | `reviewerK-t009.log:9`; `SPEC_APPROVED.md` |
| Spec approval | `logs/hai-spec-loop/INT-004/SPEC_APPROVED.md`: independent **SPEC_PASS** (round 2), v6, same state/spec hashes | artifact read |
| Pins | `shasum -a 256 -c logs/hai-spec-loop/INT-004/pins.sha256` → 3/3 OK | `reviewerK-t009.log:49-52` |
| HEAD / branch | `ba8ff3d5cb8cdeb34485dba93658cf8c2c526045` / `hai/INT-004-rendered-links`; `git status --porcelain` empty; `git diff --check` rc 0 | independent `git` checks |

## Final tree and review-fix delta

- `git diff origin/main...HEAD --stat` is exactly **16 files**: `.hai/state.yaml`, `spec.md`, `devlogs.md`, `src/selection.ts`, `test/selection.test.ts`, `client.js`, and the ten `logs/hai-spec-loop/INT-004/*` evidence files (`SPEC_APPROVED.md`, `bare.log`, `issue-7.md`, `pin-map.txt`, `pins.sha256`, `preflight.log`, `probe.log`, `review-round1.md`, `review-round2.md`, `workspace.json`).
- **No `logs/hai-build-loop/INT-004*` files are tracked** (`git ls-files | grep 'logs/hai-build-loop/INT-004'` → none). The ignored local build evidence remains only under `logs/hai-build-loop/INT-004/` and `logs/hai-build-loop/INT-004-{links.test,live}.mjs`; `git status --short --branch` is clean on the branch.
- Delta vs `f5ca441` (`git diff f5ca441..HEAD`): product/test changes are **only** `src/selection.ts` (local `visible` → `visibleRect`) and the rebuilt `client.js` (+4/−4 compiled rename `visible2` → `visibleRect` at the same four sites); `test/selection.test.ts` is unchanged (`5c0d90be3e07a086a3c1b0b083bc9dbf817c529cebbd56509477729584ef405f`). No package/dependency, build, manifest, contract, `.hai/state`, or spec changes. The other delta is `devlogs.md` and the removal of the previously force-added build logs.
- Rename sites: declaration/guard `src/selection.ts:490-491`, assistant fallback `:498`, sidebar Markdown fallback `:508`. The module-level `visible(el, collapsedPanel)` predicate (`src/selection.ts:52`) is unchanged and 10 calls remain; no local `const visible` remains. Contract and behavior are unchanged; this resolves review item 3.
- HEAD blobs: `client.js` `9e2ac115065b78f194a68c01984741ef728a1789d249baca97d6326f8d0fbc27`; `test/selection.test.ts` `5c0d90be…`; `pins.sha256` `c6844fd5edf4fb326ff9cadd2a2aaa404d49cc473aa6274b2917289ea63fc035`.
- Commit `ba8ff3d` message records the three review items; it touches only the above tree files (product rename + rebuilt client, devlog, log removals).

## Independent T-009 run (G-INT004-1)

Environment: bundled Node `v24.21.0`, npm `11.3.0`; `CHROME_BIN=/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`; `npm_config_offline=true npm_config_audit=false npm_config_fund=false`; the whole sequence ran under `/usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))'` (`reviewerK-t009.log:1-6`).

- `npm run check` (`tsc --noEmit`) → rc 0 (`reviewerK-t009.log:58`).
- `npm run build` (`node build.mjs`) → rc 0 (`reviewerK-t009.log:64`).
- `npm test` (`node --test test/*.test.ts`) → rc 0; `tests 98`, `pass 98`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0` (`reviewerK-t009.log:170-178`).
- `client.js` SHA-256 is `9e2ac115…` before build, after build, and after tests (`reviewerK-t009.log:10,66,180`). `src/selection.ts` and `test/selection.test.ts` hashes unchanged (`reviewerK-t009.log:11-12,181-182`).
- Per-file test counts 9/21/17/8/8/35 = 98; no `.skip`/`.only`/todo markers in `test/`; test file byte-identical to HEAD.
- My run reproduces reviewerH's round: T-009 98/98 on the final sealed client with no drift.

## Gate table on the final sealed client `9e2ac115…`

| Gate | Requirement | Final evidence (same sealed client) | Result |
|---|---|---|---|
| G-INT004-0 · Spec | Worktree identity; validated state matching SHA/capture; state/prefix/pin assertions; preserved INT-002 v2 / INT-003 v4 prefix; fresh independent spec PASS | Worktree verify `source_changes: []`; state validate exit 0; hashes/prefix and pins 3/3 (`reviewerK-t009.log:8-9,46-52`); `SPEC_APPROVED.md` SPEC_PASS round 2 on spec `deb70a1e…`; state `.hai/state.yaml:213-237` | **PASS** |
| G-INT004-1 · M1 unit/component | Builder + independent reviewer each run T-009; strict types, fresh build, full suite with no skips/todos; patch local to selection validation/anchor geometry + tests | Builder suite 98/98; reviewerH T-009 98/98 on `9e2ac115…` (`reviewerH-gates.log:132-138`, client at `:14,28,142,145,148`; `reviewerH-gates.md:34-40`); this review's independent 98/98 (`reviewerK-t009.log:170-178`); diff names only `client.js`, `src/selection.ts`, `test/selection.test.ts`; no DSH/renderer/dependency/API/storage edits | **PASS** |
| G-INT004-2 · M1 I-006 + I-007 | Independent reviewer runs both on the same sealed build, zero failures/cancellations/skips/todos, zero live GUI/model/Send; hashes/diffs/cleanup recorded; repeat after affected fixes | I-006 round 3 (`integration-i006.md:3-5`; raw `reviewerI-run1.log:2-3,141-147`): 16/16, client `9e2ac115…` loaded=sealed, runner `7700711a…`, pins 3/3, 23 clean page audits, `sends:0`, cleanup verified, rounded-2/1 history preserved (`integration-i006.md:78,155`). I-007 reviewerH (`reviewerH-gates.md:44-56`; raw `reviewerH-i007.log:60-66,537-543,613-619,671-677,958-964,1060-1066,1069-1075`): 4/7/5/4/18/6, zero fail/cancel/skip/todo, client `9e2ac115…` before/after, tracked script unchanged `f54e9386…`, fixture-deps `66eeba52…`, trap failure case and success clone cleanup verified | **PASS** |
| G-INT004-3 · M1 live acceptance + delivery | I-008 green in real running DSH app under INS-007, cleanup/evidence recorded; final independent verdict PASS (not warning-only); then INS-008/INS-009 delivery | I-008 round 3 (`integration-i008.md:3-5`; raw `reviewerL-live.log:1,8-9,16,18,195-197`): **36/36 PASS, 0 FAIL** on `9e2ac115…`, served combo `02810572d6523f1c7a2a66384c37fea85026dcdc38929914034ab358e7b8b681`, runner `f2c1a8e0…`, 0 new prompt requests, 0 comment sends, PDF/Office live regressions pass, session archived, fixture removed, browser closed (`reviewerL-postcheck.log`). Round-2 history preserved (`integration-i008.md:136`). This review's final verdict: **PASS** | **PASS** (acceptance); INS-008 draft PR is open; INS-009 babysit remains lead action |

All four gates are green on the **same final sealed client `9e2ac115…`** and final tree `ba8ff3d`. Round-1/round-2 failures and fixes remain preserved in the integration evidence; no gate relies on historical sealed hashes.

## Round-3 evidence spot checks (raw logs)

- `reviewerH-gates.md` (review-fix delta review): scope/identity table; confirms product delta exactly `client.js` + `src/selection.ts`, test byte-identical, T-009 98/98 stable across rebuilds, I-007 4/7/5/4/18/6 with cleanup on failure and success, no findings in its scope.
- `reviewerH-gates.log:132-138`: `tests 98 / pass 98 / fail 0 / cancelled 0 / skipped 0 / todo 0`; client `9e2ac115…` at every checkpoint (`:14,28,142,145,148`).
- `reviewerH-i007.log:60-66,537-543,613-619,671-677,958-964,1060-1066`: suite counts 4/7/5/4/18/6; `:1069` completion on `9e2ac115…`; `:1071` `tracked_script_exit=0`; `:1075` clone removed with `exit=0`. `reviewerH-i007-postcheck.log`: zero clones/replays left, fixture tree hash `66eeba52…`, client/hash unchanged.
- `reviewerI-run1.log:2-3`: Node v24.21.0, headless Chrome 159.0.8154.108, Playwright 1.62.1, React 19.2.8, pins 3/3, loaded/sealed client `9e2ac115…`; `:141-147`: 16 tests, 16 pass, 0 fail/cancel/skip/todo; `:139`: cleanup flags all clean, `sends:0`, no unexpected requests/errors/console.
- `reviewerL-live.log:1` runner `f2c1a8e0…`; `:8-9` served combo `02810572…` contains sealed client, old backup absent; `:16,18` browser combo matches; `:195-197` `SUMMARY results=36 pass=36 fail=0`, `promptRequests=0`, `composerFinalChips=0`, exit 0. `reviewerL-postcheck.log`: client `9e2ac115…`, runner `f2c1a8e0…`, state/spec match, fixture absent, no stray fixture dirs/processes.
- `reviewerL-skip.log`: without `INT004_LIVE=1` the live runner skips explicitly and makes no browser/host request or model call.
- Evidence files were not edited by this review; their hashes reconcile with the evidence branch (below).

## Evidence preservation (review item 1)

- Fetched `origin pr-evidence/int-004-links-f5ca4410` (head `9ebc559 docs: preserve INT-004 gate evidence and updated visuals`, 113 files). It contains `logs/hai-build-loop/INT-004-links.test.mjs`, `logs/hai-build-loop/INT-004-live.mjs`, the full `logs/hai-build-loop/INT-004/` raw evidence set (reviewers A–L, including `reviewerH-gates.md`, `reviewerI-*`, `reviewerL-*`), and updated root visuals/manifest: `manifest.json`, `assistant-{add,editor,saved,reopened}.png`, `markdown-{add,editor,saved}.png`, `visual.mjs`, `visual-rerun.log`, `walkthrough.mp4`.
- Evidence-branch digests match local/raw files: I-006 evidence `efacb290…`, I-008 evidence `bc4a3027…`, reviewerH gates `ef7ae392…`, reviewerL live log `7c06200f…`, I-006 runner `7700711a…`, live runner `f2c1a8e0…`, `reviewerI-run1.log` `7ee4c27d…`.
- Updated `manifest.json` records sealed plugin `client.js` `9e2ac115…`, branch `hai/INT-004-rendered-links`, `synthetic: true`, offline fixture, `sends: 0`, `unexpectedRequests: 0`, `failedRequests: 0`, `pageErrors: 0`, and artifact hashes.
- `devlogs.md:68-70` records the final sealed client `9e2ac115…`, gate results with evidence links to the `pr-evidence/int-004-links-f5ca4410` branch, the INT-003 wrapper-fix scope rationale, and the retained digests. Independently verified digests: `pins.sha256` `c6844fd5…`, I-006 runner `7700711a…`, live runner `f2c1a8e0…`, I-006 evidence `efacb290…`, I-008 evidence `bc4a3027…`, reviewerH gates `ef7ae392…`, reviewerL live log `7c06200f…`.

## PR #9 review dispositions

1. **Logs on the PR diff — resolved.** `ba8ff3d` removes all force-added `logs/hai-build-loop/INT-004*` files; `git diff origin/main...HEAD` has none tracked. The evidence is preserved out-of-band on `pr-evidence/int-004-links-f5ca4410` and its digests are recorded in tracked `devlogs.md`. Only the intended tracked `logs/hai-spec-loop/INT-004/*` spec-loop evidence remains in the PR diff.
2. **INT-003 wrapper-fix scope disclosure — resolved.** `devlogs.md:69` states the fix is included because INT-004's accepted live gate requires those regressions green and that wrapper chains are accepted fail-closed with wrapper fixtures in T-009 and I-006. PR #9's body also explains the pre-existing INT-003 live-DOM bug surfaced by the authorized live gate, the fail-closed shipped slot/OfficeBody chains, wrapper fixtures, and PDF/Office passing live; the accepted spec's I-008 live gate (`spec.md:325`, UC-024, INS-007) requires prior-intent live regressions green. Evidence: T-009 wrapper positives/negatives (98/98), I-006 tests 15–16 (16/16), live PDF/Office regressions (36/36).
3. **Local variable shadowing — resolved.** `visible` → `visibleRect` rename in `src/selection.ts` and rebuilt `client.js`; no remaining local `const visible`; module-level `visible()` predicate untouched. All gates re-verified on rebuilt sealed client `9e2ac115…`: T-009 (reviewerH + this review), I-006 round 3, I-007 round 3, I-008 round 3; test file unchanged.

No new issues arise from review-fix commit `ba8ff3d`.

## Findings and residual dispositions

No `CODE_BLOCKER`, `SPEC_CHANGE_REQUESTED`, or `HAI_CHANGE_REQUESTED` findings. No `WARN` requiring a fix. Non-blocking NITs carried/confirmed:

- **NIT (I-007 fixture-deps staging)** — `spec.md:323` command block omits the ignored `logs/hai-build-loop/M1-r1/fixture-deps` tree required by the tracked replay script. ReviewerH staged it unmodified from the sibling INT-003 worktree (`66eeba52…`), verified the failure path (`reviewerH-i007-failprobe.log`) and success cleanup (`reviewerH-i007-postcheck.log`), and kept script bytes `f54e9386…`. Documented in `devlogs.md:69`. Reproducibility/documentation only; no gate violation.
- **NIT (archived disposable live session)** — the host has no hard-delete RPC; the disposable session is archived, hidden from workspace grouping, and remains in the full `session/list` index (`reviewerL-live.log:192`; cleanup checks 1456 pre-existing sessions preserved, 0 missing). Host limitation, disclosed.
- **NIT (headless live visuals)** — I-008 ran headless Chrome against the real app; visual/accessibility/pointer feel remain manual human UX checks. Automated Add/editor/Save/reopen assertions passed.
- **NIT (file-chip live negative N/A)** — no file-reference chip/button existed in live content; image, link+image and code-toolbar negatives passed live, and the chip/button negative is covered by T-009 and I-006. Disclosed.
- **NIT (floats offline only)** — live I-008 exercised the active docked Markdown preview; floating/split variants are covered offline by I-006. Disclosed.
- **NIT (PR description snapshot)** — PR #9's body still shows the pre-review-fix `1dfc8948…` test-plan/test-output snapshot and reviewerG references, while `devlogs.md` and the evidence branch carry the final `9e2ac115…` results. Description-only; recommend refreshing the PR body when uploading this report. Not a tree or gate issue.

None of these violates a done-gate; the final verdict is therefore **PASS**, not warning-only.

## Verified hashes

- `client.js`: `9e2ac115065b78f194a68c01984741ef728a1789d249baca97d6326f8d0fbc27` (HEAD blob; before build = after build = after tests)
- `src/selection.ts`: `9c68f9a1f4383ddb1b8fe3c2b9003cf22a94f05a036d8c4bc83d3e3447f68129` (HEAD blob; unchanged by build/test)
- `test/selection.test.ts`: `5c0d90be3e07a086a3c1b0b083bc9dbf817c529cebbd56509477729584ef405f` (HEAD blob = worktree; unchanged from `f5ca441`)
- `.hai/state.yaml`: `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5`
- `spec.md`: `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177` (prefix L1–278 `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061`)
- `pins.sha256`: `c6844fd5edf4fb326ff9cadd2a2aaa404d49cc473aa6274b2917289ea63fc035`
- I-006 runner: `7700711aabff637a6824475b8ca5c14f537e868ff56bda73922e23c1154547eb`
- I-008 live runner: `f2c1a8e02584c3bd8032ebdc7c61f307450560c277c12b02770db3ec2e5dc0d8`
- I-006 evidence `integration-i006.md`: `efacb2909787d9153eb6740047500ec0d02c46ac5f013f8dbd649143f342b440`
- I-008 evidence `integration-i008.md`: `bc4a30277b93373acd9bd597f941d3335de85c7fce08c0e182856b7502cf0b88`
- reviewerH gates report: `ef7ae392defe51a3e50d3dc2653a58d756c152a26336767eef6e6ee00eb31217`
- reviewerL live log: `7c06200f88cfb358ac83a6d77199e8ee159c62facfe0d0e3d53f81c9e8bf94f4`
- reviewerI run log: `7ee4c27d14a1c1a68c574ba7a17384484efe994560df25a396dd3e570b5f1d8f`
- reviewerH gates log: `f662103e5d1a5f658d70469778b36f337097c302bd33a3f3a6098cb068f97594`
- reviewerH I-007 log: `41bc6060224fbb9e2cf215c3c5a040cffe7722c642b5e6d61c70a05226af712f`; tracked script `f54e9386e40b6a5e86f88091c3587132b3094aae8a8a5d692c2709d5ff47b008` (unchanged); fixture-deps tree `66eeba52e95cbeee4fbb0311e087e3441102b6b2dd537fe08713daf0cc4eb423`
- reviewerK T-009 raw log: `0be974572b1c2534e30bcfedec4123b68dc06e852465be544c39752fef702c2e`
- HEAD: `ba8ff3d5cb8cdeb34485dba93658cf8c2c526045` on `hai/INT-004-rendered-links`; base `03346e0573dbbf1f4fe95217d177fa585302793c`

## Cleanup of this review

- Only ignored `logs/hai-build-loop/INT-004/reviewerK-t009.log` and this `reviewerK-final.md` were created. No product, test, spec, `.hai`, fixture, or installed-plugin edits; no commit/push.
- `git status --porcelain` is empty; `client.js` remains `9e2ac115…`; no services, browsers, clones, or temp directories were started or left by this review. T-009 ran under outbound-IP deny with npm offline flags.

## Final verdict

**PASS** — INT-004 M1 is complete and green on the final sealed tree HEAD `ba8ff3d5…` with sealed `client.js` `9e2ac115065b78f194a68c01984741ef728a1789d249baca97d6326f8d0fbc27`. G-INT004-0..3 are all green on that same sealed client; review items 1–3 are resolved; evidence is preserved on `pr-evidence/int-004-links-f5ca4410` and recorded in `devlogs.md`; remaining residuals are non-blocking NITs. INS-009 (babysit PR #9) remains the lead's post-gate delivery action.
