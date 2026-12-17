# INT-004 M1 — independent reviewer D report (round 2, after live-wrapper CODE_BLOCKER fix)

- Workspace: `source_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`, `worktree_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-004-rendered-links`, `branch=hai/INT-004-rendered-links`, `base_commit=03346e0573dbbf1f4fe95217d177fa585302793c`; HEAD `9513d11e9f860aaebd59bbeddd141118861793c6`; `session_id=session-766a1f34-7972-46ab-9776-5bafe428d564`.
- Reviewer scope: complete product diff vs base (`src/selection.ts`, `test/selection.test.ts`, `client.js`), the round-2 PDF/Office wrapper predicate and its interaction with every existing PDF/Office check, test integrity (96 prior + 2 new tests), T-009 (spec.md:319), and I-007 (spec.md:323). **I-006 and I-008 are other reviewers' scope and were not run or claimed here.**
- No edits were made by this reviewer to product, tests, spec, `.hai`, or fixtures. Only ignored `logs/hai-build-loop/INT-004/reviewerD-*` evidence was written. `npm run build` rewrote `client.js` to the identical bytes. No commits/pushes, no live GUI/model/Send.

## Authority and identity

| Check | Command / result | Evidence |
|---|---|---|
| Worktree identity | `python3 "$HOME/.dsh/skills/hai-build-loop/scripts/worktree.py" verify --worktree-root "$PWD"` → rc 0; four fields match; `source_changes: []` | `logs/hai-build-loop/INT-004/reviewerD-worktree-verify.json:1-27` |
| State validation | `npm --prefix .hai run validate-state -- state.yaml` → rc 0; `valid: ... 24 evidence, 0 open questions` | `logs/hai-build-loop/INT-004/reviewerD-validate-state.log:1-5` |
| State SHA-256 | `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5` | `reviewerD-hashes-before.log:4` |
| Spec SHA-256 | `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177` | `reviewerD-hashes-before.log:5` |
| Prefix L1–278 preservation | `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061` | `reviewerD-hashes-before.log:6` |
| Pins | `shasum -a 256 -c logs/hai-spec-loop/INT-004/pins.sha256` → rc 0, all 3 OK | `reviewerD-pins.log:1-3` |
| Runtime | `node --version` → `v24.21.0` | `reviewerD-hashes-before.log:1`; `reviewerD-t009.log:2` |
| Authority read | `.hai/state.yaml:213-237` (INT-004, DEC-009–011, INS-007–009); `spec.md:288-305` (R-012–R-015, F-014/015, SD-014/015); `spec.md:311-314` (UC-020–UC-023); `spec.md:319,323,332-333` (T-009, I-007, G-INT004-1/2) | — |
| HEAD / branch | `9513d11e9f860aaebd59bbeddd141118861793c6` / `hai/INT-004-rendered-links` | `reviewerD-final-status.log:17-20` |

## Diff scope and cleanliness

- `git diff --name-only HEAD` is exactly `client.js`, `src/selection.ts`, `test/selection.test.ts` (`reviewerD-final-status.log:5-8`); `git status --short` is exactly those three modified files, no untracked in-scope files (`reviewerD-final-status.log:1-4`). The only other base→HEAD changes are the already-committed spec/state/evidence files in commit `9513d11` (“docs: approve rendered link selection spec”); no other product file changed.
- `git diff HEAD --numstat` is `96/17 client.js`, `104/12 src/selection.ts`, `535/0 test/selection.test.ts` (`reviewerD-final-status.log:11-14`). The builder's `src/selection.ts +104/-12 vs base` claim is verified.
- `git diff --check` → rc 0 (`reviewerD-build-stability.log:15-16`; `reviewerD-final-status.log:9-10`).
- Worktree diff hash: `62322b54228d740152172d203788aa92b3d3317fab5422c442d55a5cb7ae8f96` (`reviewerD-final-status.log:15-16`).

## Independent code review — PDF/Office wrapper fix

### Accepted chains match the shipped/live shapes

- New constants are only the two host slot names, `sidebar.right.tab.document` and `sidebar.right.tab.document.office.pdf` (`src/selection.ts:20-21`; diff `reviewerD-selection.diff:9-10`).
- `hostSlot` requires an HTML-namespace `div` with the exact `data-slot` value and rejects anything matching `OWNER` or `CONTROL` (`src/selection.ts:274-277`; diff `reviewerD-selection.diff:140-143`).
- `frameInBody` (`src/selection.ts:280-289`; diff `reviewerD-selection.diff:145-155`) accepts exactly:
  - **PDF:** `body > frame` (simplified fixture) or `body > div[data-slot="sidebar.right.tab.document"] > frame` (live chain), because the branch is `parent === body || hostSlot(parent, DOCUMENT_SLOT) && parent.parentElement === body` (`src/selection.ts:283`).
  - **Office:** a frame whose direct parent is either an optional `div[data-slot="sidebar.right.tab.document.office.pdf"]` (inner slot) or the container itself; the resulting container must exist, not be `body`, be an HTML `div`, have no `data-slot`, and not match `OWNER`/`CONTROL`; the container parent must be `body` or the exact outer `div[data-slot="sidebar.right.tab.document"]` directly under `body` (`src/selection.ts:284-288`). This covers all four optional outer/inner combinations plus the simplified `body > div > frame` fixture.
- These shapes agree with the live failure evidence (PDF `frameParent` is `div[data-slot="sidebar.right.tab.document"]`; Office `frameParent` is `div[data-slot="sidebar.right.tab.document.office.pdf"]` whose grandparent is the OfficeBody `div.QRQHxG_body`) at `logs/hai-build-loop/INT-004/reviewerC-live3.log:159` and `:166`, and with the pinned renderer: Office body is the div at `logs/hai-spec-loop/INT-004/pins/rc5-documentpreview.js:5796-5798` and renders the inner slot; Office is registered for the outer document slot and inner slot at `:6074-6097`; PDF is registered for the document slot at `:5388-5393`.
- The old direct-parent condition is the only line replaced (`reviewerD-selection.diff:160-166`, current `src/selection.ts:294-299`). No uniqueness, ownership, visibility, status, sentinel, text-layer, or range check was removed or loosened:
  - `frame.closest(CONTROL)` remains at `src/selection.ts:294`;
  - `body.parentElement !== owner` and the single direct `[data-textpreview-body]` check remain at `:295`;
  - unique `[data-pdf-preview]` / zoom-frame / scrollport count remains at `:297`;
  - `onlyRangeChildren`, `visible(root)`, and the status-element ownership check remain at `:298-299`;
  - page/text-layer/sentinel/range validation remains in `pdfPage` at `src/selection.ts:218-256`.
- The wrapper predicate is fail-closed against everything else: extra wrappers, wrong slot names, nested slots, non-div slots, OWNER/CONTROL-marked wrappers, missing OfficeBody container, and container-is-slot/body all fail the checks above. The negative test asserts all 20 named cases return no candidate (`test/selection.test.ts:1028-1121`, assertion `:1121`).

### Interaction with glyph behavior

- The glyph predicate and SD-015 anchor code (`src/selection.ts:46-50`, `:126-144`, `:187-214`, `:487-516`) were reviewed in full: `allowGlyph` remains scoped to assistant-step rows and sidebar `markdown` only (`:497`, `:507`), PDF/Office still return before the glyph paths (`:479-491`, `:506`), and non-glyph selections still use `visibleAnchor`. The wrapper fix only adds slot constants/helpers and replaces the one PDF/Office structural condition; it does not alter glyph acceptance or the glyph-intersection anchor path.
- The 9 previous glyph/link tests at `test/selection.test.ts:595,644,664,696,760,800,821,892,938` remain present at the same line numbers and pass, together with all other prior tests.

## Test integrity

- Current per-file `test()` counts: 9/21/17/8/8/35 = **98** (`reviewerD-test-integrity.log:2-7`), i.e. the prior 96 (9/21/17/8/8/24) plus 2 new wrapper tests. No `.skip`, `.only`, or todo markers (`reviewerD-test-integrity.log:14-15`).
- `test/selection.test.ts` is insertion-only vs HEAD: 535 additions, 0 deletions (`reviewerD-test-integrity.log:8-10,18-19`). The prior build file was 978 lines (base 587 + prior 391 additions); the current file is 1122 lines, so the two new tests occupy lines 980–1122 and all 96 prior tests are the unchanged 978-line prefix. All prior glyph test line citations still match exactly (`reviewerD-test-integrity.log:11-13`).
- New positive test (`test/selection.test.ts:980-1026`) uses the real `fixturePage` + `probe` browser path, asserts simplified PDF/Office shapes and all optional live wrapper combinations, and expects exact quotes/filename locations. New negative test (`test/selection.test.ts:1028-1122`) drives the same real resolver over extra, wrong-slot, nested, imitation-owner/body/slot, CONTROL, non-div, missing-container, and missing-inner/outer cases; all are asserted null. No mocked selection engine was introduced.

## T-009 (G-INT004-1)

Environment: bundled Node `v24.21.0`; `CHROME_BIN=/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`; `npm_config_offline=true npm_config_audit=false npm_config_fund=false`; command ran under `sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))'` (`reviewerD-t009.log:1-5`). Exact command: `npm run check && npm run build && npm test`.

- `npm run check` (tsc --noEmit): rc 0 (`reviewerD-t009.log:8-13`).
- `npm run build`: rc 0 (`reviewerD-t009.log:14-19`).
- `npm test`: `tests 98`, `pass 98`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`; `npm_test_rc=0` (`reviewerD-t009.log:125-133`). Both new wrapper tests passed (`reviewerD-t009.log:123-124`).
- `client.js` SHA-256 before build, after build, and after tests is `1dfc894813584b9b55f2fe40759a8085768ad5cddc69b9b939947b43a4912400` (`reviewerD-t009.log:6-7,20-21,134-135`). Two further builds produced the same digest (`reviewerD-build-stability.log:1-14`). This matches the builder's claimed sealed digest.

## I-007 independent prior replay (spec.md:323)

Method: tracked `logs/hai-build-loop/INT-003-prior-behavior.sh` bytes were left unchanged (`f54e9386e40b6a5e86f88091c3587132b3094aae8a8a5d692c2709d5ff47b008`); a disposable local clone at INT-004 HEAD `9513d11e...` was checked out on local branch `hai/INT-003-rendered-sidebar-comments`; the sealed `client.js` was copied into the clone; worktree `node_modules` and `.hai/node_modules` were copied; the ignored fixture dependency was copied unmodified from the sibling INT-003 worktree `logs/hai-build-loop/M1-r1/fixture-deps` (source and clone tree SHA-256 both `66eeba52e95cbeee4fbb0311e087e3441102b6b2dd537fe08713daf0cc4eb423`, matching reviewer A's provenance; it did not exist in the INT-004 worktree). `HAI_LEGACY_CLIENT` and `DSH_PINNED` were unset; no prior test/oracle/script/fixture bytes were edited.

- Failure-path trap check (intentional omission of fixture-deps): tracked script exited 1 at the expected staging copy (`cp: ... fixture-deps/node_modules: No such file or directory`), its inner replay was removed, and the outer clone was removed; no clone left behind (`reviewerD-i007-failprobe.log:30-37`).
- Success run: clone HEAD `9513d11e...` on the asserted branch (`reviewerD-i007.log:10-11`); clone client SHA before/after `1dfc8948...` (`:13,1072`), clone script SHA before/after `f54e9386...` (`:14,1073`), worktree client after `1dfc8948...` (`:1074`).
- Suites:
  - I-003 4 tests: `# tests 4`, pass 4, fail/cancelled/skipped/todo 0 (`reviewerD-i007.log:60-66`).
  - I-004 7 tests: `# tests 7`, pass 7, zero others (`:537-543`).
  - I-005 5 tests: `# tests 5`, pass 5, zero others (`:613-619`).
  - I-005 4 tests: `# tests 4`, pass 4, zero others (`:671-677`).
  - I-005 18 tests: `# tests 18`, pass 18, zero others (`:958-964`).
  - I-005 6 tests: `# tests 6`, pass 6, zero others (`:1060-1066`).
- Script completion: `I-007 complete; all prior suites ran on SHA-256 1dfc8948...` (`:1069`); tracked script exit 0 (`:1071`); inner replay removed (`:1070`); outer clone removed with `exit=0` (`:1075`). Post-run check finds zero `reviewerD-i007-clone.*` directories, zero replay leftovers, fixture source hash unchanged, client unchanged, and no lingering runners/browsers (`reviewerD-i007-postcheck.log:1-11`).

Harness staging note: an initial dry invocation of the fail probe exited at the tracked script's cwd precondition because my runner had not changed into the clone; no prior-input or suite step ran. The runner was corrected to `cd` into the clone, and the retained fail-probe and success logs above are from the corrected runner.

## Findings

- No `CODE_BLOCKER`, `SPEC_CHANGE_REQUESTED`, or `HAI_CHANGE_REQUESTED` findings in reviewer D's scope. All T-009 and I-007 gates are green on the sealed client.
- **NIT** — spec.md:323 and its I-007 command block still omit the ignored fixture-deps staging required by the tracked script (`logs/hai-build-loop/INT-003-prior-behavior.sh:44-45`); a clean clone fails there unless the dependency is seeded (demonstrated by `reviewerD-i007-failprobe.log:31-33`). Exact fix: add the unmodified `logs/hai-build-loop/M1-r1/fixture-deps` copy to the spec command block or seed it in worktree preparation, recording its tree hash. Non-blocking for this review; the unchanged dependency was staged with recorded provenance.

## Verified hashes

- `client.js`: `1dfc894813584b9b55f2fe40759a8085768ad5cddc69b9b939947b43a4912400` (before/after build, test, and I-007; stable across three builds)
- `src/selection.ts`: `c7a9ec7c0b63d4041c5faa928b05b4ced3c40245153289b815174af958e0807f`
- `test/selection.test.ts`: `5c0d90be3e07a086a3c1b0b083bc9dbf817c529cebbd56509477729584ef405f`
- `.hai/state.yaml`: `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5`
- `spec.md`: `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177` (prefix `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061`)
- Tracked replay script: `f54e9386e40b6a5e86f88091c3587132b3094aae8a8a5d692c2709d5ff47b008`
- Fixture-deps tree: `66eeba52e95cbeee4fbb0311e087e3441102b6b2dd537fe08713daf0cc4eb423` (source = clone)
- HEAD: `9513d11e9f860aaebd59bbeddd141118861793c6` on `hai/INT-004-rendered-links`

## Verdict (reviewer D scope)

**PASS** — no blocking findings. The round-2 wrapper predicate accepts exactly the shipped/live PDF and Office chains and simplified fixtures, rejects the required negative shapes, leaves uniqueness/ownership/visibility/status/sentinel/text-layer/range checks intact, and does not alter glyph behavior. T-009 (98/98, zero skips, stable sealed build) and I-007 (4/7/5/4/18/6, zero failures/cancellations/skips/todos, clean clone cleanup) are green. I-006/I-008 remain other reviewers' gates and must be rerun/confirmed on this sealed `1dfc8948...` build before overall M1 completion.
