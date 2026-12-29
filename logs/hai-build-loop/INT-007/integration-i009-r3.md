# INT-007 I-009 round-3 reviewer evidence

**Verdict for I-009: PASS** on round-4 spec (`b9717407…`) and sealed client `6a8c718a…`. Final run: 10 tests, 10 pass, 0 fail/cancelled/skipped/todo.

## Evidence
- Runner: `logs/hai-build-loop/INT-007-shapes.test.mjs` — SHA-256 `f71022a3c2297b503526636e8d5cae81c8edb4187f7a81229a43456a7451aa6d`, mode `664`.
- Command (from worktree root): `INT007_CLIENT_SHA256=$(sha256sum client.js | awk '{print $1}') CHROME_BIN=/usr/bin/google-chrome node --test --test-reporter=tap logs/hai-build-loop/INT-007-shapes.test.mjs`
- Final raw log: `reviewer-i009-r3-run2.log`; seals line 3; all ten tests lines 5-78; cleanup line 83; TAP totals lines 85-91 (`# tests 10 / # pass 10 / # fail 0 / # cancelled 0 / # skipped 0 / # todo 0`).
- Runtime: Node `v24.24.0`, Chrome `144.0.7559.96`, Playwright `1.62.1`, React/ReactDOM `19.2.8`; 44 pins verified; state/spec/client hashes asserted equal in runner (`reviewer-i009-r3-run2.log:2-3`).
- The runner now checks the six new Office pins (`office-OfficeBody.tsx`, `office-mount.ts`, `office-Preview.tsx`, the two compiled extracts, and the live Office evidence pin) plus the previous PreviewFrame/link/chip/math pins.

## Failed attempt preserved
- `reviewer-i009-r3-run1.log` failed in the harness before any test ran: my added pin-content assertion expected the token `{ fallback }` in `office-OfficeBody.tsx`, while the pinned source uses `fallback` (`reviewer-i009-r3-run1.log:5`). This was a reviewer harness defect, not a product failure. I corrected the assertion and reran; run1 and run2 logs are retained.

## Coverage added for the round-4 amendment
- Office native-slot positives (`reviewer-i009-r3-run2.log:50`): all four old accepted Office chain shapes (body > container > frame; body > document slot > container > frame; body > container > office.pdf slot > frame; body > document slot > container > office.pdf slot > frame), the exact live chain `body > document slot > office.native slot > OfficeBody container > office.pdf slot > frame`, and the live chain inside the 0.3 PreviewFrame wrapper. Each offers one Add with quote `second`, filename-only `Source: report.docx`, zero writes/sends before Save, and the recorded chain/slot/container facts match.
- Office native-slot negatives (`reviewer-i009-r3-run2.log:58`): 30 fail-closed cases, including missing document/office.pdf slot with native present, missing OfficeBody container, duplicate/nested slots, wrong names, non-div slots, foreign-namespace wrappers, marked OfficeBody container, extra slot siblings, extra divs, reversed/mixed slot orders, and a PDF with the Office-shaped chain. All produce no Add/editor/draft write/send.
- Existing coverage remains green: assistant links/chips, sidebar links, math root/old shapes, PDF/Office PreviewFrame wrapper positives (33 wrapper negatives), 151 general fail-closed cases, and SD-019 geometry (tests 1-6, 9-10).

## Offline isolation and cleanup
- One route-fulfilled `https://int007-shapes.invalid` origin; all other requests aborted; WebSockets closed; service workers blocked; no HTTP listener, live DSH GUI, model call or Send.
- Runner closed the browser, removed its temporary browser profile and isolated React dependency directory, reported 9 pages, 0 sends/unexpected requests/failed requests/WebSockets/page errors/console warnings (`reviewer-i009-r3-run2.log:83`).
- Prior round-1/round-2 evidence files and logs remain unchanged; this reviewer modified no product/spec/state/test/package file.
