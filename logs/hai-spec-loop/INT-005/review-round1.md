# INT-005 Spec Review — Round 1 (fresh independent SPEC_REVIEWER)

Verdict: **SPEC_BLOCKER** (FAIL)

Workspace: `source_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`,
`worktree_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments`,
branch `hai/INT-005-file-math-comments`, base `8efc4311f70bbc7761b0cd353c932db288181eb8`;
session `session-766a1f34-7972-46ab-9776-5bafe428d564`.
Reviewed artifact: `spec.md` SHA-256 `ef3b65139cb73baf9e7c012de6867981866f30bfcee21bb1d1a1eb3d118877e0`,
475 lines. INT-005 section starts at line 374; the `Version 7` line is line 376. Only 103 lines
were added at the end; lines 1–372 hash to `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`,
identical to `HEAD:spec.md` (HEAD has 372 lines). `git diff --numstat` is `103 0 spec.md`;
`git diff --check` is clean. No prior spec byte changed.

## Verifications performed independently

- Authority `.hai/state.yaml` SHA-256
  `3b7463509c21713534bfb49fd6bbce55d33fe75e091a4aaba5d5545e7e5e623f`, matching the spec header and
  workspace record. `npm --prefix .hai run validate-state -- state.yaml` returned:
  `valid: 5 intents, 13 decisions, 11 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 28 evidence, 0 open questions`.
  `captured_through: 61a48c57-61b3-491a-9587-8208d488803c` occurs once at `.hai/state.yaml:9`.
- Worktree helper `worktree.py verify --worktree-root "$PWD"` exited 0; the four fields match
  `logs/hai-spec-loop/INT-005/workspace.json:1-L5`; `source_changes` is empty (source root baseline
  unchanged). The command-block assertions for state SHA, capture line, prior-spec prefix and
  `git diff --check` all pass.
- Authority records verified directly: INT-005 at `.hai/state.yaml:259-L277`; H19/A7/H20/A8 at
  `:147-L167` (quotes/summaries match issue #10); RES-004 at `:296-L300`; ASM-001 at `:302-L306`
  (status `unverified`, consequence permits the spec to define the quote rule); OBS-006 at
  `:328-L331`. `logs/hai-spec-loop/INT-005/issue-10.md:1-L13` matches the recorded scope.
- Pins: `shasum -a 256 -c logs/hai-spec-loop/INT-005/pins.sha256` verifies all three pins
  (`rc5-web-shell.js` `0f3fc6b857e4f8bd4d69619ce1010240cdaaa443abf0826532a24ef8f6e32ef0`,
  `rc5-documentpreview.js` `99f72f2b3f1155fa66d42ad0cd08c0439b0d92e98616af6c9bb1fa6451119035`,
  `rc2-documentpreview.js` `d8d2b78c89febaef7f1188c7435d01e70693d73494b8f288f09c5c6dedbd7cc5`).
  The installed DSH rc5 shell asset extracted from the app asar equals the shell pin; the installed
  `@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js` equals the rc5 preview pin.
- Baseline tests: `npm test` passes 98/98 (0 fail/cancel/skip/todo); per-file counts are 9/21/17/8/8/35
  as the spec states at line 419. `test/selection.test.ts` has 35 tests and helper lines 81–90 match
  the cited `fixturePage`/`inDOM` references.
- Pinned DOM shapes were checked directly: shell pin `inlineCode`/`fileMentions` path at
  `pins/rc5-web-shell.js#L168`, `mw`/`lU`/`cU`/`ow` at `#L172`, `a2` at `#L165`, icon components at
  `#L134`, class token definitions at `#L120` (`_fileMention_1ypvv_85`, `_fileLink_1ypvv_59`,
  `_linkIcon_1ypvv_94`). `src/selection.ts` still has the cited `CONTROL` (line 13), `concealed`
  (lines 46–48), `cleanRange` (126–144), `visibleAnchor` (89–95), `textAnchor` (97–124) and
  `resolveSelection` (468–515).
- Trace review: R-016→INT-005/DEC-012/DEC-013; R-017→INT-005/DEC-013; R-018→INT-005/DEC-012/DEC-013;
  R-019→INT-005/DEC-013; R-020→INT-005/DEC-012/DEC-013 (and preserves R-003–R-015). All cited
  authority IDs exist and support the intended behavior. F-016/F-017/F-018, UC-025–UC-031,
  T-009/I-006/I-007/I-008 and G-INT005-0..3 are present. The trace is not fake, but the substance of
  R-016/R-017/R-018/SD-017/SD-018/I-007 has the factual/spec defects below.

## Blocking findings

### F-001 [SPEC_BLOCKER] SD-018's "only MathML emitted by KaTeX" allowlist rejects real pinned KaTeX output

**Locations:** `spec.md:384` (R-018: all rendered inline/block math is eligible), `spec.md:385`
(R-019), `spec.md:401` (SD-018 element/attribute allowlist), `spec.md:419`/`421` (T-009/I-006
positives), `spec.md:402` (SD-016 math eligibility).

**Evidence:** The pinned `a2` calls `vh.renderToString` (`logs/hai-spec-loop/INT-005/pins/rc5-web-shell.js#L165`).
The installed rc5 frontend's KaTeX is **0.18.7** (asset
`dsh/node_modules/@deepseek-ai/dsh-web-frontend/dist/assets/vendor-DcuzkuQH.js`, SHA-256
`c14ba1089d78f48b8959a7bc42c9013b4a57aa4122e053d54f74c0a4d1d156a7`; not currently named or
pinned by `pins.sha256`). I rendered real KaTeX 0.18.7 output through that installed bundle (isolated
Playwright/module probe, no network) and found shipped default output outside the SD-018 allowlist:

- `a\\b` in display math and in inline math, and `a\newline b`, emit
  `<mspace linebreak="newline">`. `linebreak` is not in the MathML attribute allowlist
  (`spec.md:401`). Source: KaTeX `cr.mathmlBuilder`, which does
  `n.setAttribute("linebreak","newline")` when `e.newLine`.
- `\smallint` emits `<mo largeop="false">`; `largeop` is not in the allowlist. Source: KaTeX
  `L2` operator MathML builder, `Su.has(e.name)&&n.setAttribute("largeop","false")`.
- `\pmb{x}` emits `<mstyle style="text-shadow: 0.02em 0.01em 0.04px">`; `\fcolorbox{red}{blue}{x}`
  emits `<mpadded ... style="border: 0.04em solid red" ...>`. MathML `style` is explicitly banned by
  the spec. (These are default-trust KaTeX commands; no explicit `trust` setting is supplied by `a2`.)
- `\href` and `\includegraphics` under the pinned default trust render as unsupported-command
  `mstyle mathcolor="#cc0000" / mtext`, which is allowed; I am not claiming `href`/`mglyph` appear under
  the default `a2` call. If trust settings ever change, `mglyph`/`alt`/`src`/`valign` and `href`
  would also be emitted and are outside the allowlist.

**Impact:** A selection over valid shipped math containing `\newline`/top-level `\\` (including
inline math), `\smallint`, `\pmb`, or `\fcolorbox`/`\colorbox` constructs is rejected wholesale by
the fail-closed validator. That contradicts R-018's unqualified "rendered KaTeX math ... is eligible"
and the "only MathML emitted by KaTeX" claim in SD-018. The spec also does not pin the KaTeX vendor
asset/output shape it relies on (the pins only contain the `a2` call site), so I-006's "fixtures
reproduce shipped DOM shapes from hash-pinned extracts" is not true for math.

**Required fix:** Reconcile R-018/R-019/SD-018 with the actual KaTeX 0.18.7 output. Add the real
presentation attributes (`linebreak`, `largeop`) to the MathML attribute allowlist (preferably scoped
to the emitting elements) and add positive tests/UC evidence for top-level `\\`/`\newline` and
`\smallint`. For `style` (and any future `mglyph`/`href` output), either allow only a narrowly
specified safe form or explicitly declare those KaTeX commands/constructs outside the supported
rendered-math subset in R-018/SD-018 and add negative tests asserting rejection. Record the KaTeX
version/asset hash (or representative hash-pinned rendered DOM) in the reviewer evidence and add that
evidence to the pin/retention rule. Add the missing positive cases to T-009 and I-006.

### F-002 [SPEC_BLOCKER] The sidebar Markdown preview does not render the file-path chips the spec and tests require

**Locations:** `spec.md:382` (R-016), `spec.md:383` (R-017), `spec.md:390` (observed cause),
`spec.md:391` (preview pin cited), `spec.md:397-L400` (SD-017), `spec.md:410` (UC-026),
`spec.md:415` (UC-031), `spec.md:419` (T-009), `spec.md:421` (I-006), `spec.md:425` (I-008).
Issue/authority context: `logs/hai-spec-loop/INT-005/issue-10.md:4,7,10`.

**Evidence:** The pinned sidebar Markdown body calls `MarkdownText` with only
`text`, `streaming`, `labels`, `pathImages` — no `fileMentions` prop
(`logs/hai-spec-loop/INT-005/pins/rc5-documentpreview.js#L1616-L1621`). In the shared
`MarkdownText`/`inlineCode` renderer, an inline-code file chip is rendered **only** if
`r.fileMentions?.resolve(i)` returns a resolver result
(`logs/hai-spec-loop/INT-005/pins/rc5-web-shell.js#L168`); with no prop it renders plain
`<code>i</code>`. For relative Markdown links, `cU` renders a button only when the
`MarkdownDelegateProvider` context supplies `openFile`; otherwise it returns
`<Fragment>{children}</Fragment>` (`pins/rc5-web-shell.js#L172`). The preview bundle contains no
`MarkdownDelegateProvider`/`openFile` wrapper or import; a scan of the installed @deepseek-ai client
bundles finds the provider used only by the **chat** client (`dsh-client-ui-chat/lib/client.js`,
which wraps the chat flow and passes `fileMentions: mentions` to `MarkdownText` at its assistant
message renderer). The shell index only exports the provider
(`pins/rc5-web-shell.js#L176`/export list); the preview does not use it.

**Impact:** Under the pinned rc5 renderer, the sidebar `markdown` preview renders **no file-path chips
at all** (inline code paths are plain `<code>`; relative file links are plain label fragments), while
it does render KaTeX math. The spec's observed cause, R-016/R-017's "two shipped shapes in the two
eligible surfaces", UC-026 "both chip shapes" in the preview, T-009's "assistant and rendered Markdown
positives for both file-chip shapes", I-006's "fixtures reproduce the shipped DOM shapes" and I-008's
live preview chip steps are therefore unsupported/synthetic. The fail-closed predicate also accepts
inline-code/`cU` shapes in a surface where the shipped app never emits them. This is a factual
spec/fixture correctness blocker, not merely missing coverage. It also means the pinned preview
`MarkdownText` call cannot be cited as evidence for file-chip DOM in previews.

**Required fix:** Record the actual per-surface pinned shapes and scope requirements/tests to them:
assistant-step rows emit inline-code fileMention buttons (via `fileMentions`) and relative-link `cU`
buttons (via the chat provider's `openFile`); the current sidebar `markdown` preview renders math but
no file chips. Either (a) make the sidebar-markdown chip tolerance explicitly forward-compatible but
stop claiming shipped preview chip fixtures/positives (remove/adjust UC-026, UC-031, T-009 and I-006
"both chip shapes" preview requirements; make preview fixtures math-only), or (b) if the intent is
that preview file paths must become chips, state that this requires a DSH renderer/provider change,
which is outside this spec's plugin-only boundary and needs human scope authorization. Also update
the Observed-cause paragraph (and `issue-10.md` premise if appropriate) so it does not assert that the
pinned preview emits chip buttons. No HUMAN_ESCALATION is required for the conditional requirement
itself (no chip rendered means no violating selection), but the spec must stop inventing preview chip
shapes.

### F-003 [SPEC_BLOCKER] I-007 command block cannot stage the required ignored fixture-deps tree in this worktree

**Locations:** `spec.md:423` (I-007), command block `spec.md:456-L468`, especially
`spec.md:465-L466`; cited script requirements
`logs/hai-build-loop/INT-003-prior-behavior.sh:44-L45`; script branch assertion at line 7.

**Evidence:** `logs/hai-build-loop/M1-r1/fixture-deps/node_modules` does **not** exist in the
INT-005 worktree (`logs/hai-build-loop/M1-r1` contains only the tracked `browser-host.js` and
`fixture.mjs`; the ignored `fixture-deps` tree was not carried into this worktree). The tracked
INT-003 replay script unconditionally does:
`mkdir "$replay/$p/M1-r1/fixture-deps"` and
`cp -cR "$p/M1-r1/fixture-deps/node_modules" ...` (script lines 44–45). The spec command block also
does `mkdir -p "$INT005_REPLAY/repo/logs/hai-build-loop/M1-r1/fixture-deps"` and
`cp -cR logs/hai-build-loop/M1-r1/fixture-deps/node_modules ...` from `$PWD` (spec lines 465–466),
with no step that creates or stages that source tree. The tree does exist in another worktree, e.g.
`/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-003-rendered-sidebar-comments/logs/hai-build-loop/M1-r1/fixture-deps/node_modules`
(7.5M, react/react-dom/scheduler), but the spec does not name that path.

**Impact:** G-INT005-2 requires I-007 green; with the exact command block this run fails at the copy
step before any prior tests execute. The writer's statement that the reviewer stages "that ignored
fixture-deps tree" is not executable as written. The spec's fallback "if required inputs cannot be
staged, report the blocked gate" would turn G-INT005-2 into a blocked gate even though a valid prior
tree exists, so the spec is not build-ready.

**Required fix:** Add an explicit, hash-checked staging step for the fixture-deps tree. For example,
name the existing INT-003 worktree path (or another authorized prior source), verify its
`node_modules` tree digest/manifest, copy it into the clone at
`logs/hai-build-loop/M1-r1/fixture-deps/node_modules` before running the tracked script, and keep
cleanup on both success/failure. Alternatively record a tracked fixture-deps manifest/archive per the
retention rule and stage from tracked evidence. Update I-007 and the command block text so the exact
commands actually run; do not edit the tracked script or prior tests.

### F-004 [SPEC_BLOCKER] SD-016 leaves the exact quote for display/block math underdetermined; its local Chromium probe has no evidence file

**Locations:** `spec.md:402` (SD-016 quote projection), `spec.md:391` (provenance/retention),
`spec.md:384` (R-018 exact visible quote), `spec.md:411-L412` (UC-027/UC-028),
`spec.md:419`/`421` (T-009/I-006 exact quote tests), `spec.md:429` (escalation statement).

**Evidence:** I independently reproduced native selection text in headless Chromium on KaTeX-shaped
DOM (and with the real KaTeX 0.18.7 output shape):

- A paragraph `See [KaTeX $x^2$] here`: `Selection.toString()` is
  `"See \n𝑥\n2\nx2 here"` (hidden MathML rendered text — U+1D465 math italic x plus a newline — then
  visible `x2`); `Range.toString()` is `"See x2x^2x2 here"` (MathML + annotation, no paragraph
  separators). A real pointer drag across the math gives the same `Selection.toString()` style.
- A display-math block between paragraphs (`<p>Before para.</p><span class="katex-display">…</span><p>After para.</p>`):
  a native selection from the first paragraph into the second gives
  `"para.\n\n𝑥\n2\nx2\nAfter"`; `Range.toString()` gives `"para.x2x^2x2After"`.
- Math-only selection over `.katex` gives `Selection.toString() = "𝑥\n2\nx2"` and
  `Range.toString() = "x2x^2x2"`.

The spec says "Existing native block/line separators for prose outside the math are preserved; hidden
MathML's own text/separators are not", but it does not define what a `.katex-display` block contributes
at its boundaries, or the exact expected quote for a selection spanning paragraphs and display math
(e.g. whether the result is `before\n\nx2\n\nafter`, `before\n\nx2\nafter`, or `beforex2after`). It also
does not specify a deterministic pure-read derivation that removes hidden MathML text (whose rendered
characters can differ from DOM text — `𝑥` vs `x`) while preserving browser-native prose separators;
`Selection.toString()` and `Range.toString()` differ in both hidden text and block separators. "If the
projection cannot be derived unambiguously, reject" is a safe fallback but leaves valid common
selections' exact quotes and tests underdefined. The claimed local Chromium probe has no evidence
file under `logs/hai-spec-loop/INT-005/` (only `issue-10.md`, `pin-map.txt`, `pins/`, `pins.sha256`,
`preflight.log`, `workspace.json`), so the claim is not auditable.

**Impact:** DEC-012 requires an exact quote; UC-027/UC-028 and the T-009/I-006 exact-quote assertions
cannot have objective expected values for display math and multi-paragraph selections. Different
conforming implementations can yield different quoted strings, and a selection spanning a hidden
MathML endpoint/prose boundary may be non-deterministically rejected. The spec's non-math
"byte-identical" promise is clear, but the math-intersecting branch is not.

**Required fix:** Define the SD-016 projection contract precisely, including at least: (1) inline math
contributes exactly the visible `.katex-html` character slices at its position with no hidden MathML
characters/separators; (2) what `.katex-display` block boundaries contribute to the quote for
selections that start/end outside it (and for math-only display selections); (3) the exact expected
quotes for assistant `.trim()` vs sidebar no-trim for UC-027/UC-028 examples, including a selection
across paragraphs with display math; (4) the deterministic derivation/ambiguity-rejection rule that
does not mutate the live DOM (or explicitly permit any temporary clone if that is the intended
implementation). Add those examples to T-009/I-006/UC-027/UC-028. Save and hash the Chromium probe
evidence under `logs/hai-spec-loop/INT-005/` (or remove the unsupported probe claim) per the retention
rule. This is an agent-fixable wording/verification fix; ASM-001's consequence explicitly allows the
spec to define the quote rule, and visible selected text is consistent with DEC-012's exact-quote
requirement, so no HUMAN_ESCALATION is required.

## Warnings (non-blocking, fix while revising)

- **F-005 [WARN] SD-017 cU child predicate contradicts its allowed KaTeX subtree.** `spec.md:399`
  allows an "allowlisted KaTeX subtree" as a `cU` child but then bans "nested … `svg`". KaTeX
  `.katex-html` legitimately contains SVG `svg`/`path`/`line` for stretchy delimiters/sqrt (verified
  in installed KaTeX 0.18.7), and `spec.md:409`/`419` require nested math positives in file chips.
  State that the no-nested-control/svg rule applies outside the leading icon and allowed KaTeX
  subtree (or define exactly where SVG is permitted inside a `cU` label); add a positive test with a
  KaTeX label that contains an SVG (e.g. a square root/stretchy delimiter).
- **F-006 [WARN] File-chip class-token predicate is looser than "fail-closed".** `spec.md:397-L400`
  says tokens "containing" `fileMention`/`fileLink`/`linkIcon` without defining the token grammar.
  The pinned tokens are hash-suffixed `_fileMention_1ypvv_85`, `_fileLink_1ypvv_59`,
  `_linkIcon_1ypvv_94` (`pins/rc5-web-shell.js#L120`); "containing" permits arbitrary tokens such as
  `fileMentionXXX` if all other shape checks pass. Specify an explicit token pattern (e.g. the
  pinned hash-suffixed token shape or exact shipped tokens plus hash suffix) and require no extra
  wrapper attributes on the `<code>` (currently only its "only child button" restriction is stated).
  Also confirm whether extra class tokens are rejected.
- **F-007 [WARN] "Visible" text includes non-printing characters from `.katex-html`.** KaTeX 0.18.7
  emits zero-width/U+200B characters inside `.katex-html` (e.g. `vlist-s` spans) and other layout
  text. The spec says "selected visible text" but defines it as `.katex-html` text; clarify whether
  these characters are preserved in quotes and add an exact fraction/vlist quote test so this is
  not discovered by the builder.
- **F-008 [WARN] Math renderer evidence/version is not pinned and retained.** `pins.sha256` pins
  only the shell and documentpreview extracts; it does not identify the KaTeX 0.18.7 vendor asset or
  representative rendered DOM. Record the KaTeX version/asset hash (and/or hash-pinned rendered
  fixtures) in tracked evidence per the spec's own retention rule; the current pins and future I-006
  runner are ignored and untracked.

## NITs

- `logs/hai-spec-loop/INT-005/pin-map.txt` labels `mw/ow` at line 165; `ow` is at line 165 but `mw`
  is at line 172 in the pinned shell extract. The spec citation at `spec.md:390` separately uses
  `#L172` for `mw/lU/cU`, so this is only a pin-map precision nit.
- The prompt-described "Version 7, line 374" matches the section heading at line 374; the explicit
  version line is 376 and total is 475 (verified above), not a spec defect.

## Authority / escalation conclusion

No `HUMAN_ESCALATION` finding is required. INT-005/DEC-012/DEC-013/INS-010/INS-011 are present and
normative at `.hai/state.yaml:259-L277`; H19/A7/H20/A8 support them. SD-016 is explicitly an agent
choice, and ASM-001's consequence (`state.yaml:306`) allows the spec to define the quote rule rather
than requiring a human answer; visible selected text is consistent with DEC-012's exact quote. The
preview file-chip mismatch (F-002) is a pinned-renderer factual correction and test-scope correction,
not a conflict requiring a human choice: the approved requirement is conditional on a rendered
chip, and no preview chip is currently rendered. If the human specifically requires DSH to render
file-path chips in the sidebar preview, that is a new renderer/provider scope decision outside this
plugin-only spec and would then require human authorization; as written the spec should instead record
the actual pinned behavior.

## Required response

Revise `spec.md` for F-001 through F-004 (and useful F-005–F-008), then submit for a fresh independent
review. Do not claim G-INT005-0/2 green until F-003's exact command block is executable and F-002's
surface/fixtures match the hash-pinned renderer. No .hai edits are requested by this review.
