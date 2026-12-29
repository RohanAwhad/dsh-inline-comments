# INT-006 code-review fix 2 — N1 placement reconciliation, F5 extraction, F6 test wait hardening

- Product commit: `3ebf81bcb9e4cdf46d81e13933d91b81b981d3a7` (`fix: reconcile pending Add placement on non-scroll verification` + `test: extract pending overlay transitions and stabilize scroll wait`; `b0a7b44` then `3ebf81b`)
- Sealed `client.js` SHA-256: `ccf458320812b4f3cbc6b2d03d27dc7e14b4fa23e95b7c80c25c1e4792c463a8`
- Previous sealed SHA-256 (fix 1): `707350df1534af28630d8d30a02d22364c653869b85b4fb202691a46672c2e96`

## N1 (MEDIUM blocking regression) — resolved

The second review found that scroll-tolerant verification no longer dismissed on non-scroll clip/layout
mutations and `Overlay.verify` never refreshed placement, so a sidebar/preview Add could stay painted at a
stale position after its selection was clipped away.

- `src/client.tsx` now reconciles placement from accepted verification: a hidden refresh sets
  `visible:false` (pending retained); a visible refresh with a new anchor or missing visibility updates
  `anchor`, `visible:true` and the selection state, including restoring a hidden pending selection.
- `src/selection.ts` carries the pure transitions (`verifiedPlacement`, `scrolledPlacement`,
  `clickableSelection`) used by overlay verify, scroll refresh and click validation.
- `test/scroll.test.ts` adds a tracked state-transition test covering scroll drift, offscreen
  hide/restore, non-scroll clip hide/restore, resize rejection, and click validity.
- The I-012 runner adds a same-task/non-scroll clip mutation case (preview body height style change,
  no scroll event) asserting the Add hides, the pending selection stays, and the Add restores when the
  clip is reverted with zero writes/sends.

## F5 (MEDIUM tracked overlay coverage) — addressed by extraction

The overlay decision state machine is now pure in `src/selection.ts` and covered by tracked tests in
`test/scroll.test.ts` (`Pending overlay transitions cover scroll drift, clip hide/restore and click
validity`, plus the earlier `SelectionSurvives` test). The React/MutationObserver wiring itself still
has no tracked test because React is not a package dependency; the integrated built-client wiring
remains covered by the evidence-branch I-012 runner, which now also covers the N1 clip path.

## F6 (MEDIUM fixed-sleep flake) — addressed

The first scroll test's fixed `setTimeout(30/90 ms)` waits were replaced with double-rAF waits
(`requestAnimationFrame` nesting), and the new tracked test covers the previously untested
resize-preserving true branch and hidden geometry-mismatch branch. The mirrored-oracle/low-priority
branch hardening suggestions remain documentation/test-quality follow-ups.

## F2 (MEDIUM spec-wording gap) — deferral requested

F2 is a spec-wording gap only: the implementation matches approved SD-030 step 3 (only hide when
neither primary nor side placement fits) and the test locks that hide; R-025/R-029 wording is broader.
Changing the approved spec/hash is a separate spec-process follow-up, and no code change was made.
Explicit reviewer agreement to defer F2 as a non-blocking spec-wording follow-up is requested before
clearing `needs_changes`.

## Gates on `3ebf81b` / sealed `ccf45832…`

- T-011 `npm run check && npm run build && npm test`: **138/138** pass, 0 fail/skipped/todo (`t011.log`)
- I-012 offline integrated runner: **17/17** pass, 0 fail/skipped/todo (`i012.log`; includes scroll+mutation and clip-mutation regressions)
- I-013 prior-behavior replay: **88/88** pass, sealed digest verified (`i013/runner.log`, `i013/prior-*.log`)
- I-014 live acceptance: **61/61** pass, exit 0, cleanup PASS (`live/reviewer-live-fix3-cr-head3.*`)

Live residual: two earlier attempts on the same sealed digest hit live-runner navigation/response-length
flakiness (`uc039-chat-offscreen` selection did not leave the clip for a shorter 8,184-character model
response; a retry also hit narrow-viewport drag/scroll convergence non-determinism). The final run on
the same sealed client passed 61/61 with zero page errors/console errors except the documented non-plugin
DSH asset 404s, and cleanup confirmed the active 3080 GUI/profile and main checkout unchanged.
