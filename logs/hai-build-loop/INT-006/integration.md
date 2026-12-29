# Integration evidence: INT-006 M1 (round 4, spec v8)

**Result: PASS** — G-INT006-0 PASS, G-INT006-1 PASS, G-INT006-2 PASS,
G-INT006-3 PASS; G-INT006-4 (delivery) not opened by this reviewer. Round-3
evidence is preserved at `logs/hai-build-loop/INT-006/integration-round3.md`
and `reviewer-gates-r3.md`; the round-3 blocker F-INT006-17 was resolved by
approved spec v8 and its expected-position adaptation is now executed and green.
No MVP blocker remains. Session `session-d1e4ef6b-ade7-4cdb-994f-85a0cdca9afa`.

## Environment

- Workspace: source_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`;
  worktree_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup`;
  branch `hai/INT-006-scroll-popup`; base_commit `eb097dc95e569b7c1e062c511d6358cb03c0ac31`.
- Tested HEAD: `8421d6e6c39f89ac8c29ac4948079732036ca35b` (spec v8 commit after
  merge `633ef81` preserving sibling INT-007); index 0 staged paths; worktree
  `M client.js`, `M src/client.tsx`, `M src/selection.ts`, `?? test/scroll.test.ts`;
  `git diff --check` clean. `worktree.py verify` before/after: four fields match,
  `source_changes: []` (`reviewer-r4-verify-pre.json`, `reviewer-r4-verify-final.json`).
- Tested product hashes/modes (`reviewer-r4-final-snapshot.txt`):
  - `client.js` SHA-256 `c489b9bceaa9ce03beb60f6413f15a0f9264e72a43bb1163f841f72518bd56d8` mode 664 (stable across two builds);
  - `src/client.tsx` `78266da10a01a4cc98c6f38dd53557c8934a94c0a2f2eb1f05f26273a0e1508b` mode 664;
  - `src/selection.ts` `41036817cf3b10d43b5dc21e67519506b5927ddf771204a592e8bc30efc9fefe` mode 664;
  - new `test/scroll.test.ts` `2b88922324122875655b76ed3876474cc3d9f07c0507d17c6375eeee15cbecb0` mode 664.
  No package.json/lockfile, dependency/peer, DSH, API, storage, `.hai`, spec or
  devlogs change; sibling INT-007 code/tests untouched (`test/selection.test.ts`
  unmodified; 121 merged baseline tests still present).
- Spec/state: `spec.md` SHA-256 `262225016216f9a358d7df6b491a149f0428aa43adcfa25b763f6bd2ec4c5d73`
  (v8); prefix lines 1–484 `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`;
  merged INT-007 lines 662–776 `a2e0231115fd761abb4b55249d398c0a83324e0db0222ee2d039ca9cad10deea`;
  `.hai/state.yaml` `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`
  (`captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`). INT-006 pins
  `sha256sum -c` OK (2/2). Worktree verify and final snapshot recorded.
- Reviewer-owned runners (`reviewer-r4-final-snapshot.txt`): I-012
  `INT-006-scroll.test.mjs` `a6f467d78c3d52e288ebfbfda26df4a96b0af7cc1ca939e3157ad4b4316c7ef6`
  mode 664; I-013 wrapper `INT-006-prior-behavior.sh`
  `07166c99786ea3d75e80c739a4ba33c9bce622a63f98508de867e75b4524bb2b` mode 775;
  I-014 `INT-006-live.mjs`
  `a1912e6dd3f5d8bfbf5e0855d655b9be4a3db2853b0ea4ab29ab5d50b55fcc03` mode 600.
  The only new prior-replay adaptations are the SD-027 assistant-chat expected
  popup-geometry helper/assertions (8 entries recorded in `prior-adaptations.md`;
  44 total entries including the previously accepted 36).
- Runtime: DSH `0.3.0-rc.5`; default Node `v24.24.0`; replay Node `v24.21.0`;
  `/usr/bin/google-chrome` `144.0.7559.96` SHA-256
  `a75e953fc0fa6108e4fbe67fc9ab8ff8800b851f914b63504a4e26a431b7b22f`;
  Chrome-for-Testing path `/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome`
  `148.0.7778.96` SHA-256
  `adc1c21ceed5c2a67184766376fe816ac03e556cc0ca3f782e8212235fe05c6f`
  (`mapGetOrInsertComputed: function` verified before rendered replay);
  Playwright `1.62.1`; React/ReactDOM `19.2.8`; Linux.
- Env names present (never values): I-012 `CHROME_BIN`, `INT006_CLIENT_SHA256`;
  I-013 `CHROME_BIN` (plus its script-internal Node path/verified CfT); I-014
  `INT006_LIVE=1`, `CHROME_BIN`, `INT006_LIVE_RUN=r4-4`. I-012/I-013 are offline
  with no HTTP listener, live DSH/model call, or Send. I-014 is live/env-gated
  (INS-012/H22/H23) with exactly one authorized model prompt. Credential read
  silently into isolated `DSH_HOME/.env` mode 600, value never logged.

## Fixture

- I-012: sealed built `client.js` mounted in the real React 19.2.8 fixture-deps
  host (`3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28`, 86
  files, exact manifest verified); one route origin
  `https://int006-scroll.invalid`, offline, service workers blocked; chat
  assistant row with a `data-text-interaction-source` Markdown root, fixture
  native `[data-selection-action-bar]` Quote bar (measured 30px, first-visible
  line/clamp geometry modeled), sidebar Markdown dock+float/code/plain/PDF/Office,
  pending overlay/editor/draft bridge. Includes the new v8 left-edge whole-math
  (pinned KaTeX) and whole-chip (pinned 0.2.1 chip shape) cases plus glyph-start
  and descendant-overflow source-root cases. `reviewer-r4-i012.log:2-3` records
  sealed client, pins, fixture tree, `servers: 0`, offline/serviceWorkers/Chrome
  receipts.
- I-013: disposable clone on the asserted branch, Node v24.21.0, Chrome 144 for
  suites (1)/(3)/(4), verified CfT 148 for the 16 rendered cases (8 rc2 + 8 rc5),
  reconstructed public-npm DSH 0.2.0-rc.2/0.2.1-rc.5 pins, fixture-deps tree
  verified, 44 recorded run-owned adaptations. The INT-004
  `start-inside-glyph` and INT-005 `katex-whole` cases remain present and green.
- I-014: isolated temp `DSH_HOME` + custom profile `int006live` linked to the
  worktree, `--no-open`, dedicated loopback port `39575` (not 3080), disposable
  workspace `/tmp/int006-live-fixture-PRSV3V` (README/code/plain/PDF/Office
  fixtures), disposable session `session-48c9ef8a-75bf-45b2-a1f1-56dcaaea05ed`,
  disposable headless `/usr/bin/google-chrome` profile. The prompt produced
  30 paragraphs plus the single Link fixture line used only for the SD-030
  glyph-start/source-root edge case. Live log `:1-16` records seals, profile,
  host ready, served bytes (sealed worktree client present, main client absent),
  and the explicit live-PDF/Office deferral note.

## Commands and results

| Command | Exit/result | Evidence |
|---|---|---|
| `python3 .../worktree.py verify --worktree-root "$PWD"` (before/after) | 0; four fields match; `source_changes: []` | `reviewer-r4-verify-pre.json`; `reviewer-r4-verify-final.json` |
| `CHROME_BIN=/usr/bin/google-chrome npm run check && CHROME_BIN=/usr/bin/google-chrome npm run build && CHROME_BIN=/usr/bin/google-chrome npm test` | 0; check/build pass; **136/136** tests (121 merged baseline incl. sibling INT-007 14 + 15 scroll), 0 fail/cancelled/skipped/todo | `reviewer-r4-gate.log:151-159` |
| `CHROME_BIN=/usr/bin/google-chrome npm run build` (second build) | 0; `client.js` stable `c489b9...56d8` both times | `reviewer-r4-build-2.log`; `reviewer-r4-client-sha-1/2.txt` |
| `CHROME_BIN=/usr/bin/google-chrome INT006_CLIENT_SHA256=$(sha256sum client.js \| awk '{print $1}') node --test --test-reporter=tap logs/hai-build-loop/INT-006-scroll.test.mjs` | 0; **15/15** pass, 0 fail/cancel/skip/todo; Chrome 144; cleanup verified; pages 14, sends 0, unexpected/failed/socket/pageError/console-error 0 | `reviewer-r4-i012.log:2-3,128,130-136` |
| `CHROME_BIN=/usr/bin/google-chrome bash logs/hai-build-loop/INT-006-prior-behavior.sh` | 0; item1 44/44 (I-003 4/4, I-004 7/7, I-005 5/4/18/6), rendered 8/8 rc2 + 8/8 rc5, INT-004 **16/16**, INT-005 **12/12** = **88/88**, zero fail/cancel/skip/todo | `reviewer-r4-prior.log:82,1144,1239,1334,1475-1477,1483,1598-1600,1606-1607` |
| `INT006_LIVE=1 CHROME_BIN=/usr/bin/google-chrome INT006_LIVE_RUN=r4-4 node logs/hai-build-loop/INT-006-live.mjs` | 0; **61/61** live checks pass, 0 fail; one model call; system Chrome; deferred PDF/Office note; cleanup pass | `reviewer-live-r4-4.log:1-16,26-30,81,113-118,128-132,174-180,182` |
| `git diff --check`; `git status --short --branch` | clean; only the four expected worktree paths; no commit/push | `reviewer-r4-final-snapshot.txt` |

## Use cases

| Spec use case | Execution method | Expected | Actual | Result | Evidence |
|---|---|---|---|---|---|
| UC-037 chat scroll (visible) | I-012 real drag + real wheel on sealed built client; I-014 real drag + wheel in live DSH chat | One Add tracks visible passage, stays hittable, editor exact quote, zero writes/Send before Save | I-012 passes; I-014 live Add tracks real scroll, hittable, editor exact quote, Save one chip, no pre-Save write/Send | PASS | `reviewer-r4-i012.log:10-13`; `reviewer-live-r4-4.log:89-109` |
| UC-038 preview scroll (Code/Plain/Markdown; PDF/Office offline) | I-012 built-client sidebar code/plain/Markdown/PDF/Office dock+float scrolls; I-014 live Markdown/Code/Plain preview scrolls | One Add, anchored/visible, source preserved, no duplicate/write/Send; live PDF/Office deferred to INT-007 | I-012 passes all offline preview cases; I-014 live Markdown/Code/Plain pass | PASS (live PDF/Office deferred, not claimed) | `reviewer-r4-i012.log:14-58`; `reviewer-live-r4-4.log:133-170`; live note `:15` |
| UC-039 offscreen hide/restore | I-012 chat/preview/PDF scrollport + I-014 live chat/preview wheel offscreen/back | Hide Add without dismissal, retain selection, restore same one Add, no writes/Send | I-012 passes; I-014 chat/preview restore same pending selection | PASS (live PDF/Office deferred) | `reviewer-r4-i012.log:50-58`; `reviewer-live-r4-4.log:104,144,159,171` |
| UC-040 invalidate/change owner after scroll | I-012 clear/change/owner/file/tab/mode/hide/detach/loading/content + PDF zoom/mode/content; I-014 live clear/stale click/resize/file switch | Add dismissed, stale click/editor inert, scroll-back does not revive, fresh selection works | I-012 passes; I-014 live clear/stale/resize/file-switch pass | PASS | `reviewer-r4-i012.log:52-67`; `reviewer-live-r4-4.log:120-132` |
| UC-041 preservation + native Quote coexistence | I-012 top/middle/bottom, after scroll, first-visible-line, clamped band, tight/no-fit, composer, left-edge whole-math/chip, glyph-start/descendant-overflow, native bar present/absent/hidden/mutated/throwing, listener counts; I-014 live top/middle/bottom, native Quote click, narrow multi-line/tight fallback, left-edge, glyph-start | Plugin Add and native Quote both visible/hittable/non-overlapping wherever safe; no-fit Add hidden without dismissal, native Quote unobstructed, restores; normal edges/glyph-start remain offered; native Quote clickable and un-intercepted | I-012 15/15 including left-edge and source-root cases; I-014 live both visible/hittable/non-overlap on normal/left-edge/narrow selections, tight hidden/restore, native Quote click inserts quote, glyph-start plugin Add visible/hittable with source-root bounds (native Quote legitimately absent for aria-hidden glyph start, see residual note) | PASS | `reviewer-r4-i012.log:72,80,88,96,104,112,120`; `reviewer-live-r4-4.log:99-118,120-132,136-146` |
| UC-042 live env-gated | I-014 isolated DSH 0.3.0-rc.5 host, sealed worktree client, one minimal model call, cleanup | Required live scope chat/Code/Plain/Markdown, coexistence/fallback, editor/Save, no Send, cleanup; PDF/Office deferred | 61/61 pass; model call recorded; cleanup pass; PDF/Office explicitly noted deferred; 3080/active profile/main checkout unchanged | PASS | `reviewer-live-r4-4.log:1-16,26-30,81,174-182`; `reviewer-r4-final-isolation-check.log` |

## Live calls and timings

| Service/model | Gate | Sanitized request id | Timing | Result | Evidence |
|---|---|---|---|---|---|
| `deepseek-official/deepseek-flash` (isolated profile `int006live`, port `39575`) | `INT006_LIVE=1` (INS-012/H22/H23) | `requestId=64f217fe-330e-4d1b-b97e-b96ca3b35188`, `rpcId=2732f4da-3cdb-4220-9b6b-68168fc4bc14`, session `session-48c9ef8a-75bf-45b2-a1f1-56dcaaea05ed` | 25,302 ms; 1 prompt/request; output 5,262 tokens, uncached input 4,283, cache read 9,216 | PASS; 1 model call, 0 comment Send (`promptRequests:1`); response 7,153 chars | `reviewer-live-r4-4.log:26-30,81,174` |

## Log review

- `reviewer-r4-gate.log:151-159`: tests 136, pass 136, fail/cancelled/skipped/todo 0; check/build exit 0.
- `reviewer-r4-i012.log:2-3`: Node v24.24.0, Chrome 144.0.7559.96, Playwright 1.62.1, React/ReactDOM 19.2.8, sealed client SHA matches, pins OK, fixture-deps tree/files verified, offline, serviceWorkers blocked, servers 0. `:128`: browserClosed true, pid gone, profile removed, pages 14, sends 0, unexpected/failed/sockets/pageErrors/consoleWarningsErrors 0.
- `reviewer-r4-i012.log:72`: coexistence positions at y=150/400/740, expected native band and plugin Add non-overlap/hittable. `:80`: first-visible-line anchor differs from whole bbox, clipped fallback hides/retains/restores. `:88`: tight native band clamp and restore. `:104`: left-edge whole-math/chip Add inside B touching B.left without 12px inset, non-overlapping. `:112`: glyph-start/descendant-overflow selections keep source-root bounds and Add hittable; quotes exact (`Docs link`, `x2`). `:120`: native bar present/hidden/mutated/absent/guarded placement identical, 0 listeners on native bar/button.
- `reviewer-r4-prior.log:1-9`: sealed client `c489b9...`, Node v24.21.0, Chrome 144, verified CfT 148 SHA and `Map.prototype.getOrInsertComputed` function, fixture-deps tree verified. `:82`: item1 44 expected; `:1144,1239`: rendered rc2/rc5 8+8; `:1334,1475-1477`: INT-004 16/16; `:1483,1598-1600`: INT-005 12/12; `:1606-1607`: 88/88 and temp cleanup. `prior-adaptations.md` records 44 run-owned adaptations including the 8 new SD-030 assistant expected-position helper/assertion changes; `prior-adaptations.diff` records their exact diffs (the prior `start-inside-glyph`/`katex-whole` tests are unchanged and pass; the stale INT-004 negative is the recorded ordinary-button fixture).
- `reviewer-live-r4-4.log:1-16`: seals (HEAD/spec/state/client/pins expected), isolated profile, host ready port 39575, browser system Chrome 144 hash/version, one inline-comments row, served combined plugin bytes contain sealed client not main, explicit PDF/Office deferral note. `:26-30`: one prompt request, request/rpc ids. `:81`: model `deepseek-official/deepseek-flash`, 25,302 ms, response 7,153 chars. `:86`: INT-007 note. `:113-118`: left-edge and glyph-start checks; `:128-132`: narrow multi-line/tight fallback; `:136-146`: native Quote click/cleanup; `:174-175`: no comment Send, no page errors (5 console 404 resource errors remain, no failed requests); `:180`: full cleanup, active profile/main/worktree unchanged; `:182`: 61/61.
- `reviewer-r4-final-snapshot.txt`, `reviewer-r4-verify-final.json`: final hashes/modes/status, verify `source_changes: []`.
- `reviewer-r4-final-isolation-check.log`: no `/tmp/int006-live-*` or `/tmp/int006-prior.*`, no run-owned processes; only user 3080 listener; source_root main client/spec/state unchanged; active profile hashes unchanged.

## Failures and retries

- Round 3 (`integration-round3.md`, `reviewer-gates-r3.md`) failed only on F-INT006-17 (SPEC_CHANGE_REQUESTED; stale prior assistant-chat geometry assertions). Spec v8 authorized the narrow expected-position helper/assertions adaptation; it is now implemented in run-owned copies and I-013 passes 88/88. Round-3 raw logs are preserved as `r3-prior-*` and `integration-round3.md`.
- I-012 runner iterations (reviewer-owned; no product/spec/test edits): `reviewer-r4-i012-attempt1..4.log` — attempt1 12/15 (test-harness tight/composer thresholds and raw math selection string), attempt2 14/15 (chip fixture title/aria-label), attempt3 14/15 (chip edge anchor assertion), attempt4+ final `reviewer-r4-i012.log` 15/15. All failed attempts preserved.
- I-014 live iterations: `reviewer-live-r4-1.log` 58/61 (left-edge drag points and glyph native-Quote expectation), `reviewer-live-r4-2.log` 60/61 (glyph native-Quote expectation), `reviewer-live-r4-3.log` 57/61 (one long assistant text node made the selection unbounded at the narrow viewport), final `reviewer-live-r4-4.log` 61/61. These were fixture/harness issues, not product defects. The glyph-start native Quote absence is shipped native behavior (`dsh-client-ui-chat/src/client/chat/text-selection.ts:10-12,191`, SHA-256 `98c6549607c01294299d5f19a855f38fd36540aa49d56d186b9ee4d0695dbdb5`): `selectedText` excludes `aria-hidden` glyphs, so the native bar is legitimately absent; plugin Add remains visible/hittable and opens the exact editor quote.
- No I-013 failure in round 4; round-3 I-013 failure preserved as `r3-prior.log`/`integration-round3.md`. Live attempts remain preserved with host logs and JSON under `logs/hai-build-loop/INT-006/`.

## Residual human UX checks

- Visual polish of side/tight placements and screenshot inspection remain human UX judgment; automation verified DOM visibility/hittability, non-overlap, selection retention, native Quote click, editor/Save, zero pre-Save writes/Send, and cleanup.
- Live PDF/Office selection/scroll/zoom is explicitly deferred/out of INT-006 scope (sibling INT-007 owns the 0.3 PreviewFrame wrapper and Office native-slot compatibility); offline I-012 PDF/Office logic and I-013 prior suites remain required. No live PDF/Office pass is claimed.
- I-012 PDF/Office fixtures retain the pre-0.3 direct-body shape (NIT F-INT006-20); sibling tracked tests cover the 0.3 wrapper/Office native chains.
- The five preview-open console 404 resource errors remain (WARN F-INT006-19); zero page errors, zero failed requests, no plugin exception/write/Send. The earlier same-frame stale-click WARN F-INT006-18 remains unchanged and non-blocking.
- Live glyph-start selection was created with a scripted edge Range after the real pointer drag failed to start inside the link glyph (draggable anchor); real pointer drags cover chat/Code/Plain/Markdown, left-edge, and narrow multi-line cases.

## Cleanup

- I-012: browser process gone, profile removed, pages 14 closed, sends 0, zero unexpected/failed requests/sockets/errors (`reviewer-r4-i012.log:128`).
- I-013: disposable `/tmp/int006-prior.gMpLJE` removed on exit; nested suites report zero pages/sends/unexpected errors (`reviewer-r4-prior.log:1607`).
- I-014: browser closed, profile removed, host pid 1765473 dead, port 39575 free, fixture `/tmp/int006-live-fixture-PRSV3V` and temp `DSH_HOME` removed, no stray processes; active profile/main checkout/worktree unchanged; user 3080 listener still pid 362881 (`reviewer-live-r4-4.log:180`). Post-run check confirms no `/tmp/int006-live-*` or `/tmp/int006-prior.*` (`reviewer-r4-final-isolation-check.log`).
- No commit or push; no tracker issue created; no product/test/spec/.hai/devlogs edits by this reviewer. Only reviewer-owned logs/runners under `logs/hai-build-loop/` were changed.
