# INT-006 M1 builder notes (T-011)

Worktree: `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup`
Branch: `hai/INT-006-scroll-popup` · base `eb097dc95e569b7c1e062c511d6358cb03c0ac31`
Verified with `worktree.py verify` before starting and after finishing: all four workspace fields match, `spec.md` and `.hai/state.yaml` source inputs unchanged (`source_changes: []`), final verify in `worktree-verify-final.json`.

## Files changed

- `src/selection.ts`
  - `PdfSnapshot` now carries semantic `content`, `mode`, `zoom`; `Candidate` carries an optional scroll-normalized `geometry` signature.
  - Split resolver into internal `resolve(..., requireAnchor)`; exported `resolveSelection` is unchanged for visible selections, while `refreshSelection(pending, selection, room, nodes, cwd)` re-reads the live selection for a scroll and returns `{ placement: 'visible', candidate }`, `{ placement: 'hidden', geometry }`, or `undefined` when identity/owner/content/zoom/mode is invalid or changed.
  - Added `sameSelectionIdentity` (owner/version/quote/bounds/source/PDF nodes/content/mode/zoom, no placement) and `sameGeometry`; kept `sameSelection`'s exact anchor + PDF layout semantics for existing mutation/resize/geometry validation and baseline compatibility.
  - `observeSelection(change, dismiss, placement?)` no longer registers scroll as dismissal. With a placement callback it captures `scroll` on `document` and `window`, coalesces targets into at most one `requestAnimationFrame` refresh, and removes both listeners/cancels the pending frame on teardown.
  - `scrollTouchesOwner(target, owner)` filters out unrelated scroll containers (owner ancestry/descendant or page/window).
  - PDF resolution now returns a snapshot even when wholly clipped, but only when selected pages/glyph content are structurally valid and have painted geometry; zero-area non-PDF ranges are still rejected.
- `src/client.tsx`
  - Pending popup has `visible`; hidden selection popups unmount the Add button while keeping the pending record (allowed by the spec's adapted UC-002 check). Scroll placement updates the existing popup anchor/candidate; no second popup/store; note/id/quote/source/destination are untouched.
  - `SelectionState` exposes `current(records, allowHidden)` and `clickable(records)`. Visible mutation/resize validation still requires exact `sameSelection`; hidden mutation validation requires semantic identity plus unchanged scroll-normalized geometry. Click validates live semantic identity + visible placement (and PDF invalidation) before opening the existing editor.
  - Scroll callback only refreshes when a scroll target touches the pending owner; hidden->visible restores the same action; visible->hidden hides without dismissal; invalid refresh dismisses.
  - Overlay observer persists across placement-only popup updates (reads latest store state instead of being rebuilt per anchor) and still tears down on popup removal/unmount. Editor, draft bridge, Save/Edit/codec/wire behavior untouched.
- `client.js` — rebuilt sealed artifact.
- `test/scroll.test.ts` — new T-011 browser-DOM suite (kept separate from `test/selection.test.ts` to avoid conflict with sibling INT-007).

## T-011 coverage (`test/scroll.test.ts`, 9 tests)

Real Playwright/Chromium pages, native Ranges and rendered geometry; no mocked selection engine.

1. Capture-phase real scroll on chat and preview containers does not dismiss or change the selection; legacy two-argument observer also ignores scroll.
2. Scroll observation coalesces room/body/aside synthetic scrolls into one rAF with the target set; teardown removes listeners and cancels a pending rAF.
3. Chat scroll re-anchors while identity holds, partial visibility stays anchored, wholly clipped hides, scroll-back restores the same anchor, and hidden geometry stays scroll-invariant / changes with non-scroll geometry.
4. Markdown, code and plain preview body scroll re-anchor/hide/restore with the same identity and geometry checks.
5. PDF zoom-scrollport scroll re-anchors/hides/restores; mode, zoom, content and failure status still invalidate; `invalidatedPdf` still trips on recorded zoom/mode attributes.
6. Office zoom-scrollport scroll hides/restores; wrong renderer still invalidates.
7. Clear/collapse/change, file, tab, mode, session, owner hidden, body hidden, detach, reload/loading and content changes still invalidate; fresh selection works.
8. An invalidated/stale selection cannot be revived by scrolling back; fresh selection resolves.
9. Unrelated scroll leaves the selection untouched; non-scroll geometry still breaks exact `sameSelection` placement while identity stays equal; owner/descendant/page scroll targets are identified.

## Commands and results

Environment: Node `v24.24.0`, Chrome `/usr/bin/google-chrome` `144.0.7559.96`.

Baseline (before edits):

```sh
CHROME_BIN=/usr/bin/google-chrome npm run check && npm run build && npm test
# check/build: pass; tests 107/107 pass, 0 fail/cancel/skip/todo
# baseline client.js sha256: 631991c28ea571000a1331d94e5609851bd1d3224994d8af2d3f1f7a68505f6a
```

First T-011 attempt failed 2/8 on test-authoring issues (move-delta assertion was a number, and mutating PDF text cleared the native selection so the test needed to reselect before checking content identity); production code was not changed for those failures:

```sh
node --test test/scroll.test.ts
# logs/hai-build-loop/INT-006/scroll-tests-attempt1.log: 6 pass / 2 fail
# fixed only test assertions/reselection
# logs/hai-build-loop/INT-006/scroll-tests-attempt2.log: 8/8 pass
```

Final gate:

```sh
CHROME_BIN=/usr/bin/google-chrome npm run check && npm run build && npm test
# check: pass
# build: pass
# tests: 116/116 pass (107 baseline + 9 new), 0 fail/cancel/skip/todo
# logs/hai-build-loop/INT-006/final-check-build-test-2.log
```

Final hashes (after final build):

```text
client.js          caa5d1669bef729d696f67f8416efa16960cb01ea63e55b25544f31769f44380
src/selection.ts   3c3b85b506e3c0d53396422d25ce2f8c4fc753050809aeb3822e742a5330a484
src/client.tsx     a7634b2d97bfe6c55ae0cc0da32985aebd93a3a84cb63d857c78bc5e733489d1
test/scroll.test.ts 81bccd95243b145246d374539ac891b698804dade10a11ea0cc1d5701edb3968
spec.md            0fa09d694ec73436620075b546de51a2053127f6712d6869154ee902750fcbeb
.hai/state.yaml    c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4
```

`git diff --check` clean. `git status --short --branch`: only `client.js`, `src/client.tsx`, `src/selection.ts` modified and `test/scroll.test.ts` untracked. `package.json`, dependencies/peer ranges/version, `.hai`, `spec.md`, `devlogs.md`, and sibling INT-007 files (`test/selection.test.ts`) were not changed. Logs are under ignored `logs/hai-build-loop/INT-006/`.

## Two-way choices / notes for BUILD_REVIEWER

- Kept `sameSelection` exact (anchor + PDF layout) so existing mutation/resize/geometry invalidation and all prior tests stay intact; scroll placement uses the separate semantic identity helpers. This is why `PDF anchors ...` baseline's expectation that scroll changes `sameSelection` still passes.
- Hidden pending state is implemented by unmounting the Add button while keeping the popup record, not by painting it at a stale position. The spec's adapted UC-002 accepts an unmounted hidden action and requires it not be visible/hittable.
- The scroll placement callback receives the target set, and `scrollTouchesOwner` filters unrelated containers. A nested scroll inside the owner triggers a refresh; if the selected anchor is unchanged, `sameSelection` short-circuits and leaves the pending popup untouched.
- Non-scroll geometry is protected by the scroll-normalized `geometry` signature (range rect plus ancestor scroll offsets/window scroll, stopping at fixed ancestors; 1px tolerance), so a hidden pending selection still dismisses when layout geometry changes via mutation.
- T-011 is browser-DOM/resolver/observer coverage by design. The built-React client flow (exactly one Add in the DOM, popup positioning/editor/Save/draft bridge, stale click on the real button) is assigned by the approved spec to reviewer I-012 because React is not a default test dependency. The client click path uses the same exported `refreshSelection` + `invalidatedPdf` logic covered here.

No spec/authority change was needed. No self-approval; independent BUILD_REVIEWER should verify.

## Round 2 — F-INT006-01 fix (duplicate scroll listener)

Independent build review round 1 returned FAIL with F-INT006-01 CODE_BLOCKER: `observeSelection` registered capture-phase `scroll` on both `document` and `window`; the prior INT-002-M1-codec VM harness aliases `window.addEventListener` to `document.addEventListener` and asserts unique listener names, so the second registration failed 3/4 prior cases in I-013 item (1). The two SPEC_CHANGE_REQUESTED items (F-INT006-02/03) were resolved by the spec loop in spec v4 (commit `decae54`) and are not builder changes.

Changes made for F-INT006-01 only:

- `src/selection.ts` — removed the second registration and matching removal from `observeSelection`:
  - deleted `window.addEventListener('scroll', scroll, true);`
  - deleted `window.removeEventListener('scroll', scroll, true);`
  - the single capture-phase scroll listener remains on `document` at `src/selection.ts:1049`, and is removed at `src/selection.ts:1058`; rAF coalescing (`flush`/`scroll`) and `cancelAnimationFrame` teardown are unchanged.
  - built `client.js` now contains exactly one `addEventListener("scroll"` occurrence.
- `test/scroll.test.ts` — extended the existing coalescing test to dispatch a document-targeted scroll (the page/window scroll event shape) and assert the single document capture listener receives it: `document.dispatchEvent(new Event('scroll'))` at line 169 and expected coalesced target set `['aside', 'body', 'document', 'room']` at line 184. No test was weakened; all element/preview/PDF/Office scroll assertions remain.

Validation after the fix:

```sh
CHROME_BIN=/usr/bin/google-chrome npm run check && npm run build && npm test
# check/build: pass; tests 116/116 pass, 0 fail/cancel/skip/todo
# log: logs/hai-build-loop/INT-006/fix1-check-build-test.log
```

Deterministic rebuild check: `client.js` SHA-256 before and after a second `npm run build` both equal `c301279d951df00da6fe41b590830e2cc69fde545e72ddbcdce4ba424bd7aac2` (`stable=yes`).

New hashes after the fix:

```text
client.js          c301279d951df00da6fe41b590830e2cc69fde545e72ddbcdce4ba424bd7aac2
src/selection.ts   5ab35352fc9145e88de44b11f0ece4693265385d7fa51f109ef5b408e7d4fff0
src/client.tsx     a7634b2d97bfe6c55ae0cc0da32985aebd93a3a84cb63d857c78bc5e733489d1
test/scroll.test.ts 6d7d6f67395f1be234b4d499af56e8ca7017ad6e8dd78e4e8493408acf80e69b
spec.md            5893b56e3aecc8c88ccdcf0b466d39466887cb8eb5001d26a7b9be176fb5647c (v4, committed by spec loop)
.hai/state.yaml    c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4
```

Worktree verification after the fix: `worktree.py verify` reports the four workspace fields and unchanged source inputs, `source_changes: []` (`logs/hai-build-loop/INT-006/worktree-verify-fix1.json`). `git diff --check` clean. `git status --short --branch` shows only `client.js`, `src/client.tsx`, `src/selection.ts` modified and `test/scroll.test.ts` untracked. Reviewer-owned `logs/hai-build-loop/INT-006-scroll.test.mjs` and `logs/hai-build-loop/INT-006-prior-behavior.sh` were not touched. No package/deps/version/DSH/spec/.hai/devlogs/INT-007 changes; no commit or push.

All prior failed/attempt logs remain visible (`scroll-tests-attempt1.log`, `scroll-tests-attempt2.log`, prior round logs). F-INT006-01 fix is ready for a fresh BUILD_REVIEWER to rerun T-011/I-012/I-013 on sealed client `c301279d…7aac2`; no self-approval.

## Round 3 — spec v6 / SD-030 native Quote coexistence (F-INT006-15)

Spec v6 approved (commit `8d229c4`), sibling INT-007 PR #12 merged into `origin/main` and merged into this branch (merge commit `633ef81`); sibling link/chip and PreviewFrame/Office changes are preserved. Work only in worktree; no commit/push. Reviewer-owned `logs/hai-build-loop/INT-006-scroll.test.mjs` and `INT-006-prior-behavior.sh` untouched; spec/.hai/devlogs/package/deps unchanged.

### Product changes

- `src/selection.ts` — added SD-030 plugin-only assistant-chat placement (exported private helper `assistantAddPlacement` around line 1074): visible bounds `B` from the plugin-owned assistant owner root/overflow ancestors/scoped composer seat; pinned-equivalent `firstVisibleLine` same-line merge; native height 30, gap 8, inset 12; primary opposite-side placement, right/left side fallback, then `undefined` (hidden-not-dismissed). It reads live native `Selection`/`Range` and plugin-owned owner DOM only; it never queries `[data-selection-action-bar]` or native Quote handlers.
- `src/client.tsx` — new `useSelectionPosition(popup)` (line 80) shows the popover before measuring (the popover is display:none until `showPopover()`, so measurement must follow it), measures the plugin Add popup and applies `assistantAddPlacement` only for assistant-chat candidates; sidebar/preview selections keep `popupPosition` geometry and `CommentEditor` keeps `usePopupPosition` unchanged. A no-fit placement returns `null` from `SelectionButton` while the pending popup record stays in the store (no dismissal, no stale `.dic-selection` DOM, native Quote remains unobstructed); the component stays mounted with cached size and recomputes from live geometry on scroll/anchor updates and observed owner/room/scroll/composer resizes. Existing offscreen hidden behavior and click validation remain.
- `client.js` — rebuilt sealed artifact.
- `test/scroll.test.ts` — added 4 SD-030 tests plus test-only native geometry model (`nativeGeometry`, `placeNative`) and a partially-clipped selection case. Covers top/middle/bottom viewport positions and post-scroll re-anchor, first-visible-line vs whole-bbox multi-line and partially clipped near-top selections, clamped native band, tight/no-fit viewport hidden fallback and restore, composer-seat clamp, and native Quote fixture present/hidden/mutated/absent plus throwing `getBoundingClientRect` (proving placement does not read native Quote DOM). The fixture native bar is inert (`[data-selection-action-bar]` + `Quote text` button, measured height 30).

### Results after merge and SD-030 changes

- Post-merge pre-SD-030-tests gate: `check`/`build`/`test` → 130/130 pass, 0 fail/cancel/skip/todo (`round3-check-build-test-pre-tests.log`); confirms sibling INT-007's 14 tests and the existing 9 scroll tests stayed green.
- First SD-030 test attempt failed 2/13 on test geometry assumptions, not product code: y=250 placement had no safe placement (0.5px past the 12px bottom inset), and the composer fixture's x=0 anchor made the primary fail the 12px inset; tests were adjusted to safe y=245 and an inset-respecting anchor. Logs `round3-scroll-tests-attempt1.log` (11 pass / 2 fail of 13) and `round3-scroll-tests-attempt2.log` (13/13 pass); the partially-clipped case was added afterward and the final full suite passed 134/134. All failed attempts remain visible.
- Final exact gate (after the popover-measurement ordering fix): `CHROME_BIN=/usr/bin/google-chrome npm run check && CHROME_BIN=/usr/bin/google-chrome npm run build && CHROME_BIN=/usr/bin/google-chrome npm test` → check pass, build pass, **134/134 tests pass** (121 merged baseline + 13 scroll tests), 0 fail/cancel/skip/todo (`round3-final-gate2.log`). Node `v24.24.0`, Chrome `/usr/bin/google-chrome` `144.0.7559.96`.
- Deterministic build: `client.js` SHA-256 before and after a second `npm run build` both `5dceaac16dfe04234fc38fc79b997cc54d473b90b4e0400bcc4e64c74798ad80`.
- Builder self-probe of the actual built React client (temporary copy of the I-012 fixture host under `logs/hai-build-loop/`, removed after the probe; reviewer-owned runner untouched):
  - Chat selection: plugin Add rect `{left:62.40625, top:256, width:133.15625, height:37.5}`; fixture native Quote band `[191,221]`; plugin Add inside B inset 12, disjoint from native band, plugin Add hittable, fixture native button hittable; zero page errors/sends. Log `round3-builder-client-probe.log`.
  - Tight/no-fit scroll: scrolled chat to move selection near the top clip; `.dic-selection` count 0, selection text/range retained and still partially visible; scroll back restored the Add at the same position, hittable, selection unchanged. Log `round3-builder-client-fallback-probe.log`.
  - Note: first probe attempt identified that measuring before `showPopover()` sees a zero-size popover; moved showPopover before measurement (source fix), rebuilt and reran both probes successfully.
- Final hashes:

```text
client.js          5dceaac16dfe04234fc38fc79b997cc54d473b90b4e0400bcc4e64c74798ad80
src/selection.ts   dd27320ab4256c05d72b3c6ae8870ef22586dc8f16c7026ad10d857e172bb6ce
src/client.tsx      78266da10a01a4cc98c6f38dd53557c8934a94c0a2f2eb1f05f26273a0e1508b
test/scroll.test.ts 7bc4e85eca87f8f491d2bf11957eec0cbfa54c7318c8d3f6097e95ca38d67a1d
spec.md (v6)        ffe939c2345f2b8d502c0c9b0364ce5e65d42d5b8d41dd3a10a536679e383888
.hai/state.yaml     c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4
```

- `worktree.py verify` before/after: four workspace fields match, `source_changes: []` (`worktree-verify-round3-final.json`). `git diff --check` clean. `git status --short --branch`: only `client.js`, `src/client.tsx`, `src/selection.ts` modified and `test/scroll.test.ts` untracked (`ahead 7` of origin branch). No package/deps/version/DSH/spec/.hai/devlogs/INT-007 changes; no commit/push.

### Two-way choices / reviewer notes for F-INT006-15

- Used the assistant candidate's plugin-owned `owner` row as the SD-030 start root for `B` (full column width in DSH), then the pinned ancestor overflow loop from the live range start; the composer seat lookup is scoped to the owning `[data-conversation-scroll]` (falling back to the owning conversation content) and `[data-composer-seat]`. No native Quote DOM/handlers are read or hooked.
- Measured the whole `.dic-selection` popup as plugin Add `W×P` and enforced the 12px inset + vertical disjointness from the expected clamped native band on that full rect. This is conservative for the inner button and directly matches SD-030's "full Add rect" wording.
- No-safe placement is a local hide (`SelectionButton` returns null) while the pending popup record remains visible/pending in the store; it is not a dismissal. Cached measured size plus live geometry lets it restore on subsequent scroll/anchor/layout updates; existing offscreen hidden (`popup.visible=false`) behavior is unchanged.
- Added `ResizeObserver` targets for the popup, owner row, conversation room, conversation scroll container and composer seat so placement recomputes on relevant layout changes; existing window-resize dismissal validation is untouched.
- Sidebar/preview geometry keeps the existing `popupPosition` formula, and the editor popup keeps the original `usePopupPosition` path.
- T-011's built-React pending/editor/Save/hit-test flow remains the reviewer I-012 gate per spec; T-011 now covers the SD-030 helper and native-bar geometry checks with real Ranges and a fixture native bar. Builder's own temporary I-012-host probes additionally exercised the real built client's coexistence and no-fit fallback (logs above), but are not a substitute for the independent reviewer. No unsatisfied SD-030 requirement identified; remaining verification is the fresh reviewer's updated I-012/I-013 and live gate on sealed client `5dceaa…`.

## Round 4 — spec v8: source bounds and edge fit (F-INT006-22 / F-INT006-21)

Spec v8 approved (commit `8421d6e`, `spec.md` SHA-256 `262225016216f9a358d7df6b491a149f0428aa43adcfa25b763f6bd2ec4c5d73`). Worktree verified first and last; no commit/push; spec/.hai/devlogs and reviewer-owned runners untouched.

### Product changes

- `src/selection.ts`
  - Added `assistantSourceRoot(owner, range)` (line 1046): resolves the plugin-owned assistant Markdown source root equivalent to shipped `readTextSelection().source`: closest `[data-text-interaction-source]` within the owner, else closest `._markdown_1ypvv_5` / `.G5Nw3G_markdown` Markdown root within the owner, else the owner row. It never returns the range start container, text node, or a descendant SVG/glyph/overflow element.
  - `assistantAddPlacement` now starts the overflow/visible-bounds walk at that source root, excluding selection-internal SVG/glyph/descendant overflow while preserving composer exclusion.
  - Removed the 12px inset from assistant-chat placement: primary and side fits now require the full Add rect inside `B` (edges may touch), with the native band disjointness and height conditions unchanged. Sidebar/preview/editor rendering paths are unchanged.
- `client.js` rebuilt.
- `test/scroll.test.ts`
  - Updated the test-only native geometry model to resolve the same assistant source root, and replaced inset assertions with full-`B` bounds assertions.
  - Added `SD-030 assistant-chat Add placement allows left-edge B fit without a 12px inset` (line 944): room width 200, anchor x≈20; placement is defined at the left edge (`left < 12`) and fits `B`.
  - Added `SD-030 source bounds start at the assistant Markdown root, not glyph/SVG/descendant overflow` (line 972): exact prior INT-004 `start-inside-glyph` shape (`iconX3` path start), exact prior INT-005 `katex-whole` shape (`x^2` markup, `.katex` 0..2 selection), and a selection starting inside a descendant `overflow:hidden` span; all resolve candidates and produce non-collapsed placements inside `B` disjoint from the native fixture band.

### Commands and results

- First focused new-test attempt failed 1/2: the test-only `nativeGeometry` helper still started at `range.startContainer`, so its expected bounds collapsed to the SVG rect; production placement was already using the fixed source root. Log `round4-scroll-tests-new-attempt1.log`. Fixed the test helper to resolve the source root; rerun both new tests passed (`round4-scroll-tests-new-attempt2.log`).
- Full gate: `CHROME_BIN=/usr/bin/google-chrome npm run check && CHROME_BIN=/usr/bin/google-chrome npm run build && CHROME_BIN=/usr/bin/google-chrome npm test` → check pass, build pass, **136/136 tests pass** (121 merged baseline + 15 scroll tests), 0 fail/cancel/skip/todo (`round4-check-build-test-1.log`; final rerun after the last test cleanup in `round4-final-gate.log`). Node `v24.24.0`, Chrome `144.0.7559.96`.
- Deterministic build: `client.js` SHA-256 before and after a second `npm run build` both `c489b9bceaa9ce03beb60f6413f15a0f9264e72a43bb1163f841f72518bd56d8`.

Final hashes after v8:

```text
client.js          c489b9bceaa9ce03beb60f6413f15a0f9264e72a43bb1163f841f72518bd56d8
src/selection.ts   41036817cf3b10d43b5dc21e67519506b5927ddf771204a592e8bc30efc9fefe
src/client.tsx     78266da10a01a4cc98c6f38dd53557c8934a94c0a2f2eb1f05f26273a0e1508b
test/scroll.test.ts 2b88922324122875655b76ed3876474cc3d9f07c0507d17c6375eeee15cbecb0
spec.md (v8)        262225016216f9a358d7df6b491a149f0428aa43adcfa25b763f6bd2ec4c5d73
.hai/state.yaml     c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4
```

`worktree.py verify` after: four fields match, `source_changes: []` (`worktree-verify-round4-final.json`). `git diff --check` clean; status only `client.js`, `src/client.tsx`, `src/selection.ts` modified and `test/scroll.test.ts` untracked. No package/deps/version/DSH/spec/.hai/devlogs/INT-007 changes; no commit/push. All failed attempts remain visible.

### Reviewer notes

- F-INT006-22 source root fallback order mirrors shipped semantics in live DSH (`[data-text-interaction-source]` on Markdown root) and offline prior fixtures (old/new Markdown root classes), with the assistant row as the final owner-only fallback. This is plugin-owned and never reads native Quote DOM/handlers.
- F-INT006-21 uses full-rect fit against `B` edges; the native-band vertical disjointness and top clamp remain, and the no-fit hidden/restore behavior remains. Normal left-edge and glyph-start shapes now show Add.
- T-011 covers the exact prior glyph-start/katex-whole fixture shapes in a new scroll test; `test/selection.test.ts` (sibling) was not edited.
- No unresolved v8 constraint identified; fresh reviewer to rerun T-011/updated I-012/I-013 and live gates on sealed client `c489b9b…`.
