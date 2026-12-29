# INT-006 M1 independent build review — round 4 (spec v8)

**Verdict: PASS** (0 CODE_BLOCKER, 0 SPEC_CHANGE_REQUESTED, 0
HAI_CHANGE_REQUESTED; 2 WARN, 1 NIT residual). G-INT006-0/1/2/3 are green on
the exact sealed client; G-INT006-4 (delivery) was not opened by this reviewer.
The round-3 F-INT006-17 blocker is resolved by approved spec v8 and verified by
a green I-013 88/88 on the same sealed client; F-INT006-21/22 product fixes are
verified by T-011, I-012, I-013 and I-014. No product/test/spec/.hai/devlogs
edits by this reviewer; only reviewer-owned runners/logs under
`logs/hai-build-loop/`; no commit/push; no tracker writes.

Reviewed workspace verified before/after with
`python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root "$PWD"`:
source_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`,
worktree_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup`,
branch `hai/INT-006-scroll-popup`, base_commit
`eb097dc95e569b7c1e062c511d6358cb03c0ac31`; HEAD
`8421d6e6c39f89ac8c29ac4948079732036ca35b` (spec v8; merge `633ef81`
preserving sibling INT-007); index 0 staged; worktree `M client.js`,
`M src/client.tsx`, `M src/selection.ts`, `?? test/scroll.test.ts`; `git diff
--check` clean (`reviewer-r4-pre-snapshot.txt`,
`reviewer-r4-final-snapshot.txt`, `reviewer-r4-verify-*.json`). Sealed
`client.js` SHA-256
`c489b9bceaa9ce03beb60f6413f15a0f9264e72a43bb1163f841f72518bd56d8`, stable
across two builds. Spec v8 SHA-256
`262225016216f9a358d7df6b491a149f0428aa43adcfa25b763f6bd2ec4c5d73`; prefix
1–484 `29d01c17…1ab39ed`; merged INT-007 `a2e02311…10deea`; state
`c116ca1c…2891c4` (`captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`);
pins 2/2 OK.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| G-INT006-0 authority/workspace | PASS (verified) | `reviewer-r4-verify-pre.json`, `reviewer-r4-verify-final.json`, final snapshot; spec/state/pins |
| G-INT006-1 M1 unit/component | **PASS** | `reviewer-r4-gate.log:151-159`: **136/136**, 0 fail/cancel/skip/todo; check/build exit 0; two builds stable `c489b9…` |
| G-INT006-2 M1 integration/preservation | **PASS** | I-012 15/15 (`reviewer-r4-i012.log:130-136`); I-013 **88/88** (`reviewer-r4-prior.log:1606`), INT-004 16/16, INT-005 12/12, rendered 8+8, item1 44; adaptations/diffs recorded |
| G-INT006-3 M1 live acceptance | **PASS** | I-014 **61/61** (`reviewer-live-r4-4.log:182`), system Chrome 144, sealed worktree client, one model call, cleanup; live PDF/Office deferred and recorded |
| G-INT006-4 delivery | not opened | Owned by the lead after independent PASS; no PR/commit/push by reviewer |

## Independent checks run

- **T-011 / component:** `CHROME_BIN=/usr/bin/google-chrome npm run check &&
  CHROME_BIN=/usr/bin/google-chrome npm run build && CHROME_BIN=/usr/bin/google-chrome npm test`
  exit 0; 136/136 tests (121 merged baseline including sibling INT-007 14 + 15
  scroll), zero fail/cancelled/skipped/todo; `client.js` rebuilt to
  `c489b9bceaa9ce03beb60f6413f15a0f9264e72a43bb1163f841f72518bd56d8` twice
  (`reviewer-r4-gate.log`, `reviewer-r4-build-2.log`,
  `reviewer-r4-client-sha-1/2.txt`). Read the diff and surrounding
  `src/selection.ts`/`src/client.tsx`; sibling `test/selection.test.ts` and
  prior 121 baseline tests untouched; only the four expected worktree paths
  differ from HEAD; no package/deps/peer/version/spec/.hai/devlogs changes.
- **v8 product-fix inspection:** `assistantSourceRoot` (`src/selection.ts:1046`)
  resolves the plugin-owned assistant Markdown source root (closest
  `[data-text-interaction-source]`, then pinned Markdown root classes, else the
  owner) and never returns the range start/text/SVG; `assistantAddPlacement`
  (`src/selection.ts:1085`) starts `chatVisibleBounds` (`:1057`) at that source,
  excludes selection-internal SVG/glyph overflow, mirrors pinned first-visible
  line/clamped native band (`firstVisibleLine` `:1024`, Hn=30, gap=8), and its
  `fits` (`:1101`) accepts the full Add rect inside B with edges able to touch
  B.left/right/top/bottom and no 12px inset, with side fallback and
  hidden-without-dismissal only if neither fits. `useSelectionPosition`
  (`src/client.tsx:80`) applies it only to assistant-chat candidates, preserving
  sidebar/preview `popupPosition` and editor geometry; hidden Add retains the
  pending record; observer teardown is preserved. Built client contains no
  native Quote DOM/handler dependence. T-011's new v8 tests at
  `test/scroll.test.ts:944` (left-edge whole-math/chip at B.left, no inset) and
  `:972` (glyph-start, katex-whole, descendant-overflow source bounds) pass.
- **I-012 (reviewer-owned updated runner, `INT-006-scroll.test.mjs` SHA-256
  `a6f467d78c3d52e288ebfbfda26df4a96b0af7cc1ca939e3157ad4b4316c7ef6`):** pins
  verified first; sealed SHA from `INT006_CLIENT_SHA256`; ordered
  offline/blocked route/serviceWorkers context, no HTTP listener; real built
  client + fixture-deps (React 19.2.8, 86-file tree), headless Chrome 144; chat
  assistant root with `data-text-interaction-source`, fixture shipped-style
  native bar, dock/float Markdown/Code/Plain/PDF/Office owners. Final run
  **15/15**, zero fail/cancel/skip/todo; pages 14, sends 0, zero
  unexpected/failed/socket/page/console errors; browser/profile cleanup verified.
  Covers UC-037–UC-040, native Quote coexistence at top/middle/bottom/after
  scroll, first-visible-line/clamp, tight no-fit fallback, composer seat,
  present/absent/hidden/mutated/throwing native bar, left-edge whole-math/chip,
  glyph-start and descendant-overflow cases, plus existing preservation.
  Attempts 1–4 are preserved (`reviewer-r4-i012-attempt1..4.log`).
- **I-013 (reviewer-owned updated wrapper, `INT-006-prior-behavior.sh` SHA-256
  `07166c99786ea3d75e80c739a4ba33c9bce622a63f98508de867e75b4524bb2b`):**
  Node v24.21.0, Chrome 144 for suites (1)/(3)/(4), hash-verified CfT
  `148.0.7778.96` (`Map.prototype.getOrInsertComputed` function) for the 16
  rendered cases, fixture-deps tree verified. Additions over the prior accepted
  wrapper are exactly the 8 SD-030 v8 assistant expected-position helper/assertion
  edits in run-owned copies of INT-004-links and INT-005-file-math: assistant
  Markdown source root, full-B fit/no 12px inset, native band/first-visible line,
  primary/side fallback, hidden on no fit; text-anchor vs visible-anchor checks,
  equality tolerance, sidebar/preview geometry and every other assertion remain.
  `prior-adaptations.md` records 44 entries; `prior-adaptations.diff` is the
  exact diff. Results: item1 44/44 (I-003 4, I-004 7, I-005 5/4/18/6), rendered
  8/8 rc2 + 8/8 rc5, INT-004 **16/16** including `start-inside-glyph`, INT-005
  **12/12** including `katex-whole`, total **88/88**, zero
  fail/cancel/skip/todo; wrapper exit 0; temp cleanup removed
  `/tmp/int006-prior.gMpLJE`; zero live HTTP/model/Send. Round-3 failure logs are
  preserved as `r3-prior-*`.
- **I-014 (reviewer-owned updated live runner, `INT-006-live.mjs` SHA-256
  `a1912e6dd3f5d8bfbf5e0855d655b9be4a3db2853b0ea4ab29ab5d50b55fcc03`):**
  isolated real DSH `0.3.0-rc.5` host with temp `DSH_HOME`/profile
  `int006live` linked to worktree, `--no-open`, dedicated port `39575` (not
  3080), disposable workspace/session/browser, sealed worktree client served
  (main client absent), system Chrome `144.0.7559.96` SHA-256 `a75e953f…b22f`,
  one authorized model call (`deepseek-official/deepseek-flash`, 25,302 ms,
  request `64f217fe-330e-4d1b-b97e-b96ca3b35188`, response 7,153 chars). Final
  run **61/61** pass: chat/Code/Plain/Markdown real pointer selection + scroll,
  offscreen hide/restore, invalidation, native Quote coexistence top/middle/
  bottom/after scroll (both visible/hittable/non-overlap), narrow multi-line
  tight-viewport fallback with Add hidden/pending retained/restored, v8 left-edge
  real selection, glyph-start source-root case, editor/Save/reopen/Edit, zero
  pre-Save writes, one prompt only/no comment Send, cleanup. Live PDF/Office
  checks explicitly deferred/out-of-scope to sibling INT-007 and recorded as
  deferred at `reviewer-live-r4-4.log:15`; not claimed. Failed attempts r4-1
  (58/61), r4-2 (60/61), r4-3 (57/61) are preserved with host logs/JSON; all were
  fixture/harness selection-construction issues, not product defects.
- **Cleanup/isolation:** post-run no `/tmp/int006-live-*` or
  `/tmp/int006-prior.*`, no run-owned processes, port 39575 free; `127.0.0.1:3080`
  still user pid 362881; active profile package/cordis hashes unchanged; main
  checkout client `631991…` and spec/state unchanged; worktree status unchanged
  (`reviewer-live-r4-4.log:180`; `reviewer-r4-final-isolation-check.log`).

## Round-3 finding resolution

- **F-INT006-17 (SPEC_CHANGE_REQUESTED, prior assistant-chat geometry
  assertions) — resolved.** Spec v8 (R-028/SD-027/I-013/G-INT006-2) now
  authorizes only the run-owned assistant-chat expected popup-geometry
  helper/assertions remap to SD-030. The wrapper implements exactly that in
  run-owned copies of staged INT-004/INT-005, preserving all other assertions,
  counts and the text-anchor vs visible-anchor distinction. I-013 now reports
  **16/16 and 12/12**, total **88/88** on sealed `c489b9…`; the prior
  `start-inside-glyph` and `katex-whole` cases pass unchanged. Exact diff/hashes
  are in `prior-adaptations.diff`/`.md`.
- **F-INT006-21/22 (v7 geometry/source-root blockers) — verified fixed in
  product.** `assistantSourceRoot`/full-B edge fit are implemented and pass
  T-011 (`test/scroll.test.ts:944,972`), I-012 (left-edge and
  glyph-start/descendant-overflow cases) and I-013 (`start-inside-glyph`,
  `katex-whole`) plus live I-014.

## Residual findings (non-blocking)

### F-INT006-18 — WARN — same-frame stale Add click conflates valid-hidden with invalidation
- **Evidence/impact:** unchanged from round 3; `SelectionButton` click uses
  `clickable()`, which requires a visible placement, so a click coalesced against
  a pure-scroll hide/no-fit can clear the pending record instead of hiding it.
  No editor/write/Send; bounded by one-rAF coalescing; not exercised by required
  I-012/I-014 scenarios.
- **Block/defer:** defer. **Acceptance:** distinguish semantic-invalid from
  still-valid-hidden/no-fit in click validation with a regression test if the
  spec owner wants hardening.

### F-INT006-19 — WARN — live preview opens still emit five console 404 resource errors
- **Evidence/impact:** `reviewer-live-r4-4.log:134,146,149,161,173` five
  `CONSOLE error: Failed to load resource ... 404`; pageErrors `[]`,
  failedRequests `[]`, no plugin exception/write/Send. Log cleanliness/UX noise
  only; no live pass is claimed for clean console output.
- **Block/defer:** defer. **Acceptance:** identify the auxiliary resource or
  document it as a non-plugin DSH asset 404; keep page errors/failed requests 0.

### F-INT006-20 — NIT — I-012 PDF/Office fixtures retain the pre-0.3 direct-body shape
- **Evidence/impact:** `pdfPane` fixture in I-012 builds the old
  `owner > [data-textpreview-body]` shape; sibling tracked INT-007 tests cover
  the 0.3 PreviewFrame wrapper and Office native-slot chains and pass in T-011.
  Live PDF/Office is deferred/out of INT-006 scope.
- **Block/defer:** defer. **Acceptance:** optional reviewer-side 0.3 wrapper
  fixture in I-012; do not add live PDF/Office claims here.

### Non-blocking live-scope note (not a finding)
- The glyph-start live selection is created by a scripted edge Range (a real
  pointer drag starts on a draggable anchor and does not produce the glyph-start
  selection); all main chat/preview selections are real pointer drags. Shipped
  native `selectedText` excludes `aria-hidden` glyph starts
  (`dsh-client-ui-chat/src/client/chat/text-selection.ts:10-12,191`), so the
  native Quote bar is legitimately absent for this edge selection; plugin Add
  remains visible/hittable and opens the exact quote editor. This does not
  weaken the required normal/left-edge/narrow native-Quote coexistence checks.
- The single assistant Markdown link line in the live fixture is used only to
  exercise the SD-030 v8 glyph-start/source-root edge case; no sibling INT-007
  rendered link/chip gate is run or claimed.

## Blocked gates and residual

- No blocking gate. G-INT006-0/1/2/3 green on sealed client `c489b9…`; G-INT006-4
  delivery not opened by reviewer.
- Deferred/out-of-scope: live PDF/Office selection/scroll/zoom (sibling INT-007;
  recorded `reviewer-live-r4-4.log:15`; optional CfT-148 path not required or
  run); offline I-012 PDF/Office direct-body fixture note and prior replay
  remain required coverage.
- Residual human UX: visual polish of side/tight placements and screenshot
  review; automation verified DOM visibility/hittability, non-overlap, selection
  retention, native Quote click, editor/Save, zero pre-Save writes/Send, cleanup.
- Evidence paths: `logs/hai-build-loop/INT-006/reviewer-r4-gate.log`,
  `reviewer-r4-build-2.log`, `reviewer-r4-client-sha-*`,
  `reviewer-r4-i012.log` (+ attempts 1–4), `reviewer-r4-i012-hash.txt`,
  `reviewer-r4-prior.log`, `reviewer-r4-prior-wrapper-hash.txt`,
  `prior-adaptations.md/.diff`, `reviewer-live-r4-1..4.{log,json}` and host logs,
  `reviewer-r4-live-runner-hash.txt`, `reviewer-r4-{pre,final}-snapshot.txt`,
  `reviewer-r4-verify-*.json`, `reviewer-r4-final-isolation-check.log`.
  Round-3 evidence preserved at `integration-round3.md`, `reviewer-gates-r3.md`,
  `r3-prior-*`. No tracker issues created; no commit/push; worktree and main
  checkout preserved.
