# INT-007 I-009 — reviewer-owned offline integration

**Verdict for I-009: PASS.** Final run: 6 tests, 6 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo.

## Evidence
- Runner: [INT-007-shapes.test.mjs](../INT-007-shapes.test.mjs) — SHA-256 `92c0ebbc9a3d72e7a356c60dc9eb7dc68a74d727d2041c1d8a954770164f426c`, mode `664`.
- Command: `INT007_CLIENT_SHA256=db4be1d17d761fba7b95a981850c880b12b51b95ddaea7551b35f1b099048e0a CHROME_BIN=/usr/bin/google-chrome node --test --test-reporter=tap logs/hai-build-loop/INT-007-shapes.test.mjs`
- Raw log: [reviewer-i009-run6.log](reviewer-i009-run6.log) — TAP counts at lines 53–59.
- Preconditions: Node `v24.24.0`, Chrome `144.0.7559.96`, Playwright `1.62.1`, React/ReactDOM `19.2.8`; 35 pin entries OK; state `c116ca1c…`; spec `3502fae4…`; sealed client `db4be1d1…` (runner lines 2–3; hash verified inside the runner).
- Offline isolation: one route-fulfilled `https://int007-shapes.invalid` origin; all other requests aborted; WebSockets closed; service workers blocked; no HTTP listener, live DSH host, model call or Send. Cleanup at runner line 51: browser profile and dependency dir removed, 5 pages, 0 sends, 0 unexpected/failed requests, 0 WebSockets, 0 page errors, 0 console warnings/errors.

## Coverage actually exercised
- Both DSH 0.3.0-rc.5 root shapes (`G5Nw3G_markdown` with assistant marker; sidebar without), site-mark and fallback `vector-effect` LinkIcons, assistant anchor `tabindex="0"` vs sidebar absent, both `G5Nw3G_fileMention` chip shapes with category artworks/vector paths, nested labels and `tabindex="0"`, plus old `_markdown_1ypvv_5`/`_fileMention_1ypvv_85`/`_fileLink_1ypvv_59`/`_linkIcon_1ypvv_94` shapes (runner lines 10, 18, 26).
- Real pointer drags: assistant across fallback/site links and the recording paragraph, last-`2`-safe selection, reverse drag, list context, old shapes; sidebar dock and visible float previews; Save/reopen/restore with exact native quotes, assistant `message-id`/`seq`, sidebar filename-only source with no lines (runner lines 10, 18).
- Math: both root tokens keep `Before x2\n\nAfter` in assistant and Markdown; non-math native quotes unchanged; math SVG/path `vector-effect` rejected (line 26).
- Fail closed: 151 named cases, zero Add/editor/write/send (line 34): vector-effect wrong values and svg/g/non-path shapes; old chip icon vector-effect; mixed/extra/duplicate/missing chip tokens; icon class/wrapper/attribute/child violations; tabindex variants; image/form/control/reference/user-message/sidebar-chip/other-surface/empty/icon-only/blank/concealed cases; math SVG/path vector-effect.
- Geometry: glyph/chip selections place Add from the clipped text-slice anchor; plain text keeps `visibleAnchor` (line 43).

Earlier harness-iteration logs (`reviewer-i009-run1.log` … `reviewer-i009-run5.log`) are preserved; they were fixture/runner defects, not product failures. No product, spec, state, test or package file was modified by this review.
