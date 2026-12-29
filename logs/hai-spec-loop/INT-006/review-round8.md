# INT-006 spec review — round 8

**Role:** SPEC_REVIEWER (fresh independent reviewer; round 8; writer summary not used).
**Verdict: PASS**
**Spec reviewed:** `spec.md` INT-006 **Version 8**, lines 486–661; full SHA-256
`262225016216f9a358d7df6b491a149f0428aa43adcfa25b763f6bd2ec4c5d73`; preserved prefix
lines 1–484 SHA-256
`29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`; merged sibling
INT-007 lines 662–776 SHA-256
`a2e0231115fd761abb4b55249d398c0a83324e0db0222ee2d039ca9cad10deea`
(byte-identical to HEAD).
**State:** `.hai/state.yaml` SHA-256
`c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`,
`captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`.
**Authority:** INT-006 (state 306–310), DEC-015 (312–314), INS-012/INS-013 (315–321),
H22/H23 (181–190); prior INT-001–INT-005 contracts in lines 1–484; sibling INT-007
is merged and owns the DSH 0.3 PreviewFrame wrapper/Office native-slot compatibility.

## Verified workspace, preservation, and status

- `python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify
  --worktree-root "$PWD"` before and after: source_root
  `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`, worktree_root
  `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup`,
  branch `hai/INT-006-scroll-popup`, base_commit
  `eb097dc95e569b7c1e062c511d6358cb03c0ac31`; `source_changes: []` both times.
- HEAD is `633ef811b218e9d9f0702f08d7eb5e3bdc43d6da` (merge of origin/main `417a964`,
  preserving INT-007). Worktree carries the pre-v8 builder bytes (`M client.js`,
  `M src/client.tsx`, `M src/selection.ts`, `?? test/scroll.test.ts`) and the
  reviewed v8 `spec.md` delta; no `.hai`, devlogs, package, dependency/peer or
  DSH change. This is a spec-only PASS: the builder implementation and build
  gates must still be updated to v8 and re-run; no build gate is claimed green
  here. No commit/push.
- Product state observed unchanged from round 3/7: `client.js` SHA-256
  `5dceaac16dfe04234fc38fc79b997cc54d473b90b4e0400bcc4e64c74798ad80`;
  `src/selection.ts` `dd27320ab4256c05d72b3c6ae8870ef22586dc8f16c7026ad10d857e172bb6ce`;
  `src/client.tsx` `78266da10a01a4cc98c6f38dd53557c8934a94c0a2f2eb1f05f26273a0e1508b`;
  `test/scroll.test.ts` `7bc4e85eca87f8f491d2bf11957eec0cbfa54c7318c8d3f6097e95ca38d67a1d`.
- `npm --prefix .hai run validate-state -- state.yaml`: `valid: 7 intents, 16
  decisions, 15 instructions, 4 research, 1 assumptions, 6 observations, 0
  unapproved actions, 32 evidence, 0 open questions`.
- INT-006 pins verify (`sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256`: 2/2 OK).
  Installed DSH is `0.3.0-rc.5`; installed native source hashes checked:
  `text-selection.ts` `98c6549607c01294299d5f19a855f38fd36540aa49d56d186b9ee4d0695dbdb5`
  and `text-interaction.ts`
  `d01a4ebbc3f6e47ff593d1127fb9a1c5fc37052e07f715c02194998d86ca6d6c`.
- Full spec 776 lines. Diff vs HEAD is 19 changed lines, all inside INT-006
  (486–661); prefix and merged-INT-007 hashes independently confirmed. The
  reviewer made no spec/product/test/.hai/devlogs edits; only ignored
  probe/review files under `logs/hai-spec-loop/INT-006/` were written.

## Round-7 finding resolutions

### F-INT006-21 — resolved (assistant-chat no-fit/inset blocker)

- **Spec/authority:** R-025 (500), R-026 (501), R-028 (503), R-029 (504),
  SD-023 (550), SD-026 (553), SD-030 (557), Escalations (561), UC-037 (567),
  UC-041 (571), I-012 (580), I-013 (582), I-014 (616), G-INT006-2 (659),
  G-INT006-3 (660); DEC-015 (`state.yaml:312–314`), INT-006 (`306–310`).
- **What changed (verified):** SD-030 now clamps primary horizontally within
  `[B.left, B.right-W]`, accepts the full Add rect inside `B` with **edges
  allowed to touch B.left/right/top/bottom**, removes the 12px inset from both
  primary and side fallback, keeps the vertical interval disjoint from the
  expected native band `Nb`, and hides pending Add only when neither placement
  fits. The hide exception in R-025/R-026/R-029/SD-023/SD-026 is defined as
  "no full Add rect fits inside B disjoint from the native band" and explicitly
  not a normal-viewport edge; normal edge (including B.left/B.right) and
  glyph-start selections must stay offered/hittable.
- **Prior assertions preserved:** SD-030, SD-027, Escalations, I-013 and
  G-INT006-2 explicitly keep the prior INT-004 `start-inside-glyph` and INT-005
  `katex-whole` Add/editor/quote cases required and unsuppressed; no prior
  Add/editor/quote expectation is superseded. I-013 still totals 88 prior cases
  (44 + 16 rendered + 16 + 12), and I-013/G-INT006-2 authorize only the
  assistant-chat expected-position helper/assertion remap.
- **Feasibility evidence:** the v7 cause was the 12px inset; round-7 debug
  (`probe-r7-debug-katex-cause.log:3`) showed `katex-whole` visible bounds
  `{20,0,940,1200}`, anchor 1×1 at `{20,54,21,55}`, Add `133.15625×37.5`,
  placement `null`. The v8 model on those exact inputs yields
  `{left:20,top:63,band:[16,46],primary}` (probe
  `probe-r8-sd030-feasibility.log`), i.e. a full Add rect inside `B` touching
  B.left and disjoint from `Nb`. I-012 (580) and I-014 (616)/G-INT006-3 (660)
  now include the left-edge whole-math/chip selection at B.left with a normal
  viewport and a glyph-start/SVG selection; UC-041 (571) includes the left-edge
  math/chip cases. No 12px or inset wording remains in INT-006.
- **Block/defer:** resolved; no correction remaining.

### F-INT006-22 — resolved (selection source/overflow-root blocker)

- **Spec/authority:** SD-030 (557), R-029 (504), R-028 (503), SD-026/SD-027
  (553–554), I-012 (580), I-013 (582), I-014 (616), Escalations (561),
  G-INT006-2/3 (659–660); installed native source and
  `probe-r7-native-source.txt`.
- **Native source verified:** installed DSH 0.3.0-rc.5
  `text-selection.ts:173–183` defines `readTextSelection().source` as
  `closest('[data-text-interaction-source]')` (with parent fallback) and rejects
  selections whose source/end leaves it; `text-interaction.ts:74–97` defines
  `visibleBounds(root, source, view)` with the overflow loop starting at
  `source` and a scoped composer clamp; the call site
  (`text-interaction.ts:137`) passes `current.source`. The installed hashes
  match `probe-r7-native-source.txt`.
- **What SD-030 now defines (verified):** `S` is the plugin-owned assistant
  Markdown source root for the live selection — the eligible assistant-step's
  Markdown owner/root equivalent to shipped `readTextSelection().source`
  (`[data-text-interaction-source]` semantics) — and explicitly **not**
  `range.startContainer`, a text node, or a descendant glyph/SVG element.
  `B` uses `S` as the overflow-walk start; selection-internal SVG/glyph/
  descendant overflow boxes are not clipping bounds; the composer seat clamp is
  retained. This removes the round-7 cause where `elementOf(range.startContainer)`
  walked the start-inside-glyph selection up through the SVG's default
  `overflow: hidden` box.
- **Regression/prior coverage:** I-012 (580) now requires a selection starting
  inside a rendered glyph/SVG at a normal viewport and asserts it remains
  offered/hittable with source-root bounds (never hidden by SVG/glyph overflow);
  I-014/G-INT006-3 include the live glyph-start selection where the fixture
  provides it; UC-037/UC-041 include it. Prior INT-004 `start-inside-glyph` and
  INT-005 `katex-whole` Add/editor/quote assertions remain required (SD-027,
  I-013, G-INT006-2).
- **Feasibility evidence:** with `S` at the assistant Markdown root, the
  round-7 fixture bounds are the normal `{20,0,940,1200}` owner bounds, not the
  14×14 SVG glyph box; both plausible first-visible-line anchors
  (`{69.34375,54,128.453125,73}` text anchor or `{55.34375,55,69.34375,69}`
  glyph anchor) produce a valid v8 placement
  (`probe-r8-sd030-feasibility.log`). The explicit SVG-descendant exclusion is
  also consistent with native `visibleBounds` because the walk begins at S and
  ancestors rather than at range descendants.
- **Block/defer:** resolved; no correction remaining.

### N-INT006-R7-1 — resolved (G-INT006-2 helper-adaptation wording)

- G-INT006-2 (659) now says INT-004 16/16 "with the one stale chip-negative and
  the assistant-chat expected popup-geometry helper/assertion adaptations from
  SD-027 (all 15 other top-level tests remain present; all other prior
  assertions are preserved; only the SD-027-authorized SD-030 expected-position
  helper/assertions are adapted)", and INT-005 12/12 with the same adaptation
  "(all other tests/assertions preserved)" and **88/88 total** (44 + 16 + 16 +
  12). SD-027/I-013 authorize only the expected-position helper/assertions,
  preserve exact equality/tolerance, the text-anchor vs visible-anchor
  distinction, sidebar/preview geometry, all quote/source/editor/Save/write/
  exclusion/native-Quote-neutrality/negative assertions, all other top-level
  tests and the 16/16 and 12/12 counts. No contradiction remains.
- **Block/defer:** resolved; no correction remaining.

## Full v8 re-audit

- **Authority/trace:** R-025–R-029 each trace to INT-006/DEC-015/INS-012;
  INS-013 governs delivery only; H22/H23 remain evidence, not new authority;
  no fake trace or new normative source was introduced. ASM-001 remains soft
  with no INT-006 consequence. No HUMAN_ESCALATION, no conflicting human
  requirement, no unsatisfiable requirement.
- **Scope:** the delta remains plugin-side selection/placement only; no DSH,
  renderer, manifest, dependency/peer, package version, public API, storage,
  wire, panel or isolation change. Rendered-link/chip and PreviewFrame/Office
  native-slot scope stays with merged sibling INT-007; no wrapper change is
  authorized here. Native Quote remains unchanged and is never read/hooked;
  placement is plugin-owned geometry plus expected native band constants.
- **Gates/commands:** G-INT006-0..4 present and objective; G-INT006-2 requires
  I-012 + I-013 on the same sealed client with 88/88, zero fail/cancel/skip/todo,
  the prior INT-004 `start-inside-glyph` and INT-005 `katex-whole` cases
  unsuppressed, recorded adaptation diffs/hashes, and zero live HTTP/model/Send;
  G-INT006-3 requires I-014 live chat/Code/Plain/Markdown plus edge/glyph-start
  cases and tight-viewport fallback; exact commands (verify, state validation,
  prefix hash, pin check, T-011, I-012, I-013, I-014, final verify/git checks)
  remain executable.
- **Live PDF/Office deferral:** consistently recorded as deferred/out of scope
  to sibling INT-007 across non-goals, SD-027/SD-029, I-013/I-014, UC-038/UC-040/
  UC-042, G-INT006-3 and the manual checklist; offline I-012 PDF/Office logic
  and prior I-013 suites remain required; no silent skip/claim.
- **Isolation/cleanup:** SD-028 and I-014 retain temp `DSH_HOME`/profile,
  dedicated loopback port not 3080, disposable session/workspace/browser,
  served-client hash verification, and full cleanup/no main-checkout or active
  GUI disturbance.
- **Delivery:** G-INT006-4 retains draft PR/babysit flow, no package version
  bump in this intent (lead bumps after both bug-fix PRs merge), no commit/push
  by the loop, evidence retention.
- **Prior sections:** prefix 1–484 and merged INT-007 662–776 are byte-identical
  to the recorded hashes; no other prior assertion was weakened by v8.
- **Prior non-blocking items:** F-INT006-18, F-INT006-19, F-INT006-20,
  W-INT006-R6-1 (generic root/composer naming), N-INT006-R6-1 and earlier
  F-INT006-04–13 remain WARN/NIT with no new blocking evidence. W-INT006-R6-2
  is resolved by v8's explicit no-fit definition and inset-free model.

## Verified trace coverage

| Authority | Spec coverage | Result |
|---|---|---|
| INT-006 (`state.yaml:306–310`) | R-025–R-029; F-022–F-024; UC-037–UC-042; G-INT006-1..3 | Covered; scroll liveness, hidden-not-dismissed, edge/glyph visibility and prior preservation are consistent. |
| DEC-015 (`312–314`) | R-025–R-029; SD-023–SD-030; F-022–F-024 | Covered; native Quote neutrality and no-fit-without-dismissal semantics are coherent with the visible-selection guarantee. |
| INS-012 (`315–318`) | T-011; I-012–I-014; G-INT006-1..3 | Covered; required live chat/Code/Plain/Markdown plus offline/prior replay and deferred live PDF/Office. |
| INS-013 (`319–321`) | Non-goals; G-INT006-4 | Covered; delivery/version-bump authority unchanged. |
| H22/H23 (`181–190`) | Purpose/scope; native Quote evidence | Covered; no new human escalation needed. |
| Prior INT-001–INT-005 contracts | Prefix bytes; prior replay; 88 counts | Prefix hash matches; all prior assertions and the two named edge cases preserved. |
| ASM-001 (`361–366`) | Assumptions section | Remains soft, unchanged, no INT-006 consequence. |
| Merged INT-007 section | Lines 662–776 | Byte-identical to HEAD; preserved. |
| F-INT006-21/22, N-INT006-R7-1 | SD-030, SD-027, R-025–R-029, I-012/I-013, G-INT006-2/3 | All three round-7 findings resolved. |

## PASS evidence

- Spec v8 resolves both round-7 SPEC_BLOCKERs: the assistant-chat Add model now
  fits within `B` without the 12px inset and allows B edges while remaining
  vertically disjoint from the expected native band; it uses the assistant
  Markdown source root `S` matching installed native `readTextSelection()`
  semantics for the overflow walk and excludes selection-internal SVG/glyph
  descendants. Normal edge/glyph-start cases and the prior INT-004/INT-005
  Add/editor/quote cases are explicitly preserved; I-012/I-013/I-014 and
  G-INT006-2/3 cover them.
- Verified preservation: full spec hash `262225…`; prefix hash `29d01c17…`;
  merged INT-007 hash `a2e02311…`; state hash `c116ca1c…` valid; pins 2/2;
  workspace verify `source_changes: []` before/after; no .hai/devlogs/package
  changes and no commit/push.
- Feasibility probes (spec-only, run-owned/ignored): installed native source
  hashes and excerpts match; numeric v8 model gives a valid placement for both
  previously failing prior cases (`probe-r8-sd030-feasibility.log`); the
  candidate model/helper rules are implementable from the pinned native
  constants and existing owner/root knowledge.
- No unresolved HUMAN_ESCALATION or SPEC_BLOCKER remains. Remaining WARN/NITs
  are disclosed above and are non-blocking.

## Probe artifacts

- `logs/hai-spec-loop/INT-006/probe-r8-spec-longlines.txt` — wrapped v8 long
  lines (SD-027/SD-030/I-012/I-013/I-014/G-INT006-2/3) for audit.
- `logs/hai-spec-loop/INT-006/probe-r8-sd030-feasibility.py` and `.log` —
  numeric SD-030 v8 checks on round-7 debug geometry.
- `logs/hai-spec-loop/INT-006/probe-r8-int004-runner.mjs`,
  `probe-r8-int005-runner.mjs` — extracted prior branch runners used to verify
  preserved cases/assertions.
- Existing round-7 evidence retained: `probe-r7-native-source.txt`,
  `probe-r7-debug-causes.log`, `probe-r7-debug-katex-cause.log`,
  `probe-r7-final-int004.log`, `probe-r7-final-int005.log`,
  `probe-r7-final-summary.json`.

No tracker writes; no commit/push.
