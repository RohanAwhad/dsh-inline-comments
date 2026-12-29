# Integration evidence: INT-006 M1 (I-012 / I-013 / I-014)

**Result: FAIL** — G-INT006-1 PASS, G-INT006-2 PASS, G-INT006-3 FAIL on two
SPEC_CHANGE_REQUESTED findings (F-INT006-14 live PDF/Office wrapper, F-INT006-15
native Quote interception). Verdict and acceptance criteria:
`logs/hai-build-loop/INT-006/reviewer-gates-r2.md`. Round-1 evidence is preserved
under `logs/hai-build-loop/INT-006/round1/`; this file records the round-2 run.

## Environment

- Workspace: source_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`;
  worktree_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup`;
  branch `hai/INT-006-scroll-popup`; base_commit `eb097dc95e569b7c1e062c511d6358cb03c0ac31`;
  session `session-d1e4ef6b-ade7-4cdb-994f-85a0cdca9afa`.
- Tested HEAD: `decae54ae3e6efdf404493333b52eb43b49c9bb2`; index: 0 staged paths;
  worktree: `M client.js`, `M src/client.tsx`, `M src/selection.ts`,
  `?? test/scroll.test.ts`; `git diff --check` clean. Worktree identity verified
  before and after: `source_changes: []` (`r2-verify-before.json`,
  `r2-verify-final.json`).
- Tested product hashes/modes (`r2-hashes.txt`): `client.js` SHA-256
  `c301279d951df00da6fe41b590830e2cc69fde545e72ddbcdce4ba424bd7aac2` mode 664;
  `src/client.tsx` `a7634b2d...3489d1` mode 664; `src/selection.ts`
  `5ab35352...d4fff0` mode 664; new `test/scroll.test.ts` `6d7d6f67...80e69b`
  mode 600. Reviewer-owned runners: I-012 `f4a9ba74...9945a22` mode 664;
  I-013 wrapper `2b955d45...60cc442` mode 775; I-014 runner
  `34061168...f186d` mode 600; page-scroll probe `0adf8682...2bbf` mode 600.
  No package.json/lockfile, dependency/peer, DSH, API, storage, `.hai`, spec or
  devlogs change. No INT-007 product change.
- Authority: `.hai/state.yaml` SHA-256
  `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`,
  captured_through `2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`; spec.md SHA-256
  `5893b56e3aecc8c88ccdcf0b466d39466887cb8eb5001d26a7b9be176fb5647c` (v4);
  prefix lines 1–484 SHA-256 `29d01c17...1ab39ed`. No `.hai`/spec changes.
- Runtime: DSH `0.3.0-rc.5`; default Node `v24.24.0`; I-013 Node `v24.21.0`;
  Chrome `/usr/bin/google-chrome` `144.0.7559.96` SHA-256
  `a75e953f...b22f`; Chrome-for-Testing
  `/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome`
  `148.0.7778.96` SHA-256
  `adc1c21ceed5c2a67184766376fe816ac03e556cc0ca3f782e8212235fe05c6f`;
  Playwright `1.62.1`; React/ReactDOM `19.2.8`; Linux.
  Browser receipts: `r2-browser-hashes.txt`.
- Environment names present (never values): `CHROME_BIN`, `INT006_CFT_CHROME`,
  `INT006_LIVE`, `INT006_LIVE_RUN`, `INT006_CLIENT_SHA256`, `npm_config_offline`,
  `npm_config_audit`, `npm_config_fund`; `HAI_LEGACY_CLIENT` unset. The live
  `DEEPSEEK_API_KEY` was read silently from `~/.dsh/.env` and written only to
  the isolated `$DSH_HOME/.env` (mode 600); no value was logged or retained.
- Offline: I-012/I-013 only, no HTTP listener, no live model/Send. Live: I-014
  under `INT006_LIVE=1`; authorization INS-012/H22/H23, SD-028/SD-029.

## Fixture

- I-012: route-fulfilled origin `https://int006-scroll.invalid` only, offline
  `true`, serviceWorkers `block`, WebSocket routes closed, no server; real built
  client, React 19.2.8 fixture host, 7 audited pages; staged fixture-deps
  manifest 86 files / tree digest
  `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28`
  (`r2-i012.log:2`).
- I-013: disposable clone of the worktree on branch
  `hai/INT-003-rendered-sidebar-comments`, copied sealed client/deps/prior
  inputs; public-npm DSH 0.2.0-rc.2 peers and reconstructed rc2/rc5 pins
  hash-verified; Node v24.21.0; Chrome 144 for suites (1),(3),(4), CfT 148 for
  rendered suite (2); all temp copies under `/tmp/int006-prior.*` removed on
  exit (`r2-prior-behavior.log:1597`).
- I-014 final run (run5): temporary `DSH_HOME` `/tmp/int006-live-home-P5GwEy`
  and custom profile `int006live` initialized from the shipped web template;
  profile package linked to the worktree; overlay from the worktree patch;
  disposable fixture workspace `/tmp/int006-live-fixture-qPRScS`; fixture
  hashes `README.md=603be34a...`, `code.ts=50a2e2d1...`,
  `plain.txt=3098e42b...`, `report.pdf=65182197...`,
  `report.docx=b98c316d...` (`reviewer-live-run5.log:6`); dedicated loopback
  port `41323` (`--no-open`, not 3080); disposable session
  `session-cda3b139-e485-4982-8119-7c4771067366`; workspace
  `4483b640-c9f6-406a-819a-b068d228fbd2`; browser profile captured and removed.
- Cleanup scope: I-012 browser/profile/temp; I-013 temp clone; I-014 host
  process group, browser/profile, temp DSH_HOME/profile, fixture, disposable
  session/workspace, dedicated port. All run-owned.

## Commands and results

| Command | Exit/result | Evidence |
|---|---|---|
| `worktree.py verify --worktree-root "$PWD"` | OK, `source_changes: []` before/after | `r2-verify-before.json`, `r2-verify-final.json` |
| `sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256` | 2/2 OK | `r2-prior-behavior.log:1-2`; `r2-i012.log:5` |
| `CHROME_BIN=/usr/bin/google-chrome npm run check` | exit 0 | `r2-check.log` |
| `npm run build` twice | exit 0 both; `client.js` stable `c301279d...` | `r2-build-1.log`, `r2-build-2.log`, `r2-client-sha-1.txt`, `r2-client-sha-2.txt` |
| `CHROME_BIN=/usr/bin/google-chrome npm test` | 116 tests / 116 pass / 0 fail/cancelled/skipped/todo | `r2-test.log:121-127` |
| `INT006_CLIENT_SHA256=c301... node --test --test-reporter=tap logs/hai-build-loop/INT-006-scroll.test.mjs` | 8 tests / 8 pass / 0 fail/cancelled/skipped/todo | `r2-i012.log:2,5-67,72,74-80` |
| `bash logs/hai-build-loop/INT-006-prior-behavior.sh` | exit 0; 88 prior cases (4+7+44+8+8+16+12), zero fail/cancel/skip/todo | `r2-prior-behavior.log:72,119,597,674,733,1020,1123,1221,1316,1465,1588,1596-1598` |
| `node logs/hai-build-loop/INT-006-page-scroll-probe.mjs` (real page/window scroll, Chrome 144) | exit 0; captured target `document`; `scrollTouchesOwner` true for document/window/documentElement/body, false for unrelated; page scroll 0→500→800 | `r2-page-scroll-probe.log:1-28` |
| `INT006_LIVE=1 ... node logs/hai-build-loop/INT-006-live.mjs` (run5) | process exit 1; 54 checks / 46 pass / 8 fail (2 native Quote, 6 PDF/Office/zoom-blocked) | `reviewer-live-run5.log:1-11,14-16,71-72,75,80-173`; JSON `reviewer-live-run5.json` |
| final state/isolation check | no run-owned processes/temp; 3080 still the user's listener; worktree unchanged | `r2-final-isolation-check.log`; `r2-hashes.txt` |

I-012/I-013 case-count table (required totals): I-012 8/8; I-013 I-003 4/4,
I-004 7/7, I-005 5/5 + 4/4 + 18/18 + 6/6, rendered rc2 8/8, rendered rc5 8/8,
INT-004 16/16, INT-005 12/12 → 88/88. I-013 CfT probe recorded hash 148
(`r2-prior-behavior.log:5-6`), and the rendered logs record Chrome
`148.0.7778.96` (`prior-rendered-rc2.log:2`, `prior-rendered-rc5.log:2`). The
wrapper recorded 36 run-owned adaptations and the exact unified diff
(`prior-adaptations.md`, `prior-adaptations.diff` SHA-256
`1dd55f44...df08`); new round-2 adaptations are the INT-004 title/fixture
(`ordinary-button`) and the CfT rendered-browser probe. The INT-004 staged diff
changes only the authorized title words/negative fixture plus the sealed SHA,
env token and client-id substitutions; the other 15 top-level tests are
unchanged. Pins/peers hashes: `prior-pins-and-peers.sha256`,
`prior-reconstructed-pins.sha256`, `prior-cft-probe.log`. Receipt hashes:
`prior-adaptations.diff` `1dd55f44...df08`, `prior-adaptations.md`
`e7e488c3...14653`, `prior-pins-and-peers.sha256`
`22d951c3...37ee37`, `prior-reconstructed-pins.sha256`
`4c206191...4d995`, `prior-cft-probe.log` `40bf4ab1...353b3`,
`prior-pin-shapes.log` `5f2543d5...cd728b`.

## Use cases

| Spec use case | Execution method | Expected | Actual | Result | Evidence |
|---|---|---|---|---|---|
| UC-037 chat scroll | Live run5 real pointer drag in a real assistant response, real chat wheel | one Add tracks visible selection/hittable, exact quote, zero pre-Save writes/Send | one Add; scroll delta -40 tracked -40; editor quote exact; Save one chip; no Send | PASS live (I-012 PASS) | `reviewer-live-run5.log:80,85,88-93`; `r2-i012.log:13` |
| UC-038 preview scroll | Live run5 Markdown/Code/Plain/PDF/Office previews, real drags/wheels | one Add anchored in every supported preview | Markdown/Code/Plain PASS with geometry; PDF/Office no Add (`data-textpreview-content` wrapper) | FAIL live (PDF/Office); PASS offline I-012 | `reviewer-live-run5.log:103-139,142-157`; `r2-i012.log:24,33,42` |
| UC-039 offscreen hide/restore | Live chat/Markdown/Code/Plain; PDF/Office blocked | hidden not dismissed; same pending action restored | chat/Markdown/Code/Plain PASS; PDF/Office not offered | PARTIAL live; offline PASS | `reviewer-live-run5.log:87,111,126,138`; `r2-i012.log:51` |
| UC-040 invalidation/owner/zoom/stale click | Live clear/stale click/resize/file switch; PDF/Office zoom blocked; I-012 covers zoom/mode/content | stale Add inert; dismissal; no revive | clear/stale/resize/file-switch PASS; PDF/Office zoom blocked by missing Add | PARTIAL/FAIL live; offline PASS | `reviewer-live-run5.log:94-96,115,148,157`; `r2-i012.log:59` |
| UC-041 preservation/native parity | Live native Quote presence/hittability/behavior; live editor/Save/Edit/source; I-012/I-013 plugin preservation | native Quote appears, is not intercepted, behaves as shipped; plugin behavior preserved | native Quote visible but `hittable:false`, hit is `.dic-button` in plugin UI; plugin preservation PASS | FAIL live (native Quote); PASS plugin-side | `reviewer-live-run5.log:80-81,89-91,97-100`; screenshot; `r2-i012.log:67`; `r2-prior-behavior.log` 88/88 |
| UC-042 live env-gated | I-014 isolated DSH 0.3.0-rc.5 host, CfT 148, served sealed bytes, cleanup | green live acceptance + cleanup | all isolation/served/assistant/scroll/editor/cleanup checks PASS; 8 required live checks FAIL (above) | FAIL gate | `reviewer-live-run5.log:14-16,71-72,80-173`; `reviewer-live-run5-host.log:1-4` |

## Live calls and timings

- Final gate run (run5): provider `deepseek-official`, model `deepseek-flash`
  (`assistantEventInfo` and `modelSelection`), one prompt request
  `6af34e46-ab0b-4174-a615-6b99bd9cc03d` / rpc `03dc9ad0-...`, session
  `session-cda3b139-...`, assistant message `bfb68982-...`, seq 19, elapsed
  `21273 ms`, tokens uncached/input 4108, output 4438, cacheRead 9344,
  cacheWrite 0; response length 9262 chars; no comment Send (`promptRequests=1`)
  (`reviewer-live-run5.log:25,70-75,159`).
- Run5 live assertions: 46/54 pass; only failures are native Quote
  overwrite/interception and PDF/Office `Add` absence (with dependent PDF/Office
  scroll/zoom blocked). Cleanup: browser/profile/host/fixture/DSH_HOME removed,
  port 41323 free, no stray, active profile/3080/main client unchanged
  (`reviewer-live-run5.log:165-166`).
- Failed attempts (recorded, not gate results): run1 no model call, browser
  boot blocked by a reviewer-added host-resolver flag (`reviewer-live-run1.log:11-12,19`);
  run2 one prompt `542273a7-...`, elapsed 10656 ms, 1 comment-free response,
  then native Quote click interception/timeout before previews
  (`reviewer-live-run2.log:27,60,76-92`); run3 one prompt `b2558509-...`, model
  made 10 read-only tool steps and returned translated Chinese prose, so the
  English-marker wait could not finish; runner killed and isolated temp/host
  manually cleaned; preserved session evidence under
  `run3-translated-session/` (`runner-partial.log:1,21,24,27`;
  `assistant-summary.txt:1-4`); run4 one prompt `a06bf232-...`, elapsed 16713 ms,
  52 checks/43 pass/9 fail (real blockers plus a code-preview scroller-detection
  harness gap), superseded by run5 with the fixed scroller probe
  (`reviewer-live-run4.log:88-90,114,133-135,142-144,153-154`; `reviewer-live-run4.json`).
  No attempt sent a comment; each prompt count remained 1. Run5's live browser
  console showed 7 resource-404 messages with no failed requests or page errors
  and clean host log (`reviewer-live-run5.log:160`; `reviewer-live-run5-host.log:1-4`).
- Note: `reviewer-live-run5.json`'s top-level `exitCode` field records only the
  runner's catch state (0); the process exited 1 and the log SUMMARY/FAIL lines
  record 8 failed assertions. Raw log is authoritative.

## Log review

- `logs/hai-build-loop/INT-006/r2-test.log:121-127`: 116/116 pass, no
  fail/cancel/skip/todo.
- `logs/hai-build-loop/INT-006/r2-i012.log:2`: sealed client, pins, fixture
  tree, Chrome 144/React 19.2.8, origin, offline, serviceWorkers, servers 0;
  `:5-67`: eight named cases ok; `:72`: browser closed, pid dead, profile
  removed, 7 pages, sends 0, unexpected/failed/socket/pageErrors/console 0;
  `:74-80`: TAP summary 8/8.
- `logs/hai-build-loop/INT-006/r2-prior-behavior.log:3-7,72,119,597,674,733,1020,1123,1221,1316,1465,1588,1596-1598`:
  sealed SHA `c301...`, Node v24.21, Chrome 144/CfT 148 probe, fixture digest,
  88/88, zero fail/cancel/skip/todo, cleanup removed. Wrapper logged the
  documented Linux netns fallback; offline contexts/routes/WebSocket audits
  stayed intact (e.g. `prior-003.log`).
- `logs/hai-build-loop/INT-006/reviewer-live-run5.log:14-16,71-72,80-173`:
  browser CfT hash/API; served combined plugin bytes contain sealed
  `c301...` and not main `631991...`; isolated profile one row; one model call;
  live Add/scroll/offscreen/editor/source/native-present checks; explicit
  FAILs for native Quote and PDF/Office. PDF/Office wrapper facts:
  `bodyParentTag=DIV`, `data-textpreview-content=true`,
  `bodyParentIsOwner=false`, `directBodyChildren=0`,
  `contentWrapperPresent=true`, `contentWrapperCount=1`
  (`reviewer-live-run5.log:143,152`).
- `logs/hai-build-loop/INT-006/reviewer-live-run5.log:165-166` and
  `r2-final-isolation-check.log`: cleanup complete, port 41323 free, host dead,
  profile/fixture/DSH_HOME removed, no stray processes, 3080 listener unchanged,
  active profile hashes and main client unchanged, worktree unchanged.
- `logs/hai-build-loop/INT-006/reviewer-live-run5-host.log:1-4`: only startup
  URL (token redacted) and two DeepSeek model-listing lines; no errors/warnings.
- I-012/I-013 and live logs: no live model call in offline gates; no comment
  Send anywhere; no HTTP listener in I-012/I-013.

## Failures and retries

1. Round-1 F-INT006-01 (duplicate document/window scroll listener) is fixed:
   exactly one document capture `scroll` listener in
   `src/selection.ts:1049`, removed at `:1058`, no window scroll listener in
   source or built client; page/window semantics verified on real Chrome 144
   (`r2-page-scroll-probe.log`), and all prior suites now pass 4/7/5/4/18/6.
2. Round-1 F-INT006-02 (Chrome 144 lacks `Map.prototype.getOrInsertComputed`) is
   resolved for the rendered prior suite with hash-verified CfT 148 and API
   probe; 8/8 rc2 + 8/8 rc5 (`prior-rendered-rc2.log`, `prior-rendered-rc5.log`).
3. Round-1 F-INT006-03 (stale INT-004 chip negative) is resolved with the
   authorized `ordinary-button` run-owned adaptation; 16/16 with other 15 tests
   unchanged (`prior-adaptations.diff`; `r2-prior-behavior.log:1465`).
4. Reviewer harness failures (not product): run1 host-resolver flag blocked
   loopback (`reviewer-live-run1.log:11-12`); run2 used a non-existent
   `selectionState.present` in two composite checks (raw actuals showed the
   expected behavior) and the native Quote click was allowed to time out; run3
   response was Chinese/tool-using and didn't match the English marker;
   run4 code-preview scroller detection ignored the inner
   `[data-code-block-content]` scrollport. Each was corrected and rerun; only
   run5 is the final gate evidence. Run3's isolated host/temp cleanup was
   manual; final isolation check confirms none remain.
5. Remaining product/spec failures are not retried: live PDF/Office selection
   never offers Add (DSH 0.3 PreviewFrame content wrapper) and the plugin Add
   overlay intercepts the native Quote button on the same chat selection.

## Residual human UX checks

- The native Quote overlap is captured in
  `reviewer-live-run5-native-quote-overlap.png` (SHA-256 `296dc5e1...`); human
  inspection can confirm the Add button visually covers the Quote pill. This is
  the F-INT006-15 blocker, not merely a human-UX residual.
- PDF/Office live Add/scroller behavior remains unverified because selection
  never reaches Add (F-INT006-14); PDF/Office zoom invalidation is covered
  offline by I-012 but not live.
- All other live checks were executed programmatically with real pointer
  drags/wheels, served-byte/model/cleanup receipts; no additional visual-only
  claims are made.

## Cleanup

- I-012: `browserClosed:true`, pid dead, `profileRemoved:true`, 7 pages closed,
  no listener, no Send (`r2-i012.log:72`).
- I-013: temp `/tmp/int006-prior.7t0Exf` removed on exit 0
  (`r2-prior-behavior.log:1597`).
- I-014 run5: browser closed, profile removed, host pid 1424979 dead, port
  41323 free, fixture/DSH_HOME removed, stray 0, active profile/3080/main
  unchanged, worktree status unchanged (`reviewer-live-run5.log:165-166`).
- Final independent check: no `int006live`/INT-006 live/prior processes, no
  `/tmp/int006-live-*` or `/tmp/int006-prior.*` paths; only the user's 3080
  listener remains (`r2-final-isolation-check.log`).
