# INT-007 I-009 round-2 reviewer evidence

**Verdict for I-009: PASS** on the amended spec (`e75efdf…`) and sealed client `b6cfe4e5…`. Final run: 8 tests, 8 pass, 0 fail/cancelled/skipped/todo.

## Evidence
- Runner: `logs/hai-build-loop/INT-007-shapes.test.mjs` — SHA-256 `a15eee23ca027c595673a53b46a1db2183e652766be5d2e736613d0dd55a6afd`, mode `664`.
- Command: `INT007_CLIENT_SHA256=b6cfe4e552154b90a18dd11e77b3095310fb6f52b54ee0ada36f5ec3ce0582bd CHROME_BIN=/usr/bin/google-chrome node --test --test-reporter=tap logs/hai-build-loop/INT-007-shapes.test.mjs`
- Raw log: `reviewer-i009-r2-run2.log`; TAP totals lines 69-75 (`# tests 8 / # pass 8 / # fail 0 / # cancelled 0 / # skipped 0 / # todo 0`).
- Preconditions: Node `v24.24.0`, Chrome `144.0.7559.96`, Playwright `1.62.1`, React/ReactDOM `19.2.8`; 38 pins verified; client/state/spec hashes asserted equal in runner (`reviewer-i009-r2-run2.log:2-3`).
- The runner now also checks the wrapper pins (`previewframe-PreviewFrame.tsx`, `previewframe-lib-content-wrapper.txt`, `reviewer-i011-wrapper-evidence.txt`) and asserts the current spec/state hashes.
- Offline isolation: one route-fulfilled `https://int007-shapes.invalid` origin; all other requests aborted; WebSockets closed; service workers blocked; no HTTP listener, live DSH host, model call or Send. Cleanup: `reviewer-i009-r2-run2.log:67` (browser closed, profile and dependency dir removed, 7 pages, 0 sends/unexpected/failed requests/WebSockets/page errors/console warnings).

## Coverage added for the amended spec
- PDF/Office positives: old direct-body shape and 0.3 single `div[data-textpreview-content]`-wrapped body shape for both PDF and Office; real pointer drags; one Add, exact quote (`second`), filename-only source (`Source: report.pdf` / `Source: report.docx`), existing popup/anchor placement; wrapper facts recorded; wrapped markdown body still selects normally (`reviewer-i009-r2-run2.log:34`).
- PDF/Office negatives: 16 wrapper mutations × PDF/Office (33 total including wrapped rendered HTML) — multiple direct/wrapped/nested bodies, multiple/nested/non-div (span/section)/foreign-namespace wrappers, unpermitted parent, wrapper not direct child, body nested in wrapper, old body + wrapper, wrapped body + direct body, wrapper inside direct body, body marked as wrapper, and wrapped rendered HTML. All produce no Add/editor/draft write/Send (`reviewer-i009-r2-run2.log:42`).
- Existing 6 runner tests remain green: assistant links/chips, sidebar dock/float links, math root tokens/old shapes, 151 fail-closed cases, SD-019 geometry.
- Failed attempt preserved: `reviewer-i009-r2-run1.log` failed only because the first fixture placed `A-office-new` below the viewport (harness layout defect, not product); fixed by using a three-pane fixture and toggling the wrapper shape; run2 is green. Earlier round-1 logs (`reviewer-i009-run1…run6.log`) preserved unchanged.

## Cleanup
- Runner closed the browser, removed its temporary browser profile and isolated React dependency directory, and reported no stray pages/requests/sockets/errors. No product/spec/state/test/package file was modified by this review.
