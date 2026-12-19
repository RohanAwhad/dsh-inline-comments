# BUILD_REVIEWER gates — INT-005 M1 (component + prior replay, round 2)

## Verdict

**PASS** (reviewer C scope: G-INT005-1 T-009 component + G-INT005-2 prior-replay portion I-007).
Both round-1 `CODE_BLOCKER`s and the round-1 `WARN` are fixed, fail-closed, and covered by new tests; strict types, fresh build, full 107-test suite, and I-007 prior replay are independently green with zero failures/cancellations/skips/todos. No in-scope `CODE_BLOCKER`, `SPEC_CHANGE_REQUESTED`, `HAI_CHANGE_REQUESTED`, `WARN`, or `NIT` remains.

Scope reviewed: G-INT005-1 (T-009 component) and the I-007 prior-replay portion of G-INT005-2. I-006 and I-008 are other reviewers' scope and were not run. G-INT005-3 live acceptance/publication remains open.

## Workspace, authority and inputs

- `source_root`: `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`
- `worktree_root`: `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments` (all commands ran here)
- `branch`: `hai/INT-005-file-math-comments`; `base_commit`: `8efc4311f70bbc7761b0cd353c932db288181eb8`; tested `HEAD`: `136399cde721d3168780a160c98f5a37d1d453e6`
- Session: `session-766a1f34-7972-46ab-9776-5bafe428d564`
- Worktree helper `python3 "$HOME/.dsh/skills/hai-build-loop/scripts/worktree.py" verify --worktree-root "$PWD"` exited 0; four workspace fields at `logs/hai-build-loop/INT-005/reviewerC-verify.log:2-5`, `source_changes: []` at `:26`.
- Working-tree authoritative hashes (`logs/hai-build-loop/INT-005/reviewerC-state-spec.sha256:1-2`):
  - `.hai/state.yaml` = `3790ee31be272d67220aea287d982d467f131b798909e2bd4a2e98a2b22cd103` (matches v13 expected hash, `spec.md:376`)
  - `spec.md` = `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`; L1–L372 prefix re-verified `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177` (`spec.md:376,453`)
  - `captured_through: 61a48c57-61b3-491a-9587-8208d488803c` occurs once; `validate-state` exit 0: `valid: 5 intents, 14 decisions, 11 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 30 evidence, 0 open questions` (`logs/hai-build-loop/INT-005/reviewerC-validate-state.log:5`).
- Pins: `shasum -a 256 -c logs/hai-spec-loop/INT-005/pins.sha256` verified all 9 entries (`logs/hai-build-loop/INT-005/reviewerC-pins-check.log:1-9`).
- Prior fixture-deps source `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-003-rendered-sidebar-comments/logs/hai-build-loop/M1-r1/fixture-deps`: `node_modules/react-dom` present; 86-file tree digest recomputed `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28` (`logs/hai-build-loop/INT-005/reviewerC-I007.log:5`, and again inside the clone at `:11`).
- Diff inventory (`logs/hai-build-loop/INT-005/reviewerC-scope-check.log:1-23`): only `client.js`, `src/selection.ts`, `test/selection.test.ts` modified; no other tracked or untracked product files.
  - `client.js` +371/-27, working SHA-256 `53b3684bc2094dce80d1161f6e58706f41805d0b3c6a11da3d65b0132aeb6d9f`
  - `src/selection.ts` +402/-33, working SHA-256 `8d308aa2f1ffb001c58b2c762f1b3f0ba1cb93b57f123e8cf4173c7097d89a3b`
  - `test/selection.test.ts` +911/-0, working SHA-256 `2828c4d8754557809a4aa36459902aa2fec62ef438af78abd173347cc04f574c`
  - files are mode `-rw-r--r--`; `git diff --check` exit 0; no added `try`/`catch`/`as any`/`@ts-`/imports/exports (`reviewerC-scope-check.log:15-20`); no spec/`.hai`/manifest/dependency/API/storage files changed (`:21-22`); tracked replay script unchanged vs HEAD (`reviewerC-scope-check.log:22-23`, hash `f54e9386e40b6a5e86f88091c3587132b3094aae8a8a5d692c2709d5ff47b008`, `reviewerC-I007.log:4`).

## Round-2 fixes vs round 1 (current diff vs HEAD and the prior `0156c9f2` diff)

Round-1 reviewed state: `src/selection.ts` +400/-33 (hash `63ee28ca…`), `test/selection.test.ts` +854/-0 (hash `09575d9d…`), `client.js` +369/-27 SHA `0156c9f2ec667d0beb5890179920d632ec2b97d09f7bea53ef6510f2e65d67d5` (`logs/hai-build-loop/INT-005/reviewerA-gates.md`). Current state: +402/-33, +911/-0, client SHA `53b3684b…`. Net source delta is the two new fail-closed guard lines plus the two `trim()` label checks; test delta is one appended 57-line negative test; `client.js` was rebuilt.

### CODE_BLOCKER 1 (reference chips) — fixed

- `src/selection.ts:174`: `root.closest('[data-ref-chip]')` rejects any selection whose common-ancestor/root is inside a reference chip (covers nested `strong`/`em`/descendant selections).
- `src/selection.ts:210`: the selected-element walker rejects any intersecting element matching `[data-ref-chip]` (covers standalone spans, nested/`em` chips, and mixed selections on both surfaces).
- `src/selection.ts:520`: `chipPlacement` also rejects chips under a `[data-ref-chip]` ancestor (defense in depth for the SD-017 chip path).
- Re-ran the round-1 probe matrix unchanged (`logs/hai-build-loop/INT-005/reviewerA-probe2.mjs`) against the current source: all 20 round-1 probe cases (reference-chip and form variants, both surfaces, including standalone `skill`/`file`, nested `strong`, `em`, mixed with valid chip/math, and targeted selections inside nested chips) now return `null` (`logs/hai-build-loop/INT-005/reviewerC-probe-round1cases.log:1-22`).

### CODE_BLOCKER 2 (forms) — fixed

- `src/selection.ts:174`: `root.closest('form')` rejects when `allowChip || allowMath` (assistant-step and Markdown surfaces); `src/selection.ts:210`: any intersecting `<form>` element is rejected; `src/selection.ts:179` additionally rejects math roots under a form; `src/selection.ts:518` keeps chip placement out of forms.
- Flag scope: assistant path passes glyph+chip+math (`src/selection.ts:859`); Markdown passes glyph+math and no chip (`src/selection.ts:873`); code/plain pass no chip/math tolerance, preserving their prior behavior.
- Re-ran the round-1 probe: assistant/Markdown standalone form text, form text with `<span>`, form mixed with valid chip, form mixed with math, and targeted selection inside form text all return `null` (`reviewerC-probe-round1cases.log:5-6,12-13,16,19`; full matrix `:1-22`).

### WARN (whitespace-only chip label) — fixed

- `src/selection.ts:486` (`chipLabelText`) and `src/selection.ts:506` (inline-code chip label) now require non-whitespace text after U+200B removal (`replaceAll('\u200b','').trim()`), in both shipped chip shapes.
- Round-1 assistant probe now returns `null` (`reviewerC-probe-round1cases.log:8`); Markdown was already `null` (`:15`). New tests cover both chip shapes (`test/selection.test.ts:2011-2012`).

### New negative test covers the exact round-1 probe matrix

`test/selection.test.ts:1978-2033` adds one test covering both assistant and Markdown surfaces: standalone span reference chips (`:1998-1999`), nested reference chips (`:2000-2002`), reference chip mixed with valid chip/math (`:2003-2004`), standalone form text and form-with-span (`:2005-2006`), form mixed with valid chip/math (`:2007-2008`), chip/math inside form (`:2009-2010`), whitespace-only labels for both chip shapes (`:2011-2012`), and targeted selections inside nested reference chips and form text (`:2013-2028`). It asserts 18 cases and that every result is `null` (`:2031-2032`).

### Positive controls (rejection matrix is not vacuous)

Independent probe against current source: assistant/markdown plain text and math selections are accepted (`Lead plain tail`, `Lead x2 tail`), both valid chip shapes are accepted (`Lead label tail`), while assistant/markdown form and reference-chip cases reject (`logs/hai-build-loop/INT-005/reviewerC-probe-positives.log:1-12`).

## Gates executed independently

All commands used `node v24.21.0` (`reviewerC-env.log:1`), offline npm flags (`npm_config_offline=true`, `npm_config_audit=false`, `npm_config_fund=false`), `CHROME_BIN=/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, and the outbound-IP profile `/usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))'` for check/build/test.

| Gate | Command | Result | Evidence |
|---|---|---|---|
| T-009 types | sandboxed `npm run check` | exit 0 | `logs/hai-build-loop/INT-005/reviewerC-check.log:1-4` |
| T-009 build #1 | sandboxed `npm run build` | exit 0 | `logs/hai-build-loop/INT-005/reviewerC-build1.log:1-4` |
| client SHA before rebuild | `shasum -a 256 client.js` | `53b3684b…` | `reviewerC-client-pre.sha256:1` |
| client SHA after build #1 | same | `53b3684b…` | `reviewerC-client-build1.sha256:1` |
| T-009 build #2 | sandboxed `npm run build` | exit 0, same client SHA | `reviewerC-build2.log:1-4`, `reviewerC-client-build2.sha256:1`; build1/build2 hashes identical (`SHA_STABLE`) |
| T-009 tests | sandboxed `npm test` | exit 0; tests 107, pass 107, fail 0, cancelled 0, skipped 0, todo 0 | `reviewerC-test.log:111-119` |
| diff hygiene | `git diff --check` | exit 0, no diagnostics | `reviewerC-scope-check.log:15-16`; empty `reviewerC-diffcheck.log` |
| state validation | `npm --prefix .hai run validate-state -- state.yaml` | exit 0, valid state | `reviewerC-validate-state.log:5` |
| pins | `shasum -a 256 -c …/pins.sha256` | all 9 OK | `reviewerC-pins-check.log:1-9` |
| test file counts | per-file `^test(` counts | 9/21/17/8/8/44 = 107 | `reviewerC-test-counts.log:1-6` |

The rebuilt `client.js` hash matches the builder's sealed hash and is stable across two builds. File modes remain `-rw-r--r--` (`reviewerC-modes.log:1-3`).

## I-007 prior-behavior replay

Runner: `logs/hai-build-loop/INT-005/reviewerC-I007.sh` (reviewer-owned; `set -euo pipefail`, `trap cleanup EXIT`). It used a disposable `git clone --no-hardlinks` at `HEAD 136399c…`, checked out branch `hai/INT-003-rendered-sidebar-comments`, copied the current sealed `client.js`, `node_modules`, `.hai/node_modules`, and the verified fixture-deps tree, then ran the tracked `logs/hai-build-loop/INT-003-prior-behavior.sh` bytes unchanged.

| Replay | Expected | Result | Evidence |
|---|---|---|---|
| I-003 codec | 4 | tests 4, pass 4, fail/cancelled/skipped/todo 0 | `reviewerC-I007.log:58-64` |
| I-004 sidebar | 7 | tests 7, pass 7, zero fail/cancel/skip/todo | `reviewerC-I007.log:535-541` |
| I-005 prior behavior | 5/4/18/6 | 5, 4, 18, 6 all pass, zero fail/cancel/skip/todo | `reviewerC-I007.log:611-617, 669-675, 956-962, 1058-1064` |
| clone client hash before/after | equals sealed `53b3684b…` | both match | `reviewerC-I007.log:12, 1069` |
| clone branch/HEAD | `hai/INT-003-rendered-sidebar-comments` at `136399c…` | verified | `reviewerC-I007.log:9-10` |
| cleanup | no disposable clone left | inner replay dir removed `:1068`; outer temp clone removed `:1072`; both paths absent | `reviewerC-cleanup.log:1-2`; exit 0 at `reviewerC-I007.log:1073` |

### Reviewer-owned runner incidents and retries

Attempt 1 (`logs/hai-build-loop/INT-005/reviewerC-I007-run1.log`, preserved): all replay suites and client-hash checks passed, exit 0, but the reviewer-owned outer cleanup predicate required a `/tmp/` path while macOS `mktemp -d` uses `$TMPDIR=/var/folders/...`, so the outer disposable clone remained (`reviewerC-I007-run1.log:1071`). This was a harness cleanup bug, not a product finding. The verified leftover clone was removed (`reviewerC-cleanup.log:1` flags it absent), the predicate was corrected to accept `$TMPDIR/tmp.*`, and I-007 was rerun. Attempt 2 completed cleanly with exit 0 and both inner and outer cleanup verified (`reviewerC-I007.log:1068,1072-1073`; `reviewerC-cleanup.log:1-2`).

## Spec v13 conformance maintained

- `spec.md:376` identifies Version 13; `.hai/state.yaml` hash matches its expected digest.
- **R-016/R-017 + F-016/SD-017** (`spec.md:382-383,400`): assistant chip positives (both shipped shapes, recursive labels, endpoints) pass in `test/selection.test.ts:1523-1612`; malformed/negative matrix passes at `:1613-1776`; the new reference-chip/form cases pass at `:1978-2033`. Sidebar Markdown still has no chip tolerance (`allowChip=false`, `src/selection.ts:873`).
- **R-018/R-019 + F-017/SD-018** (`spec.md:384-385,402`): math positives and allowlist negatives pass in `test/selection.test.ts:1141-1522`; math/chip tolerance scope test passes at `:1778-1860`. Forms are now rejected fail-closed on both eligible surfaces.
- **R-020 + SD-016** (`spec.md:386,403-407`): simplified visible-text projection goldens and endpoint semantics pass (`test/selection.test.ts:1193-1371`); no native-parity requirement is asserted for math-containing fixtures (native equality assertions remain only where the simplified quote is expected to match; the 104-case research probe is not a gate). Selections without rendered math keep the existing native quote paths (`src/selection.ts:866,881`). SD-019 geometry passes at `test/selection.test.ts:1861-1976`.
- **T-009** (`spec.md:425`): 98 baseline tests retained unchanged, 9 new tests added (107 total), strict types pass, fresh build sealed, no skips/todos, no alternate runtime.
- **I-007** (`spec.md:429`): replay passes 4/7/5/4/18/6 on the same sealed client.
- Done gates G-INT005-1/G-INT005-2 (`spec.md:438-439`): the component and prior-replay evidence above satisfies the reviewer scope; I-006/I-008 evidence is owned by other reviewers.

## Test integrity and T-009 coverage

- 98 prior tests unchanged: `test/selection.test.ts` diff is a single append-only hunk (`reviewerC-test-integrity.log:3`: `@@ -1120,3 +1120,914 @@`), 911 additions / 0 deletions (`reviewerC-scope-check.log:14`). HEAD selection tests: 35; current: 44 (`reviewerC-test-integrity.log:1`) → 9 new tests. Other test files unchanged: 9/21/17/8/8 (`reviewerC-test-counts.log:1-6`).
- No `.skip`/`.only`/`todo` in tracked tests or in the test diff (`reviewerC-test-integrity.log:14-17`); tests use real Playwright browser DOM and the built selection bundle, no mocked selection engine.
- New coverage directly closes the round-1 gaps (reference chips, form elements without controls, whitespace-only chip labels), with both surfaces and mixed selections, plus targeted descendant selections; positive controls and the existing positive tests confirm the fixtures remain accepted where valid.

## Findings

- `CODE_BLOCKER`: none. Round-1 reference-chip and form blockers are fixed and verified by code, new tests, and the re-run probe matrix.
- `SPEC_CHANGE_REQUESTED`: none.
- `HAI_CHANGE_REQUESTED`: none.
- `WARN`: none. Round-1 whitespace-only chip-label warning is fixed.
- `NIT`: none.

## Out of scope / not run

- I-006 (reviewer-owned offline integration) and I-008 (live env-gated acceptance) were not run; they are other reviewers' scope. G-INT005-3 live acceptance/publication therefore remains open.
- No product/test/spec/`.hai`/fixture files were edited by this review; reviewer-owned probes, runner, and logs live under ignored `logs/hai-build-loop/INT-005/`. `npm run build` reproduced the sealed `client.js` byte-for-byte (SHA `53b3684b…`).
