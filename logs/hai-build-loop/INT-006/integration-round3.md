# Integration evidence: INT-006 M1 (round 3, spec v6)

**Result: FAIL** — G-INT006-0 PASS, G-INT006-1 PASS, G-INT006-2 **FAIL**
(I-012 13/13 PASS; I-013 stops at INT-004-links 11/16 with 5 stale
assistant-chat popup-geometry assertions, INT-005 not reached), G-INT006-3
PASS 56/56 with live PDF/Office explicitly deferred, G-INT006-4 not opened.
Blocking finding: **F-INT006-17 (SPEC_CHANGE_REQUESTED)**; see
`logs/hai-build-loop/INT-006/reviewer-gates-r3.md`. Round-2 evidence is
preserved at `logs/hai-build-loop/INT-006/integration-round2.md`.

## Environment

- Workspace: source_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`;
  worktree_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup`;
  branch `hai/INT-006-scroll-popup`; base_commit `eb097dc95e569b7c1e062c511d6358cb03c0ac31`;
  session `session-d1e4ef6b-ade7-4cdb-994f-85a0cdca9afa`.
- Tested HEAD: `633ef811b218e9d9f0702f08d7eb5e3bdc43d6da` (merge of
  `origin/main` `417a9641e0d2d875635d9c03109cd8bbd2a23764`, preserving sibling
  INT-007); index: 0 staged paths; worktree: `M client.js`, `M src/client.tsx`,
  `M src/selection.ts`, `?? test/scroll.test.ts`; `git diff --check` clean.
  Verified before/after with `worktree.py verify`: `source_changes: []`
  (`reviewer-r3-verify-final.json`; snapshot `reviewer-r3-final-snapshot.txt`).
- Tested product hashes/modes (`reviewer-r3-final-snapshot.txt`): `client.js`
  SHA-256 `5dceaac16dfe04234fc38fc79b997cc54d473b90b4e0400bcc4e64c74798ad80`
  mode 664 (stable across two builds); `src/client.tsx`
  `78266da10a01a4cc98c6f38dd53557c8934a94c0a2f2eb1f05f26273a0e1508b` mode 664;
  `src/selection.ts`
  `dd27320ab4256c05d72b3c6ae8870ef22586dc8f16c7026ad10d857e172bb6ce` mode 664;
  new `test/scroll.test.ts`
  `7bc4e85eca87f8f491d2bf11957eec0cbfa54c7318c8d3f6097e95ca38d67a1d` mode 664.
  No package.json/lockfile, dependency/peer, DSH, API, storage, `.hai`, spec or
  devlogs change; no INT-007 product/test change (sibling link/chip/PreviewFrame
  and Office-native-slot tests are in the 134-test baseline).
- Reviewer-owned runners: I-012 `logs/hai-build-loop/INT-006-scroll.test.mjs`
  `1871d02afab262769a73d3b420943fd9ec7ed302f63298292f6b8db0bfec4e87` mode 664;
  I-013 wrapper `logs/hai-build-loop/INT-006-prior-behavior.sh`
  `2b955d4568080e73fca1bc1a98a92b787eb3f0453a44712d7848f9de1d6e6aff` mode 775
  (unchanged from round-2 accepted adaptations); I-014
  `logs/hai-build-loop/INT-006-live.mjs`
  `951193106ace181ef8c9aee99418f308fcd7a0f36f34be7e6cb70cf5d669ae9c` mode 600.
- Authority: `.hai/state.yaml` SHA-256
  `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`,
  captured_through `2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`; spec.md SHA-256
  `ffe939c2345f2b8d502c0c9b0364ce5e65d42d5b8d41dd3a10a536679e383888` (v6);
  prefix lines 1–484 SHA-256
  `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`.
  INT-006 pins `sha256sum -c` OK (2/2): `rc5-030-chat-useTextInteraction.js`
  and `rc5-030-message-quotes.js`.
- Runtime: DSH `0.3.0-rc.5`; default Node `v24.24.0`; I-013 Node `v24.21.0`;
  `/usr/bin/google-chrome` `144.0.7559.96` SHA-256
  `a75e953fc0fa6108e4fbe67fc9ab8ff8800b851f914b63504a4e26a431b7b22f`;
  Chrome-for-Testing 148 at
  `/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome`
  `148.0.7778.96` SHA-256
  `adc1c21ceed5c2a67184766376fe816ac03e556cc0ca3f782e8212235fe05c6f`
  (`Map.prototype.getOrInsertComputed` = `function`, verified before rendered
  replay); Playwright `1.62.1`; React/ReactDOM `19.2.8`; Linux.
- Env names present (never values): I-012 `CHROME_BIN`,
  `INT006_CLIENT_SHA256`; I-014 `CHROME_BIN`, `INT006_LIVE=1`,
  `INT006_LIVE_RUN=r3-1`. I-012/I-013 are offline with no HTTP listener, live
  DSH/model call, or Send. I-014 is live and env-gated by `INT006_LIVE=1`,
  authorized by INS-012/H22/H23; exactly one model prompt was sent. Credential
  was read silently from `~/.dsh/.env` into the isolated `DSH_HOME/.env`
  (mode 600), never logged (live log `:8`).

## Fixture

- I-012: real built sealed `client.js` mounted in the real React 19.2.8
  fixture-deps host (`3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28`,
  86 files, exact manifest verified), one route origin
  `https://int006-scroll.invalid`, offline context, service workers blocked,
  audit of requests/sockets/page errors/console and sends. Fixture includes a
  chat-flow column/conversation-scroll assistant row, fixture-only shipped
  `[data-selection-action-bar]` with `Quote text` button measured at 30px and
  modeled with shipped visible-bounds/first-visible-line/clamp geometry, sidebar
  Markdown dock+float/code/plain/PDF/Office owners, pending overlay/editor/draft
  bridge. I-012 log `:2-3` records sealed client, pins, fixture tree,
  `servers: 0`, offline/serviceWorkers/Chrome receipts.
- I-013: disposable clone on the asserted branch, Node v24.21.0, Chrome 144 for
  suites (1)/(3)/(4), hash-verified CfT 148 for rendered cases (8 rc2 + 8 rc5),
  reconstructed public-npm DSH 0.2.0-rc.2/0.2.1-rc.5 pins, 36 recorded
  run-owned adaptations (wrapper log `:36-68`; prior accepted list unchanged).
- I-014: isolated temp `DSH_HOME` + custom profile `int006live` linked to the
  worktree, `--no-open`, dedicated loopback port `40761` (not 3080), disposable
  workspace `/tmp/int006-live-fixture-oc7O1l` with README/code/plain/PDF/Office
  fixture files, disposable session
  `session-fcb8cb0a-5468-4fb2-a03f-4ed4ab700db5`, disposable headless
  `/usr/bin/google-chrome` profile. Live log `:6-13` records fixture hashes,
  profile/credential mode, single plugin row, host ready; `:16` records served
  combined plugin bytes containing the sealed worktree client and not main.

## Commands and results

| Command | Exit/result | Evidence |
|---|---|---|
| `python3 .../worktree.py verify --worktree-root "$PWD"` (before/after) | 0; four workspace fields match; `source_changes: []` | `reviewer-r3-verify-final.json`; snapshot |
| `CHROME_BIN=/usr/bin/google-chrome npm run check && npm run build && npm test` | 0; check/build pass; **134/134** tests (121 merged baseline incl sibling INT-007 14 + 13 scroll), 0 fail/cancelled/skipped/todo | `reviewer-r3-gate.log:147-153` |
| `npm run build` twice | 0; `client.js` stable `5dceaa...d80` both times | `reviewer-r3-build-1.log`, `reviewer-r3-build-2.log`, `reviewer-r3-client-sha-1/2.txt` |
| `CHROME_BIN=/usr/bin/google-chrome INT006_CLIENT_SHA256=$(sha256sum client.js \| awk '{print $1}') node --test --test-reporter=tap logs/hai-build-loop/INT-006-scroll.test.mjs` | 0; **13/13** pass, 0 fail/cancelled/skipped/todo; Chrome 144; browser closed/profile removed; pages 12; sends 0; unexpected/failed/sockets/pageErrors/consoleErrors 0 | `reviewer-r3-i012.log:2-3,114-121,112` |
| `CHROME_BIN=/usr/bin/google-chrome bash logs/hai-build-loop/INT-006-prior-behavior.sh` | **1 FAIL**: wrapper stopped at INT-004-links; observed 16 tests, 11 pass, 5 fail (0 cancelled/skipped/todo); item1 44/44, rendered rc2 8/8 + rc5 8/8; INT-005 12 cases not reached | `reviewer-r3-prior.log:72,1134,1229,1324,1527-1536` |
| `INT006_LIVE=1 CHROME_BIN=/usr/bin/google-chrome INT006_LIVE_RUN=r3-1 node logs/hai-build-loop/INT-006-live.mjs` | 0; **56/56** live checks pass, 0 fail; system Chrome; one model call; deferred PDF/Office note; cleanup pass | `reviewer-live-r3-1.log:14-15,86-87,171-179` |
| `git diff --check`; `git status --short --branch` | clean; only `M client.js`, `M src/client.tsx`, `M src/selection.ts`, `?? test/scroll.test.ts`; no commit/push | snapshot |

## Use cases

| Spec use case | Execution method | Expected | Actual | Result | Evidence |
|---|---|---|---|---|---|
| UC-037 chat scroll (visible) | I-012 real drag + real wheel on sealed built client; I-014 live real drag + wheel in real DSH chat | One Add tracks visible passage, stays hittable, editor exact quote, zero writes/Send before Save | I-012 passes; I-014 live Add moved with real wheel (-40px), hittable, editor exact quote, Save one chip, no pre-Save write/Send | PASS | `reviewer-r3-i012.log:10-13,72`; `reviewer-live-r3-1.log:96-101,108-116` |
| UC-038 preview scroll (Code/Plain/Markdown; PDF/Office offline) | I-012 built-client sidebar code/plain/Markdown/PDF/Office dock+float scrolls; I-014 live Markdown/Code/Plain preview scrolls | One Add, anchored/visible, source preserved, no duplicate/write/Send; live PDF/Office deferred to INT-007 | I-012 passes all offline preview cases; I-014 live Markdown/Code/Plain pass (Add tracked -30px, source exact, offscreen restore) | PASS (live PDF/Office deferred, not claimed) | `reviewer-r3-i012.log:14-51`; `reviewer-live-r3-1.log:132-170`; live note `:15` |
| UC-039 offscreen hide/restore | I-012 chat/preview/PDF scrollport + I-014 live chat/preview wheel offscreen/back | Hide Add without dismissal, retain selection, restore same one Add, no writes/Send | I-012 passes; I-014 chat restores after 2 placement scrolls (`placementScrolls:2`), preview pass, selection retained | PASS (live PDF/Office deferred) | `reviewer-r3-i012.log:51-58`; `reviewer-live-r3-1.log:110`; `:140-145,153-157,163-168` |
| UC-040 invalidate/change owner after scroll | I-012 clear/change/owner/file/tab/mode/hide/detach/loading/content + PDF zoom/mode/content; I-014 live clear/stale click/resize/file switch | Add dismissed, stale click/editor inert, scroll-back does not revive, fresh selection works | I-012 passes; I-014 clear/stale/resize/file-switch pass; no stale editor/write/Send | PASS | `reviewer-r3-i012.log:52-58,67`; `reviewer-live-r3-1.log:117-123` |
| UC-041 preservation + native Quote coexistence | I-012 SD-030 fixture at top/middle/bottom, after scroll, first-visible-line partial, clamped native band, tight/no-fit fallback, composer clamp, native bar present/absent/hidden/mutated/throwing rect reads; I-014 live chat coexistence top/middle/bottom, narrow tight top fallback + middle restore, native Quote click | Plugin Add and native Quote both visible/hittable/non-overlapping wherever safe; no-fit Add hidden without dismissal, native Quote unobstructed, Add restores; native Quote clickable/native effect; no native DOM/handler read/hook | I-012 5 SD-030 tests pass (native bar 30px; side fallback at y=740; tight clamp nativeTop=B.bottom-30; hidden fallback; composer side/primary reflow; bar independence incl. 0 listeners on bar/button and throwing rect reads); I-014 live both visible/hittable/non-overlap at top/middle/after scroll, bottom/narrow-top fallback with Add hidden/selection retained/native hittable, middle restore, native Quote click inserts quote | PASS offline & live; **I-013 prior replay fails 5 old assistant-chat geometry assertions (F-INT006-17)** | `reviewer-r3-i012.log:72,80,88,96,104,107`; `reviewer-live-r3-1.log:99-108,120-129`; prior log `:1336,1356,1376,1415,1471,1527-1536` |
| UC-042 live env-gated | I-014 isolated DSH 0.3.0-rc.5 host, sealed worktree client, one minimal model call, cleanup | Required live scope chat/Code/Plain/Markdown, coexistence/fallback, editor/Save, no Send, cleanup; PDF/Office deferred | 56/56 pass; model call recorded; cleanup pass; PDF/Office explicitly noted deferred; `3080`/active profile/main checkout unchanged | PASS | `reviewer-live-r3-1.log:1-15,85-91,171-179` |

## Live calls and timings

| Service/model | Gate | Sanitized request id | Timing | Result | Evidence |
|---|---|---|---|---|---|
| `deepseek-official/deepseek-flash` (DSH isolated profile `int006live`, port `40761`) | `INT006_LIVE=1` (INS-012/H22/H23) | `requestId=283afad8-762e-445e-a215-d2aecae2f5b3`, `rpcId=c51a6727-200e-49bc-9d1a-fcff08d1f0b3`, session `session-fcb8cb0a-5468-4fb2-a03f-4ed4ab700db5`, assistant message `268bb70a-7764-419b-871e-251d07388514`, seq 19 | 28,396 ms; 1 prompt/request; output 5,420 tokens, uncached input 4,112, cache read 9,344 | PASS; 1 model call, 0 comment Send (`promptRequests:1`); response 10,885 chars | `reviewer-live-r3-1.log:26-29,85-90,171` |

## Log review

- `logs/hai-build-loop/INT-006/reviewer-r3-gate.log:147-153`: tests 134,
  pass 134, fail/cancelled/skipped/todo 0; build/check logs exit 0.
- `logs/hai-build-loop/INT-006/reviewer-r3-i012.log:2`: Node v24.24.0, Chrome
  144.0.7559.96, Playwright 1.62.1, React/ReactDOM 19.2.8, sealed client SHA
  matches, pins OK, fixture-deps tree/files verified, offline, serviceWorkers
  blocked, servers 0. `:112`: browserClosed true, pid gone, profile removed,
  pages 12, sends 0, unexpected/failed/sockets/pageErrors/consoleWarningsErrors 0.
- `logs/hai-build-loop/INT-006/reviewer-r3-i012.log:72`: coexistence top
  y=150 primary, y=400 primary, y=740 side; native matches 30px/band; plugin Add
  rect inside bounds and non-overlapping, hit tests true; after scroll Add top
  delta -40 equals anchor delta. `:80`: first-visible-line anchor top 19 versus
  whole bbox top -21, clipped; `:88`: tight native top 70 = bounds bottom 100 -
  30, Add hidden at y=20, restored at y=31; `:96`: composer top 240 clamps
  bounds bottom, side at height 80, hidden at 140, primary at 40; `:104`: native
  bar present/hidden/mutated/absent/guarded placement identical (baseline 247,
  absent expected 222, guarded expected 207), 0 bar/button listeners.
- `logs/hai-build-loop/INT-006/reviewer-r3-prior.log:1-8`: sealed client
  `5dceaa...`, Node v24.21.0, Chrome 144, CfT 148 SHA/API probe; `:36-68`:
  36 recorded run-owned adaptations; `:72` item1 44 cases; `:121-125` I-003
  4/4; `:599-603` I-004 7/7; I-005 passes 5/4/18/6 at `:676-680,735-739,1022-1026,1125-1129`;
  rendered rc2 8/8 at `:1223-1227`, rc5 8/8 at `:1318-1322`;
  `:1336,1356,1376,1415,1471` five INT-004 failures; `:1527-1536` INT-004
  16 tests/11 pass/5 fail and wrapper exit 1; cleanup temp removed.
- `logs/hai-build-loop/INT-006/reviewer-live-r3-1.log:8-14`: isolated temp
  DSH_HOME/profile linked to worktree, env mode 600 credential present/not
  logged, one inline-comments row, host ready port 40761, browser system Chrome
  hash/version; `:16` served combined plugin response contains sealed client,
  not main; `:24` fresh blank session; `:86-90` one model call/timing and
  assistant message/seq; `:110` chat offscreen restore; `:131,143,146,158,170`
  five console 404 resource errors on preview opens (no page errors, no failed
  requests; record `:172` passes pageErrors-only check); `:171` no-comment-send;
  `:177` cleanup (browser/profile/host/fixture/temp home removed, port free,
  no stray processes, `3080` listener still the user's pid 362881, active
  profile/main client hashes unchanged, worktree status unchanged); `:179`
  summary pass 56/fail 0. Host log `reviewer-live-r3-1-host.log` has 4 lines
  and no error/traceback/warning matches.

## Failures and retries

- I-012 runner attempts (all reviewer-owned; no product/test/spec edits):
  `reviewer-r3-i012-attempt1.log` old 8-case set passed after fixture plumbing;
  `attempt2` 9/12 pass 3 fail (test-harness assumptions: `typeof onclick` null
  vs undefined, missing cached popup size for a never-shown Add, composer
  expected branch); `attempt3` 1/4 SD-030 pass (test-only); `attempt4` 4/5
  (tight geometry y=20 vs y=30); `attempt5` 1/3 (y=31 placement threshold);
  `attempt6` tight test pass; final `reviewer-r3-i012.log` 13/13. All failures
  remained visible in preserved attempts.
- I-013 attempt 1 (`reviewer-r3-prior.log`) failed as recorded above; no rerun
  was attempted because the five failures are prior-test geometry expectations
  contradicted by approved SD-030 and require the spec-loop reconciliation
  F-INT006-17; INT-005 was not run by the wrapper after the INT-004 failure.
- I-014 attempt 1 (`reviewer-live-r3-1.log`) passed 56/56; no retry needed.
  Round-2 live runs and screenshots remain preserved under
  `reviewer-live-run1..5.*`.

## Residual human UX checks

- Visual polish of side fallback and tight-position placement, and manual
  inspection of captured geometry/hit-test logs, remain human UX checks;
  automation proved visibility, elementFromPoint hittability, non-overlap,
  selection retention, editor/Save and cleanup. No new screenshots were required
  by the gate; geometry is recorded in raw logs/JSON.
- Live PDF/Office selection/scroll/zoom is explicitly deferred/out of INT-006
  scope (sibling INT-007 owns the DSH 0.3 PreviewFrame wrapper and Office
  native-slot compatibility); offline I-012 PDF/Office logic and I-013 prior
  suites remain the required coverage. No live PDF/Office pass is claimed.
- I-012 PDF/Office fixtures retain the pre-0.3 direct-body shape; the sibling's
  tracked baseline tests cover the 0.3 PreviewFrame wrapper and Office
  native-slot chains; live PDF/Office is not claimed here.
- The five prior INT-004 assistant-chat geometry failures are a spec
  reconciliation blocker (F-INT006-17), not silently adapted.

## Cleanup

- I-012: browser process gone, browser profile removed, no unexpected
  requests/sockets/page errors/console warnings, sends 0 (`reviewer-r3-i012.log:112`).
- I-013: disposable `/tmp/int006-prior.bNHa4n` removed on exit; browser/profile
  gone; all nested offline suites reported zero pages/sends/unexpected errors
  (`reviewer-r3-prior.log:1525,1536`).
- I-014: browser closed, profile removed, host pid 1599535 dead, port 40761
  free, fixture/temp DSH_HOME removed, no stray processes; active profile/main
  checkout unchanged; user `3080` listener untouched
  (`reviewer-live-r3-1.log:177`). Post-run check also found no
  `/tmp/int006-live-*` or `/tmp/int006-prior.*` directories and no run-owned
  processes.
- No commit or push; no tracker issue created; no product/test/spec/.hai/devlogs
  edits by this reviewer. Only reviewer-owned logs/runners under
  `logs/hai-build-loop/` were changed.
