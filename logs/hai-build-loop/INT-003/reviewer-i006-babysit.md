# I-006 code-review re-run and zoom-timing stabilization

**Result: all gates green after a test-only timing fix.** No product change; `client.js` remains `21f546983744761c7500d030739135af221e14510ddfbf767b41f2808d0eab98`.

## Trigger

Code review on PR #8 (comment 7814942055) action item 1 asked for the committed gates to be re-run on Node v24.21.0 because the review sandbox had no Node. The original independent review (reviewer A/B: `reviewer-t009.log`, `reviewer-i007.log`, `reviewer-i006-rc2.log`, `reviewer-i006-rc5.log`, `reviewer-i006-evidence.md`) passed on the same sealed client `21f54698…`.

## First re-run: I-006 zoom case failed on both pins

On pushed head `61e3fd4180d963343711174ffbbee6006632e3b4` (client `21f54698…`):

- T-009 `npm run check && npm run build && npm test`: **87/87 pass**, rebuilt client byte-identical.
- I-007 `bash logs/hai-build-loop/INT-003-prior-behavior.sh`: **4/7/5/4/18/6 pass**, zero skips.
- I-006 reviewer runner (sha `36b7b4f2…` at the time): **7/8 on rc.2 and 7/8 on rc.5**, both failing case 3 `wheel: fresh drag after zoom offers Add`; the other seven cases passed on both pins.

### Diagnosis (diagnostic-only build; product unchanged)

- The fresh drag after zoom produces the correct DOM selection `second phrase`, and `resolveSelection()` returns a valid candidate with source `report.pdf`.
- A temporary instrumented build of `src/` (not committed, not shipped) showed the popup is created at pointerup (`store.set`) and then dismissed by the Overlay's initial `verify()`: the verify sees MutationRecords for the PDF canvas attribute changes (`width` 455→678, `height` 303→452) from PDF.js's asynchronous zoom re-render and recomputes a different `pdf.layout`, so `sameSelection` is false.
- Product behavior is the intended conservative invalidation when geometry changes (DEC-008/R-011); the runner started the fresh drag before the zoom re-render/reflow finished.

### Fix (test-only)

`logs/hai-build-loop/INT-003-rendered.test.mjs`: added `waitForLayoutStable()` and called it in case 3 after the zoom geometry change, waiting for the zoom frame, text-layer rect, canvas dimensions, and scrollport client size to be quiet for 120 ms before the fresh drag. No assertions were changed or weakened.

- New runner SHA-256: `89b8365789ecf4365a162e3cdafad56cb1cd8bd45d1d7649cd788a58e4ea7495`.
- The fix is in the working tree and the follow-up commit; the original `36b7b4f2…` bytes remain in commit `61e3fd4`.

## Final gates (client `21f54698…`, Node v24.21.0, Chrome 159.0.8154.60, offline, outbound IP denied)

| Gate | Result | Log |
|---|---|---|
| T-009 `npm run check && npm run build && npm test` | 87/87, 0 fail/skip; rebuilt client byte-identical | `babysit-t009.log` |
| I-006 `INT003_RENDERER_PIN=rc2` | 8/8, 0 fail/skip, 23 pages | `babysit-i006-rc2.log` |
| I-006 `INT003_RENDERER_PIN=rc5` | 8/8, 0 fail/skip, 23 pages | `babysit-i006-rc5.log` |
| I-007 prior-intent replay | 4/7/5/4/18/6, 0 fail/skip | `babysit-i007.log` |

## Not changed

- Product `src/`, `client.js`, `spec.md`, `.hai/state.yaml`, README, devlogs: unchanged in this follow-up.
- Code-review items 2 (style, explicitly deferred) and 3 (pinned-DOM coupling, tracked) are acknowledged without code changes; see the babysit status comment on PR #8.
