# INT-005 Spec Review — Round 5 (fresh independent SPEC_REVIEWER)

Verdict: **SPEC_BLOCKER** (FAIL)

Workspace: `source_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`,
`worktree_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments`,
branch `hai/INT-005-file-math-comments`, base `8efc4311f70bbc7761b0cd353c932db288181eb8`;
session `session-766a1f34-7972-46ab-9776-5bafe428d564`.

Reviewed artifact: `spec.md` SHA-256
`8782eda2ca155b170fa484345e46c0f23e90cb129f057b090299f48fb7f9f76a`, 482 lines.
`Version 11` is at `spec.md:376`; the INT-005 section starts at `spec.md:374`. Lines 1–372
hash to `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`, identical to
`HEAD:spec.md`; `git diff --numstat` is `110 0 spec.md`; `git diff --check` is clean.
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
- `shasum -a 256 -c logs/hai-spec-loop/INT-005/pins.sha256` verifies all nine entries, now
  including the re-pinned probe log `711f6f36b33dfd8f52f56955fd9e980f8979396150cbfa79a00b4b04b0b61fe2`
  and probe script `d3805f40de940a9ed8258d2c43251511dccc80ad758ab1bc9dfe0e7b4b8dde48`
  (previously `63cd3a1d…` / `62f7bdd2…`). The KaTeX/raw/post-React/renderer pins are
  unchanged.
- Fixture-deps: the 86-file manifest (`fixture-deps.sha256:1-L86`) matches the prior
  worktree's tree digest
  `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28`.
- Probe evidence independently counted from the log: 71 `###` cases, 71 `pass=True`, and
  recomputing the `naive` vs `native` fields gives 59 of 71 differing, matching
  `spec.md:404`'s 59/71 claim. All non-math cases have `nativeEqGolden=True`; math cases
  have `nativeEqGolden=False` and are derived from the text-node projection, as
  `spec.md:405` now states.
- Probe script read: it implements the v11 rule (`project(range,target,'v11')`) over the
  pinned `_markdown_1ypvv_5` root, blockquote/li and post-`<br>` newline nodes, cell
  traversal with empty cells, display transitions, streaming frozen/tail and selection
  edges.
- Independent reviewer probes (headless Chrome, pinned Playwright, run-local `/tmp` scripts
  not added as pins): measured native `Selection.toString()` on additional renderer-shaped
  DOM (including the pinned `aU` `div.tableScroll` wrapper). Results are cited below.

## Round-4 finding status

- **F-021 (`.katex-display` separators) — FIXED.** `spec.md:404` removes
  `.katex-display` from the `\n\n`-triggering preceding set and states the correct incoming
  rule (`p`/`blockquote` → `\n\n`, otherwise `\n`) and outgoing `\n`.
  Goldens at `:405` now read `x2\nb` / `a\n\nx2` / `Before para.\n\nx2\nAfter para.`;
  UC-027 at `:415` matches. The 71-case probe includes display→p/heading/list/blockquote/
  table/pre, p/heading/list/table/blockquote→display, tight-list→display,
  p→display→p/list, and blockquote-p→display→p; every display golden matches the stated
  rule. No remaining contradictory sentence found in `:391`, `:404`–`:406`, UC-027/UC-028.
- **F-022 (table cell-boundary traversal) — PARTIALLY FIXED; residual blocker F-027.**
  Middle/first/last empty cells (`:405`), empty header cells, all-empty table, empty cells
  with inline math, table in list/blockquote and trailing empty cells before a row
  transition are now specified and probed and match native. A trailing row with no visible
  cells is still mishandled (F-027).
- **F-023 (selection-edge separators) — PARTIALLY FIXED; residual blockers F-027–F-029.**
  The enumerated leading `<br>`, trailing `<br>` alone, trailing `<hr>`, leading/middle
  `<hr>`, trailing empty `p`, and leading/trailing empty table cells are specified and
  probed. The generic edge rule is still false for trailing all-empty table rows, runs of
  two or more `<br>`s, and empty list items (below).
- **F-024 (golden derivation wording) — FIXED.** `spec.md:405` now derives goldens from
  text-node slices plus explicit separators and explicitly says they are not filtered native
  `Selection.toString()`, citing the `x \n2` layout example.
- **F-025 (streaming frozen/tail evidence) — FIXED.** Probe cases
  `streaming-frozen-tail-nomath` and `streaming-frozen-tail-math` separate three root blocks
  with literal root `"\n"` nodes, matching the pinned `vU` frozen/tail push shape
  (`pins/rc5-web-shell.js:173-L175`); T-009 (`:423`) and I-006 (`:425`) both mention
  streaming frozen/tail.
- **F-026 (pins/counts) — PARTIALLY FIXED.** `pins.sha256` verifies the new probe hashes;
  `spec.md:376`, `:392`, T-009 and I-006 say 71 cases. `pin-map.txt:23` still contains the
  stale v10 "34 cases" line alongside the new v11 line `:25` (nit F-030).
- **Earlier fixes retained:** assistant-only chips and preview math-only (`:382`, `:390`);
  I-007 fixture-deps staging + digest (`:427`); exact class tokens (`:398`); recursive `cU`
  grammar (`:400`); `\phantom`, U+200B, endpoint semantics (`:384`, `:404`, `:406`);
  wrapper child-node exactness and style grammars (`:402`); pins/retention (`:392`, command
  block); trace links remain INT-005/DEC-012–013/INS-010–011.

## Blocking findings

### F-027 [SPEC_BLOCKER, residual F-022] Trailing all-empty table row still mismatches native and contradicts the v11 rule

**Locations:** `spec.md:404` (table traversal: "rows with no visible selected content emit
nothing"; edge rule: "trailing empty `p` blocks and leading empty table cells add nothing; no
other leading/trailing separator is synthesized"), `spec.md:405` (claimed universal match:
"the rule above matches native for every non-math fixture"; goldens), `spec.md:414-L416`
(UC-026/UC-028), `spec.md:423` (T-009), `spec.md:425` (I-006). Authority: R-018
`spec.md:384` "native prose separators preserved"; DEC-012 `.hai/state.yaml:265-L267` exact
quote.

**Evidence (independent headless-Chrome probe, renderer shape including the `aU`
`div.tableScroll` wrapper; `selectNodeContents` of the Markdown root):**

| Renderer-shaped DOM | native `Selection.toString()` | v11 rule |
|---|---|---|
| `<table><thead><tr><th>a</th></tr></thead><tbody><tr><td></td></tr></tbody></table>` | `a\n` | `a` |
| `<table><tbody><tr><td>a</td></tr><tr><td></td></tr></tbody></table>` | `a\n` | `a` |
| same with two trailing empty rows | `a\n` (one newline, not two) | `a` |
| `<tr><td>a</td><td>b</td></tr><tr><td></td><td></td></tr>` | `a\tb\n` (no tabs from the empty row) | `a\tb` |
| `<tr><td>a</td><td></td></tr><tr><td></td></tr>` | `a\t\n` | `a\t` |
| selection ending at `(tr,0)` of the trailing empty row, or at `(empty td,0)` | `a\n` | `a` |
| selection ending before the trailing row | `a` | `a` |

Empty **middle** rows and **leading** empty rows do match the current rule (`a\nc`, `a`),
and an all-empty table matches `""`; only a trailing contentless row loses its one native
trailing newline. A Markdown table such as `| a |\n| --- |\n|   |` renders exactly this
shape via `J8` (`pins/rc5-web-shell.js:172`, one `<td>` per Markdown cell). This is a valid
renderer fixture, so the "matches native for every non-math fixture" claim and R-018 are
false for it, and T-009/I-006 would encode the wrong quote.

**Required fix:**

- In `spec.md:404`, distinguish the cases: an empty selected row **between** visible-content
  rows adds nothing beyond the normal row-transition newline; a trailing selected row with
  no visible content **after the last visible slice** emits exactly one trailing `\n`
  (regardless of how many trailing empty rows or empty cells it has, and with no `\t`s),
  including when the Range ends at that row's start boundary. Keep the `\t` trailing-cell
  rule for trailing empty cells in the last content row, and do not change leading or middle
  empty-row behavior.
- Add probe, T-009 and I-006 fixtures/goldens for: trailing empty row after `th`/`td` rows;
  one and two trailing empty rows; a two-cell trailing empty row; trailing empty cells in
  the last content row followed by an empty row (`a\t\n`); selection ending at row/empty-cell
  start vs before the row; the `div.tableScroll` wrapper; and a trailing empty row after
  math-visible content (e.g. `a\t\tx2\nd\t\n` or the equivalent).
- Re-run/re-pin `scaffolding-probe.log`/`.mjs` and `pins.sha256`; update any case counts in
  `spec.md:376`, `:391`, `:405`, T-009 and I-006. This is agent-fixable from native Chrome
  behavior; no human choice is needed.

### F-028 [SPEC_BLOCKER, residual F-023] Consecutive `<br>` runs are specified as one newline / no trailing newline and contradict native

**Locations:** `spec.md:404` ("nothing within the same nearest block (unless a `<br>` lies
between, then `\n`)"; "a trailing selected `<br>` emits nothing"; "If a `<br>` and a block
change coincide, the block separator takes precedence and no extra newline is added"),
`spec.md:405` (`<br>` / trailing `<br>` goldens), `spec.md:416` (UC-028), `:423`, `:425`.
Authority: R-018 `spec.md:384`; DEC-012 exact quote.

**Evidence (independent headless-Chrome probe on renderer-shaped DOM; each break node is
`<br>` followed by the literal `\n` text node that `p4`'s `break` case emits at
`pins/rc5-web-shell.js:167`; the post-`<br>` newline is skipped by SD-016):**

| DOM | native |
|---|---|
| `<p>a<br>\n<br>\nb</p>` | `a\n\nb` (rule gives `a\nb`) |
| `<p>a<br>\n<br>\n<br>\nb</p>` | `a\n\n\nb` |
| `<p>a<br></p>` (one trailing br) | `a` |
| `<p>a<br>\n<br>\n</p>` (two trailing brs) | `a\n` (rule gives `a`) |
| `<p>a<br>\n<br>\n<br>\n</p>` | `a\n\n` |
| `<p>a<br>\n<br>\n</p><p>b</p>` (two br, then block change) | `a\n\n\nb` (block separator plus `n−1` from the br run; rule gives `a\n\nb`) |
| `<p>a<br>\n</p><p>b</p>` (one br, block change) | `a\n\nb` (matches current rule) |
| `<p>a<br>\n<br>\n</p><h2>b</h2>` or list/blockquote/table | `a\n\n\nb` |

Consecutive hard breaks are reachable from Markdown backslash line breaks (`a\` newline
`\` newline `b`), and the renderer emits the `<br>`+`\n` shape above. Multi-element leading
padding is already specified (`one leading \n each`); the middle/trailing rules left
singular behavior and are false.

**Required fix:**

- `spec.md:404`: state `\n` **per `<br>`** between consecutive slices in the same nearest
  block (k breaks → k newlines), not "a `<br>` lies between, then `\n`".
- Replace "a trailing selected `<br>` emits nothing" with: a run of k≥1 trailing selected
  `<br>` after the last visible slice contributes `max(0,k−1)` newlines (one trailing break
  adds nothing; two add one; three add two), and when a block change follows, that
  `max(0,k−1)` contribution precedes the block separator (only a single break coincident
  with a block change adds nothing). Keep the leading run rule per break.
- Add probe/T-009/I-006 fixtures for double/triple breaks in the middle, leading, trailing
  alone, and trailing before a next block (p/heading/list), plus a math variant, with the
  exact goldens above. Re-pin probe/pins.
- If a different composition rule is chosen, derive it from native and state it
  generically; it must not contradict the data above.

### F-029 [SPEC_BLOCKER, new generic edge] Empty list items (`<li></li>`) are renderer-reachable but the v11 edge rule has no separator for them

**Locations:** `spec.md:404` ("leading/middle `<hr>`, trailing empty `p` blocks and leading
empty table cells add nothing; no other leading/trailing separator is synthesized"),
`spec.md:405` (goldens), `spec.md:416` (UC-028), `:423`, `:425`. Authority: R-018
`spec.md:384`; DEC-012 exact quote.

**Evidence (independent headless-Chrome probe; renderer `fw` at
`pins/rc5-web-shell.js:170` emits `<li></li>` for an empty Markdown list item such as `-`
alone or the middle item of `- foo` / `-` / `- bar`):**

| DOM | native |
|---|---|
| `<ul><li></li><li>a</li></ul>` (leading empty li) | `\na` (rule gives `a`) |
| `<ul><li></li><li></li><li>a</li></ul>` | `\na` (one, not per item) |
| `<ul><li>a</li><li></li></ul>` (trailing empty li) | `a\n` (rule gives `a`) |
| `<ul><li>a</li><li></li><li></li></ul>` | `a\n` (one) |
| tight middle `<ul><li>a</li><li></li><li>b</li></ul>` | `a\nb` (normal li→li transition) |
| loose `<ul><li>\n<p>a</p>\n</li><li>\n</li></ul>` | `a\n\n` |
| `<p>a</p><ul><li></li></ul>` | `a\n\n` |
| `<blockquote><p>a</p></blockquote><ul><li></li></ul>` | `a\n\n` |
| `<ul><li></li></ul>` (no visible content) | `""` |

The empty `<li>` is a selected block with no text slice, analogous to the empty table row;
"no other leading/trailing separator is synthesized" is false for it. Empty blockquotes,
headings, `<pre>`, and `<p>` were independently probed and contribute no leading/trailing
separator (so the fix should be scoped to empty list items, not all empty blocks).

**Required fix:**

- `spec.md:404`: define empty-`li` edge behavior: one leading `\n` when the selection starts
  with one or more selected empty `li` before the first visible slice (once, not per item);
  no extra beyond the normal block transition for empty `li` between visible content; one
  trailing separator determined by the preceding slice's nearest block (`p`/`blockquote` →
  `\n\n`, otherwise `\n`) when one or more trailing selected empty `li` follow the last
  visible slice; no tabs. Keep the rule that a selection with no visible text (e.g. the
  empty-only list) is rejected as blank.
- Add probe/T-009/I-006 fixtures for leading, middle, trailing, multiple-empty, tight/loose,
  after-`p` and after-blockquote empty `li`, with and without math; re-pin probe/pins and
  update case counts.

## Warnings and nits (non-blocking)

- **F-030 [NIT]** `logs/hai-spec-loop/INT-005/pin-map.txt:23` still records "quote
  projection probe (v10, 34 cases …)" while `:25` records the v11 71-case probe. Remove the
  stale v10 line when re-pinning so the map has one current probe description.
- **F-031 [NIT]** `spec.md:391` says the 71-case probe "verifies the SD-016 rule against
  native output for every renderer-shaped fixture". Non-math goldens equal native; math
  fixtures are projection-derived and their `nativeEqGolden` is false (correctly stated at
  `:405`). Rephrase `:391` to "matches native for every non-math fixture and the stated
  math goldens" to avoid implying math native equality.
- **F-032 [NIT]** After the F-027–F-029 fixes, `spec.md:404`'s "matches native for every
  non-math fixture" must cover the newly added fixtures; manually confirm no other
  renderer-shaped empty block (`li` excepted) is claimed to emit a separator.

## Verified trace coverage

| Requirement | Authority verified | Result |
|---|---|---|
| R-016 | INT-005 `.hai/state.yaml:259-L277`; DEC-012 `:265-L267`; DEC-013 `:268-L271`; preview fact `pins/rc5-documentpreview.js:1616-L1621` | Valid; assistant-only chip scope retained. |
| R-017 | INT-005; DEC-013; extends R-013 | Valid fail-closed chip allowlist; unchanged. |
| R-018 | INT-005; DEC-012; DEC-013 | Trace valid; SD-016 quote rule still inaccurate for trailing empty table rows (F-027), consecutive `<br>` runs (F-028), and empty `li` edges (F-029). |
| R-019 | INT-005; DEC-013; extends R-013 | Valid; SD-018 matches both pinned fixtures; F-017/F-018/F-019 retained. |
| R-020 | INT-005; DEC-012; DEC-013; preserves prior behavior outside R-016–R-019 | Valid. |
| F-016–F-018 / SD-017–SD-019 | R-016–R-020 / DEC-012–013 | Present; SD-019 exclusion list matches SD-016; no new contradiction beyond the SD-016 gaps above. |
| UC-025–UC-031, T-009, I-006–I-008, G-INT005-0..3 | R-016–R-020; INS-010–011 | Present; quote fixtures/goldens still miss F-027–F-029 shapes. |

No normative trace uses RES/ASM/OBS as authority. `RES-004`
(`.hai/state.yaml:296-L300`), `ASM-001` (`:302-L306`, soft, consequence stated at
`spec.md:433`) and `OBS-006` (`:328-L331`) remain factual/soft context; H19/A7/H20/A8
(`:147-L167`) and issue #10 support INT-005/DEC-012/DEC-013. All three residual findings
are agent-resolvable: R-018's "native prose separators preserved" and DEC-012's exact quote
dictate matching native for these table/list/break boundaries; no human escalation is
required. The preview-chip correction remains a factual alignment with DEC-012's conditional
requirement, not a conflict.

## Required response

Revise the INT-005 section to fix F-027, F-028 and F-029, add the corresponding fixtures to
the probe, T-009 and I-006, regenerate the goldens, re-pin `scaffolding-probe.log`/`.mjs` and
`pins.sha256`, update the stated case counts, then request a fresh independent spec review.
Do not claim PASS or start the build while the SD-016 projection rule contradicts native
output for renderer-shaped content.
