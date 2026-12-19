# INT-005 Spec Review — Round 7 (fresh independent SPEC_REVIEWER)

Verdict: **SPEC_PASS**

Workspace: `source_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`,
`worktree_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments`,
branch `hai/INT-005-file-math-comments`, base `8efc4311f70bbc7761b0cd353c932db288181eb8`;
session `session-766a1f34-7972-46ab-9776-5bafe428d564`.

Reviewed artifact: `spec.md` SHA-256
`29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`, 484 lines.
`Version 13` is at `spec.md:376`; the INT-005 section starts at `spec.md:374`. Lines 1–372
hash to `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`, identical to
`HEAD:spec.md`; `git diff --numstat` is `112 0 spec.md` (`19 3 .hai/state.yaml`);
`git diff --check` is clean. INT-002 v2, INT-003 v4 and INT-004 v6 bytes are preserved.
This review did not edit `spec.md` or `.hai`.

## Verifications performed independently

- `.hai/state.yaml` SHA-256
  `3790ee31be272d67220aea287d982d467f131b798909e2bd4a2e98a2b22cd103`;
  `captured_through: 61a48c57-61b3-491a-9587-8208d488803c` occurs once (`:9`).
  `npm --prefix .hai run validate-state -- state.yaml`:
  `valid: 5 intents, 14 decisions, 11 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 30 evidence, 0 open questions`.
  H21/DEC-014/A9/ASM-001/INS-010–011 are present at
  `.hai/state.yaml:168-L179`, `:284-L286`, `:288-L293`, `:318-L322`; H19/A7/H20/A8 at
  `:147-L167`; OBS-006 at `:344-L347`.
- `python3 "$HOME/.dsh/skills/hai-build-loop/scripts/worktree.py" verify --worktree-root "$PWD"`
  exits 0; the four workspace fields match; `current_source_inputs` are the base state/spec
  hashes; `source_changes` is empty.
- `shasum -a 256 -c logs/hai-spec-loop/INT-005/pins.sha256` verifies all nine entries:
  rc2/rc5 previews, rc5 shell, `katex-probe.log`/`.mjs`, raw and post-React KaTeX fixtures,
  `scaffolding-probe.log` (`b5f2481bb1025282ca5ac60af4b3cdcbfa9c7051f7aa198126118b755f90d2f1`)
  and `scaffolding-probe.mjs` (`4edd55c96c9f95b0789889fe5f3d3be073352c9a01b4f4167251cbdd4bf835bbd`).
- Fixture-deps: the 86-file manifest (`fixture-deps.sha256:1-L86`) matches the
  named prior INT-003 worktree tree digest
  `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28`; its
  `logs/hai-build-loop/M1-r1/fixture-deps/node_modules/react-dom` exists. The tracked
  prior script is `logs/hai-build-loop/INT-003-prior-behavior.sh` (`:7` branch assertion,
  `:44-L45` fixture-deps copy, 82 lines); its replay asserts 4/7 in the first two suites
  and 5/4/18/6 in the four prior behavioral suites (`:75-L80`).
- Command block assertions: state hash `3790ee31…` at `spec.md:451` matches the actual
  state; captured-through single occurrence at `:452`; prefix hash at `:453`; pins at
  `:455`; fixture-deps path/digest at `:456-L458`. Node used is `v24.21.0`.
- Existing test baseline: `9/21/17/8/8/35 = 98` across the six files
  (`bundle 9`, `comments 21`, `draft 17`, `format 8`, `locations 8`, `selection 35`);
  `test/selection.test.ts:81-L90` has `fixturePage`/`inDOM`; `package.json` has
  `check`, `build`, `test` as used by the command block.
- Probe evidence: 104 `###` cases and 104 `pass=True` in `scaffolding-probe.log`;
  the pinned 104-case log header still says v12 (`scaffolding-probe.log:1-L14`), see W-1.
- Pinned renderer shapes confirmed: `h4`/`c2` (`pins/rc5-web-shell.js:165`), p4 break
  `br`+`\n` (`:167`), `fw` list newlines (`:170`), `gU`/table `aU`/`J8` (`:172`),
  streaming `vU` pushes (`:173-L175`), root `div` class `_markdown_1ypvv_5` (`:176`),
  class tokens (`:120`), `inlineCode`/math (`:168`).

## Round-6 finding disposition and H21/DEC-014 conformance

H21/DEC-014 (`spec.md:376`, `:384`, `:405`, `:435`) selects the simplified visible-text
quote for selections containing rendered math, with the accepted structural-edge
whitespace limitation, while non-math selections remain on the exact native path. The
v13 rule is now the same documented projection everywhere; no gate asserts native parity
for math-containing selections.

- **F-033 (trailing contentless table rows) — RESOLVED by design change.** `spec.md:404`
  no longer says trailing contentless rows emit one `\n`; it rejects all leading/trailing
  edge synthesis, and `spec.md:405` accepts empty-table-row whitespace differences.
  No residual native-parity requirement remains in `spec.md:405–406`, UC-026/UC-028
  (`:416`, `:418`), T-009 (`:425`), I-006 (`:427`) or I-008 (`:431`).
- **F-034 (leading empty `li`) — RESOLVED by design change.** No leading separator is
  synthesized for empty `li` or `<br>` runs (`spec.md:404`); empty list edges are in the
  accepted limitation (`spec.md:405`). No contradictory "leading `\n` once" sentence
  remains.
- **F-035 (additive trailing edges) — RESOLVED by design change.** Trailing `<hr>`, empty
  `li` and contentless rows contribute nothing (`spec.md:404`); there is no additive
  composition rule left.
- **F-036 (post-block-change `<br>` runs) — RESOLVED by design change.** Any block change
  takes precedence over a coincident `<br>` with no extra newline (`spec.md:404`);
  consecutive-line-break whitespace is accepted (`:405`). The rule no longer requires
  native post-boundary `k` newlines.
- **F-037 (probe/projector drift) — RESOLVED in the contract; stale research labels
  remain as W-1.** `spec.md:391–392` now calls the 104-case probe "native-parity research
  evidence", states DEC-014 does not require native parity and SD-016 uses the simplified
  projection; T-009/I-006 explicitly do not gate on the 104-case goldens.
- **F-038 (complexity) — FIXED.** SD-016 dropped from the v12 edge-composition rule to a
  ~1.7 KB rule (`spec.md:404`) with no leading/trailing/empty-row/break/empty-li
  synthesis; goldens at `:406` and UC/T-009/I-006 language now assert the simplified
  outputs.
- **F-039/F-040 — moot/fixed.** No probe v13 re-pin is required because no gate uses the
  v12 goldens; `spec.md:404` consistently says "preceding slice's nearest block".

Residual-statement audit: `R-018` (`spec.md:384`), `R-020` (`:386`), `SD-016` (`:403–405`),
observed cause (`:391`), UC-026/UC-027/UC-028 (`:416–418`), UC-031 (`:421`), T-009 (`:425`),
I-006 (`:427`), I-008 (`:431`) and escalation text (`:435`) all describe the simplified
math quote and exact native non-math path; no leftover "exact quote equals native" or
native-parity gate for math-containing selections was found.

## Independent SD-016 v13 audit

- **Rule (`spec.md:403–404`):** read-only text-node slices in document order; skip
  `.katex-mathml`, omit U+200B in `.katex-html`, skip newline-only scaffolding direct
  children of the pinned `_markdown_1ypvv_5` root, `blockquote`/`li`, and the post-`<br>`
  newline; separators are `\n` per `<br>` within the same nearest block, `\t` for
  td/th slices in the same `tr`, `\n\n` when the preceding nearest block is `p` or
  `blockquote`, otherwise `\n`; block change wins over a coincident `<br>`; nearest blocks
  are the listed set plus `.katex-display`; display incoming follows the preceding-block
  rule and outgoing is `\n`; no leading/trailing/edge synthesis; surface trim then blank
  rejection. This is deterministic from the DOM and consistent with DEC-014.
- **Goldens (`spec.md:406`):** verified every stated representative against the rule:
  inline prose (`See x2 here`), display between paragraphs
  (`Before para.\n\nx2\nAfter para.`), tight-list (`a x2\nb`), table (`a\tx2\nc\td`),
  heading/paragraph (`a\nx2 b`), math-only (`x2`), partial superscript (`2`), fraction
  (`Before 21 after`, U+200B omitted), `\phantom` (`Before x after`), `\sqrt`/`\newline`/
  `\smallint`/`\pmb`/`\fcolorbox` (`x`/`ab`/`∫`/`x`/`x`), and all display transitions
  (display→p/heading/list/blockquote/table/pre `x2\nb`; p→display `a\n\nx2`; display→list
  two items `x2\nb\nc`; heading/list/table→display `a\nx2\nb`; blockquote→display
  `a\n\nx2\nb`; p→display→p/list `a\n\nx2\nb`; tight-list→display `a x2\nx2\nb`).
  The stated structural-edge examples (`a\tb` vs native `a\t\tb` for a middle empty cell,
  ignored trailing empty row, ignored trailing `<br>`, ignored empty `li` edges) follow
  the v13 rule and are explicitly accepted at `:405–406`. Pinned probe goldens that
  differ are v12 research only, not a gate.
- **Endpoints (`spec.md:407`):** retained edge-level semantics (`.katex` 0/1 visible start,
  2 visible end; `.katex-display` 0/1; hidden `.katex-mathml` contributes nothing;
  hidden-only rejected; trailing-edge start into visible math B accepted and quotes B);
  consistent with `:403` and T-009/I-006 endpoint cases.
- **Allowlists/fail-closed:** SD-017 (`spec.md:398–401`) retains exact class tokens,
  both assistant chip shapes, recursive label grammar, icon subtree allowlist and all
  exclusions; SD-018 (`:402`) retains exact wrapper child-node structure, KaTeX 0.18.7
  MathML/HTML allowlists, post-React trailing-semicolon style grammar, scoped property
  grammars, `\phantom`, U+200B handling and all rejections; SD-019 (`:409`) matches the
  SD-016 skip/omit set. No weakening found.
- **Non-math path:** `spec.md:403` keeps `selection.toString()`/`range.toString()` and
  trims byte-for-byte for selections without rendered math; R-020 (`:386`), UC-026
  (`:416`), T-009 (`:425`) and I-006 (`:427`) preserve native equality only for
  non-math selections.
- **Gates/milestone:** one milestone `G-INT005-0..3` (`spec.md:437–440`); T-009 baseline
  98 tests verified; I-006 runner path `logs/hai-build-loop/INT-005-file-math.test.mjs`
  (`:427`, command `:463-L464`), I-007 path/digest verified (`:429`, command
  `:466-L477`), I-008 live env-gated (`:431`, command comment `:479`). No gate requires
  the stale 104-case goldens.

## Verified trace coverage

| Requirement | Authority verified | Result |
|---|---|---|
| R-016 (`spec.md:382`) | INT-005/DEC-012/DEC-013 `.hai/state.yaml:272-L286`; pinned preview fact `pins/rc5-documentpreview.js:1616-L1621` | Valid; assistant-only chip scope and factual preview correction retained. |
| R-017 (`:383`) | INT-005/DEC-013; extends R-013 | Valid fail-closed chip allowlist. |
| R-018 (`:384`) | INT-005/DEC-012/DEC-013/DEC-014 (including H21) | Valid simplified quote for math; DEC-014 honored. |
| R-019 (`:385`) | INT-005/DEC-013; extends R-013 | Valid fail-closed math allowlist. |
| R-020 (`:386`) | INT-005/DEC-012/DEC-013/DEC-014; preserves prior behavior | Valid; non-math exact native path retained. |
| F-016–F-018 / SD-017–SD-019 (`:398–409`) | R-016–R-020 / DEC-012–DEC-014 | Present; consistent with SD-016 and allowlists. |
| UC-025–UC-031, T-009, I-006–I-008, G-INT005-0..3 | R-016–R-020; INS-010/011 `.hai/state.yaml:288-L293` | Present; executable; math structural-edge tests assert simplified goldens, not native parity. |

No normative trace uses RES/ASM/OBS as authority. RES-004, ASM-001 (agent_derived,
accepted by DEC-014), OBS-006 and H21/A9 (`:168-L179`) remain context/evidence. No
RES/ASM/OBS promoted.

## Findings (non-blocking)

No `SPEC_BLOCKER` or `HUMAN_ESCALATION` finding.

### W-1 [WARN] Stale v12 labels/expectations in research pins

`logs/hai-spec-loop/INT-005/pin-map.txt:24` still labels the probe "quote projection
probe v12"; `scaffolding-probe.log:5` says "SD-016 v12 rule probed" and `:14` describes
its math goldens as the SD-016 projection, while the current contract is SD-016 v13 and
those v12 goldens differ for empty cells/rows, `<br>` edges and `li` edges.
`katex-probe.log:78-L85` also contains an outdated "SD-016 expected visible projection"
block (for example `:80` gives `Before para.\n\nx2\n\nAfter para.` whereas SD-016 v13
and `spec.md:406` give `Before para.\n\nx2\nAfter para.`; `:85` says every block change
is `\n\n`, whereas `spec.md:404` uses the preceding-block rule and `\t` for same-row
cells). The spec now treats all of these as research evidence and explicitly disclaims
the 104-case goldens (`spec.md:391–392`, `:405`, T-009 `:425`, I-006 `:427`), so no gate
depends on them. **Fix (optional, non-blocking):** add a sentence at `spec.md:392` that
earlier probe-log projection/golden sections are superseded by SD-016 v13 and only the
raw/native observations and hash-pinned fixtures are used; update the unpinned pin-map
label at `pin-map.txt:24`. Regenerating/re-pinning the probes is not required for this
spec loop.

### W-2 [WARN] Accepted-limitation examples do not enumerate all no-synthesis differences

DEC-014 and `spec.md:405` name empty table rows, consecutive line breaks and empty list
edges. SD-016 v13 also removes edge synthesis for empty table cells (middle/leading/
trailing counts), edge `<hr>` and edge empty blocks (`spec.md:404`; the `a\tb` vs
`a\t\tb` example is at `:406`). H21/A9 accepted the simplified visible-text quote
("rare structural cases") and `spec.md:405` says "including", and `:404` documents the
rule, so this is within the accepted simplified quote; **Fix (optional):** add "empty
table cells; edge `<hr>` or empty blocks" to the `:405` examples or state that
DEC-014's list is illustrative of the documented projection's structural edges.

### N-1 [NIT] `spec.md:404` separator wording for multiple `<br>` and post-change breaks

"insert exactly one separator" sits beside "`\n` for each `<br>`"; and "A block change
takes precedence over a coincident `<br>`" could more explicitly cover a `<br>` at the
start of the following block (for example `<p>a</p><p><br>b</p>` → `a\n\nb` under the
rule). **Fix:** phrase it as "insert only the separators defined by these clauses (one
`\n` per `<br>` when both slices share the same nearest block; when the nearest-block
ancestors differ, the block separator wins and any `<br>` between the slices contributes
nothing)."

### N-2 [NIT] U+200B-only `.katex-html` selection partition

`spec.md:403` requires "at least one visible `.katex-html` character" for projection and
keeps non-math path only when no `.katex-html` and no `.katex-mathml` character is
selected. A selection that selects only U+200B inside `.katex-html` falls between those
clauses. **Fix:** state that U+200B-only `.katex-html` selection applies the projection
(and is rejected as blank after U+200B omission), or define "visible `.katex-html`
character" as any selected text-node character inside `.katex-html`.

### N-3 [NIT] UC-031 quote wording

`spec.md:421` says "check exact quote (no duplicated MathML/U+200B)" without naming
SD-016/DEC-014; for consistency with UC-026/UC-028 and I-008, say "check exact quote per
simplified SD-016 (DEC-014)". It does not currently demand native parity.

### N-4 [NIT] Empty-cell separator wording

`spec.md:404` says no "special tokens" for empty table cells while `spec.md:406` gives a
middle empty cell `a\tb` (one ordinary tab between the nonempty neighbors). **Fix:**
clarify "no extra tabs/tokens for empty cells; the normal block-change separator between
the nonempty slices still applies".

### N-5 [NIT] Pinned root class description

`spec.md:404` says the root is `div._markdown_1ypvv_5`; the pinned renderer applies
`he(St.markdown, l === "compact" && St.compact)` (`pins/rc5-web-shell.js:176`), so the
compact variant carries an additional class token. The class selector still matches;
**Fix:** say "the div carrying the pinned `_markdown_1ypvv_5` class token" if precision is
desired.

## PASS evidence

The round-6 blockers are resolved by the H21/DEC-014-aligned simplification rather than
by native-parity claims; SD-016 v13 is deterministic/read-only from the DOM and its
representative goldens match the rule; endpoints and both allowlists remain fail-closed;
all prior fixes are retained; state/prefix/pins/fixture-deps hashes verified; the
command block asserts the current state hash; and the one-milestone gates are executable
with the verified 98-test baseline and the named I-006/I-007/I-008 paths. Remaining
WARN/NIT items are clarity/labeling improvements and do not affect an executable,
human-approved contract.
