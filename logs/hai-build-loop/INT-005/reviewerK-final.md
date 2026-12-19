# BUILD_REVIEWER final gates — INT-005 M1 (G-INT005-0..3)

## Verdict

**PASS** — no `CODE_BLOCKER`, `SPEC_CHANGE_REQUESTED`, `HAI_CHANGE_REQUESTED`, `WARN`, or `NIT`. G-INT005-0 through G-INT005-3 are green on the final sealed tree. The reviewer independently re-ran T-009 (107/107), I-006 (12/12), and I-007 (4/7/5/4/18/6) on the sealed `client.js`; I-008 live evidence and raw logs verify 71/71 PASS on the same sealed client and were checked line-by-line for totals, retries, authorization, and cleanup. Residuals listed below are disclosed, non-blocking, and permitted by the spec/INS-010.

## Workspace, authority and final seal

- `source_root`: `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`
- `worktree_root`: `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments` (all commands ran here)
- `branch`: `hai/INT-005-file-math-comments`; `base_commit`: `8efc4311f70bbc7761b0cd353c932db288181eb8`; tested `HEAD`: `5c8ea7491e565979a2310e9341807c3c12e06c9c`; session `session-766a1f34-7972-46ab-9776-5bafe428d564`.
- Worktree helper `verify --worktree-root "$PWD"` exited 0; four fields match; `source_changes: []`; `git status --short --branch` clean after gates; `git diff --check` exit 0.
- Authority hashes: `.hai/state.yaml` = `3790ee31be272d67220aea287d982d467f131b798909e2bd4a2e98a2b22cd103` (matches spec L376); `spec.md` = `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`; L1–L372 prefix = `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`; `captured_through: 61a48c57-61b3-491a-9587-8208d488803c` occurs once; `validate-state` exit 0 (`valid: 5 intents, 14 decisions, 11 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 30 evidence, 0 open questions`).
- Pins: `logs/hai-spec-loop/INT-005/pins.sha256` (`d0bfe949cb35bc539300a605ab47e20c1686aeaa74d771d53910ba6ef0a65e9a`) verifies all 9 entries; pin files unchanged since the reviewed spec commit `136399c`.
- Sealed worktree: `client.js` = `53b3684bc2094dce80d1161f6e58706f41805d0b3c6a11da3d65b0132aeb6d9f`; `src/selection.ts` = `8d308aa2f1ffb001c58b2c762f1b3f0ba1cb93b57f123e8cf4173c7097d89a3b`; `test/selection.test.ts` = `2828c4d8754557809a4aa36459902aa2fec62ef438af78abd173347cc04f574c`. These match reviewerC's recorded hashes, so no product/test change occurred after the reviewer runs; commit `5c8ea74` commits exactly those bytes (reviewers tested the same bytes uncommitted at `136399c`).
- Tracked change inventory vs `main` (27 files): `spec.md`, `.hai/state.yaml`, `devlogs.md`, `client.js`, `src/selection.ts`, `test/selection.test.ts`, and `logs/hai-spec-loop/INT-005/**` only. No `logs/hai-build-loop/**` added/tracked (0 INT-005 files tracked); no DSH/renderer, dependency, manifest, public API, storage, wire, panel, or unrelated edits. `git diff --numstat` for product: `client.js +371/-27`, `src/selection.ts +402/-33`, `test/selection.test.ts +911/-0`.

## Done gates

| Gate | Independent verification | Result |
|---|---|---|
| G-INT005-0 · Spec | `logs/hai-spec-loop/INT-005/SPEC_APPROVED.md` records independent `SPEC_PASS` (round 7); v13 spec L374–L484; state/spec/prefix/capture hashes match; pins 9/9 OK and unchanged; spec command-block asserted state hash, prefix, pin and fixture-deps digests; INT-002/003/004 prefix bytes preserved. | PASS |
| G-INT005-1 · T-009 | Re-ran with bundled Node `v24.21.0`, `CHROME_BIN`, `npm_config_offline=true npm_config_audit=false npm_config_fund=false`, under `sandbox-exec` outbound-IP deny: `npm run check` exit 0, `npm run build` exit 0 twice, `npm test` exit 0 — tests 107, pass 107, fail 0, cancelled 0, skipped 0, todo 0 ([reviewerK-test.log:112-118](reviewerK-test.log#L112-L118)). Rebuilt `client.js` SHA stable across two builds and equals the sealed digest; pre/post hashes identical ([reviewerK-pre.sha256](reviewerK-pre.sha256), [reviewerK-post.sha256](reviewerK-post.sha256), [reviewerK-client-build1.sha256](reviewerK-client-build1.sha256), [reviewerK-client-build2.sha256](reviewerK-client-build2.sha256)). | PASS |
| G-INT005-2 · I-006 | Re-ran the reviewer-owned offline runner (`logs/hai-build-loop/INT-005-file-math.test.mjs`, SHA `8277fd347929947ca774c8f705e45cf0d972a2cba0852061f084e4488ca612ac`) under outbound-IP sandbox on the sealed client: exit 0, tests 12, pass 12, fail/cancelled/skipped/todo 0, pins 9/9 OK, client sealed digest verified, 22 page audits clean, browser/profile/deps cleanup confirmed ([reviewerK-i006.log:1-2,113-121](reviewerK-i006.log#L1-L121)). ReviewerB's round-2 evidence matches ([integration-i006.md:3-5](integration-i006.md#L3-L5)). | PASS |
| G-INT005-2 · I-007 | Re-ran the tracked prior-behavior replay in a disposable clone at final HEAD on branch `hai/INT-003-rendered-sidebar-comments` with the sealed client (`53b3684b…`), `node_modules`/`.hai/node_modules`, and fixture-deps tree digest `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28`; tracked script SHA `f54e9386e40b6a5e86f88091c3587132b3094aae8a8a5d692c2709d5ff47b008` unchanged. Suites: 4/4, 7/7, 5/5, 4/4, 18/18, 6/6; zero failures/cancellations/skips/todos; clone client hash verified before/after; clone removed, exit 0 ([reviewerK-i007.log:1-15,58-1064,1068-1074](reviewerK-i007.log#L58-L1074)). ReviewerC's round-2 evidence matches ([reviewerC-gates.md:78-93](reviewerC-gates.md#L78-L93)). | PASS |
| G-INT005-3 · I-008 live | Raw final log has 71 `RESULT PASS`, 0 `RESULT FAIL`, `SUMMARY results=71 pass=71 fail=0`, exit 0 ([reviewerL-live.log:350-352](reviewerL-live.log#L350-L352)); results JSON has 71 results, 71 ok, `exitCode: 0`. Same sealed client served (`bb1aa698…` combo contains `53b3684b…`, old bytes absent). Failed attempts preserved: run1 40/46, run2 55/56, run3 70/71 ([reviewerL-live-run1.log:231-233](reviewerL-live-run1.log#L231-L233), [reviewerL-live-run2.log:286-288](reviewerL-live-run2.log#L286-L288), [reviewerL-live-run3.log:350-352](reviewerL-live-run3.log#L350-L352)); final run reuses the authorized chip session with 0 prompts. Cleanup/session preservation/postcheck verified ([reviewerL-live.log:334-349](reviewerL-live.log#L334-L349), [reviewerL-postcheck.log:15-86](reviewerL-postcheck.log#L15-L86)). | PASS |
| Final verdict | G-0..G-3 green on the final sealed build; no blocking finding. | **PASS** |

Round-1-only evidence is not used as the final gate: the final I-006 is reviewerB round 2 (12/12 on `53b3684b…`), final I-007 is reviewerC round 2, and final I-008 is reviewerL run 4 (71/71 on `53b3684b…`). The earlier `0156c9f2…` round-1 attempts and failed live attempts remain preserved as history only.

## Round-1 CODE_BLOCKER fixes in the final tree

- **Reference chips fixed fail-closed:** `src/selection.ts:174` rejects `root.closest('[data-ref-chip]')`; `:210` rejects any intersecting `[data-ref-chip]`; `:518-520` keeps chip placement out of forms and `a`/form/`data-ref-chip`/`CONTROL` ancestors.
- **Forms fixed fail-closed:** `src/selection.ts:174` rejects `root.closest('form')` when chip/math tolerance is active (both assistant and Markdown paths); `:179` rejects math under a form; `:210` rejects any intersecting `form`; `:518` rejects chip placement in a form.
- **Whitespace-only chip labels fixed:** `src/selection.ts:486` and `:506` require non-whitespace text after U+200B removal in both chip shapes.
- **Coverage added:** `test/selection.test.ts:1978-2033` adds the 18-case negative test for ref-chip spans/nesting/mixed, form-only/mixed/inside, whitespace labels, and targeted descendant selections, asserting every result is null; it is part of the 107-test suite.
- Round-1 FAIL ([reviewerA-gates.md:5-8](reviewerA-gates.md#L5-L8)) is superseded by reviewerC round-2 PASS ([reviewerC-gates.md:5-6](reviewerC-gates.md#L5-L6)) and my independent re-runs.

## Authority, scope and test integrity

- Requirements trace is intact: R-016/R-017 → INT-005/DEC-012/DEC-013/F-016/SD-017; R-018/R-019 → INT-005/DEC-012–014/F-017/SD-018; R-020 → DEC-012–014/F-018/SD-016/SD-019; UC-025–UC-031, T-009, I-006, I-007, I-008, G-INT005-0..3. `.hai/state.yaml` contains INT-005 with DEC-012–014 and INS-010/011, H21, ASM-001 (`agent_derived`, accepted by DEC-014), RES-004, OBS-006; the state diff only adds/updates these approved INT-005 records.
- H21/DEC-014 honored: math-containing quotes use the simplified visible-text projection (SD-016), no native-parity gate exists for math; non-math selections keep the native quote path (`src/selection.ts:866,881`) and existing tests assert native equality only for non-math fixtures. The 104-case native-parity probe remains research evidence only.
- File chips are assistant-only: assistant path passes `allowChip=true` (`src/selection.ts:859`); Markdown path passes `allowChip=false` and math only (`:873`); no preview chip tolerance was added, and live preview audit shows 0 file chips ([reviewerL-live.log:177](reviewerL-live.log#L177)).
- Scope: only selection validation, quote projection, chip/math/glyph-anchored geometry, and tests; no DOM mutation, no new persisted/wire/API/storage field, no `try`/`catch`, `as any`, `@ts-`, or new imports/exports added; no DSH/deps/manifest/API/storage edits.
- Test integrity: `test/selection.test.ts` is append-only — one hunk `@@ -1120,3 +1120,914 @@`, `+911/-0`; the prior 35 selection tests (98 total baseline across 9/21/17/8/8) are intact; final top-level counts 9/21/17/8/8/44 = 107; no `.skip`/`.only`/`todo`; real browser DOM and built selection bundle, no mocked selection engine.
- No unrelated changes in the final tree; no product/test/spec/`.hai`/fixture edits were made by this review (only ignored reviewer logs).

## Evidence retention and devlogs

- `logs/hai-build-loop/**` is not in the PR diff; only `logs/hai-spec-loop/INT-005/**` evidence is tracked (including pins, probes, reviews, `SPEC_APPROVED.md`). `git ls-files logs/hai-build-loop/INT-005` = 0.
- Evidence branch `pr-evidence/int-005-file-math` was fetched and verified at head `6141123b67ce217fcd2928eef937df1a9b2abe82` (expected or later): 127 files, all under `logs/hai-build-loop/` (2 runners + 125 INT-005 evidence files). Key hashes match the local worktree: I-006 runner `8277fd347929947ca774c8f705e45cf0d972a2cba0852061f084e4488ca612ac`; live runner `29d7f5a95dfa15b191f5f613a8e4d5bc9b66e014275744d4fcfa3bb13416fb38`; I-006 evidence `f4b85a29eca7f44f86b102230c4a1c39430d522575e7903aedcfe01dd3628c31`; I-008 evidence `4756e6c54a7af660bddb3162a551c6b1feef037f8508fd4fb41b0c602a7ca37b`; reviewerA/C gate reports and all failed-attempt logs present.
- `devlogs.md` (tracked in the PR) records all four retained digests above and links to the evidence branch/integration reports; links target existing files. `pins.sha256` is retained directly in the tracked spec-loop evidence and verifies 9/9; its SHA-256 is `d0bfe949cb35bc539300a605ab47e20c1686aeaa74d771d53910ba6ef0a65e9a`.
- ReviewerK ignored evidence added locally for the lead to upload: `reviewerK-check.log` `997a68fc…`, `reviewerK-build1.log`/`build2.log` `0c87967e…`, `reviewerK-test.log` `e7cc680b…`, `reviewerK-i006.log` `823118ed…`, `reviewerK-i007.log` `e51a92d9…`, `reviewerK-pre.sha256`/`post.sha256` `57391971…`, plus this report.

## Residual findings (non-blocking, disclosed)

- Live inline-code chip positive requires an assistant-produced/presented file; the lead-authorized minimal tool prompt is recorded (request `0cf94e61…`, rpc `d96bf685…`, 5 tool/assistant events, 1 turn/5 steps, llmMs 11724/toolMs 43/ttftMs 9032/decodeMs 2692, fixture file 40 bytes) in [reviewerL-chip-prompt.log:18-53](reviewerL-chip-prompt.log#L18-L53) and [integration-i008.md:5,78-84](integration-i008.md#L78-L84). The final run makes 0 prompts.
- Some archived disposable sessions remain in the host's full session index because the host has no hard-delete RPC; five disposable sessions are archived and disclosed ([integration-i008.md:110-112](integration-i008.md#L110-L112)). User sessions were preserved (1515 pre-existing, 0 missing, 0 changed).
- Preview file-path chips are N/A (the pinned preview renders none); confirmed live (`fileMentionButtons 0`).
- Malformed forms/foreign chip/math subtrees are N/A live without DOM injection; covered by offline I-006 negatives (125 chip / 100 math / 24 surface-owner cases).
- Live run was headless; visual placement/theme/scroll feel, OS pointer feel and accessibility announcements remain residual human UX checks ([integration-i008.md:104-110](integration-i008.md#L104-L110)).
- Relative file-link chip positive used a real combined drag starting before the inline chip and ending at the `README` label; a label-only drag starting on adjacent space clicks the chip. This is a renderer/pointer harness behavior, not a product blocker, and is disclosed ([integration-i008.md:99-110](integration-i008.md#L99-L110)).
- The sealed INT-005 plugin remains installed in the live app for the lead to restore/reload (disclosed; [integration-i008.md:111](integration-i008.md#L111)).

## Findings

- `CODE_BLOCKER`: none.
- `SPEC_CHANGE_REQUESTED`: none.
- `HAI_CHANGE_REQUESTED`: none.
- `WARN`: none. The residuals above are disclosed, non-blocking limitations permitted by the spec/INS-010, not gate failures.
- `NIT`: none.

**FINAL VERDICT: PASS** — INT-005 M1 (G-INT005-0..3) accepted on sealed client `53b3684bc2094dce80d1161f6e58706f41805d0b3c6a11da3d65b0132aeb6d9f`; milestone boundary publication remains INS-011 (`draft-pr-workflow` then `babysit-pr`, expected PR evidence branch head already at `6141123b`).
