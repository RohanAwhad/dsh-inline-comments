# INT-006 code-review fix 1 — F1 scroll × mutation verification

- Product commit: `fd5c9394957dff42c918826b0393ff482214256d` (`fix: tolerate scroll-only anchor drift in pending selection checks`)
- Sealed `client.js` SHA-256: `707350df1534af28630d8d30a02d22364c653869b85b4fb202691a46672c2e96`
- Previous sealed SHA-256: `c489b9bceaa9ce03beb60f6413f15a0f9264e72a43bb1163f841f72518bd56d8`

## Blocking finding

PR #13 code review decision `needs_changes` (1 HIGH): the document-wide `MutationObserver`
`Overlay.verify` compared the pre-scroll anchor to the post-scroll live anchor before the
scroll rAF placement callback, so a scroll plus any non-plugin DOM mutation in the same frame
dismissed a still-valid pending **Add comment** selection (R-025/R-027/DEC-015).

## Fix

- `src/selection.ts`: added `selectionSurvives(pending, next, resized)`. Non-resize verification
  accepts an exact `sameSelection` match, or — for scroll-only anchor drift — a match on the
  scroll-normalized `sameGeometry` after `refreshSelection` has verified semantic identity.
  Hidden placement is accepted only when the scroll-normalized geometry is stable. Resize keeps
  strict `sameSelection` invalidation.
- `src/client.tsx`: overlay verification now passes the resize flag instead of the previous
  hidden-state allowance and delegates to `selectionSurvives`.
- `test/scroll.test.ts`: added a real-browser regression covering scroll anchor drift + mutation,
  hidden/restore, layout-shift rejection, resize rejection, and exact-match survival when stored
  geometry is unstable.
- The evidence-branch I-012 runner adds a same-task `scrollTop += 12` + non-plugin DOM mutation
  case, then an offscreen same-task case, asserting pending survival, zero writes/sends and
  scroll-back restoration.
- During I-013 replay, the first F1 fix draft rejected INT-003 rendered rc2 cross-page case 2
  (identity and anchor matched but stored geometry differed by 85.6px on a still-rendering PDF
  cross-page selection). Requiring exact `sameSelection` before geometry comparison fixed that
  regression; the final replay is 88/88.

## Gates on `fd5c939` / sealed `707350df…`

- T-011 `npm run check && npm run build && npm test`: 137/137 pass, 0 fail/skipped/todo
  (`t011.log`)
- I-012 offline integrated runner (`INT006_CLIENT_SHA256=707350df…`): 16/16 pass, 0 fail/skipped/todo
  (`i012.log`)
- I-013 prior-behavior replay: 88/88 pass (44 INT-001/002 + 16 rendered + 16 links + 12 file-math),
  sealed digest verified in the staged replay (`i013/runner.log` and `i013/prior-*.log`)
- I-014 live acceptance (`INT006_LIVE=1`, isolated DSH 0.3.0-rc.5 profile/port, system Chrome):
  61/61 pass, exit 0, cleanup PASS; active 3080 GUI/profile and main checkout unchanged
  (`live/reviewer-live-fix1-cr-head.*`)

## Non-blocking review items

Deferred per the review's own non-blocking classification and lead guidance to avoid further
design changes:

- F2 (SD-030 wording gap for viewport-spanning assistant selections): code matches approved
  SD-030; no unilateral code/product change.
- F3 (placement refresh when anchor is unchanged but `firstVisibleLine` moves): narrow known edge.
- F4 (tri-state stale Add click): bounded one-rAF stale-click window; no product change.
- F5 (tracked coverage of the full overlay state machine): partially mitigated by the new tracked
  `selectionSurvives` test and the I-012 same-task scroll+mutation regression; full overlay
  coverage remains a follow-up.
- F6 (fixed-sleep flake in the first scroll test; one 135/136 observation during gate runs, rerun
  passed): test hardening follow-up.
- F7–F14: documentation / README / MIT notice / evidence notes / spec status line /
  change-size advisory — non-blocking follow-ups, no functional change.
