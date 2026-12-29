# Integration evidence: INT-006 M1 (I-012 / I-013 / I-014)

**Result: FAIL (blocked).** G-INT006-1 PASS, G-INT006-2 FAIL, G-INT006-3 not run. Reviewer verdict and
findings: `logs/hai-build-loop/INT-006/reviewer-gates.md`. All evidence below was produced or verified by
the independent reviewer; builder evidence was treated as untrusted.

## Environment

- Workspace: source_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`; worktree_root
  `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup`; branch
  `hai/INT-006-scroll-popup`; base_commit `eb097dc95e569b7c1e062c511d6358cb03c0ac31`.
- Tested HEAD: `c1de894a8d90512494b7208c9c974fd635c1dcf5`; index: 0 staged paths; worktree:
  `M client.js`, `M src/client.tsx`, `M src/selection.ts`, `?? test/scroll.test.ts`
  (`reviewer-hashes.txt`). `git diff --check` clean.
- Hashes/modes (from `reviewer-hashes.txt`): sealed `client.js` sha256
  `caa5d1669bef729d696f67f8416efa16960cb01ea63e55b25544f31769f44380` mode 664; `src/selection.ts`
  `3c3b85b5...30a484` 664; `src/client.tsx` `a7634b2d...3489d1` 664; new `test/scroll.test.ts`
  `81bccd95...eb3968` 600; reviewer I-012 runner (mode 664) `f4a9ba74...e9945a22`; reviewer I-013 wrapper
  (mode 775) `a614b904...60cc442`; `.hai/state.yaml` `c116ca1c...0c2891c4` 664; `spec.md`
  `0fa09d69...0fcbeb` 664 (484-line preserved prefix `29d01c17...1ab39ed`).
- State: SHA-256 `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`, captured_through
  `2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`; worktree verification before/after matched the four workspace
  fields and `source_changes: []` (`reviewer-verify-final.json`).
- Runtime/service versions: DSH CLI `0.3.0-rc.5`; component/I-012 Node `v24.24.0`; I-013 replay Node
  `v24.21.0`; Chrome `/usr/bin/google-chrome` `144.0.7559.96`; Playwright `1.62.1`; React/ReactDOM
  `19.2.8`.
- Environment variable names present (no values): `CHROME_BIN`, `INT006_CLIENT_SHA256`, `npm_config_offline`,
  `npm_config_audit`, `npm_config_fund`; `HAI_LEGACY_CLIENT` unset.
- Offline mode for I-012/I-013; no HTTP listener, no live DSH/model/Send. I-014 live was not run because
  I-013 has blocking findings and the sealed client must change (INS-012 live authorization noted, not
  consumed).

## Fixture

- INT-006 pins verified first: `sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256` → 2 OK
  (`prior-behavior.log:1-2`, `reviewer-i012.log:5`); shape predicates for `useTextInteraction` and
  `QuoteSelectionAction` asserted in I-012.
- Staged React 19.2.8 fixture-deps reused from `logs/hai-build-loop/M1-r1/fixture-deps`; manifest
  `logs/hai-spec-loop/INT-005/fixture-deps.sha256` verified 86 files and tree digest
  `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28`
  (`reviewer-i012.log:2`, `prior-behavior.log:5`).
- I-012 fixture: route-fulfilled origin `https://int006-scroll.invalid` only, `offline: true`,
  `serviceWorkers: 'block'`, WebSocket routes closed, no server; real built client, real React host,
  draft bridge, chat assistant row + scroll container, sidebar Markdown dock/float, code, plain text,
  PDF and Office zoom-scrollport fixtures; 7 real browser pages, each audited.
- I-013 fixture: disposable clone of the worktree on branch `hai/INT-003-rendered-sidebar-comments`;
  copied sealed client, `node_modules`, `.hai/node_modules`, fixture-deps, prior inputs and hidden
  assets; public-npm DSH 0.2.0-rc.2 peer packages (7 packages) and reconstructed legacy pins
  (0.2.0-rc.2 / 0.2.1-rc.5) hash-verified; 14 pinned artifacts recorded in
  `prior-pins-and-peers.sha256` and `prior-reconstructed-pins.sha256`. All temp copies under
  `/tmp/int006-prior.*` were run-owned and removed.
- Cleanup scope: browser/context/profile/temp, no DSH host, port, fixture workspace/session, or user
  3080 profile was created or touched.

## Commands and results

| Command | Exit/result | Evidence |
|---|---|---|
| `worktree.py verify --worktree-root "$PWD"` | OK, source_changes [] | `reviewer-verify-final.json` |
| `sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256` | 2 OK | `prior-behavior.log:1-2`; `reviewer-i012.log:5` |
| `CHROME_BIN=/usr/bin/google-chrome npm run check` | exit 0 | `reviewer-check.log` |
| `CHROME_BIN=/usr/bin/google-chrome npm run build` | exit 0, client stable `caa5d166...` | `reviewer-build.log`; `reviewer-hashes.txt` |
| `CHROME_BIN=/usr/bin/google-chrome npm test` | 116 tests, 116 pass, 0 fail/cancel/skip/todo | `reviewer-test.log:121-127` |
| `INT006_CLIENT_SHA256=caa5... CHROME_BIN=/usr/bin/google-chrome node --test --test-reporter=tap logs/hai-build-loop/INT-006-scroll.test.mjs` | 8 tests, 8 pass, 0 fail/cancel/skip/todo | `reviewer-i012.log:74-80`; raw log |
| `bash logs/hai-build-loop/INT-006-prior-behavior.sh` | exit 1: blocked at I-003 suite 4 tests / 1 pass / 3 fail; remaining 84 cases not run | `prior-behavior.log:96,183-186,192`; `prior-003.log:115-118` |
| Diagnostic only (not a gate): throwaway replay with client c9ea (`window` scroll listener removed) for 44-suite + rendered rc2; sealed-client replay for rendered rc2 case 1 and INT-004/INT-005 | 44/44 INT-001/002 suites pass; rendered rc2 2 pass/6 fail (Chrome API; sealed case 1 fails identically); INT-004 15/16 (stale chip negative); INT-005 12/12 | `diagnostic-prior-replay-patched-listener.log`; `diagnostic-rendered-rc2-getOrInsertComputed.log`; `diagnostic-int004-links.log`; `diagnostic-int005-file-math.log` |
| `INT006_LIVE=1 ... logs/hai-build-loop/INT-006-live.mjs` | not run (blocked) | see Live calls |

## Use cases

| Spec use case | Execution method | Expected | Actual | Result | Evidence |
|---|---|---|---|---|---|
| UC-037 chat scroll | I-012 real pointer drag + wheel; I-014 not run | one Add tracks/hittable, exact quote, zero pre-Save writes/Send | I-012 case passes | PASS offline | `reviewer-i012.log:13` |
| UC-038 preview scroll + PDF/Office scrollport | I-012 Markdown dock/float, code, plain, PDF/Office dock/float; I-014 not run | one Add, anchored, no dismissal/write/Send | I-012 cases pass | PASS offline | `reviewer-i012.log:24,33,42` |
| UC-039 offscreen hide/restore | I-012 chat, preview, PDF scrollport hide and scroll-back | hidden not dismissed; same Add restored | I-012 case passes | PASS offline | `reviewer-i012.log:51` |
| UC-040 invalidate/change owner after scroll | I-012 clear/change/owner/file/mode/hide/detach/loading/PDF zoom/mode/content/failure + stale click | dismiss, stale inert, no revive | I-012 case passes offline; prior UC-002 replay step blocked at I-013 items | PASS offline / blocked replay | `reviewer-i012.log:59`; `prior-behavior.log:96-192` |
| UC-041 preservation + native parity | I-012 plugin-side preservation; I-014 native Quote not run | prior behavior, no duplicate UI, cleanup, native Quote unchanged | plugin-side I-012 passes; live native Quote not verified | PARTIAL (live blocked) | `reviewer-i012.log:67` |
| UC-042 live env-gated | I-014 | isolated DSH rc.5 + sealed client, all flows, cleanup | not run (upstream blockers) | BLOCKED | `reviewer-gates.md` |

Prior-replay count table (I-013; 88 required):

| Suite | Required | Observed (sealed client gate run) | Status |
|---|---|---|---|
| INT-003-prior-behavior: I-003 codec | 4 | 4 tests / 1 pass / 3 fail | BLOCKED (F-INT006-01) |
| INT-003-prior-behavior: I-004 sidebar | 7 | not run (wrapper stopped) | not run |
| INT-003-prior-behavior: I-005 suites | 5/4/18/6 | not run (wrapper stopped) | not run |
| INT-003-rendered rc2 | 8 | not run in gate; diagnostic 2 pass / 6 fail (Chrome API, F-INT006-02; sealed case 1 fails identically) | blocked |
| INT-003-rendered rc5 | 8 | not run | not run |
| INT-004-links | 16 | not run in gate; diagnostic 15 pass / 1 fail (stale chip negative, F-INT006-03) | blocked |
| INT-005-file-math | 12 | not run in gate; diagnostic 12 pass / 0 fail | not run in gate |

Diagnostic 44-suite confirmation after removing only the duplicate window scroll listener (throwaway
client c9ea, NOT sealed): `diagnostic-prior-replay-patched-listener.log:115-117` I-003 4/4,
`:593-595` I-004 7/7, `:670-672` I-005 5/5, `:729-731` 4/4, `:1016-1018` 18/18, `:1119-1121` 6/6.
This proves the I-013 blocker at item (1) is isolated to F-INT006-01; it is not usable as gate evidence.

## Live calls and timings

- No live model call, no Send, no live DSH host, no isolated port, no browser profile/session, no
  screenshots. I-014 (`INT006_LIVE=1`) was not executed: G-INT006-2 has a CODE_BLOCKER that requires a new
  sealed `client.js`, plus two SPEC_CHANGE_REQUESTED items; the live gate is blocked and reported as such
  (not passed). `~/.dsh`/profile `web`, port 3080 and main checkout were untouched.
- I-012/I-013 timings: component gates ~4 s; I-012 run ~12.6 s (8/8); I-013 wrapper attempt ~seconds to
  first failure, with diagnostic staging ~1-2 min per suite run. Raw durations in TAP logs.

## Log review

- `logs/hai-build-loop/INT-006/reviewer-test.log:121-127`: 116 tests / 116 pass / 0 fail / 0 cancelled /
  0 skipped / 0 todo.
- `logs/hai-build-loop/INT-006/reviewer-i012.log:2`: sealed client, pins, fixture tree, Chrome/PW/React
  versions, origin, offline, serviceWorkers, servers 0; `:5-67` eight named cases ok; `:72` browser closed,
  pid dead, profile removed, pages 7, sends 0, unexpectedRequests 0, failedRequests 0, sockets 0,
  pageErrors 0, console 0; `:74-80` TAP summary 8/8.
- `logs/hai-build-loop/INT-006/prior-behavior.log:1-5`: pins OK, sealed SHA, Node/Chrome, fixture digest;
  `:96,105,113` first failure (same at `:134,163`); `:183-186` 4 tests / 1 pass / 3 fail; `:192` wrapper
  fails. `:86` records Linux netns wrapper unavailable; Playwright offline contexts/routes/socket audits
  preserved (`:123-593` etc.).
- `logs/hai-build-loop/INT-006/prior-003.log:20` VM line, `:28,57,86` failing cases,
  `:115-118` 4 tests / 1 pass / 3 fail.
- `logs/hai-build-loop/INT-006/diagnostic-prior-replay-patched-listener.log:3` c9ea throwaway client,
  `:85,115-117` I-003 4/4, `:123,593-595` I-004 7/7, `:601,670-672,729-731,1016-1018,1119-1121` I-005
  5/4/18/6, `:1130,1246-1249` rendered rc2 2 pass/6 fail; `:3` also records I-013 sealed line for the
  diagnostic only.
- `logs/hai-build-loop/INT-006/diagnostic-rendered-rc2-getOrInsertComputed.log:3,6`: PDF fixture
  `failed: this[#methodPromises].getOrInsertComputed is not a function`, spans 0, waitPdfReady timeout;
  `logs/hai-build-loop/INT-006/reviewer-chrome-api-probe.log:3-4`: required Chrome 144
  `getOrInsertComputed` undefined vs Chrome-for-Testing 148/151/161 function.
- `logs/hai-build-loop/INT-006/diagnostic-int004-links.log:62,69,158-161`: `file-chip-button` 1 Add vs 0
  expected, 16 tests / 15 pass / 1 fail; `diagnostic-int005-file-math.log:115-118`: 12/12.
- `logs/hai-build-loop/INT-006/prior-adaptations.md:1-34`: all 34 recorded run-owned adaptations
  (client-id, Linux paths, offline wrapper, archive post-substitutions, sealed digest/env constants, pin
  manifests); `prior-adaptations.diff` (351 lines) is the exact unified diff. Pins/peer hashes:
  `prior-pins-and-peers.sha256:1-12`, `prior-reconstructed-pins.sha256:1-11`. No tracked prior
  tests/scripts/worktrees were edited; the only test-content replacement is the contracted UC-002 scroll
  step (`prior-adaptations.md:12`).
- Both I-012 and I-013 used route/socket audits, `offline: true`, `serviceWorkers: 'block'`, zero HTTP
  listeners; no unexpected request, failed request, WebSocket, page error, or console warning/error in
  I-012. The I-013 failure is a real assertion failure, not an environment/log noise issue.

## Failures and retries

1. Reviewer wrapper staging attempt 1: pin-shape probe incorrectly required rc5-only needles
   (`lU`, `cU`, …) in the public rc2 web shell; corrected the probe to the rc2 shell's actual markers
   (`DockLayout`, `MarkdownText`, `CodeBlock`, `function a2(`). Reviewer harness bug, no product impact.
2. Attempt 2: `cp -cR` adaptation count expected 3, found 4; corrected to 4. Reviewer harness bug.
3. Attempt 3: `INT004_CLIENT_SHA256` env token replacement count expected 1, found 2 (3 token
   occurrences); corrected to replace the token 3× in each runner. Reviewer harness bug.
4. Attempt 4 (gate run): I-003 4 tests → 1 pass / 3 fail, blocking finding F-INT006-01. Remaining
   I-013 suites were not run by the wrapper because it preserves failure and stops.
5. Diagnostic runs (throwaway, not gates) on sealed client and on client c9ea with the window listener
   removed surfaced F-INT006-02 (rendered rc2 PDF Chrome API) and F-INT006-03 (INT-004 stale chip
   negative). Failed attempts were not erased; the raw logs above record them. No weakening, skipping,
   or silent omission of required cases was applied.
6. I-014 was not attempted, so no live failure/retry exists.

## Residual human UX checks

- All I-014 live checks remain unverified due to the blocked gate: real DSH 0.3.0-rc.5 host with isolated
  profile/port and served sealed plugin bytes; native **Quote text** coexistence, non-interception and
  unchanged behavior; real chat and document-preview pointer selections and scroll geometry on the
  installed host; editor/Save/chip/restore live paths; live cleanup and user-3080 isolation; screenshot
  inspection. Offline I-012 covers plugin-side behavior programmatically only. These are residual/blocked,
  not claimed as passed.

## Cleanup

- I-012: browser closed (`browserClosed: true`, pid not alive), Playwright profile removed
  (`profileRemoved: true`), 7 pages closed; no HTTP listener was started; staged fixture-deps was reused
  read-only.
- I-013 wrapper: all `/tmp/int006-prior.*` run-owned clones/replays removed on success/failure via trap
  (`cleanup: removed ...`); no leftover `/tmp/int006-prior.*`. Diagnostics: throwaway clone
  `/tmp/int006-diag` and kept `/tmp/int006-prior.yXbF88` removed; our temp logs copied into this
  evidence directory and root temp files cleaned. Unrelated pre-existing `/tmp/int006-*` files and the
  sibling INT-007 Chromium process (PID 1312355, `INT-007/reviewer-i011-live.mjs`) were left untouched.
- No DSH host, browser, fixture workspace/session, custom `DSH_HOME`/profile, or port was created for
  I-014; port 3080 and `/home/rohan/.dsh/profiles/web` were not touched.
- Worktree product diff and sealed client hash were unchanged by review; `git status --short --branch`
  shows only the builder's tree (`M client.js`, `M src/client.tsx`, `M src/selection.ts`, `?? test/scroll.test.ts`).
