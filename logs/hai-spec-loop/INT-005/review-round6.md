# INT-005 Spec Review — Round 6 (fresh independent SPEC_REVIEWER)

Verdict: **SPEC_BLOCKER** (FAIL)

Workspace: `source_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`,
`worktree_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments`,
branch `hai/INT-005-file-math-comments`, base `8efc4311f70bbc7761b0cd353c932db288181eb8`;
session `session-766a1f34-7972-46ab-9776-5bafe428d564`.

Reviewed artifact: `spec.md` SHA-256
`9cc87bf5264f2229dbd5e8272b66b87df0a92d9dc59f290bf0787ce2ab48a828`, 482 lines.
`Version 12` is at `spec.md:376`; the INT-005 section starts at `spec.md:374`. Lines 1–372
hash to `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`, identical to
`HEAD:spec.md`; `git diff --numstat` is `110 0 spec.md`; `git diff --check` is clean.
INT-002 v2, INT-003 v4 and INT-004 v6 bytes are preserved. This review did not edit
`spec.md` or `.hai`.

## Round-5 finding status

- **F-027 (trailing contentless table rows) — FIXED as requested.** `spec.md:404` now
  distinguishes leading/middle contentless rows (nothing) from trailing selected contentless
  rows after the last visible slice (exactly one `\n`, no tabs, regardless of count),
  including the Range end-at-row/empty-cell-start boundary, and keeps the `\t` rule for
  trailing empty cells in the last content row. Goldens at `spec.md:405` match the probe log
  (`scaffolding-probe.log:584-L663`, `:832-L839`), and T-009 (`spec.md:423`) / I-006
  (`spec.md:425`) mention trailing empty rows and tableScroll. Independently reproduced
  native in headless Chrome for trailing row (`a\n`), two trailing rows (`a\n`), two-cell
  trailing row (`a\tb\n`), trailing empty cell + empty row (`a\t\n`), middle row (`a\nc`),
  leading row (`a`), tableScroll wrapper (`a\n`), end at row start (`a\n`), end at empty-cell
  start (`a\n`), end before row (`a`).
- **F-028 (consecutive `<br>` runs) — FIXED as requested.** `spec.md:404` now gives `k`
  newlines for `k` middle breaks, `max(0,k−1)` for a trailing run, `max(0,k−1)` before a
  block change (single break coincident with a block change adds nothing), and one leading
  `\n` per leading break. Goldens at `spec.md:405` match probe cases
  `scaffolding-probe.log:672-L759`; math variants are included. Independently reproduced
  native for double/triple middle, double/triple trailing, trailing alone, double/one before
  p/heading/list, and leading double.
- **F-029 (empty `<li>` edges) — FIXED as requested.** `spec.md:404` specifies one leading
  `\n` once, no middle excess, one trailing separator based on the preceding nearest block
  (`p`/`blockquote` → `\n\n`, else `\n`), empty-only blank, scoped to `li`; goldens at
  `spec.md:405` match probe cases `scaffolding-probe.log:760-L847`, with math variants; T-009
  and I-006 cover empty `li`. Independently reproduced native for leading, two leading,
  trailing, two trailing, middle, loose trailing, after `p`/blockquote and empty-only list.
- **Nits F-030–F-032 — FIXED.** `pin-map.txt` now has a single current probe line
  (`pin-map.txt:22`, "quote projection probe v12 (104 cases …)"); no stale v10/71 line
  remains. The overbroad native wording is gone: `spec.md:391` says "matches native output
  for every non-math fixture and the stated math goldens", `spec.md:404` says the same for
  the 104-case probe, and `spec.md:405` derives math goldens from the projection. Counts are
  104 consistently (`spec.md:376`, `:391`, `:392`, `:404`, `:405`, T-009, I-006).
- **Earlier fixes retained:** assistant-only chips and preview math-only (`spec.md:376`,
  `:382`, `:390`); I-007 fixture-deps staging + digest (`spec.md:427`, command block);
  exact class tokens (`spec.md:398-L401`); recursive `cU` grammar (`:400`); `\phantom`;
  U+200B; display-math separators (`:404`); empty table cells; endpoint semantics (`:406`);
  wrapper exactness and style grammars (`:402`); pins/retention (`:392`); streaming
  frozen/tail probe cases and T-009/I-006.

However, a fresh audit of SD-016's generic edge rules found four new blocking gaps
(F-033–F-036) in renderer-reachable combinations that the 104-case probe does not cover.
The written rule and the probe's `project()` implementation also diverge for some of them
(F-037), so the probe's "SD-016 v12 rule probed" framing overstates coverage.

## Verifications performed independently

- `.hai/state.yaml` SHA-256
  `3b7463509c21713534bfb49fd6bbce55d33fe75e091a4aaba5d5545e7e5e623f`;
  `captured_through: 61a48c57-61b3-491a-9587-8208d488803c` occurs once (`:9`).
  `npm --prefix .hai run validate-state -- state.yaml`:
  `valid: 5 intents, 13 decisions, 11 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 28 evidence, 0 open questions`.
  (Note: running `validate-state.ts` without an argument validates `example-state.yaml`; the
  command-block form with `state.yaml` is the one that matches.)
- `python3 "$HOME/.dsh/skills/hai-build-loop/scripts/worktree.py" verify --worktree-root "$PWD"`
  exits 0; the four workspace fields match; `current_source_inputs` are the base state/spec
  hashes; `source_changes` is empty.
- `shasum -a 256 -c logs/hai-spec-loop/INT-005/pins.sha256` verifies all nine entries. The
  re-pinned probe is `scaffolding-probe.log`
  `b5f2481bb1025282ca5ac60af4b3cdcbfa9c7051f7aa198126118b755f90d2f1` and
  `scaffolding-probe.mjs`
  `4edd55c96c9f95b0789889fe5f3d3be07352c9a01b4f4167251cbdd4bf835bbd`; KaTeX/raw/post-React/
  renderer pins are unchanged.
- Probe log independently counted: 104 `###` cases, 104 `pass=True`; 39 math cases (template
  fixtures), 65 non-math cases, all 65 non-math with `nativeEqGolden=True`; 38 cases have
  `nativeEqGolden=False` (all math); `partial-superscript` is math and coincidentally equals
  native; recomputed `naive` vs `native` gives 86/104 differing, matching `spec.md:404`.
  `scaffolding-probe.mjs:16-L134` implements the v12 projector; the new F-027–F-029 cases
  are at `:213-L246` and the math variants at `:232-L246`.
- Fixture-deps: the 86-file manifest (`fixture-deps.sha256:1-L86`) matches the existing prior
  worktree's tree digest
  `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28`; the prior script
  asserts its branch at `logs/hai-build-loop/INT-003-prior-behavior.sh:7` and copies
  fixture-deps at `:44-L45`.
- Existing test baseline: `9/21/17/8/8/35 = 98` across the six test files
  (`format.test.ts` has 8 real `test(` declarations; a regex count of 9 also matches
  `.test(ref)` inside an assertion). `package.json` has `check`, `build`, and `test` as used
  by the command block; the PATH node is `v24.21.0`.
- Independent reviewer probes (headless Chrome, pinned Playwright, Node v24.21.0, run-local
  `/tmp` scripts not added as pins) on renderer-shaped DOM (pinned root class, literal root
  `\n` nodes, `<br>`+`\n`, `fw` empty `<li>`). Results are cited in the findings. A `/tmp`
  copy of the pinned `scaffolding-probe.mjs` with extra cases was used to confirm the probe
  projector's outputs cited under F-033/F-035/F-036 (`project()` at `:16-L134`).

## Blocking findings

### F-033 [SPEC_BLOCKER] Trailing contentless table rows after a non-table block mis-specified; written rule, probe implementation and native disagree

**Locations:** `spec.md:404` ("trailing selected contentless rows after the last visible
slice emit exactly one trailing `\n` …"), `spec.md:405` (goldens), `spec.md:414` (UC-026),
`spec.md:416` (UC-028), `spec.md:423` (T-009), `spec.md:425` (I-006). Authority: R-018
`spec.md:384` ("native prose separators preserved"); DEC-012 `.hai/state.yaml:265-L267`
exact quote.

**Evidence (independent headless-Chrome probe; `selectNodeContents` of the `_markdown_1ypvv_5`
root):**

| Renderer-shaped DOM | native `Selection.toString()` | written SD-016 rule | probe `project()` |
|---|---|---|---|
| `<p>a</p><table><tbody><tr><td></td></tr></tbody></table>` | `a\n\n` | `a\n` (one trailing row `\n`) | `a` (ignores row outside `prevCell`'s table) |
| `<ul><li>a</li></ul><table><tbody><tr><td></td></tr></tbody></table>` | `a\n` | `a\n` | `a` |
| `<h2>a</h2><table><tbody><tr><td></td></tr></tbody></table>` | `a\n` | `a\n` | `a` |
| `<p>a</p><p>b</p><table><tbody><tr><td></td></tr></tbody></table>` | `a\n\nb\n\n` | `a\n\nb\n` | `a\n\nb` |
| `<blockquote><p>a</p></blockquote><table><tbody><tr><td></td></tr></tbody></table>` | `a\n\n` | `a\n` | `a` |
| `<pre>a</pre><table><tbody><tr><td></td></tr></tbody></table>` | `a\n` | `a\n` | `a` |
| `<p>a</p><table><thead><tr><th></th></tr></thead></table>` | `a\n\n` | `a\n` | `a` |
| `<p>a<br>\n<br>\n</p><table><tbody><tr><td></td></tr></tbody></table>` | `a\n\n\n` | `a\n\n` (br 1 + row 1) | `a\n` |
| `<table><tbody><tr><td>a</td></tr><tr><td></td></tr></tbody></table>` (same table) | `a\n` | `a\n` | `a\n` |

The same-table case (`scaffolding-probe.log:584-L591`) is correct; the new-block cases are
not in the 104-case matrix. If the trailing-row sentence is read as table-scoped (only rows
in the table of the last visible slice), these shapes produce no separator at all (`a`)
rather than native `a\n\n`; read globally, they produce one `\n` (`a\n`). Neither reading
matches native, and `scaffolding-probe.mjs:102-L111` only scans rows after `prevCell.tr`
when the last visible slice is already in a table cell, so the probe never validated the
written words "trailing selected contentless rows … emit exactly one trailing `\n`". A
Markdown table with an empty header/body cell is renderer-shaped (`aU`/`J8`, pinned
`rc5-web-shell.js:172`, one `th`/`td` per cell), and the spec itself treats empty
tables/header cells as renderer-shaped (`spec.md:405`).

**Required fix:** the trailing separator for a contentless table block after the last
visible slice is not always one `\n`; it follows the same rule as other trailing contentless
edges, governed by the last visible slice's nearest block (`p`/`blockquote` → `\n\n`, else
`\n`). This is the same unification as F-035. Add probe/goldens/T-009/I-006 cases for:
`p`→empty table, list→empty table, heading→empty table, `p`→`p`→empty table, empty table
after blockquote/pre, same-table trailing row, and math variants (for example
`<p>a ${x2}</p><table><tbody><tr><td></td></tr></tbody></table>` → `a x2\n\n`, and
`<p>a ${x2}<br>\n<br>\n</p><table>…` → `a x2\n\n\n`), and make the probe projector implement
the written rule.

### F-034 [SPEC_BLOCKER] Leading empty-`li` separator is over-emitted when preceded by another selected leading line-producing element

**Locations:** `spec.md:404` ("empty `li` edges: one leading `\n` once if one or more selected
empty `li` precede the first visible slice …"), `spec.md:405` (empty-`li` goldens),
`spec.md:416` (UC-028), `spec.md:423` (T-009), `spec.md:425` (I-006). Authority: R-018
`spec.md:384`; DEC-012 `.hai/state.yaml:265-L267`.

**Evidence (independent headless-Chrome probe):**

| Renderer-shaped DOM | native | written rule |
|---|---|---|
| `<hr><ul><li></li></ul><p>a</p>` | `a` | `\na` |
| `<table><tbody><tr><td></td></tr></tbody></table><ul><li></li></ul><p>a</p>` | `a` | `\na` |
| `<p><br>\n<br>\n</p><ul><li></li></ul><p>a</p>` | `\n\na` | `\n\n\na` (2 leading breaks + li) |
| `<hr><ul><li></li></ul><p><br>\n<br>\na</p>` | `\n\na` | `\n\n\na` |
| `<table>…empty…</table><ul><li></li></ul><p><br>\n<br>\na</p>` | `\n\na` | `\n\n\na` |
| `<hr><p></p><ul><li></li></ul><p>a</p>` | `a` | `\na` |
| `<table>…empty…</table><p></p><ul><li></li></ul><p>a</p>` | `a` | `\na` |
| `<p></p><ul><li></li></ul><p>a</p>` | `\na` | `\na` |
| `<h2></h2><ul><li></li></ul><p>a</p>` | `\na` | `\na` |
| `<blockquote></blockquote><ul><li></li></ul><p>a</p>` | `\na` | `\na` |
| `<pre></pre><ul><li></li></ul><p>a</p>` | `\na` | `\na` |
| `<ul><li></li></ul><ul><li></li></ul><p>a</p>` | `\na` | `\na` |
| `<ul><li></li></ul><p><br>\n<br>\na</p>` | `\n\n\na` | `\n\n\na` (li before later break is additive) |
| `<ul><li></li></ul><table>…empty…</table><p>a</p>` | `\na` | `\na` |
| `<ul><li></li></ul><hr><p>a</p>` | `\na` | `\na` |

The empty-`li` leading `\n` fires only when the first selected element that produces line
boxes is an empty `li`; an earlier selected leading `<br>` run, `<hr>`, table row/cell, or
earlier empty `li` suppresses it, while earlier selected empty `p`/heading/`blockquote`/`pre`
blocks do not. The current wording ("if one or more selected empty `li` precede the first
visible slice") is false for the first seven rows. Leading `<br>` runs otherwise remain
additive per break (all leading `<br>`s before the first visible slice sum, including across
blocks; `<p><br></p><p><br></p><p>a</p>` → `\n\na`).

**Required fix:** state the suppression condition explicitly (earlier selected leading
`<br>` run, `<hr>`, table row/cell, or earlier empty `li`); keep empty `p`/heading/
`blockquote`/`pre` non-suppressing; keep `<br>` contributions additive and in document
order (a leading `li` before a later leading br still emits its one `\n`). Add probe/goldens/
T-009/I-006 for the rows above, including math variants (for example
`<hr><ul><li></li></ul><p>${x2} b</p>` → `x2 b`, `<p><br>\n<br>\n</p><ul><li></li></ul><p>${x2} b</p>` → `\n\nx2 b`).

### F-035 [SPEC_BLOCKER] Trailing contentless edge separators are additive in the spec but native emits at most one

**Locations:** `spec.md:404` (separate trailing `<hr>`, empty `li`, and trailing contentless
row rules), `spec.md:405` (goldens), `spec.md:414`/`:416` (UC-026/UC-028), T-009/I-006.
Authority: R-018 `spec.md:384`; DEC-012 `.hai/state.yaml:265-L267`.

**Evidence (independent headless-Chrome probe):**

| Renderer-shaped DOM | native | written rule (additive) |
|---|---|---|
| `<p>a</p><hr><ul><li></li></ul>` | `a\n\n` | `a\n\n\n\n` (hr `\n\n` + li `\n\n`) |
| `<p>a</p><hr><table><tbody><tr><td></td></tr></tbody></table>` | `a\n\n` | `a\n\n\n` (hr + row) |
| `<table><tbody><tr><td>a</td></tr><tr><td></td></tr></tbody></table><ul><li></li></ul>` | `a\n` | `a\n\n` (row + li) |
| `<table><tbody><tr><td>a</td><td>b</td></tr><tr><td></td><td></td></tr></tbody></table><ul><li></li></ul>` | `a\tb\n` | `a\tb\n\n` |
| `<p>a</p><hr><ul><li></li></ul><table><tbody><tr><td></td></tr></tbody></table>` | `a\n\n` | `a\n\n\n\n` or more |
| `<p>a</p><ul><li></li></ul><hr>` | `a\n\n` | `a\n\n\n\n` |
| `<table><tbody><tr><td>a</td></tr><tr><td></td></tr></tbody></table><hr>` | `a\n` | `a\n\n` |
| `<p>a<br>\n<br>\n</p><ul><li></li></ul>` | `a\n\n\n` | `a\n\n\n` (br 1 + one edge; additive matches here) |
| `<p>a<br>\n<br>\n</p><hr>` | `a\n\n\n` | `a\n\n\n` |
| `<p>a</p><ul><li></li></ul><table><tbody><tr><td></td></tr></tbody></table>` (same table? new) | `a\n\n` | additive over-emits |

Trailing `<br>` runs (`max(0,k−1)`) and trailing empty-cell `\t`s are additive with the
trailing edge, but multiple trailing contentless edge elements (`<hr>`, empty `li`,
contentless table rows) together produce exactly **one** trailing separator, governed by
the last visible slice's nearest block (`p`/`blockquote` → `\n\n`, else `\n`). This also
explains the same-table row goldens (`td`/`th` → `\n`). The probe projector at
`scaffolding-probe.mjs:113-L131` currently adds each of these separators independently, so
it would also over-emit these combinations.

**Required fix:** replace the additive trailing-edge statements with a single composition
rule: after the last visible slice emit trailing empty-cell `\t`s, the trailing `<br>` run
contribution `max(0,k−1)`, and at most one trailing contentless-edge separator if any
trailing `<hr>`, empty `li`, or contentless table rows (in the last table or a following
table) are selected; that one separator is determined by the last visible slice's nearest
block. State ordering of the three contributions and add probe/goldens/T-009/I-006 for the
combinations above (plus math variants, for example
`<p>a ${x2}</p><hr><ul><li></li></ul>` → `a x2\n\n`). Re-pin probe/pins and update counts.

### F-036 [SPEC_BLOCKER] `<br>` runs after a block change are not specified (and the probe under-counts native)

**Locations:** `spec.md:404` ("If a `<br>` run precedes a block change, the run contributes
max(0,k−1) …"; block-change separator rule), `spec.md:405` (goldens), `spec.md:416`
(UC-028), T-009/I-006. Authority: R-018 `spec.md:384`; DEC-012 `.hai/state.yaml:265-L267`.

**Evidence (independent headless-Chrome probe; each break is `<br>` followed by the literal
`\n` text node that pinned `p4`'s `break` case emits at
`pins/rc5-web-shell.js:167`):**

| Renderer-shaped DOM | native | written rule | probe `project()` |
|---|---|---|---|
| `<p>a</p><p><br>\n<br>\nb</p>` | `a\n\n\n\nb` | `a\n\nb` (block sep only; run is after change) | `a\n\n\nb` (`max(0,k−1)+sep`) |
| `<p>a</p><p><br>\nb</p>` | `a\n\n\nb` | `a\n\nb` | `a\n\nb` |
| `<p>a</p><h2><br>\nb</h2>` | `a\n\n\nb` | `a\n\nb` | `a\n\nb` |
| `<p>a</p><ul><li><br>\nb</li></ul>` | `a\n\n\nb` | `a\n\nb` | `a\n\nb` |
| `<table><tbody><tr><td>a</td></tr><tr><td><br>\nb</td></tr></tbody></table>` | `a\n\nb` | `a\nb` (row-change `\n`) | `a\nb` (uses max(0,k−1)=0) |
| `<p>a</p><ul><li>a</li></ul><p><br>\nb</p>` | `a\n\nb` | `a\nb` | `a\nb` |
| `<div class="katex-display">x</div><p><br>\nb</p>` | `x\n\nb` | `x\nb` (display outgoing `\n`) | `x\nb` |
| `<p>a<br>\n</p><p><br>\nb</p>` | `a\n\n\nb` | `a\n\nb` | `a\n\nb` |
| `<p>a<br>\n<br>\n</p><p><br>\n<br>\nb</p>` | `a\n\n\n\n\nb` | `a\n\n\nb` (before run 1 + sep 2) | `a\n\n\n\n\nb` (lumps both runs: max(0,4−1)+sep) |

A `<br>` run between slices that lies **after** the block-change boundary (at the start of
the next block) contributes `k` newlines in addition to the block separator, while a run
**before** the boundary contributes `max(0,k−1)`. Runs on both sides sum
(`max(0,k_pre−1) + blockSep + k_post`). This shape is renderer-reachable: a Markdown hard
line break at the start of a later paragraph (backslash at end of line) produces a leading
`break` node, which `p4` renders as `<br>` + `"\n"` (`pins/rc5-web-shell.js:167`; the pinned
parser is micromark with the GFM table extension, `rc5-web-shell.js:172` `qF`/`rw`).

**Required fix:** state the post-boundary rule (`k` newlines for a run after the block
change, additive with the block separator and with any pre-boundary `max(0,k−1)`), add
probe/goldens/T-009/I-006 for p→p, p→heading, p→list, list→p, table row→row, display→p,
both-sides runs and math variants (for example `<p>a</p><p><br>\n${x2}</p>` → `a\n\n\nx2`),
and update the probe projector.

## Warnings and nits (non-blocking)

- **F-037 [WARN] Probe/projector drift and overbroad probe header.** The log header
  (`scaffolding-probe.log:5-L14`) says "SD-016 v12 rule probed", but the projector
  (`scaffolding-probe.mjs:102-L134`) does not implement the written rule for contentless
  tables outside the last table (F-033) or for post-block-change `<br>` runs (F-036); it
  also applies `max(0,k−1)` to all cross-block break runs. Fix the projector and log together
  with F-033–F-036 so the written rule, the probe and the goldens are the same rule.
- **F-038 [WARN] SD-016 complexity and oracle fragility.** The rule is a single ~4 KB line
  (`spec.md:404`) plus a 104-case ad hoc oracle; the combination gaps above show why one
  generic trailing/leading composition rule would be smaller and more testable than
  enumerating edge types. Factor the projection into labeled sub-rules (slices, scaffolding,
  block/cell separators, trailing composition, leading composition) when revising.
- **F-039 [NIT]** The 104-case probe has double but not triple leading `<br>` or triple
  before-block `<br>` (rule is generic); if re-pinning for F-036, add both for symmetry.
- **F-040 [NIT]** `spec.md:404` mixes "preceding nearest block" and "preceding slice's
  nearest block"; use one phrase consistently while revising.

## Verified trace coverage

| Requirement | Authority verified | Result |
|---|---|---|
| R-016 | INT-005 `.hai/state.yaml:259-L277`; DEC-012 `:265-L267`; DEC-013 `:268-L270`; preview fact `pins/rc5-documentpreview.js:1616-L1621` | Valid; assistant-only chip scope retained. |
| R-017 | INT-005; DEC-013; extends R-013 | Valid fail-closed chip allowlist; unchanged. |
| R-018 | INT-005; DEC-012; DEC-013 | Trace valid; SD-016 quote rule still inaccurate for F-033–F-036 renderer-reachable combinations. |
| R-019 | INT-005; DEC-013; extends R-013 | Valid; SD-018 matches both pinned fixtures; earlier F-017–F-019 retained. |
| R-020 | INT-005; DEC-012; DEC-013; preserves prior behavior outside R-016–R-019 | Valid. |
| F-016–F-018 / SD-017–SD-019 | R-016–R-020 / DEC-012–DEC-013 | Present; SD-019 exclusion list matches SD-016; no new contradiction outside SD-016 gaps. |
| UC-025–UC-031, T-009, I-006–I-008, G-INT005-0..3 | R-016–R-020; INS-010–INS-011 | Present; quote fixtures/goldens still miss F-033–F-036 shapes; gates otherwise executable. |

No normative trace uses RES/ASM/OBS as authority. `RES-004`
(`.hai/state.yaml:296-L300`), `ASM-001` (`:302-L306`, soft, consequence stated at
`spec.md:433`) and `OBS-006` (`:328-L331`) remain factual/soft context; H19/A7/H20/A8
(`:147-L167`) and issue #10 support INT-005/DEC-012/DEC-013. All four new findings are
agent-resolvable from native Chrome behavior; no human escalation is required. The
preview-chip correction remains a factual alignment with DEC-012's conditional requirement,
not a conflict. State remains valid and the prior-spec prefix is unchanged.

## Required response

Fix F-033–F-036 in `spec.md:404` (and the corresponding goldens at `:405`, UC-026/UC-028 at
`:414`/`:416`, T-009 at `:423`, I-006 at `:425`), add the combination cases to
`scaffolding-probe.mjs`, regenerate and re-pin `scaffolding-probe.log`, `scaffolding-probe.mjs`
and `pins.sha256`, update the case count everywhere it is stated (currently 104), and
request a fresh independent spec review. Do not claim PASS or start the build while the
SD-016 generic rule contradicts native output for renderer-reachable combinations.
