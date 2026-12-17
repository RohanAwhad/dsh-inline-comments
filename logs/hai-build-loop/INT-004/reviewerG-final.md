# INT-004 M1 — final independent BUILD_REVIEWER report

- Workspace: `source_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`, `worktree_root=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-004-rendered-links`, `branch=hai/INT-004-rendered-links`, `base_commit=03346e0573dbbf1f4fe95217d177fa585302793c`; HEAD `9513d11e9f860aaebd59bbeddd141118861793c6`; `session_id=session-766a1f34-7972-46ab-9776-5bafe428d564`.
- Scope: final M1 verdict for INT-004, gates G-INT004-0..3, R-012–R-015 / F-014–F-015 / SD-014–SD-015 / UC-020–UC-024, T-009, I-006, I-007, I-008. Independent code/test/spec review plus a fresh T-009 run on the final sealed tree; I-006/I-007/I-008 were verified from their raw logs and evidence files (not re-executed, per instruction).
- No product, test, spec, `.hai`, or fixture edits by this reviewer. Only ignored `logs/hai-build-loop/INT-004/reviewerG-*` evidence was written. `npm run build` rewrote `client.js` to identical bytes. No commit/push, no live GUI/model/Send.
- Environment: bundled Node `v24.21.0`; `CHROME_BIN=/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`; `npm_config_offline=true npm_config_audit=false npm_config_fund=false`; T-009 under `/usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))'`.

## Verified seal and hashes (state of the final tree)

| Item | Value | How verified |
|---|---|---|
| HEAD / branch | `9513d11e9f860aaebd59bbeddd141118861793c6` / `hai/INT-004-rendered-links` | `git rev-parse`, `git branch --show-current` |
| Worktree helper | exit 0; four fields match; `source_changes: []` | `worktree.py verify --worktree-root "$PWD"` (output saved in this review's run) |
| `.hai/state.yaml` | `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5`; `captured_through ceacd1b9-4ac3-4653-a87d-4ff1e1ed33f8` | `shasum -a 256`; state snapshot read (`.hai/state.yaml:9-10`) |
| State validation | exit 0; `valid: 4 intents, 11 decisions, 9 instructions, 3 research, 0 assumptions, 5 observations, 0 unapproved actions, 24 evidence, 0 open questions` | `npm --prefix .hai run validate-state -- state.yaml` |
| `spec.md` | `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177` | `shasum -a 256` |
| Spec prefix L1–278 | `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061` = `git show 03346e0:spec.md`; section L280–372 `a5dd80ef1514b5b8e9907292638cc5b9c3d26350ebd5d53951420d04e53aeab5` | `head -n 278`, `sed -n '280,372p'`, `git show` |
| Spec approval | `logs/hai-spec-loop/INT-004/SPEC_APPROVED.md`: independent **SPEC_PASS** (round 2), v6, spec SHA `deb70a1e…`, state SHA `c367524d…` | Artifact read; matches current hashes |
| Pins | rc2-documentpreview, rc5-documentpreview, rc5-web-shell all `OK` | `shasum -a 256 -c logs/hai-spec-loop/INT-004/pins.sha256` |
| Product diff | exactly `client.js` (+96/−17), `src/selection.ts` (+104/−12), `test/selection.test.ts` (+535/−0) vs HEAD; no staged/untracked changes | `git diff --name-only HEAD`, `--numstat`, `git status` |
| `client.js` | `1dfc894813584b9b55f2fe40759a8085768ad5cddc69b9b939947b43a4912400` (before = after build = after tests) | `reviewerG-t009.log:2,125`; `git diff --check` rc 0 |
| `src/selection.ts` | `c7a9ec7c0b63d4041c5faa928b05b4ced3c40245153289b815174af958e0807f` (no drift vs reviewerD) | `reviewerG-t009.log:3,126` |
| `test/selection.test.ts` | `5c0d90be3e07a086a3c1b0b083bc9dbf817c529cebbd56509477729584ef405f` (no drift vs reviewerD) | `reviewerG-t009.log:4,127` |
| Tracked replay script | `f54e9386e40b6a5e86f88091c3587132b3094aae8a8a5d692c2709d5ff47b008` | `shasum -a 256 logs/hai-build-loop/INT-003-prior-behavior.sh` |
| Fixture-deps source | tree SHA-256 `66eeba52e95cbeee4fbb0311e087e3441102b6b2dd537fe08713daf0cc4eb423` (present in sibling INT-003 worktree, absent in this worktree) | independent hash, matches reviewerA/D |
| I-006 runner | `51bf4f2bbd47cb34057b020d04270284e8c8ee81f99bb96029d0da44674afe76` | `shasum -a 256 logs/hai-build-loop/INT-004-links.test.mjs` |
| I-008 runner | `7f92edb57ea1f39431cda749721336a16a1c68ad54a66abc2cc66228929473c5` | `shasum -a 256 logs/hai-build-loop/INT-004-live.mjs` |
| reviewerF evidence hashes | all 9 claimed hashes match the files on disk | independent `shasum -a 256` of `reviewerF-*` |

## Independent T-009 run (G-INT004-1)

Exact command (bundled Node, offline npm flags, Chrome binary, outbound-IP sandbox):

```sh
export PATH='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin':"$PATH"
export npm_config_offline=true npm_config_audit=false npm_config_fund=false
export CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
/usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))' \
  bash -c 'npm run check && npm run build && npm test'
```

- `tsc --noEmit` clean, `node build.mjs` clean, `npm test` exit 0 (`T009_RC=0`).
- `tests 98`, `pass 98`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0` (`reviewerG-t009.log:116-124`).
- Per-file tests: 9/21/17/8/8/35 = 98 (baseline 9/21/17/8/8/24 = 87 plus 11 new selection tests).
- Test diff is insertion-only vs HEAD (535 additions, 0 deletions): the base 24 selection tests are preserved byte-for-byte; the only base-position insertion is `inDOMArg` + pinned `iconGA`/`iconX3` constants (`test/selection.test.ts:91-96`), and 0 deletion lines exist. No `.skip`, `.only`, `todo`, or alternate-runtime markers in `test/`.
- `client.js` SHA-256 was `1dfc8948…` before build and after tests; `src/selection.ts`/`test/selection.test.ts` hashes unchanged; `git status` remained exactly the three modified files; `git diff --check` rc 0. No drift or worktree mutation from this review.

## Gate table (final sealed client `1dfc8948…`)

| Gate | Requirement | Final evidence (same sealed client) | Result |
|---|---|---|---|
| G-INT004-0 · Spec | Worktree identity; validated state matching SHA/capture; command-block state/prefix/pin assertions; preserved INT-002 v2 / INT-003 v4 prefix; fresh independent spec PASS before build | Worktree verify + `state_changes []`; state validate exit 0; hashes and prefix above; pins 3/3; `SPEC_APPROVED.md` SPEC_PASS round 2 on spec `deb70a1e…` (`.hai/state.yaml:213-237`, spec v6) | **PASS** |
| G-INT004-1 · M1 unit/component | Builder + independent reviewer each run T-009; strict types, fresh build, all tests green with no skips/todos; local patch only | Builder `t009.out`: 98/98; reviewerD `reviewerD-gates.md:57-64`, raw `reviewerD-t009.log:125-135`: 98/98, client `1dfc…`; this review: 98/98, client `1dfc…`, no drift. Diff is local to `src/selection.ts` validation/anchor + `test/selection.test.ts` + built `client.js`; no DSH/renderer/dependency/API/storage edits | **PASS** |
| G-INT004-2 · M1 I-006 + I-007 | Independent reviewer runs both on the same sealed build, zero failures/cancellations/skips/todos, zero live GUI/model/Send; hashes/diffs/cleanup recorded; repeat after affected fixes | I-006 reviewerE round 2 (`integration-i006.md:3-5,38,61`; raw `reviewerE-run1.log:2,139-147`): 16/16, client `1dfc…`, 23 clean page audits, `sends:0`, cleanup verified, runner hash `51bf4f2b…`. I-007 reviewerD round 2 (`reviewerD-gates.md:66-79`; raw `reviewerD-i007.log:60-66,537-543,613-619,671-677,958-964,1060-1066,1069-1075`): 4/7/5/4/18/6, client `1dfc…` before/after, fixture-deps tree `66eeba52…` source=clone, tracked script bytes unchanged, failure-path trap probe preserved, clone removed. Both on the same HEAD/state/spec/client as G-1; round-1 results (`fbd57d61…`) are historical and not used | **PASS** |
| G-INT004-3 · M1 live acceptance/delivery | I-008 green in real running DSH app under INS-007, cleanup/evidence recorded; final independent verdict PASS (not warning-only); then INS-008 draft PR and INS-009 babysit | reviewerF round 2 (`integration-i008.md:3,46-48,55-68,105`; raw `reviewerF-live2.log:160-169,185-197`): **36/36 PASS**, 0 FAIL on client `1dfc…`; served combo `57f959ea…` contains sealed client, old `21f54698…` absent; assistant + Markdown link positives, PDF/Office live regressions now PASS, negatives, invalidation, zero pre-Save writes, zero Send; session archived, fixture removed, browser closed. Round-1 live FAIL (`reviewerC-live3.log:158-167`) preserved as history. This review's final verdict: **PASS** | **PASS** (acceptance); INS-008/009 remain post-gate lead actions |

Round-1-only evidence was not used for any final gate: final G-1 uses reviewerD + this run; final G-2 uses reviewerE round 2 and reviewerD round 2; final G-3 uses reviewerF round 2. All final runs report the same sealed `client.js` `1dfc8948…`.

## Scope, authority and integrity

- **Trace/authority**: R-012–R-015 trace to INT-004, DEC-009–011 and INS-007–009 as recorded in spec L288–291, L315, L325, L334 and `.hai/state.yaml:213-237`; UC-024 is INS-007 gated. State/spec bytes unchanged from the approved snapshot.
- **No surface expansion**: `toleratedGlyph` is admitted only for assistant-step rows and sidebar `renderer === 'markdown'` (`src/selection.ts:497,507`); web-search/tool-call views, PDF/Office, plain/code, rendered HTML and plugin UI reject. I-006 test 11 covers plugin UI, tool-call, reasoning, user-message and unowned negatives (16/16 green).
- **Fail-closed glyph predicate**: exact SVG/HTML namespaces, seven shapes + shape-only `g`, whole-subtree attribute/element allowlists, leading direct `<a href>` child with only empty text/comment siblings, required root `aria-hidden="true"`; only the tolerated root bypasses svg `CONTROL` and its own aria-hidden check; concealed/hidden/`user-select:none` and all other controls/wrappers still reject (`src/selection.ts:46-50,126-144,187-214`). `textAnchor` computes the SD-015 text-slice bounding rect, skips tolerated glyph text, clips to `clipBounds`, requires a positive-area visible text rect (`src/selection.ts:94-122`); non-glyph selections keep `visibleAnchor` (extracted `clipBounds` is verbatim). No new dependencies, `try/catch`, exports, storage, wire, API, manifest, or DSH/renderer edits (diff verified; added exports=0, try/catch=0).
- **PDF/Office wrapper fix**: only two host slot constants + `hostSlot`/`frameInBody`; accepts exactly `body > frame` / `body > div[data-slot="sidebar.right.tab.document"] > frame` (PDF) and the outer-document-slot/OfficeBody/inner-`office.pdf`-slot chain or simplified one-wrapper Office form, requiring HTML `div`s with exact names, not OWNER/CONTROL, no data-slot on the OfficeBody container. All existing uniqueness/ownership/visibility/status/text-layer/range checks remain (`src/selection.ts:274-299`); 20 negative wrapper cases pass (`test/selection.test.ts:1028-1122`). This is fail-closed, within R-015, and required by the live prior-intent regression.
- **Tests**: insertion-only vs HEAD (0 deletions), prior 24 selection tests preserved, total 98, no skipped/only/todo or weakened assertions; new tests use the real `fixturePage`/`probe` browser path and real pointer drags (I-006) rather than a mocked selection engine.
- **No unrelated changes**: diff names are exactly `client.js`, `src/selection.ts`, `test/selection.test.ts`; worktree helper `source_changes: []`; no spec/`.hai`/fixture edits.

## Findings and residual dispositions

No `CODE_BLOCKER`, `SPEC_CHANGE_REQUESTED`, or `HAI_CHANGE_REQUESTED` findings.

- **NIT (I-007 command-block staging)** — `spec.md:323` and the command block omit the ignored `logs/hai-build-loop/M1-r1/fixture-deps` tree that the tracked script requires (`INT-003-prior-behavior.sh:44-46`). ReviewerA and reviewerD preserved the exact failure (`reviewerA-i007-attempt1.log`, `reviewerD-i007-failprobe.log`), then staged the unmodified dependency from the sibling INT-003 worktree with source=clone tree hash `66eeba52…`; tracked script bytes stayed `f54e9386…` and I-007 is green. Reproducibility/documentation only; no gate violation. Owner: spec/orchestrator.
- **NIT (archived disposable session)** — the host exposes archive/unarchive but no hard-delete RPC; reviewerF archived `session-d9b2c480-…` (archive set includes it, 1451 pre-existing sessions preserved, 0 missing), hid it from workspace grouping, removed the fixture, and closed the browser. The archived record remains in the full `session/list` index (`reviewerF-live2.log:185-192`). Host limitation, disclosed; cleanup performed to available capability. Owner: lead (optional host store cleanup).
- **NIT (live file-chip negative N/A)** — no file-reference chip/button existed in live content (`count:0`); image, link+image and code-toolbar negatives passed live, and the chip/button negative is covered by I-006 (16/16) and T-009. Disclosed; no gate violation.
- **NIT (headless live UX)** — I-008 used headless Chrome against the real host; human-visible placement/theme/scroll/accessibility and OS pointer feel were not inspected. Automated Add-near-text, editor/Save/reopen assertions passed. Disclosed residual human UX checks; outside UC-024 acceptance.
- **NIT (float/split offline only)** — live I-008 exercised the active docked Markdown preview; floating/split variants are covered by offline I-006 (test 5: active dock and visible float). Disclosed; no gate violation.
- **NIT (delivery retention)** — INT-004 pins and the I-006/I-008 runners/evidence live under ignored `logs/`; spec `:296` requires recording hashes in tracked review evidence or force-adding before delivery. Hashes are recorded here and in the integration evidence (pins `pins.sha256` 3/3; runners `51bf4f2b…`, `7f92edb5…`; tracked replay script `f54e9386…`); the lead should carry them into the PR/devlog or force-add. No current gate violation.
- **NIT (stale header wording)** — `spec.md:282` still says "Writer draft for independent review" although `SPEC_APPROVED.md` records round-2 SPEC_PASS on this exact spec hash. Wording only; approval is established by the spec-loop artifact. Owner: spec writer/orchestrator.
- Accepted spec/reviewer NITs already carried (R-013 `<g>` attribute list; SD-015 bounding-rect wording) are resolved in code/tests fail-closed and do not affect this verdict.

None of the above violates a done-gate; all are non-blocking and disclosed. The final evidence is on the same sealed client and no warning-only verdict is needed.

## Cleanup of this review

- Only ignored `logs/hai-build-loop/INT-004/reviewerG-t009.log` and this report were created. No disposable clones/services/processes were started by this review; existing reviewer evidence was left untouched.
- Final `git status --short`: `M client.js`, `M src/selection.ts`, `M test/selection.test.ts`; no untracked files; `git diff --check` clean. `client.js` remains `1dfc8948…`.

## Final verdict

**PASS** — INT-004 M1 (G-INT004-0..3) is complete and green on the final sealed tree `9513d11e…` with client `1dfc894813584b9b55f2fe40759a8085768ad5cddc69b9b939947b43a4912400`. The live acceptance gate is green under INS-007; INS-008 (draft PR) and INS-009 (babysit) are the remaining post-gate delivery actions for the lead.
