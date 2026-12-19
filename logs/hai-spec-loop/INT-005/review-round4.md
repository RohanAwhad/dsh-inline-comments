# INT-005 Spec Review — Round 4 (fresh independent SPEC_REVIEWER)

Verdict: **SPEC_BLOCKER** (FAIL)

Workspace: `source_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`,
`worktree_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments`,
branch `hai/INT-005-file-math-comments`, base `8efc4311f70bbc7761b0cd353c932db288181eb8`;
session `session-766a1f34-7972-46ab-9776-5bafe428d564`.

Reviewed artifact: `spec.md` SHA-256
`1e3afb88272466d9e03b1405db33fdd6a005bc32acfc448712bb7a85b0f952ee`, 482 lines.
`Version 10` is at `spec.md:376`; the INT-005 section starts at `spec.md:374`. Lines 1–372
hash to `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`, identical to
`HEAD:spec.md`; `git diff --numstat` is `110 0 spec.md`; `git diff --check` clean.
INT-002 v2, INT-003 v4 and INT-004 v6 bytes are preserved. This review did not edit
`spec.md` or `.hai`.

## Verifications performed independently

- `.hai/state.yaml` SHA-256
  `3b7463509c21713534bfb49fd6bbce55d33fe75e091a4aaba5d5545e7e5e623f`;
  `captured_through: 61a48c57-61b3-491a-9587-8208d488803c` occurs once (`:9`).
  Validator: `valid: 5 intents, 13 decisions, 11 instructions, 4 research, 1 assumptions,
  6 observations, 0 unapproved actions, 28 evidence, 0 open questions`.
- `python3 "$HOME/.dsh/skills/hai-build-loop/scripts/worktree.py" verify --worktree-root "$PWD"`
  exits 0; the four workspace fields match; `current_source_inputs` are the base state/spec
  hashes; `source_changes` is empty.
- `shasum -a 256 -c logs/hai-spec-loop/INT-005/pins.sha256` verifies all nine entries:
  `rc2-documentpreview.js` `d8d2b78c…`, `rc5-documentpreview.js` `99f72f2b…`,
  `rc5-web-shell.js` `0f3fc6b8…`, `katex-probe.log` `b2826069…`, `katex-probe.mjs`
  `a48fe6d6…`, `katex-0.18.7-renders.json` `f5a02451…`,
  `katex-0.18.7-post-react.json` `05bfec23…`, `scaffolding-probe.log` `63cd3a1d…`,
  `scaffolding-probe.mjs` `62f7bdd2…`.
- Fixture-deps: prior INT-003 worktree path exists; the 86-file manifest
  (`fixture-deps.sha256:1-L86`) matches the 86-file tree digest
  `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28`.
- The post-React fixture (`pins/katex-0.18.7-post-react.json`) now has 13 serialized cases
  covering `x^2` inline/display, `\frac`, `\\`, `\newline`, `\smallint`, `\pmb`, `\fcolorbox`,
  `\sqrt`, `\phantom`, `\href`, `\includegraphics`; all observed MathML attributes, wrapper
  tags and `.katex-html` style properties/values are inside SD-018. Observed examples
  `mstyle style="text-shadow: 0.02em 0.01em 0.04px;"`,
  `mpadded style="border: 0.04em solid red;"`, `color: rgb(204, 0, 0);`,
  `border-style: solid; border-width: 0.04em; background-color: blue; border-color: red;`.
- Pinned renderer rechecked: `h4` (`pins/rc5-web-shell.js` at mapped line 165) injects the
  literal newline separators; root `gU(...,!1)` at `:172`; streaming `vU` pushes at
  `:173-L175`; root div `_markdown_1ypvv_5` at `:176`; `fw` list item newline scaffolding at
  `:170`; `aU`/`J8` tables at `:172`; `moff`/`mU`/`yw` footnote output at `:172`/`:176`.
  Rechecked that `aU`/`J8` render one `<th>`/`<td>` per Markdown cell with no nonempty
  content requirement, so an empty Markdown table cell produces an empty `th`/`td`.
- Independent reviewer probes (headless Chrome, pinned Playwright, the pinned KaTeX fixture
  and vendor CSS where math is involved; scripts are run-local `/tmp` probes and are not
  new pins): measured native `Selection.toString()` and the SD-016 v10 rule on additional
  renderer-shaped block structures. Results are cited in F-021/F-022 below.

## Round-3 finding status

- **F-015 (root/streaming/footnote scaffolding) — FIXED.** SD-016 now skips whole-`"\n"`
  text nodes that are direct children of the pinned root `div._markdown_1ypvv_5`,
  `blockquote` or `li`, and the post-`<br>` newline (`spec.md:404`); SD-019 uses the same
  exclusions (`spec.md:407`). The 34-case probe includes root-newline top paragraphs,
  three top paragraphs, streaming-shaped top paragraphs, blockquote, and nested
  blockquote/list; I independently reproduced root `<p>a</p>\n<p>b</p>` native
  `a\n\nb` and the rule gives `a\n\nb`. Footnote-shaped DOM
  (`section > h2.sr-only + ol > li > p`) also matches once the root newline is skipped
  (native `a\n\nFootnotes\nfoot`; rule same).
- **F-016 (native block/cell separators) — PARTIALLY FIXED; residual blocking F-021 and
  F-022.** The added preceding-block-type rule matches native for tight/loose lists,
  heading→paragraph, paragraph→heading, tables with nonempty cells, table inside list,
  blockquote→list, list→blockquote, nested tight lists, `<pre>` between paragraphs, and
  multiple headings. The 34-case matrix verifies these. However the rule still misses
  native for `.katex-display` boundaries and for tables with empty cells (below).
- **F-017 (endpoint semantics) — FIXED.** Endpoint semantics are now edge-level, scoped
  to the math subtree containing the endpoint, and consistent with R-018/L403: `.katex`
  offset 0/1 is the visible start for both start and end; offset 2 the visible end;
  `.katex-display` 0/1 map to visible start/end; `.katex-html` endpoints slice normally;
  `.katex-mathml` endpoints contribute nothing; selection is rejected only with no
  visible `.katex-html` text anywhere; a trailing-edge start into visible math B is
  accepted and quotes B (`spec.md:406`). T-009/I-006 include the cases.
- **F-018 (wrapper whitespace/extra nodes) — FIXED.** `.katex-display` requires exactly
  one `.katex` child and no other child nodes; `.katex` exactly two child nodes in order;
  `.katex-mathml` exactly one `<math>` child and no other child nodes
  (`spec.md:402`); negatives are listed at `spec.md:423`/`:425`.
- **F-019 (length/color/value grammar) — FIXED.** MathML style is limited to the two
  exact post-React forms with explicit `<length>` and `<color>` regexes; `.katex-html`
  style has property/value regexes including rgb/rgba/hsl/hsla colors, length properties,
  `solid`, `relative`, and three-token `text-shadow` (`spec.md:402`). Every observed
  style in both pinned fixtures satisfies the grammar; the listed negatives are
  testable.
- **F-020 (post-React fixture + probe hashes) — FIXED.** Expanded post-React fixture and
  34-case probe are pinned and match `pins.sha256` (`05bfec23…`, `63cd3a1d…`,
  `62f7bdd2…`); I-006/T-009 reference the full fixture and all 34 probe fixtures.
- **Round-1/2 fixes retained:** assistant-only chips and preview math-only
  (`spec.md:380-L390`); I-007 fixture-deps staging with digest `3c38f7fc…`
  (`spec.md:426`, command block); exact class tokens, recursive `cU` grammar, `\phantom`,
  U+200B, pin-map and retention (`spec.md:392`, `:400-L407`). Post-React trailing
  semicolons are required and tested.

## Blocking findings

### F-021 [SPEC_BLOCKER, residual F-016] SD-016's `.katex-display` separator rule contradicts native Chrome output, R-018, and its own preceding-block rule

**Locations:** `spec.md:404` (the block-change rule includes `.katex-display` in the
`\n\n`-triggering preceding-block set, and the following sentence "Display math is its
own block: prose→`.katex-display` and `.katex-display`→prose contribute `\n\n`"),
`spec.md:405` (goldens `top display math a\n\nx2\n\nb`, `Before para.\n\nx2\n\nAfter
para.`, `blockquote display math a\n\nx2\n\nb`), `spec.md:415` (UC-027 explicit
"display between paragraphs yields `Before para.\n\nx2\n\nAfter para.`"),
`spec.md:423` (T-009), `spec.md:425` (I-006). Authority: R-018 `spec.md:384` requires
"native prose separators preserved"; DEC-012 `.hai/state.yaml:265-L267` exact quote.

**Evidence:** The v10 probe's display fixtures only cover p→display→p or
blockquote-p→display→p (`logs/hai-spec-loop/INT-005/scaffolding-probe.mjs:81-L85`,
`:92`); they never test display followed by a heading, list, blockquote, table or pre,
nor display preceded by a heading/list/table, so the rule was never compared with native
for these shapes.

1. Round-1 independent reviewer evidence, using the real KaTeX display shape between
   two paragraphs, already records native output
   `"para.\n\n𝑥\n2\nx2\nAfter"` (`logs/hai-spec-loop/INT-005/review-round1.md:186-L190`):
   after the visible `x2` there is exactly **one** `\n` before `After`, not two.
2. My independent headless-Chrome probe (renderer-shaped DOM with vendor CSS) measured:
   - `<p>a</p><span class="katex-display">…</span><p>b</p>` → native
     `a\n\nx2\nb`; with the pinned `x^2 display=true` fixture and `.katex-mathml`
     removed, visible native is `a\n\nx \n2\n \nb`. The internal `\n`/space inside
     `.katex-html` is layout between `x` and `2`; the block separator after the display
     is **one** `\n`.
   - display→heading `x2\nb`; display→list `x2\nb`; display→blockquote `x2\nb`;
     display→table `x2\nb`; display→pre `x2\na`; display→p `a\n\nx2\nb`.
   - heading→display `a\nx2\nb`; list item→display `a\nx2\nb`; p→display→list
     `a\n\nx2\nb`.
   - blockquote p→display→p `a\n\nx2\nb`.
   Therefore `.katex-display` as the preceding block contributes `\n`, not `\n\n`; and
   prose→display is governed by the preceding block type (`p`/`blockquote` → `\n\n`,
   `h1`–`h6`/`li`/`td`/`th`/`pre` → `\n`), not always `\n\n`.
3. The sentence at `spec.md:404` ("prose→`.katex-display` ... contribute `\n\n`")
   directly contradicts the preceding sentence's rule for any prose whose nearest block
   is `h1`–`h6`, `li`, `td`, `th` or `pre`: the general rule gives `\n` for those
   transitions while the sentence says `\n\n`. The implementation cannot satisfy both.

**Impact:** Any quote that follows a display-math block with prose, a heading, a list,
a blockquote, a table or a code block gets an extra newline relative to native
`Selection.toString()`. The spec's own goldens (`a\n\nx2\n\nb`, `Before
para.\n\nx2\n\nAfter para.`) and UC-027's required example are wrong against R-018's
"native prose separators preserved". T-009/I-006 would assert the wrong strings and
G-INT005-1/2/3 would encode them; the live acceptance in I-008 compares the same wrong
expected quote. The 34-case "all non-math goldens equal native" claim is true only
because no non-math display fixture exists.

**Required fix:** Correct `spec.md:404` as follows:

- Remove `.katex-display` from the set of preceding blocks that trigger `\n\n`; the
  general rule should use `p` (and `blockquote` where it can be a nearest block) only.
  A `.katex-display` block behaves like a heading/list item when it is the preceding
  block: `\n`.
- Replace the "prose→`.katex-display` and `.katex-display`→prose contribute `\n\n`"
  sentence with: `.katex-display` is its own nearest block; the incoming separator is
  the general preceding-block separator (`p`/`blockquote` → `\n\n`, otherwise `\n`),
  and the outgoing separator is `\n`; a selection starting/ending inside the display
  math adds no outer separator.
- Correct the goldens at `spec.md:405` (top display → `a\n\nx2\nb`; Before/After →
  `Before para.\n\nx2\nAfter para.`; blockquote display → `a\n\nx2\nb`), the UC-027
  example at `spec.md:415`, and T-009/I-006 expected strings.
- Add, to the probe, T-009 and I-006: display→p, display→heading, display→list,
  display→blockquote, display→table, display→pre, heading/list/blockquote/table→display,
  display inside a tight list/blockquote, and p→display→list, with native comparisons
  for non-math prose and exact goldens for math. Re-run and re-pin
  `scaffolding-probe.log`/`.mjs` and `pins.sha256`.

This is agent-fixable: R-018 already requires native prose separators; no human choice
is needed.

### F-022 [SPEC_BLOCKER, residual F-016] SD-016 drops `\t` separators contributed by empty `th`/`td` table cells

**Locations:** `spec.md:404` ("Between consecutive visible slices insert the ... `\t`
between `td`/`th` cells of the same `tr`"), `spec.md:405` (table goldens),
`spec.md:414-L416` (UC-026/UC-028 tables), `spec.md:423` (T-009), `spec.md:425` (I-006).
Authority: R-018 `spec.md:384`; DEC-012 exact quote.

**Evidence:** The pinned table renderer `aU`/`J8`
(`logs/hai-spec-loop/INT-005/pins/rc5-web-shell.js:172`, mapped at
`logs/hai-spec-loop/INT-005/pin-map.txt`) emits one `th`/`td` per Markdown table cell,
including cells whose inline children are empty. Markdown tables can legitimately have
empty cells (`| a |  | b |`). The probe's table fixtures use only nonempty cells
(`logs/hai-spec-loop/INT-005/scaffolding-probe.mjs:71`, `:90`), so the T-009/I-006
tables miss this shape.

My independent headless-Chrome probe of renderer-shaped tables:

| DOM shape | native `Selection.toString()` | SD-016 v10 rule |
|---|---|---|
| `<td>a</td><td></td><td>b</td>` | `a\t\tb` | `a\tb` |
| `<td>a</td><td>b</td><td></td>` followed by next row `<td>c</td><td>d</td><td>e</td>` | `a\tb\t\nc\td\te` | `a\tb\nc\td\te` |
| `<td></td><td>b</td>` (leading empty cell) | `b` | `b` |
| nonempty cells (`a`,`b` row) | `a\tb\nc\td` | matches |

The rule collects only text-node slices and inserts one separator between consecutive
visible slices. An empty cell creates no slice, so the tab for that cell boundary is
lost; a trailing empty cell before a row change loses the trailing `\t`. Leading empty
cells at selection start produce no leading tab in native, so the exact edge behavior
must also be specified. A table cell can contain inline math (`| a |  | $x^2$ |`), so a
math-containing selection across such a table gets the wrong quote and the wrong
T-009/I-006 golden.

**Impact:** R-018/DEC-012 exact quote is wrong for ordinary Markdown tables with empty
cells (a common renderer shape); the table math fixtures and UC-026/UC-028 are
incomplete; offline gates would pass while live quotes differ.

**Required fix:** State the table separator rule at cell-boundary granularity, not only
between consecutive text slices: traverse the cells of the nearest `tr` and emit one
`\t` for each cell boundary crossed between visible content, including empty cells;
define leading/trailing empty-cell behavior against native (leading empties at the
start of the selection are not emitted; internal/trailing empties contribute `\t`; any
trim rule still applies after projection). One implementable option is to retain
zero-length cell slices that contribute separators but no characters. Add probe,
T-009 and I-006 cases for empty middle/last/first cells, empty header cells, a row with
empty cells containing inline math, a table with empty cells inside a list/blockquote,
and selections starting/ending at empty-cell edges; assert exact goldens and native
equality for non-math cases. Re-run and re-pin the probe evidence and `pins.sha256`.

## Warnings and nits (non-blocking)

- **F-023 [WARN] Selection-edge synthetic separators are unspecified.** SD-016 inserts
  separators only between consecutive visible slices, so a selection that begins with a
  renderer `<br>` or ends after a trailing `<hr>`/empty block/empty table cell can omit
  native leading/trailing newlines. Independent probe examples:
  `<p><br>a</p><p>b</p>` native `\na\n\nb` (rule `a\n\nb`);
  `<p>a</p><hr>` native `a\n\n` (rule `a`);
  `<p>a<br></p><p>b</p>` native `a\n\nb` (rule matches because the block change wins);
  trailing `<br>` alone is an edge. Renderer emits `<br>`+`\n` and `<hr>`. If SD-016
  intentionally clips to selected visible slices and omits outer synthetic separators,
  say so explicitly and reconcile the R-018 "native prose separators preserved" wording;
  otherwise define and probe these selection-boundary cases. These are unlikely user
  drags but are scripted `selectNodeContents`/endpoint cases T-009 should pin down.
- **F-024 [NIT] "Math goldens equal native prose text with only hidden MathML/annotation
  and U+200B removed plus visible `.katex-html` text" (`spec.md:405`) is not a
  reproducible derivation.** Native `Selection.toString()` inserts layout newlines and
  spaces inside `.katex-html` (for `$x^2$`, visible-layer native text is `x \n2`, while
  the golden is `x2`). The goldens are the SD-016 text-node projection plus explicit
  block separators, not native output with characters filtered out. Reword so I-006
  derives expected math quotes from text-node slices and separators, not by stripping
  `Selection.toString()` (otherwise the stated oracle is impossible).
- **F-025 [NIT] The streaming probe case is DOM-identical to the non-streaming case**
  (`scaffolding-probe.mjs:62` vs `:64`). The root-newline skip covers both, but if the
  evidence is meant to verify the `vU` frozen/tail push shape, add a fixture with the
  frozen elements and tail separated by root `"\n"` nodes (and a streaming math case).
- **F-026 [NIT] After the F-021/F-022 fix, update the pin-map/probe pin hashes and any
  changed probe counts in `spec.md:376`, `:391`, `:405`, T-009 and I-006.**

## Verified trace coverage

| Requirement | Authority verified | Result |
|---|---|---|
| R-016 | INT-005 `.hai/state.yaml:259-L277`; DEC-012 `:265-L267`; DEC-013 `:268-L271`; preview fact `pins/rc5-documentpreview.js:1616-L1621` | Valid; assistant-only chip scope correct. |
| R-017 | INT-005; DEC-013; extends R-013 | Valid fail-closed chip allowlist. |
| R-018 | INT-005; DEC-012; DEC-013 | Valid trace, but SD-016 quote rule is inconsistent with native for display-math transitions (F-021) and empty table cells (F-022). |
| R-019 | INT-005; DEC-013; extends R-013 | Valid; SD-018 matches both pinned fixtures; F-017/F-018/F-019 resolved. |
| R-020 | INT-005; DEC-012; DEC-013; preserves prior behavior outside R-016–R-019 | Valid. |
| F-016–F-018 / SD-017–SD-019 | R-016–R-020 / DEC-012–013 | Present; SD-016 residual F-021/F-022; SD-019 exclusion list matches SD-016. |
| UC-025–UC-031, T-009, I-006–I-008, G-INT005-0..3 | R-016–R-020; INS-010–011 | Present; quote fixtures/goldens incomplete for display transitions and empty table cells. |

No normative trace uses RES/ASM/OBS as authority. `RES-004` (`.hai/state.yaml:296-L300`),
`ASM-001` (`:302-L306`, soft and consequence stated at `spec.md:433`) and `OBS-006`
(`:328-L331`) remain factual/soft context; H19/A7/H20/A8 (`:147-L167`) and issue #10
support INT-005/DEC-012/DEC-013. The fixes for F-021/F-022 are agent-resolvable: R-018's
"native prose separators preserved" and DEC-012's exact quote dictate matching native
for prose/cell separators; no human escalation is required. The preview-chip correction
remains a factual alignment, not a conflict.

## Required response

Revise the INT-005 section to fix F-021 and F-022 (and the non-blocking items as useful),
correct the display-math and empty-table-cell goldens, update the probe/T-009/I-006
fixtures and `pins.sha256`, then request a fresh independent spec review. Do not claim
PASS or start the build until the separator rule is internally consistent and matches
native for display-math boundaries and empty table cells.
