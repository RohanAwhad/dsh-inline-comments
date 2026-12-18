# INT-004 spec review — round 2 (independent SPEC_REVIEWER)

**Verdict: SPEC_PASS** (hai-spec-loop reviewer verdict: PASS; no HUMAN_ESCALATION or SPEC_BLOCKER).

Workspace/session: source_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`, worktree_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-004-rendered-links`, branch `hai/INT-004-rendered-links`, base `03346e0573dbbf1f4fe95217d177fa585302793c`; session `session-766a1f34-7972-46ab-9776-5bafe428d564`.

## Independently verified inputs

- `python3 "$HOME/.dsh/skills/hai-build-loop/scripts/worktree.py" verify --worktree-root "$PWD"` → all four identity fields match the supplied workspace, `source_changes: []`, exit 0.
- `npm --prefix .hai run validate-state -- state.yaml` → `valid: 4 intents, 11 decisions, 9 instructions, 3 research, 0 assumptions, 5 observations, 0 unapproved actions, 24 evidence, 0 open questions`, exit 0.
- `.hai/state.yaml` SHA-256: `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5`; `captured_through: ceacd1b9-4ac3-4653-a87d-4ff1e1ed33f8` (state.yaml:7-10). State diff against HEAD adds H16-H18 (state.yaml:130-146), INS-007–009 (state.yaml:229-237) and the capture update; INT-004/DEC-009–011 were already present at HEAD (state.yaml:213-227). No prior human-approved record was altered.
- `spec.md` SHA-256: `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`; 372 lines. Lines 1-278 SHA-256 `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061`, equal to `git show HEAD:spec.md`; the working-tree spec diff is only the blank line 279 plus the INT-004 section at lines 280-372. Section lines 280-372 SHA-256 `a5dd80ef1514b5b8e9907292638cc5b9c3d26350ebd5d53951420d04e53aeab5`.
- Pins: `shasum -a 256 -c logs/hai-spec-loop/INT-004/pins.sha256` → all three `OK`.
- Working tree diff from HEAD: only `.hai/state.yaml` and `spec.md`; no `src/` or `test/` changes. Static test counts are 9/21/17/8/8/24 = 87, matching the round-1 87/87 base run.
- Gate assertions at `spec.md:345-348` independently re-run with exit 0 (state hash, prefix hash, pins). `logs/hai-build-loop/INT-003-prior-behavior.sh` is tracked, 82 lines, branch guard at line 7.

## Round-1 findings — disposition

### INT004-R1-B1 — resolved (SPEC_BLOCKER removed)

Web-search/`ww` no longer appears in any normative requirement, flow, use case, test plan, fixture, or gate: `spec.md:288` (R-012), `:289` (R-013), `:290` (R-014), `:291` (R-015), `:297` (tolerance boundary), `:302` (F-014), `:303` (SD-014), `:311` (UC-020), `:319` (T-009), `:321` (I-006), `:331-334` (gates). It remains only as explicitly out-of-scope diagnosis at `spec.md:295` and `:297`, which state that web-search links live in a `WebBlock` tool-call view, that INT-004/DEC-009 do not cover them, and that they are "not a requirement or gate". Verified against `logs/hai-spec-loop/INT-004/issue-7.md:42-56`, the pinned `ww` renderer at `pins/rc5-web-shell.js:176`, and `src/selection.ts:404-412` (only `assistant-step` rows and `finalNode` attribution are accepted). No remaining requirement or gate implies tool-call support.

### INT004-R1-W1 — resolved

The text-fragment anchor is now scoped in R-014 (`spec.md:290`), F-014 (`spec.md:302`) and SD-015 (`spec.md:304`) to selections intersecting at least one tolerated glyph; non-glyph selections keep `visibleAnchor` exactly. SD-015 specifies per-text-node nonempty half-open intervals, slice ranges, client-rect collection, reuse of `visibleAnchor`'s viewport/overflow/fixed-position clip bounds, clipping, and a positive-area text-rect intersection requirement. The algorithm is implementable with the existing `Range` API in `src/selection.ts`; the installed rc.5 link-icon CSS (`_linkIcon_1ypvv_94`) does not add `user-select:none`, so the existing user-select rejection does not defeat the tolerance. T-009 adds non-glyph Code/Plain/assistant/Markdown geometry assertions and glyph-spanning SD-015 assertions (`spec.md:319`); I-006 checks text-fragment anchor placement and PDF/office/plain/code/HTML/plugin-UI scope negatives (`spec.md:321`).

### INT004-R1-W2 — resolved

R-013 (`spec.md:289`) is now an explicit fail-closed element/attribute allowlist with the leading direct-svg-child position rule. Verified against the pinned renderer:

- GA favicon (`pins/rc5-web-shell.js:134`, `function GA`): svg emits `width`, `height`, `class`, `viewBox`, `fill`, `xmlns`, `aria-hidden="true"`; child path emits `d`, `fill`. All are allowlisted.
- X3 fallback (`pins/rc5-web-shell.js:129`, `X3=`): svg emits `width`, `height`, `class`, `viewBox`, `fill`, `xmlns`, `aria-hidden="true"`, `stroke-width`; paths emit `d`, `stroke`, `stroke-linecap`. All are allowlisted.
- `lU` (`pins/rc5-web-shell.js:172`) renders the svg as the anchor's leading direct child (`[t && d.jsx(Va,...), r]`), and `mw` passes `glyph = !hw(children)`, so image-only links omit the glyph.

The disallowed-element/attribute list in R-013 and the named negatives in UC-022, T-009 and I-006 cover `use`, `title`, `image`, `foreignObject`, `text`, `script`, `style`, nested `svg`, `role`, `tabindex`, event handlers, unlisted attributes, non-leading/non-direct placement, and an `aria-hidden` wrapper. The observed renderer shapes are admitted and the named negatives are rejected.

### INT004-R1-W3 — resolved

I-006 (`spec.md:321`) now includes independent surface-scope negatives with the same anchor-plus-glyph shape in PDF/Office, plain, code, rendered HTML, plugin UI (`data-inline-comments-ui`) and other surfaces, asserting no Add/editor/draft write.

### INT004-R1-W4 — resolved

I-007 (`spec.md:323`) requires cleanup on both success and failure while preserving the script's exit status and leaving no clone; the command block (`spec.md:356-358`, `:366`) uses `trap cleanup EXIT`, clears the trap, removes `${INT004_REPLAY:?}`, and re-exits with the captured status. No tracked prior script/test/oracle/fixture edits are requested.

### NITs — resolved

- N1: `spec.md:334` now says "final independent reviewer verdict is PASS, not a warning-only verdict"; no `PASS_WITH_WARN` string remains anywhere in `spec.md`.
- N2: `spec.md:345-348` now asserts the state hash, the 1-278 prefix hash, and the pin checksums.
- N3: `spec.md:295` distinguishes text-bearing links from image-only links (`mw` `glyph = !hw(children)`; image-only links omit the glyph and remain img-control rejected).
- N4: the retention rule is explicit at `spec.md:296` and referenced at `spec.md:321`: record SHA-256 values in tracked review evidence or force-add the ignored pins/runner.

## Fresh review findings (non-blocking)

### INT004-R2-W1 — WARN: pin both real icon variants as explicit positives

`T-009` (`spec.md:319`) and `I-006` (`spec.md:321`) call for positive allowlisted-shape/attribute cases and "shipped DOM shapes", but do not explicitly name both observed variants: the GA favicon (`path` with `d`/`fill`) and the X3 fallback (`svg` `stroke-width`; `path` `stroke`/`stroke-linecap`). The allowlist itself matches both (`spec.md:289`), so this is not a contract gap, but neither test plan names both as required positive fixtures. A future implementation could accidentally reject the fallback's stroke attributes while passing generic path-only positives. Suggested (non-blocking) strengthening: name both pinned shapes in T-009 and I-006 and assert the fallback's `stroke-width`/`stroke-linecap` are accepted.

### INT004-R2-N1 — NIT: define the attribute list that applies to `<g>`

`spec.md:289` lists `g` among the allowed elements and then says "shape attributes only geometry ... and presentation ...". It does not explicitly say whether that shape-attribute list governs `<g>` (including `transform`). The positive plan at `spec.md:319` requires "shape-only g" cases, so an explicit "the shape-attribute list also applies to `g`" would remove the only remaining allowlist-grammar ambiguity.

### INT004-R2-N2 — NIT: clarify "union" bounding rect and "excludes the glyph" test wording

`spec.md:304` says to "clip the union of those text rects to those bounds", while `Candidate.anchor` is a single `Rect`; `spec.md:319` then says the text-fragment anchor "excludes the glyph". With text on both sides of an inline icon, the bounding rectangle of the text rects can still overlap the icon's coordinate area even though the icon rect is not a contributing rect. Clarify that the anchor is the bounding rectangle of the selected text-slice rects clipped to the existing bounds, and that "excludes the glyph" means the glyph rect is never a contributing client rect. This avoids an over-strong geometric assertion in the new tests.

### INT004-R2-N3 — NIT: cause wording for empty links

`spec.md:295` says `lU` renders `[glyph, children]` "only when the link has non-image children"; an empty link (`hw([]) === false`) would still receive the glyph and no text. The observation is accurate for text-bearing links and does not affect the requirements (icon-only selections still offer no Add), but "non-image children" could be stated as "non-image/empty children".

## Trace and coverage

- R-012 (`spec.md:288`) → INT-004/DEC-009/DEC-010; R-013 (`:289`) → INT-004/DEC-010/DEC-011; R-014 (`:290`) → DEC-009/DEC-010 plus preserved R-003–R-007/R-010/R-011; R-015 (`:291`) → INT-004/DEC-011. All traces resolve to actual records at `.hai/state.yaml:213-237`.
- No `ASM-*` records exist (`.hai/state.yaml:256`); RES-003 is cited as factual context only (`spec.md:282`, `:295`); OBS records are not used as requirements. H14/A6/H15 and H16–H18 support the human records; no requirement is sourced from agent research, observation, or assumption.
- Flows and use cases cover happy paths, endpoints/element offsets, link contexts, icon-only/blank/empty failures, rejections, surface-scope negatives, and live acceptance (F-014/F-015; UC-020–UC-024). Tests map to R-012–R-015 and those flows/use cases; the 87-test baseline is preserved; I-007 preserves prior-intent regression coverage. Done gates `G-INT004-0`–`G-INT004-3` (`spec.md:331-334`) are ordered, executable, and consistent with INS-007–009.

**PASS evidence:** blockers and warnings from round 1 are resolved against the actual pinned renderer and installed source; the revised v6 section has no unresolved human escalation, fake trace, contradiction, untestable requirement, weakened test, or infeasible gate. Remaining items are the non-blocking WARN/NITs above. The reviewed artifact is `spec.md` SHA-256 `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177` with state SHA-256 `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5`.
