# INT-005 M1 builder notes

Workspace: source_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`; worktree_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments`; branch `hai/INT-005-file-math-comments`; base `8efc4311f70bbc7761b0cd353c932db288181eb8`; started at HEAD `136399cde721d3168780a160c98f5a37d1d453e6`.

## Verified inputs

- `.hai/state.yaml` SHA-256 `3790ee31be272d67220aea287d982d467f131b798909e2bd4a2e98a2b22cd103`
- `spec.md` SHA-256 `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`, prefix L1–L372 SHA-256 `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`
- `logs/hai-spec-loop/INT-005/pins.sha256` verified.
- State, spec, dependencies and unrelated files were not edited. No commit/push.

## Files changed

- `src/selection.ts`: file-chip/SD-017 validation, KaTeX/SD-018 validation, SD-016 visible-text projection, SD-019 anchor slice exclusions, feature flags returned from `cleanRange`.
- `test/selection.test.ts`: 8 new browser-DOM tests (106 tests total; 98 existing tests untouched, 0 deletions in this file). Pinned post-React KaTeX fixture strings embedded in the test so tests do not depend on ignored `logs/`.
- `client.js`: rebuilt with `npm run build`; SHA-256 `0156c9f2ec667d0beb5890179920d632ec2b97d09f7bea53ef6510f2e65d67d5`.

## Typed I/O and boundaries

- `cleanRange` now returns `{glyph, chip, math}` or `undefined`; it validates selected material against the existing R-013/INT-003/INT-004 checks plus the scoped assistant file-chip and assistant/Markdown KaTeX allowlists.
- Assistant branch: `cleanRange(..., allowGlyph=true, allowChip=true, allowMath=true)`; Markdown branch: `allowGlyph=true, allowChip=false, allowMath=true`; code/plain: all false.
- Quote path: visible `.katex-html` text selected -> SD-016 projection (assistant `.trim()`, Markdown no trim); hidden-only MathML -> reject; no rendered math -> exact existing native quote path.
- Anchor path: selection intersecting allowed chip/math/glyph -> SD-019 text-slice anchor; otherwise existing `visibleAnchor` unchanged.
- No new persisted/wire fields, no DOM mutation, no client.tsx/CSS/dependency/manifest changes.

## Two-way choices made

1. Single validation pass returning feature flags from `cleanRange` with local memo caches for validated chip buttons and outermost math roots. Chosen for minimal call-site changes and fail-closed consistency; no public API change.
2. Exempt validated MathML subtrees from computed-style concealment (`annotation` has UA `display:none`; `.katex-mathml` is intentionally hidden). Hidden-only mathml selections still reject; hidden/concealed wrappers outside math still reject; MathML attributes remain allowlisted.
3. Require the MathML root `xmlns="http://www.w3.org/1998/Math/MathML"`, reject nested `math`, reject `encoding` outside `annotation`, and require `display="block"` if `display` is present. All shipped post-React fixtures satisfy this and it keeps malformed/foreign math fail-closed.
4. Chip placement also rejects chips inside `form`, `a`, form controls, other `CONTROL` nodes, or `data-ref-chip` ancestors; math inside a `form` ancestor rejects. Shipped chips/math are unaffected.
5. Empty/comment nodes are allowed only before the leading chip icon; comments inside chip labels, KaTeX HTML/MathML, SVG subtrees and wrappers reject. Wrapper child nodes are strict (no whitespace/comments). Chosen fail-closed reading of "exact" grammar.
6. `.katex-html`/SVG style parser accepts optional trailing semicolon and trims property/value whitespace, then enforces the exact property/value allowlists. MathML `style` is matched as the exact post-React serialization with optional trailing semicolon.
7. Hidden-only rule implemented strictly: any selected `.katex-mathml` text with no selected visible `.katex-html` text rejects, even when ordinary prose text is also selected (per SD-016 wording). `.katex` end offset 0/1 therefore rejects when it selects hidden MathML; offset 0 with no hidden text remains native.
8. Tests embed the hash-pinned post-React fixture strings instead of reading ignored `logs/` at test runtime, so the committed test file is self-contained. In the single inline-`\sqrt{x}`-in-chip positive, the test page injects `.katex svg{width:14px;height:14px}` to emulate the shipped vendor CSS layout (without it the 400em SVG makes the chip's centered label offscreen and SD-019 correctly rejects the anchor); this is test layout CSS only, not product behavior.

## Commands and exact results

```
export PATH='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin':"$PATH"
export CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
npm run check   # exit 0
npm run build   # exit 0
npm test        # exit 0; tests 106, pass 106, fail 0, cancelled 0, skipped 0, todo 0
git diff --check # exit 0
```

Logs: `logs/hai-build-loop/INT-005/check-final.log`, `build-final.log`, `test-final.log`; earlier targeted logs: `test-math-positive.log`, `test-scaffold.log`, `test-endpoints.log`, `test-math-negative.log`, `test-chip-positive.log`, `test-chip-negative.log`, `test-scope.log`, `test-geometry.log`.

Rebuilt `client.js` SHA-256: `0156c9f2ec667d0beb5890179920d632ec2b97d09f7bea53ef6510f2e65d67d5`.

## Not run / deferred

- Reviewer-owned I-006 (`logs/hai-build-loop/INT-005-file-math.test.mjs`), I-007 prior-behavior replay, and I-008 live env-gated acceptance were not run by the builder.
- No commit/push (not authorized at milestone boundary here).

## Round 2 — reviewer A CODE_BLOCKER/WARN fixes

- Reject `[data-ref-chip]` globally in `cleanRange`: `root.closest('[data-ref-chip]')` and any intersecting element matching it.
- Reject `form` in assistant/Markdown `cleanRange` (when `allowChip || allowMath`): `root.closest('form')` and any intersecting `form` element. Code/plain paths retain prior behavior.
- Require chip labels to have non-whitespace visible text after U+200B removal in both chip shapes.
- Added one new test (existing 98 + 8 untouched): reference-chip span/nested/em/mixed cases, form-text/mixed/inside cases, whitespace-only chips.
- `npm run check` exit 0; `npm run build` exit 0; `npm test` exit 0: tests 107, pass 107, fail 0, cancelled 0, skipped 0, todo 0. `git diff --check` exit 0.
- New rebuilt `client.js` SHA-256: `53b3684bc2094dce80d1161f6e58706f41805d0b3c6a11da3d65b0132aeb6d9f`. Diff totals: `src/selection.ts` +402/-33, `test/selection.test.ts` +911/-0, `client.js` +371/-27.
- Logs: `logs/hai-build-loop/INT-005/check-r2.log`, `build-r2.log`, `test-r2-new.log`, `test-r2-final.log`.
