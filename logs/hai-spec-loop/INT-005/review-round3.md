# INT-005 Spec Review — Round 3 (fresh independent SPEC_REVIEWER)

Verdict: **SPEC_BLOCKER** (FAIL)

Workspace: `source_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`,
`worktree_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments`,
branch `hai/INT-005-file-math-comments`, base `8efc4311f70bbc7761b0cd353c932db288181eb8`;
session `session-766a1f34-7972-46ab-9776-5bafe428d564`.

Reviewed artifact: `spec.md` SHA-256
`891d324a84221dbac3b5d22007b019cf98d0f17ec66cd93d908292112d4d5a81`, 482 lines.
`Version 9` is at line 376; the INT-005 section starts at line 374. Lines 1–372 hash to
`deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`, identical to
`HEAD:spec.md` (372 lines); `git diff --numstat` is `110 0 spec.md`; `git diff --check` clean.
INT-002 v2, INT-003 v4 and INT-004 v6 bytes are preserved. This review did not edit `spec.md` or `.hai`.

## Verifications performed independently

- `.hai/state.yaml` SHA-256
  `3b7463509c21713534bfb49fd6bbce55d33fe75e091a4aaba5d5545e7e5e623f`;
  `captured_through: 61a48c57-61b3-491a-9587-8208d488803c` occurs once at `.hai/state.yaml:9`.
  Validator: `valid: 5 intents, 13 decisions, 11 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 28 evidence, 0 open questions`.
- `python3 "$HOME/.dsh/skills/hai-build-loop/scripts/worktree.py" verify --worktree-root "$PWD"`
  exits 0; the four workspace fields match `logs/hai-spec-loop/INT-005/workspace.json:1-L5`;
  `current_source_inputs` are the base state/spec hashes; `source_changes` is empty.
- Pins: `shasum -a 256 -c logs/hai-spec-loop/INT-005/pins.sha256` verifies all nine entries:
  `pins/rc2-documentpreview.js` `d8d2b78c…`, `pins/rc5-documentpreview.js` `99f72f2b…`,
  `pins/rc5-web-shell.js` `0f3fc6b8…`, `katex-probe.log` `b2826069…`, `katex-probe.mjs`
  `a48fe6d6…`, `pins/katex-0.18.7-renders.json` `f5a02451…`,
  `pins/katex-0.18.7-post-react.json` `c59fbd225e…`, `scaffolding-probe.log` `58222789…`,
  `scaffolding-probe.mjs` `11054bc4…`.
- Fixture-deps: the named INT-003 worktree path exists; the 86-file manifest
  (`logs/hai-spec-loop/INT-005/fixture-deps.sha256:1-L86`) matches the 86-file tree digest
  `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28`.
- Baseline tests: `npm test` passes 98/98 (0 fail/cancelled/skipped/todo). Per-file counts are
  9/21/17/8/8/35; `test/selection.test.ts` has 35 tests.
- Pin-map references rechecked directly: `h4` `pins/rc5-web-shell.js#L165`, `break` `#L167`,
  `fw` `#L170`, `gU` `#L172`, `a2/sw/YF` `#L165`, `inlineCode` `#L168`, `cU/mw` `#L172`,
  `ow` `#L165`, `nR` `#L134`, class tokens `#L120`. Line refs in `pin-map.txt` are correct.
- Preview fact rechecked: `pins/rc5-documentpreview.js#L1616-L1621` passes only `text`,
  `streaming`, `labels`, `pathImages` — no `fileMentions`; `cU` returns its children without
  `openFile` (`pins/rc5-web-shell.js#L172`). The pinned preview renders no file chips; the
  spec's assistant-only chip scope is correct.
- Style allowlists rechecked against every `style`/attribute in the raw and post-React KaTeX
  fixtures. All observed MathML attributes are in SD-018 (`xmlns`, `display`, `encoding`,
  `width`, `height`, `lspace`, `voffset`, `mathbackground`, `scriptlevel`, `displaystyle`,
  `mathcolor`, `style`, `linebreak`, `largeop`). All observed `.katex-html` style properties
  (`background-color`, `border-bottom-width`, `border-style`, `border-width`, `border-color`,
  `color`, `height`, `margin-right`, `min-width`, `padding-left`, `position`, `text-shadow`,
  `top`, `vertical-align`) are in the SD-018 allowlist and values are covered. The post-React
  fixture shows the required trailing-semicolon forms. The vendor asset/CSS hashes remain
  recorded provenance (not re-extracted from the asar this round); acceptance uses the pinned
  fixtures/probe logs as stated.

## Round-2 finding status

- **F-001 (B1) — FIXED.** The MathML style rule now accepts the post-React CSSOM form
  (`mstyle text-shadow` / `mpadded border`) with one declaration and an optional trailing `;`,
  and the post-React fixture (`c59fbd225e…`) is pinned; T-009/I-006 require those exact
  serialized strings. The `.katex-html` style rule is now a property allowlist with value
  restrictions and covers every style observed in the pinned KaTeX 0.18.7 output.
- **F-009 (B2) — NOT FULLY FIXED (blocking residual F-015).** The blockquote, `<br>` and
  list-item-block scaffolding rules were added and the probe covers those shapes. The
  renderer's **root-level** newline scaffolding is still missing.
- **F-010 — NOT FULLY FIXED (blocking residual F-017).** The endpoint table was added, but its
  "rejects" semantics conflict with L403/R-018 for trailing-edge boundaries and are ambiguous
  for ranges that include other math.
- **F-011 — FIXED.** `.katex-html`/svg styles are property/value allowlisted.
- **F-012 — FIXED.** `\phantom{x}` → `x` is defined, the transparent `.katex-html` layer is
  quoted, and the example/tests are present.
- **F-013 — FIXED.** The "preserves prior behavior outside R-016–R-019" wording and the
  scoped svg bypass text are corrected (`spec.md:376`, `:386`, `:402`, `:418`).
- **F-014 — FIXED.** The cU label grammar is recursive with no-attribute `strong`/`em`/`del`,
  text-only `code`, empty `br`, and inline `.katex`.
- **Round-1 fixes retained:** F-002 preview scope; F-003 I-007 fixture-deps staging (path,
  manifest, digest verified); F-005 svg exemption scoped; F-006 exact tokens and chip
  attributes; F-007 U+200B omitted; F-008 pins/retention (nine pins, post-React fixture,
  probe logs/scripts). Pin-map line refs verified.

## Blocking findings

### F-015 [SPEC_BLOCKER, residual F-009] SD-016 omits the renderer's root-level newline scaffolding

**Locations:** `spec.md:391` (observed cause / scaffold list), `spec.md:404` (SD-016 skip
rule), `spec.md:405` (exact examples), `spec.md:414-L415` (UC-026/UC-027), `spec.md:423`
(T-009), `spec.md:425` (I-006).

**Evidence:** The pinned `MarkdownText` renderer emits newline-only text nodes at the
document root, not only inside blockquotes/list items:

- Non-streaming: `gU` calls `h4(c2(...), !1)` (`pins/rc5-web-shell.js#L172`); `h4` pushes a
  literal `"\n"` between top-level children when `t` is false
  (`pins/rc5-web-shell.js#L165`). `MarkdownText` renders those children directly under its
  `div` root (`pins/rc5-web-shell.js#L176`).
- Streaming: `vU.render` pushes `"\n"` between top-level blocks for both frozen and new
  children (`pins/rc5-web-shell.js#L173-L175`), and before the footnote section.
- SD-016 currently skips only `"\n"` text nodes that are direct children of `blockquote` or
  `li`, plus the post-`<br>` newline (`spec.md:404`). It includes root-level `"\n"` nodes as
  ordinary selected text. The scaffolding probe has the same condition
  (`logs/hai-spec-loop/INT-005/scaffolding-probe.mjs:53-L54`) and its cases only construct
  blockquote/list/`<br>` shapes (`:75-L82`); it never includes root newline nodes. The probe
  log's "All non-math cases" claim (`scaffolding-probe.log:66-L67`) therefore does not cover
  the actual root shape.
- Independent reviewer probe (Playwright/headless Chrome, direct implementation of SD-016
  as written; DOM reflects the pinned renderer):
  - `<div class="markdown"><p>a</p>\n<p>b</p></div>`: native
    `Selection.toString()="a\n\nb"`; SD-016 projection `"a\n\n\n\n\nb"` (the root `"\n"`
    node is included and also triggers two block-change separators).
  - `<div class="markdown"><p>a</p>\n<span class="katex-display">…x2…</span>\n<p>b</p></div>`:
    SD-016 projection `"a\n\n\n\n\nx2\n\n\n\n\nb"`, whereas `spec.md:405` requires
    `Before para.\n\nx2\n\nAfter para.` (same shape). The actual DOM for the spec's primary
    display-math example has exactly these root `"\n"` nodes.
  - `<div class="markdown"><p>a <span class="katex">…x2…</span> end</p>\n<p>b</p></div>`:
    projection `"a x2 end\n\n\n\n\nb"` instead of the expected `"a x2 end\n\nb"`.
  - `<div class="markdown"><h2>h</h2>\n<p>b</p></div>` and a tight list plus a paragraph also
    produce five newlines at top-level boundaries.

**Impact:** In both eligible surfaces (assistant MarkdownText and sidebar MarkdownText, which
share `_w`/`gU`/`vU`), any math-containing selection that spans top-level blocks gets a quote
with duplicated newlines and does not match the SD-016 strings, UC-027's explicit example, or
the required live/offline exact-quote checks. The T-009/I-006 "renderer-shaped" fixtures omit
these root nodes, so the offline gates would pass while the live app fails; G-INT005-1/2/3
would be built on incomplete fixtures. F-009 is not fully resolved.

**Required fix:** Extend the SD-016 scaffolding skip (and the shared SD-019 scaffold exclusion)
to the renderer's root-level newline text nodes: a text node whose entire value is `"\n"` that
is a direct child of the pinned Markdown root (the `MarkdownText` root `div` carrying the
pinned `_markdown_1ypvv_5` class token; also the streaming `vU` root pushes and the root
newline before footnotes). Identify the root fail-closed (pinned class token/attribute), not
by a generic ancestor. Update the observed-cause scaffold list (`spec.md:391`), pin-map, and
the probe; add root-shaped fixtures (top-level paragraph/display math/paragraph, inline math
across paragraphs, heading/paragraph, tight list/paragraph) to T-009 and I-006 with exact
expected strings and native equality for non-math; re-run and re-pin the probe evidence.
Update the SD-019 anchor walk to exclude these same root newline nodes.

### F-016 [SPEC_BLOCKER] SD-016's native-equality claim and block-separator rule diverge for tight lists, headings and tables

**Locations:** `spec.md:404` ("Non-math content in a math-containing selection projects to the
same prose text/separators as the native renderer"; block-ancestor list includes
`li`, `h1`–`h6`, `td`, `th`; every block-ancestor change inserts `\n\n`), `spec.md:405`
(examples), `spec.md:414-L415` (UC-026/UC-027 math positives in lists/tables/headings),
`spec.md:423` (T-009), `spec.md:425` (I-006). Authority: DEC-012 exact quote
(`.hai/state.yaml:265-L267`).

**Evidence:** The renderer produces these structures without newline scaffolding:
`fw`/`dw` render a tight list as `<ul><li>a</li><li>b</li></ul>`
(`pins/rc5-web-shell.js#L170`); headings are plain `h1`–`h6` (`#L167`); tables are
`table`/`tr`/`td`/`th` (`aU`/`J8`, `#L172`). With SD-016 as written (after treating root
scaffolding correctly), independent Chromium measurements:

| Renderer-shaped structure | native `Selection.toString()` (prose) | SD-016 block-change rule |
|---|---|---|
| tight list `<ul><li>a</li><li>b</li></ul>` | `a\nb` | `a\n\nb` |
| heading + paragraph `<h2>a</h2><p>b</p>` | `a\nb` | `a\n\nb` |
| table cells `<td>a</td><td>b</td>` | `a\tb` | `a\n\nb` |
| table rows `<tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr>` | `a\tb\nc\td` | `a\n\nb\n\nc\n\nd` |
| loose list with `p` wrappers | `a\n\nb` | `a\n\nb` (matches) |
| nested blockquote/list with scaffolding | `a\n\nb` | `a\n\nb` (matches) |

The block-ancestor list deliberately includes `li`, `h1`–`h6`, `td`, `th`, so cross-item,
heading-to-paragraph and cell-to-cell math selections are intended and required
("math inside … lists/tables/headings"). A user copying the prose gets `\n` or `\t`; the
plugin's math-containing selection gets `\n\n`. The universal sentence in SD-016 is false,
T-009's "verifying projected quotes equal native `Selection.toString()`" cannot pass for these
renderer shapes if they are tested, and UC-026/UC-027's "exact quote per SD-016" do not state
which of the two strings is expected. DEC-012 requires the exact quote; the current rule
changes prose separators whenever math is present.

**Required fix:** Make the projection match the native prose separators for these renderer
shapes (e.g., `\n` between sibling `li` elements of a tight list and between a heading and the
following block, `\t` between table cells in a row and `\n` between rows, `\n\n` between
paragraph/loose-list blocks; retain `\n\n` for ordinary paragraph block changes), or, if the
writer intends the projection to be the definition even where it differs from native, remove
the false universal claim and state the exact expected strings for each crossing. In either
case add the tight-list, heading/paragraph, table-cell/table-row and nested cases to the probe,
T-009 and I-006 with native-comparison assertions (or explicit golden strings), and align
UC-026/UC-027. This is agent-fixable; no human choice is required if it is reconciled with
DEC-012's exact quote (matching native is the safer reading). The root-level fix in F-015 is
separate and does not resolve these block-type mismatches.

### F-017 [SPEC_BLOCKER] Endpoint-table "rejects" semantics conflict with L403/R-018 for trailing-edge boundaries and are ambiguous for multi-math ranges

**Locations:** `spec.md:406` (endpoint table), `spec.md:403` (non-math/hidden-only rule),
`spec.md:384` (R-018), `spec.md:386` (R-020), `spec.md:416` (UC-028), `spec.md:423` (T-009),
`spec.md:425` (I-006).

**Evidence:** The table says `.katex` offset 2 "as a start boundary it rejects (the edge starts
after visible math)" and `.katex-display` offset 1 "as a start boundary rejects". Two readings
are possible:

- Selection-level rejection: a selection starting at the trailing edge of math A and ending
  inside visible math B (or after prose containing math B) is rejected even though it includes
  rendered KaTeX math. That contradicts R-018 ("a genuine nonempty native selection that
  includes rendered KaTeX math offers one Add") and L403, whose only rejection for math is a
  selection that selects `.katex-mathml` text with no visible `.katex-html` text (plus blank
  quotes). A range beginning at `.katex` A offset 2 selects no hidden content of A; it should
  contribute no slice from A.
- Edge-level rejection: "rejects" means the endpoint cannot clamp to visible math, but the
  earlier rows use "rejects" for selection rejection (end boundary offset 0/1 selects hidden
  MathML). The table never states which reading applies, so T-009/I-006 cannot write an
  unambiguous expectation for the required "endpoint table cases at `.katex` 0/1/2,
  `.katex-display` 0/1". The table is also selection-scoped ("when the selection intersects an
  allowed math subtree") while each row is endpoint-scoped, so an endpoint at a *different*
  math wrapper in a selection that intersects some math is ambiguous.

**Impact:** The required endpoint tests have no single expected outcome; one reading rejects
valid selections that include rendered math (R-018 overreach), the other weakens the
hidden-only rejection for end boundaries (R-019/UC-029). The builder cannot implement or test
F-010 consistently.

**Required fix:** State per row whether rejection is selection-level or endpoint-level, and
scope each row to the math subtree containing that endpoint. Treat a trailing-edge start
(`.katex` offset 2, `.katex-display` offset 1) as contributing no visible characters from that
math, not as rejecting a selection that otherwise selects visible text; reject only when the
selection selects no visible `.katex-html` text and/or selects hidden `.katex-mathml` text
with no visible `.katex-html` text (L403), or is blank/collapsed. Add explicit expected
outcomes for: `.katex` 0/1/2 start/end, `.katex-display` 0/1 start/end, hidden-mathml-only,
and a selection starting at one math's trailing edge and ending inside a second visible math.
If selection-level rejection is intentional, reconcile it with R-018 or route the conflict;
the current table alone is not consistent.

## Warnings and nits (non-blocking)

- **F-018 [WARN] `.katex-display`/`.katex` wrapper children and offsets are under-specified.**
  `.katex-display` allows "no other nonempty children" (whitespace or empty elements could
  shift offsets), and `.katex` says "exactly two element children" (text nodes may sit between
  them); the endpoint table only covers offsets 0/1 for `.katex-display` and 0/1/2 for
  `.katex`. Tighten to exact child-node content or define the offsets when empty/whitespace
  children exist, so the fail-closed predicate is objective.
- **F-019 [NIT] MathML style `<length>`/`<color>` and `.katex-html` value grammar are not
  fully formal.** "`<color>` is a text color token" and "CSS numbers/units, colors" leave the
  accepted token/regex set unspecified; define the exact accepted tokens (for example the
  KaTeX color grammar used by `\fcolorbox` and the numeric border width) so negative tests are
  unambiguous.
- **F-020 [WARN] Post-React fixture coverage is partial.** The pinned post-React fixture covers
  only `\pmb`, `\fcolorbox`, `\phantom`, and `\frac`; the required `\sqrt` svg, `\newline`/
  `\\`, `\smallint`, `x^2` and display shapes are inferred from the raw fixture. Consider
  recording their post-React DOM (or explicitly stating how I-006 reconstructs them) so the
  "post-React serialized DOM" evidence is complete for every required positive.
- **NIT:** The repeated "the scaffolding probe" evidence line should be updated with the
  root-level cases (F-015) and the pin-map should map `gU` `pins/rc5-web-shell.js#L172`,
  streaming pushes `#L173-L175`, and the `MarkdownText` root `#L176`.

## Verified trace coverage

| Requirement | Authority verified | Result |
|---|---|---|
| R-016 | INT-005 `.hai/state.yaml:259-L277`; DEC-012 `:265-L267`; DEC-013 `:268-L271`; preview fact `pins/rc5-documentpreview.js#L1616-L1621` | Valid, human-supported; assistant-only chip scope is factually correct. |
| R-017 | INT-005; DEC-013 `:268-L271`; extends R-013 | Valid fail-closed chip allowlist; no new human requirement. |
| R-018 | INT-005; DEC-012 `:265-L267`; DEC-013 | Valid, but the exact quote rule (SD-016) has the F-015/F-016/F-017 inconsistencies above. |
| R-019 | INT-005; DEC-013; extends R-013 | Valid fail-closed math allowlist; style rules match pinned output; endpoint table inconsistency is F-017. |
| R-020 | INT-005; DEC-012; DEC-013; preserves prior behavior outside R-016–R-019 | Trace valid; prior-behavior wording fixed. |
| F-016–F-018 / SD-017–SD-019 | R-016–R-020 / DEC-012–013 | Present, but SD-016/SD-019 scaffold definitions miss root newlines (F-015) and SD-016 block separators mismatch other renderer shapes (F-016). |
| UC-025–UC-031, T-009, I-006–I-008, G-INT005-0..3 | R-016–R-020 / INS-010–011 / INS-010 live | Present; tests/fixtures are incomplete for root-level and other Markdown shapes (F-015/F-016). |

No normative trace uses RES/ASM/OBS as authority. `RES-004` (`.hai/state.yaml:296-L300`),
`ASM-001` (`:302-L306`, status unverified and consequence stated at `spec.md:433`) and
`OBS-006` (`:328-L331`) are used only as factual/soft context. H19/A7/H20/A8
(`.hai/state.yaml:147-L167`) and issue #10 support INT-005/DEC-012/DEC-013. No human escalation
is required for F-015–F-017: they are agent-fixable contract ambiguities. The preview-chip
factual correction remains a fact, not a conflict requiring escalation.

## Required response

Revise the INT-005 section to fix F-015, F-016 and F-017 (and the non-blocking items as
appropriate), update T-009/I-006 fixtures and the probe/pin evidence, then request a fresh
independent spec review. Do not claim PASS or start the build until the root-level and
other-shape quote cases and the endpoint table are internally consistent and testable.
