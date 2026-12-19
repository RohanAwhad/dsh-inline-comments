# INT-005 Spec Review — Round 2 (fresh independent SPEC_REVIEWER)

Verdict: **SPEC_BLOCKER** (FAIL)

Workspace: `source_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`,
`worktree_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments`,
branch `hai/INT-005-file-math-comments`, base `8efc4311f70bbc7761b0cd353c932db288181eb8`;
session `session-766a1f34-7972-46ab-9776-5bafe428d564`.

Reviewed artifact: `spec.md` SHA-256
`86fc78c3db298901f505d2f6d51f22f1ed9e5e6f7236c2640c59baa5fdcceca2`, 482 lines.
`Version 8` is at line 376; the INT-005 section starts at line 374. `git diff --numstat` is
`110 0 spec.md`. Lines 1–372 hash to
`deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`, identical to
`HEAD:spec.md`; INT-002 v2, INT-003 v4 and INT-004 v6 bytes are preserved.

## Verifications performed independently

- `.hai/state.yaml` SHA-256
  `3b7463509c21713534bfb49fd6bbce55d33fe75e091a4aaba5d5545e7e5e623f`;
  `captured_through: 61a48c57-61b3-491a-9587-8208d488803c` occurs once. Validator:
  `valid: 5 intents, 13 decisions, 11 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 28 evidence, 0 open questions`.
- `worktree.py verify --worktree-root "$PWD"` exits 0; the four workspace fields match
  `logs/hai-spec-loop/INT-005/workspace.json:1-L5`; `source_changes` is empty.
- Pins: `shasum -a 256 -c pins.sha256` verifies all six entries (`rc2-documentpreview.js`
  `d8d2b78c…`, `rc5-documentpreview.js` `99f72f2b…`, `rc5-web-shell.js` `0f3fc6b8…`,
  `katex-probe.log` `b2826069…`, `katex-probe.mjs` `a48fe6d6…`,
  `pins/katex-0.18.7-renders.json` `f5a02451…`). The installed vendor asset/CSS hashes also
  match the recorded `c14ba1089d78f48b8959a7bc42c9013b4a57aa4122e053d54f74c0a4d1d156a7`
  and `4cea59483551208ce61ff27251da83d5f7a0893ef34cfe4b808d61be6e13ebc7`.
- Fixture-deps: the named INT-003 worktree path exists; `node_modules` contains 86 files; the
  spec's command produces
  `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28`; all 86 entries in
  `fixture-deps.sha256` verify. The prior replay commits `51c4a845…` and `5347c1f` exist, and
  `logs/hai-build-loop/INT-003/prior-inputs` is tracked.
- Baseline tests: `npm test` passes 98/98 (0 fail/cancelled/skipped/todo); per-file counts are
  9/21/17/8/8/35. `test/selection.test.ts` has 35 tests.
- Trace review: R-016→INT-005/DEC-012/DEC-013; R-017→INT-005/DEC-013; R-018→INT-005/DEC-012/DEC-013;
  R-019→INT-005/DEC-013; R-020→INT-005/DEC-012/DEC-013 and preserves R-003–R-015. No normative
  trace uses RES/ASM/OBS. ASM-001 remains soft and is used only as a consequence-guided design
  premise. Authority records verified at `.hai/state.yaml:259-L277` (INT-005), `:147-L167`
  (H19/A7/H20/A8), `:296-L300` (RES-004), `:302-L306` (ASM-001), `:328-L331` (OBS-006).
- Preview fact rechecked: `pins/rc5-documentpreview.js#L1616-L1621` passes only `text`,
  `streaming`, `labels`, `pathImages`; `MarkdownText` has no `fileMentions`, and `cU` returns
  children when no `openFile` is provided (`pins/rc5-web-shell.js#L172`). The preview has no
  file-chip tolerance, as the spec now states.

## Round-1 finding status

- **F-001 — NOT FULLY FIXED (blocking residual below).** `linebreak="newline"` on `mspace`,
  `largeop="false"` on `mo`, the `mstyle`/`mpadded`-only style scope, and the required positives
  are present. The remaining defect is that the exact style form does not match the DOM the
  plugin actually sees after React maps the pinned KaTeX output.
- **F-002 — FIXED.** R-016/R-017 and `spec.md:390` now scope file chips to assistant-step rows;
  the preview renders no chips, and UC-026/T-009/I-006/I-008 no longer demand preview positives
  (synthetic preview chips are explicit negatives). No DSH renderer change is required.
- **F-003 — FIXED.** I-007 and the command block stage fixture-deps from the named INT-003
  worktree, verify the 86-file digest, copy it into the clone, and keep the cleanup trap. The
  exact path exists and the digest matches.
- **F-004 — MOSTLY FIXED; one blocking gap (see F-009).** The probe files exist and are pinned;
  the exact strings for inline/display/math-only/partial/fraction/`\sqrt`/`\newline`/`\smallint`/
  `\pmb`/`\fcolorbox` are consistent with the pinned raw KaTeX fixture (including the fraction's
  DOM order `21` and U+200B). The `.katex-display` boundary rule (own block, `\n\n` at both
  crossings, none at the selection's outer edges) is clear. The read-only text-node projection
  is implementable in `src/selection.ts`'s assistant/Markdown paths. However, the actual
  Markdown renderer injects newline-only text nodes that the projection currently treats as
  selected content; see F-009.
- **F-005 — FIXED.** The svg exemption is scoped to the one chip icon and the KaTeX `.katex-html`
  subtree; other svg/aria-hidden nodes remain rejected. (See WARN F-013 for the word "Only"
  being scoped too broadly in SD-018.)
- **F-006 — FIXED.** `_fileMention_1ypvv_85`, `_fileLink_1ypvv_59`, `_linkIcon_1ypvv_94` are
  exact tokens; no substring matching, no extra class tokens, exact button/inline-code
  attributes, and `title`/`aria-label` rules are stated.
- **F-007 — FIXED.** U+200B is explicitly omitted in the SD-016 quote projection and in the
  SD-019 text-slice anchor; the fraction quote is `21`.
- **F-008 — FIXED.** Vendor asset/CSS hashes, the rendered KaTeX fixture, the probe log/script
  and the probe hashes are recorded under `logs/`; the retention rule says to record hashes in
  tracked review evidence or force-add. The fixture still needs a post-React shape (F-001).
- **NIT (pin-map) — FIXED.** `mw` is now at line 172 and `ow` at line 165.

## Blocking findings

### F-001 [SPEC_BLOCKER, residual from round 1] The no-semicolon MathML style rule rejects the actual React-rendered KaTeX DOM

**Locations:** `spec.md:402` (SD-018 MathML style), `spec.md:423` (T-009 positives),
`spec.md:425` (I-006 fixtures), `spec.md:391-L392` (pinned provenance).
**Evidence:**

- The pinned fixture is raw `renderToString` output: `\pmb{x}` has
  `<mstyle style="text-shadow: 0.02em 0.01em 0.04px">` and `\fcolorbox{red}{blue}{x}` has
  `<mpadded ... style="border: 0.04em solid red" ...>`
  (`pins/katex-0.18.7-renders.json#L17-L18`). Neither has a trailing semicolon.
- The shipped renderer does not put that raw string into the DOM. `a2` parses the KaTeX HTML and
  `sw` converts the `style` attribute to a React style object through `YF`
  (`pins/rc5-web-shell.js#L165`). React applies the object through CSSOM; the DOM then
  serializes a single declaration with a trailing `;`.
- Independent probe with the available React 19.2.8 and Chromium rendered:
  `<mstyle style="text-shadow: 0.02em 0.01em 0.04px;"></mstyle>` and
  `<mpadded style="border: 0.04em solid red;"></mpadded>`.
- SD-018 says the allowed MathML style has “no `url(`, `expression(`, `;` or unlisted
  property/declaration” (`spec.md:402`). A literal fail-closed validator that rejects `;` will
  reject real `\pmb{x}` and `\fcolorbox` selections, contradicting R-018's required positives
  and UC-027. T-009/I-006 fixtures copied from the raw fixture will not catch this because the
  raw strings have no semicolon.

**Required fix:** Define the accepted style form using the CSSOM-serialized DOM that the plugin
actually observes: allow exactly one `text-shadow: 0.02em 0.01em 0.04px;` declaration on
`mstyle` and one `border: <length>em solid <color>;` declaration on `mpadded`, with the one
trailing `;` (normalized property spacing) allowed, and reject any second declaration, `url(`,
`expression(`, or unlisted property. Add those exact rendered strings to T-009/I-006 (and a
post-React fixture or explicit note that the raw fixture is pre-mapping), while retaining the
negatives for other styles/properties.

### F-009 [SPEC_BLOCKER] SD-016 counts the Markdown renderer's injected newline text nodes as selected text and adds separators again

**Locations:** `spec.md:404` (SD-016 “include ordinary text … preserve every other selected
character”; `<br>` = `\n`; block change = `\n\n`), `spec.md:405` (separators),
`spec.md:413` (UC-025 lists/blockquotes), `spec.md:415` (UC-027 math in blockquotes),
`spec.md:423` (T-009 prose/`<br>` tests), `spec.md:425` (I-006 fixtures).
**Evidence:** The pinned shell renderer inserts literal U+000A text nodes as copy scaffolding:

- `h4` wraps blockquote children with literal `\n` text nodes
  (`pins/rc5-web-shell.js#L165`, used by `case "blockquote"` at `#L167`).
- `case "break"` renders `<br>` **plus** a literal `\n` text node at `#L167`.
- `fw` inserts literal `\n` text nodes around block-level list-item children at `#L170`.

The SD-016 walk includes these ordinary text nodes and then inserts its own separators. On
ordinary Chromium DOM:

- `<blockquote>\n<p>a</p>\n<p>b</p>\n</blockquote>` gives native
  `Selection.toString() = "a\n\nb"`. The SD-016 rule takes slices `"a"` (nearest block `p`),
  `"\n"` (nearest block `blockquote`), `"b"` (nearest block `p`) and produces
  `a\n\n\n\n\nb` (five newlines).
- `<p>a<br>\nb</p>` gives native `Selection.toString() = "a\nb"`. The SD-016 rule takes `"a"`
  and `"\nb"`, sees the `<br>`, and produces `a\n\nb`.

Because SD-016 is applied only when math is intersected, adding math changes the prose quote of
the same DOM. This violates the exact visible quote and the stated prose separator rules, and
makes the UC-025/UC-027 blockquote and `<br>` cases fail in the live app. The probe log
(`katex-probe.log:78-L86`) only records the raw KaTeX cases and asserts the separator rule; it
does not exercise the renderer's synthetic newline nodes.

**Required fix:** Specify how renderer scaffolding newline nodes are treated before, between and
after text slices. For example: skip text nodes whose entire value is `"\n"` when they are direct
children of `blockquote`/`li` inserted around block-level children, and skip the `"\n"` text node
immediately following a `<br>`; then insert exactly one `\n` for the `<br>` and one `\n\n` for a
real block-ancestor change. State the precedence when a `<br>` and a block change coincide. Add
exact expected strings for the hard-break and multi-paragraph-blockquote cases (both with and
without math) and make T-009/I-006 use renderer-shaped DOM (including the newline nodes), not a
simplified `<p>a<br>b</p>` or bare blockquote. Re-run the probe with those fixtures.

## Warnings (non-blocking)

- **F-010 [WARN] `.katex` root offset semantics at the hidden-mathml boundary are still
  underdefined.** `spec.md:406` says element boundaries at/above the root, “including offsets
  before/after the hidden `.katex-mathml` child”, are clamped to the first/last visible character
  “on that side”. It does not state whether an **end** boundary at `.katex` offset 0/1 (before
  `.katex-html`) maps to the first or last visible character, or whether it should be rejected
  as hidden-only. For example, `Range.selectNode(.katex-mathml)` yields `.katex` endpoints 0/1,
  not endpoints whose container is `.katex-mathml`; the current rule would clamp them to visible
  math, while UC-028 says hidden-MathML endpoints reject (`spec.md:416`). Add a small
  start/end/offset table (`.katex` 0,1,2; `.katex-display` 0,1; `.katex-html` root/text) with the
  exact expected quote or rejection. This is agent-fixable and does not require a human answer.
- **F-011 [WARN] The `.katex-html` style allowlist is property-agnostic.** `spec.md:402` allows
  any span/svg `style` that does not contain `url(` or `expression(`. This is broader than the
  fail-closed language used elsewhere. I did not find a default-KaTeX route to arbitrary CSS
  (color/dimension arguments are parsed/neutralized; `\htmlStyle` is untrusted and renders an
  error), but the spec should say whether exact pinned KaTeX style strings or a property
  allowlist are required, and why the broader rule is safe. If the intent is fail-closed,
  narrow it.
- **F-012 [WARN] `\phantom{x}` is allowed but its quote is not defined.** SD-018 allows
  `mphantom` and transparent HTML spans; the pinned fixture includes `\phantom{x}` with
  `style="color:transparent;"` and text `x` (`pins/katex-0.18.7-renders.json#L20`). SD-016
  includes `.katex-html` text, so the projection would quote `x` even though it is visually
  invisible. Either define that the visual layer's text is quoted (and add the exact example),
  or exclude transparent/phantom text from the supported subset and add a negative test.
- **F-013 [WARN] "preserves R-003–R-015 / R-013 / every existing exclusion" is too absolute.**
  `spec.md:376`, `:383`, `:385`, and `:386` claim prior behavior/exclusions are preserved, while
  R-016–R-019 deliberately allow file-path chips, chip buttons, and math svg/aria-hidden nodes
  that R-013 (`spec.md:289`) and INT-004 DEC-011 (`.hai/state.yaml:246-L247`) said remain
  rejected. The specific new
  requirements make the intended precedence clear, but the text should say “preserves all prior
  behavior **except the explicit scoped tolerances in R-016–R-019**” to avoid a direct
  contradiction. Also scope the "Only ... bypass" sentence at `spec.md:402` to math; as written
  it can be read as excluding the already-authorized link glyph and chip icon.
- **F-014 [WARN] The cU label child grammar is incomplete.** `spec.md:400` lists `strong`, `em`,
  `del`, `code` with text only, and `br`, but does not state their allowed attributes or whether
  `strong`/`em`/`del` may recursively contain the same inline children. UC-025 requires nested
  `strong`/`em`/`code` labels. State that they accept no attributes and may contain the same
  allowed inline children (with `code` text-only and `br` empty), so a fail-closed predicate is
  objective.

## NITs

- The pin-map correction is verified: `mw` line 172, `ow` line 165.
- The vendor/CSS hashes are recorded in `pin-map.txt` and the rendered fixture, but the G-0
  command block only verifies `pins.sha256`; it does not itself assert the live installed
  vendor/CSS hashes. The fixture is still hash-pinned evidence, so this is provenance-only;
  consider adding a direct asset-hash assertion or explicitly labeling the vendor hashes as
  provenance rather than an acceptance input.
- `spec.md:392` correctly distinguishes the ignored run-local logs from tracked retention;
  ensure the post-React DOM fixture added for F-001/F-009 is hash-recorded there before the
  build loop consumes it.
- The T-009 baseline counts (9/21/17/8/8/35, 98 total) and test helper citations were verified.

## Independent probe evidence (reviewer)

```text
# React 19.2.8 + Chromium, style prop -> DOM serialization:
<mstyle style="text-shadow: 0.02em 0.01em 0.04px;"></mstyle>
<mpadded style="border: 0.04em solid red;"></mpadded>

# Chromium selection on renderer-shaped DOM:
<p>a<br>\nb</p>                              Selection.toString() = "a\nb"
<blockquote>\n<p>a</p>\n<p>b</p>\n</blockquote> Selection.toString() = "a\n\nb"
```

The DOM walk proposed by SD-016 turns those into `a\n\nb` and `a\n\n\n\n\nb`,
respectively.

## Authority / escalation conclusion

No HUMAN_ESCALATION finding is required. INT-005/DEC-012/DEC-013/INS-010/INS-011 are present and
normative at `.hai/state.yaml:259-L277`; the quote rule is an explicit agent choice (SD-016) under
ASM-001's stated consequence (`state.yaml:306`), and the preview-chip correction is a factual
scope alignment with the conditional human requirement, not a change to the human's request.
Rendering file-path chips in the sidebar preview would be a new DSH renderer/provider change and
is not requested. The remaining blockers are agent-fixable specification/verification corrections.

## Required response

Revise SD-018/SD-016 for F-001 and F-009 (and the useful WARN fixes), update the affected
examples/T-009/I-006/UC-027/UC-028, and submit for a fresh independent review. Do not claim
G-INT005-0/2 green until the actual post-React KaTeX style form and the renderer-shaped Markdown
newline nodes are covered by the pinned fixtures and exact tests. No `.hai` edits are requested
by this review.
