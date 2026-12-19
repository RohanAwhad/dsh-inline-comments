# BUILD_REVIEWER gates — INT-005 M1 (component + prior replay)

## Verdict

**FAIL** — 2 `CODE_BLOCKER` findings (fail-closed predicate bypasses for `data-ref-chip` reference chips and `<form>` elements). Component gates, fresh build, 106-test suite, and I-007 prior replay are all green; the blockers are untested fail-closed gaps in `src/selection.ts`.

Scope reviewed: G-INT005-1 (T-009 component) and G-INT005-2 prior-replay portion (I-007). I-006 and I-008 are other reviewers' scope and were not run.

## Workspace, authority and inputs

- `source_root`: `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`
- `worktree_root`: `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments` (all commands ran here)
- `branch`: `hai/INT-005-file-math-comments`; `base_commit`: `8efc4311f70bbc7761b0cd353c932db288181eb8`; tested `HEAD`: `136399cde721d3168780a160c98f5a37d1d453e6`
- Session: `session-766a1f34-7972-46ab-9776-5bafe428d564`
- Worktree helper: `python3 $HOME/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root "$PWD"` returned the four workspace fields and `source_changes: []` (`logs/hai-build-loop/INT-005/reviewerA-verify.log:1-27`).
- Working-tree authoritative hashes (`logs/hai-build-loop/INT-005/reviewerA-state-spec.sha256:1-2`):
  - `.hai/state.yaml` = `3790ee31be272d67220aea287d982d467f131b798909e2bd4a2e98a2b22cd103` (matches spec version 13's expected hash at `spec.md:376`)
  - `spec.md` = `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`; L1–L372 prefix verified `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177` as required by `spec.md:453`
  - `captured_through: 61a48c57-61b3-491a-9587-8208d488803c` occurs once; `validate-state` exit 0: `valid: 5 intents, 14 decisions, 11 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 30 evidence, 0 open questions` (`logs/hai-build-loop/INT-005/reviewerA-validate-state.log:5`)
- Pins: `shasum -a 256 -c logs/hai-spec-loop/INT-005/pins.sha256` verified all 9 entries (`logs/hai-build-loop/INT-005/reviewerA-pins-check.log`).
- Prior fixture-deps source tree `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-003-rendered-sidebar-comments/logs/hai-build-loop/M1-r1/fixture-deps`: `node_modules/react-dom` exists; 86-file tree digest recomputed `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28` (`logs/hai-build-loop/INT-005/reviewerA-I007.log:5`).
- Diff inventory (`git status --short --branch`, `git diff --stat`, `git diff --numstat`):
  - only `src/selection.ts` (+400/-33, working hash `63ee28ca64aa762070c24ee6e34e26d5cc83c45769b778fc40d18d27d6e109e5`), `test/selection.test.ts` (+854/-0, working hash `09575d9dc8f5598e20fa061e5b851a5474e70c56407993d4894591d69db1e64e`), and `client.js` (+369/-27, working hash `0156c9f2ec667d0beb5890179920d632ec2b97d09f7bea53ef6510f2e65d67d5`) are modified.
  - No other tracked or untracked product files; no dependency, manifest, API, storage, DSH, spec, `.hai` or fixture edits. `git diff --check` exit 0. Files are mode `-rw-r--r--`.

## Gates executed independently

| Gate | Command | Result | Evidence |
|---|---|---|---|
| T-009 types | `sandbox-exec ... npm run check` | exit 0 | `logs/hai-build-loop/INT-005/reviewerA-check.log:1-4` |
| T-009 build #1 | `sandbox-exec ... npm run build` | exit 0 | `logs/hai-build-loop/INT-005/reviewerA-build1.log:1-4` |
| client SHA before rebuild | `shasum -a 256 client.js` | `0156c9f2ec667d0beb5890179920d632ec2b97d09f7bea53ef6510f2e65d67d5` | `logs/hai-build-loop/INT-005/reviewerA-client-pre.sha256:1` |
| client SHA after build #1 | `shasum -a 256 client.js` | same `0156c9...d67d5` | `logs/hai-build-loop/INT-005/reviewerA-client-build1.sha256:1` |
| T-009 build #2 | `sandbox-exec ... npm run build` | exit 0, same client SHA | `logs/hai-build-loop/INT-005/reviewerA-build2.log:1-4`, `reviewerA-client-build2.sha256:1`; `diff` of build1/build2 hash files: `SHA_STABLE` |
| T-009 tests | `sandbox-exec ... npm test` | exit 0; tests 106, pass 106, fail 0, cancelled 0, skipped 0, todo 0 | `logs/hai-build-loop/INT-005/reviewerA-test.log:111-118` |
| diff hygiene | `git diff --check` | exit 0 | command output, no diagnostics |
| pins | `shasum -a 256 -c .../pins.sha256` | all 9 OK | `logs/hai-build-loop/INT-005/reviewerA-pins-check.log` |

Commands used the required toolchain (`node v24.21.0`), `CHROME_BIN=/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, offline npm flags, and the outbound-IP profile `/usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))'`. The rebuilt `client.js` SHA matches the builder's claim and is stable across two builds.

Test-file counts: 9/21/17/8/8/43 = 106. `test/selection.test.ts` prior 35 tests are untouched (diff is +854/-0, append only after line 1120); 8 new tests added. No `skip`/`only`/`todo`, no mocked selection engine; tests use real Playwright browser DOM and the built selection bundle.

## I-007 prior-behavior replay

Runner: `logs/hai-build-loop/INT-005/reviewerA-I007.sh` (reviewer-owned; failed/success cleanup via `trap ... EXIT`, preserves exit status). It used a disposable clone at `HEAD 136399c...` on branch `hai/INT-003-rendered-sidebar-comments`, copied the same sealed `client.js` (SHA `0156c9...` verified before and after), `node_modules`, `.hai/node_modules`, and staged the verified 86-file fixture-deps tree. The tracked `logs/hai-build-loop/INT-003-prior-behavior.sh` was verified unchanged against HEAD (SHA-256 `f54e9386e40b6a5e86f88091c3587132b3094aae8a8a5d692c2709d5ff47b008`; `reviewerA-I007.log:4`).

| Replay | Result | Evidence |
|---|---|---|
| I-003 codec (expected 4) | tests 4, pass 4, fail 0, cancelled 0, skipped 0, todo 0 | `reviewerA-I007.log:57-63` |
| I-004 sidebar (expected 7) | tests 7, pass 7, zero fail/cancel/skip/todo | `reviewerA-I007.log:534-540` |
| I-005 prior behavior (expected 5/4/18/6) | 5, 4, 18, 6 all pass, zero fail/cancel/skip/todo | `reviewerA-I007.log:610-616, 668-674, 955-961, 1057-1063` |
| Clone client hash after replay | `0156c9...d67d5` equals sealed worktree hash | `reviewerA-I007.log:1068-1069` |
| Cleanup | clone temp dir and run-owned replay dir removed; exit status 0 | `reviewerA-I007.log:1067, 1070`; `test ! -e` confirmed temp gone |

I-007 exit status 0. No clone remains.

## Component review

### Structure and preservation

- Change is confined to selection validation, SD-016 quote projection, SD-019 anchor geometry, and tests; no DOM mutation, no new API/storage/wire/dependency fields, no `try/catch` added.
- `cleanRange` returns `{glyph, chip, math}` and is called with assistant-only chip+math flags and Markdown-only math at `src/selection.ts:857`, `src/selection.ts:871`; code/plain/PDF/Office remain outside the new tolerances.
- Helper math structure is checked at `validMathRoot`/`validKatexRoot`/`mathmlTree` (`src/selection.ts:348-475`) and HTML/SVG allowlists/styles at `src/selection.ts:331-400`; projection and anchor are at `src/selection.ts:539-585` and `src/selection.ts:114-165`.
- Pinned KaTeX post-React fixtures (including trailing-semicolon styles), SD-016 goldens, structural-edge fixtures, endpoint semantics, scope exclusion, and geometry tests pass. 98 prior tests remain green; I-007 preserves INT-001..INT-004 behavior at 4/7/5/4/18/6.

### CODE_BLOCKER 1 — `data-ref-chip` reference chips are not rejected

Spec authority: `R-017` requires rejecting “reference chips (`data-ref-chip`)” (`spec.md:383`); `F-016` requires rejecting `data-ref-chip` shapes (`spec.md:400`); `UC-029` requires rejecting a reference chip/`data-ref-chip` and any excluded element mixed into an otherwise valid selection (`spec.md:419`).

Implementation gap: `cleanRange` only checks `CONTROL`, owner/visibility/style, MathML/SVG, and hidden MathML (`src/selection.ts:203-220`). `CONTROL` has no `[data-ref-chip]` selector (`src/selection.ts:11`). The only reference-chip placement check is `chipPlacement` rejecting a chip that sits under a `[data-ref-chip]` ancestor (`src/selection.ts:515-520`), and `validChip` only checks the chip button's own exact attributes (`src/selection.ts:489-513`). A standalone reference-chip element intersecting a selection is never inspected.

Reproduced with reviewer probe `logs/hai-build-loop/INT-005/reviewerA-probe2.mjs` (`reviewerA-probe2.log`):
- assistant `<span data-ref-chip="skill">skillName</span>` selection accepted with quote `Lead skillName tail` and assistant source (`reviewerA-probe2.log:2-8`); same for `data-ref-chip="file"` (`:9-15`).
- assistant valid file chip + reference chip span selection accepted: quote `label skillName tail` (`:16-22`); valid math + reference-chip span accepted: quote `x2 skillName tail` (`:37-43`).
- Markdown same span accepted (`:51-76`), including mixed with math (`:92-104`).
- Selection inside a nested `<strong>` under a reference chip accepted (`:113-119`), and `<em data-ref-chip>` accepted (`:120-126`), showing the ancestor/root case must also be checked.

Exact fix requested: in `cleanRange`, reject any selected/intersected element matching `[data-ref-chip]` and any selection whose `root.closest('[data-ref-chip]')` is non-null (same for the assistant and Markdown surfaces, and scope-checked by existing tests). Add negative T-009 cases for the non-button/span reference chip, nested descendant selection, and mixed-with-valid-chip/math selections.

### CODE_BLOCKER 2 — `<form>` elements are not rejected when selected

Spec authority: `R-017` requires rejecting “forms” (`spec.md:383`); `R-019` requires rejecting “forms” (`spec.md:385`); `F-017` includes `form` in the rejected element list (`spec.md:402`); `UC-029` requires rejecting any excluded element mixed into an otherwise valid selection (`spec.md:419`).

Implementation gap: `form` is not in `CONTROL`; there is no form check in the `cleanRange` walker (`src/selection.ts:203-220`). Forms are only rejected as an ancestor of a valid chip (`src/selection.ts:516-519`) or a math root (`src/selection.ts:176-180`). A `<form>` containing only text (no form field/control) intersecting the selection is not inspected.

Reproduced with the reviewer probe:
- assistant valid file chip + `<form><span>formtext</span></form>` accepted: quote `label\n\nformtext\ntail` (`reviewerA-probe2.log:23-29`); valid math + same form accepted: quote `x2 \n\nformtext tail` (`:30-36`).
- Markdown math + same form accepted (`:79-91`).
- Selection of text-only form content itself is also accepted in both surfaces (`:106-112`, `:127-139`), confirming no form rejection exists in either walker path.

Exact fix requested: reject any intersecting `form` element (and any selection with `root.closest('form')`) in the assistant/Markdown `cleanRange` path; at minimum reject it whenever the selection also intersects an allowed chip/math so the mixed cases in UC-029 fail closed. Add negative T-009 cases for `<form>` without fields, `<form>` mixed with a valid chip, and `<form>` mixed with allowed math. (If preserving plain-form-text acceptance outside chip/math tolerance is required by R-020, scope the rejection to selections taking the SD-017/SD-018 tolerance; the mixed cases above must reject either way.)

### WARN — whitespace-only chip label accepted

`F-016` requires a nonempty text-node label (case a) and “at least one nonempty visible text label” (case b) (`spec.md:399-400`). `chipLabelText` only removes U+200B and checks `.length > 0` (`src/selection.ts:480-486`), and case (a) only checks `!rest[0].nodeValue` (`src/selection.ts:503-504`), so a label of only spaces passes. Probe: assistant `<code><button ...>icon + " "</button></code>` with surrounding text yields a candidate with quote `Lead  tail` (`reviewerA-probe2.log:44-50`). This is a synthetic/malformed chip shape and the spec's fail-closed intent favors rejecting it. Suggested fix: require non-whitespace visible label after U+200B removal (`trim()` check) in both chip shapes, with a negative test. Not the basis of the FAIL verdict.

## Test integrity and T-009 coverage

- 98 prior assertions/tests unchanged; `test/selection.test.ts` diff is additive only (+854/-0), no skips/only/todo/mocks, real Playwright + native Range; selection count verified 9/21/17/8/8/43 = 106.
- New tests cover math/vtt fixtures, SD-016 goldens, renderer scaffolding/structural edges/display transitions, endpoints, math/chip allowlist negatives, chip positives/negatives, surface scope, and SD-019 geometry (`test/selection.test.ts:1123-1976`).
- Coverage gaps corresponding to the blockers: negative “reference chip” only uses the button form (`test/selection.test.ts:1640`), forms only use form controls or ancestors (`test/selection.test.ts:1393`, `:1641`, `:1648`), and there is no `<form>` text-only or reference-chip span/nested case. Add these cases with the code fix.

## Out of scope / not run

- I-006 (reviewer-owned offline integration runner) and I-008 (live env-gated acceptance) were not run; they are other reviewers' scope per the task. G-INT005-3 final live acceptance and publication therefore remain open.
- No product, test, spec, `.hai`, or fixture files were edited by this review; probe/runner/log files are reviewer evidence under ignored `logs/hai-build-loop/INT-005/`.
