# INT-004 M1 builder notes

- Worktree: `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-004-rendered-links` (branch `hai/INT-004-rendered-links`, base `03346e0573dbbf1f4fe95217d177fa585302793c`).
- Verified before edits: `worktree.py verify` OK (source/worktree/branch/base match); state SHA-256 `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5`; spec SHA-256 `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`; spec prefix L1-278 SHA-256 `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061`; pins 3/3 OK.

## Implementation

- `src/selection.ts`: fail-closed R-013 glyph predicate (`toleratedGlyph`/`glyphShape`/`glyphGroup` plus namespace/attribute/element allowlists and leading-direct-child check), scoped `cleanRange(..., allowGlyph)` exemption, SD-015 `textAnchor`, shared `clipBounds` extracted from `visibleAnchor`, glyph-intersection check and anchor selection in `resolveSelection` only for assistant-step rows and sidebar `markdown`.
- `src/selection.ts` follow-up (live I-008 CODE_BLOCKER): `frameInBody`/`hostSlot` accept only the shipped zoom-frame wrapper chains — PDF direct body>frame or body>host `div[data-slot="sidebar.right.tab.document"]`>frame; Office body > optional host `div[data-slot="sidebar.right.tab.document"]` > OfficeBody container div > optional host `div[data-slot="sidebar.right.tab.document.office.pdf"]` > frame — with the simplified fixture shapes (direct PDF body>frame, one-wrapper Office) preserved; extra/wrong-slot/non-div/owner/control wrappers and missing containers reject. All other PDF/Office checks unchanged.
- `test/selection.test.ts`: 11 new T-009 browser-DOM tests (87 existing tests untouched; 9 link/glyph + 2 live PDF/Office wrapper-chain tests). Covers assistant link/autolink quotes and attribution, full/partial/before/after, anchor/icon/shape element offsets, inline formatting, list/table/blockquote/heading, Markdown dock/float filename-only location without lines, positive allowlist shapes incl. pinned GA + X3 and shape-only g/all attributes, negative placement/children/attributes/wrappers/mixed nodes, image-only links, anchor images, mixed excluded elements, icon-only/blank/empty, non-glyph geometry across Code/Plain/assistant/Markdown, SD-015 text-slice geometry + visible-text-rect requirement + overflow clipping, and surface scope negatives (PDF/Office/plain/code/rendered HTML/plugin UI/tool-call/unowned).
- `client.js`: rebuilt by `npm run build`; SHA-256 `1dfc894813584b9b55f2fe40759a8085768ad5cddc69b9b939947b43a4912400`. Expected run-local artifact; allowed by T-009.

## Two-way implementation choices

0. Live I-008 wrapper fix: only the host slot wrappers named in the finding (`div[data-slot="sidebar.right.tab.document"]` PDF/Office outer and `div[data-slot="sidebar.right.tab.document.office.pdf"]` Office inner) plus exactly one OfficeBody container div (`div`, no `data-slot`, not OWNER/CONTROL) may sit on the body→frame chain; each host wrapper is optional and all other wrappers reject. `hostSlot` requires HTML `div` and the exact slot name and rejects OWNER/CONTROL markers; visible/concealment and all existing uniqueness/owner checks remain.
1. `<g>` grammar: allowed only as a container of the seven listed shape elements, not nested `<g>` or other children; the shape-attribute allowlist (geometry + presentation, including `transform`) also governs `<g>`. Fail-closed reading of R-013 and review NIT R2-N1.
2. Namespaces: require SVG namespace for svg/shape/g and HTML namespace for the `<a href>`; malformed/foreign lookalikes reject. Real pinned renderer satisfies both.
3. Empty/comment-only `<svg>`: passes if position and attributes are allowlisted because the predicate allowlist does not require at least one shape. No renderer output relies on this; rejecting would add a condition not in R-013.
4. Concealment exemption: only the tolerated svg root skips its own `aria-hidden` attribute check; hidden/inert/computed concealment and `user-select:none` checks remain on it and all descendants. Only the svg CONTROL match and that aria-hidden check are bypassed.
5. `visibleAnchor` geometry is preserved exactly by extracting its clip-bounds loop into `clipBounds`; non-glyph selections still use `visibleAnchor`. Glyph selections keep the same early visible-rect gate (any positive text rect implies a range rect), then use `textAnchor`.
6. Glyph intersection is detected with `Range.intersectsNode` on allowed-surface svg roots after `cleanRange`; `textAnchor` walks intersected text nodes, ignores tolerated svg subtrees, takes half-open per-node intervals, unions slice client rects, clips with the same bounds, and requires a positive-area text rect intersecting those bounds. Union is the bounding rect of all collected slice rects, matching SD-015 and review NIT R2-N2.
7. Scope: `cleanRange` gets `allowGlyph=true` only for assistant-step rows and `markdown`; PDF/Office, plain/code, rendered HTML, plugin UI and unowned/other rows remain on existing paths. No client/observer/editor/draft/PDF/zoom changes.
8. No `try/catch`, no new dependencies, no spec/state/manifest/DSH edits, no commit/push.

## T-009 commands and results

Bundled Node v24.21.0; `CHROME_BIN=/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`; npm offline flags set.

```sh
npm run check && npm run build && npm test
# tsc --noEmit: pass (no diagnostics)
# node build.mjs: pass
# node --test test/*.test.ts: tests 98, pass 98, fail 0, cancelled 0, skipped 0, todo 0
```

Full run output recorded in `logs/hai-build-loop/INT-004/t009.out` (ignored). `shasum -a 256 client.js` after build: `1dfc894813584b9b55f2fe40759a8085768ad5cddc69b9b939947b43a4912400`.

## Notes / ambiguities

- Review NIT R2-N1 (`<g>` attribute list) and R2-N2 ("union" bounding rect wording) are resolved fail-closed / bounding-rect as above.
- No skips, only, or weakened prior assertions; all 87 baseline tests remain and pass. The 2 new wrapper-chain tests reproduce the live PDF `[data-textpreview-body] > div[data-slot=sidebar.right.tab.document] > zoom frame` and live Office `body > outer slot > OfficeBody div > office.pdf slot > zoom frame` chains (plus optional-wrapper variants) and reject extra/wrong-slot/non-div/owner/control/missing-container wrappers.
- Milestone verdict is left to the independent reviewer; I-006/I-007/I-008 and G-INT004-* are not claimed by this builder report. No live app/GUI/model/Send actions performed.
- `logs/` is ignored by the repo; these notes and `t009.out` stay local per retention rule.
