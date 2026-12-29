# INT-006 spec review — round 7

**Role:** SPEC_REVIEWER (fresh independent reviewer; round 7; writer summary not used).
**Verdict: FAIL**
**Spec reviewed:** `spec.md` INT-006 **Version 7**, lines 486–661; full SHA-256
`25abda10b6f16b692ef0475d2d64b2158f490e1237a84211faa588efaa482bb2`; preserved prefix
lines 1–484 SHA-256
`29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`;
merged sibling INT-007 lines 662–776 SHA-256
`a2e0231115fd761abb4b55249d398c0a83324e0db0222ee2d039ca9cad10deea`
(byte-identical to HEAD).
**State:** `.hai/state.yaml` SHA-256
`c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`,
`captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`.
**Authority:** INT-006 (state 306–310), DEC-015 (312–314), INS-012/INS-013 (316–321),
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
  preserving INT-007). Pre-existing builder changes remain: `M client.js`,
  `M src/client.tsx`, `M src/selection.ts`, `?? test/scroll.test.ts`; `spec.md`
  is the reviewed v7 working-tree delta. No `.hai`, `package.json`, dependency/peer,
  DSH or devlogs change. No commit/push.
- `npm --prefix .hai run validate-state -- state.yaml`: `valid: 7 intents, 16
  decisions, 15 instructions, 4 research, 1 assumptions, 6 observations, 0
  unapproved actions, 32 evidence, 0 open questions`.
- Pins verify (`sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256`: 2/2 OK).
  Installed DSH is `0.3.0-rc.5`; Node defaults `v24.24.0`, replay `v24.21.0`;
  `/usr/bin/google-chrome` `144.0.7559.96`.
- Full spec 776 lines; INT-006 is lines 486–661 and INT-007 is lines 662–776.
  Prefix and merged-INT-007 byte hashes were independently verified. The reviewer
  made no spec/product/test/.hai/devlogs edits; only ignored probe/review files
  under `logs/hai-spec-loop/INT-006/` were written.
- Note: all prior round-3 build evidence used sealed client SHA-256
  `5dceaac16dfe04234fc38fc79b997cc54d473b90b4e0400bcc4e64c74798ad80`; this
  review's probes use the same worktree bytes. The worktree remains dirty with
  builder changes.

## F-INT006-17 fix audit — delta correct, but not sufficient for G-INT006-2

**What v7 now authorizes (verified):**

- R-028 (line 503), SD-027 (line 554), SD-030 (line 557), Escalations (line 561),
  I-013 item (3)/(4) and (d) (line 582), the I-013 trailing paragraph (line 614),
  and G-INT006-2 (line 659) explicitly authorize **only** in run-owned copies of
  staged `INT-004-links.test.mjs` and `INT-005-file-math.test.mjs` updating the
  **assistant-chat expected-position helper/assertions** from pre-SD-030
  `popupPosition` to the SD-030 placement model (expected native band with
  first-visible-line/clamp, primary opposite side, side fallback right-then-left,
  hidden on no fit).
- The same clauses preserve exact equality/tolerance, the tests' text-anchor vs
  visible-anchor distinction, all quote/source/editor/Save/write/exclusion/
  native-Quote-neutrality/negative assertions, all top-level test cases and
  16/16 + 12/12 counts; sidebar/preview geometry expectations stay unchanged;
  exact diff/hash is required; no product change or re-seal. This is not a broad
  waiver: it does not authorize skipping geometry, changing counts, or altering
  the anchor distinction.
- I-013 (line 582) and G-INT006-2 (line 659) retain 44 (item 1) + 16 rendered
  (8/8 rc2 + 8/8 rc5) + 16 INT-004 + 12 INT-005 = **88/88**, zero
  fail/cancel/skip/todo. Rendered Chrome-for-Testing, the ordinary-button
  replacement, and the UC-002 scroll-step adaptation are still present. Merged
  INT-007 is preserved.
- Feasibility of the requested expected-position remap was independently tested
  in disposable run-owned copies (detail below): it fixes the previously failing
  assistant-chat **geometry** assertions, including the SD-015/SD-019 text-anchor
  vs visible-anchor distinction. The requested delta is therefore feasible in
  isolation.

**Why the gate is still blocked:** the same probes show that two prior
assistant-chat cases fail **before** any expected-position assertion, because
SD-030 now removes the Add action for them. v7's authorization cannot repair
those cases; they are findings F-INT006-21 and F-INT006-22 below. I therefore
must not treat F-INT006-17 as closing G-INT006-2.

### Independent feasibility probe (run-owned copies; reviewer evidence only)

`logs/hai-spec-loop/INT-006/probe-r7-feasibility.py` stages the two prior branch
runners in a disposable clone against sealed client `5dceaa…`, with Node
`v24.21.0`, Chrome `144.0.7559.96`, reconstructed public pins (same hashes as the
sandboxed wrapper), the previously authorized client-id/digest/environment and
stale-`ordinary-button` adaptations, plus ONLY an assistant-chat expected-position
helper mirroring SD-030 in `popupInfo`/`assertPopup`. No tracked product, spec,
test, or `.hai` file was edited.

- **INT-004-links:** `probe-r7-final-int004.log:157-160` — **16 tests, 15 pass,
  1 fail**. The four previously failing non-test-4 geometry cases now pass; test 4
  advances past its geometry case and fails at `start-inside-glyph: one Add`
  (`:28-35`). The authorized ordinary-button adaptation was applied.
- **INT-005-file-math:** `probe-r7-final-int005.log:130-133` — **12 tests, 11
  pass, 1 fail**. All geometry expectations pass; test 7 fails at
  `assistant katex-whole: one Add` (`:52-59`).
- Projected I-013 total on this sealed client: 44 + 16 + 15 + 11 = **86/88**,
  not 88/88. (Item 1 and rendered 16 cases were green in round 3 and were not
  re-run here; these two runner files are the only changed-adaptation scope.)
- **Control:** the same two failing tests pass against the current main client
  `631991c28ea571000a1331d94e5609851bd1d3224994d8af2d3f1f7a68505f6a`
  (`probe-r7-baseline-main-int004.log:6,13-16`;
  `probe-r7-baseline-main-int005.log:6,13-16`). The failures are introduced by
  the INT-006 product/SD-030 state, not by the probe harness, pins or Node/Chrome.

## Findings

### F-INT006-21 — SPEC_BLOCKER — SD-030 hides Add in a normal viewport for a valid assistant-chat selection, contradicting R-025/R-026 and the I-013 88/88 claim

- **Affected spec/IDs:** R-025 (line 500), R-026 (line 501), R-028 (line 503),
  SD-023 (line 550), SD-026 (line 553), SD-030 (line 557), UC-037 (line 567),
  UC-041 (line 571), I-013 (line 582), G-INT006-2 (line 659); prior WARN
  W-INT006-R6-2 now has blocking evidence.
- **Authority/evidence:** DEC-015 (`state.yaml:312-314`) and INT-006
  (`:306-310`) require a valid visible selection to keep Add available; R-025's
  exception is for an assistant-chat selection where SD-030 finds **no
  non-overlapping placement with the native Quote bar in a tight viewport**.
  Prior runner `origin/pr-evidence/int-005-file-math:logs/hai-build-loop/INT-005-file-math.test.mjs`
  lines 1537–1684 (case `katex-whole` at 1541; expected one Add/editor/quote at
  1663–1672) must remain green for I-013 12/12 and v7's preservation clause.
  Probe `probe-r7-final-int005.log:52-59,130-133` shows 11/12. Debug
  `probe-r7-debug-katex-cause.log:3` shows the real cause on sealed client:
  visible bounds `{left:20,top:0,right:940,bottom:1200}`, range first fragment
  1×1 at `{left:20,top:54,right:21,bottom:55}`, anchor at that 1×1 fragment,
  measured Add `133.15625×37.5`, and product placement `null` (also the
  independent helper returns `null`). SD-030 requires the full Add rect inside
  `B` inset 12px, so the centered primary left clamps to 20 (<32) and the side
  fallback starts at 29 (<32); the 12px inset alone therefore rejects a
  non-overlapping placement in a 1440×1200 viewport. The main-client control
  passes the same test (`probe-r7-baseline-main-int005.log:6,13-16`).
- **Impact:** A required I-013 case fails at `waitAdd` before any
  expected-position assertion; INT-005 is 11/12 and the 88/88 claim in I-013 and
  G-INT006-2 is unsatisfiable. The existing wording also conflicts internally:
  R-025/R-026 say the hide exception is for a tight viewport/no-safe-placement,
  while SD-030 hides whenever its stricter inset/placement lookup finds no fit.
  This is a required gate failure, not polish.
- **Block/defer:** Block now (G-INT006-2).
- **Correction:** Amend SD-030 so an eligible assistant-chat selection with a
  visible passage gets a deterministic non-overlapping placement whenever one
  fits in `B` — e.g., mirror the shipped native visible-bounds placement (drop
  the 12px inset for assistant-chat Add or add a bounded shift-to-fit fallback)
  while retaining vertical disjointness from the native band. Alternatively, if
  hiding at this normal-viewport edge is intentional, explicitly supersede the
  prior INT-005 `katex-whole` Add/editor/quote expectation and reconcile
  R-025/R-026/R-029/SD-023/SD-026 plus the "preserve every prior assertion"
  clause and counts; that would weaken prior behavior coverage and is the less
  faithful option. Prefer the placement fix. Add an I-012 case at the assistant
  clip's left edge with a whole-math/chip selection and a normal viewport, then
  re-seal and rerun I-013.

### F-INT006-22 — SPEC_BLOCKER — SD-030 "selection source" is ambiguous and the current placement starts the overflow walk at a Range-internal SVG, hiding Add for a valid prior selection

- **Affected spec/IDs:** SD-030 (line 557, `B` source/overflow walk), R-025
  (line 500), R-028 (line 503), I-013 (line 582), G-INT006-2 (line 659);
  SD-023/SD-026 context.
- **Authority/evidence:** The spec says SD-030 mirrors pinned `visibleBounds` and
  walks ancestors "from the selection source up." The installed DSH 0.3.0-rc.5
  implementation defines that source as the closest
  `[data-text-interaction-source]` Markdown root
  (`text-selection.ts:173-183`; excerpt and file SHA-256 recorded in
  `probe-r7-native-source.txt`), and its call site passes
  `visibleBounds(root, current.source, view)` (`text-interaction.ts:74-97`).
  The worktree product instead uses
  `const source = elementOf(range.startContainer) ?? owner` (`src/selection.ts:1078`)
  and walks every ancestor including SVG glyph elements. Prior runner
  `origin/pr-evidence/int-004-links-f5ca4410:logs/hai-build-loop/INT-004-links.test.mjs`
  `UC-020 edge endpoints` lines 830–877, case `start-inside-glyph` at 860–863,
  expects one Add and exact quote "Docs link". Probe
  `probe-r7-final-int004.log:28-35,157-160` shows 15/16. Debug
  `probe-r7-debug-causes.log:8` shows the selected start is `<path>` and
  `chatVisibleBounds` collapses to the SVG glyph box
  `{left:55.34375,top:55,right:69.34375,bottom:69}` (SVG computed overflow is
  hidden), so `assistantAddPlacement` returns `null` and Add disappears, although
  the candidate exists and a placement fits with the correct source root. The
  main-client control passes the same test
  (`probe-r7-baseline-main-int004.log:6,13-16`).
- **Impact:** Another required I-013 case fails before any geometry assertion;
  an eligible visible passage loses Add in a normal viewport, violating R-025
  and prior-behavior preservation R-028. Round 6's claim that SD-030 mirrors
  native `visibleBounds` is not true for selection endpoints inside rendered SVG
  glyphs, and the phrase "selection source" leaves the implementer to choose the
  range start element (wrong for this case) versus the Markdown source root.
- **Block/defer:** Block now (G-INT006-2).
- **Correction:** Define "selection source" in SD-030 explicitly as the
  assistant Markdown source root (the plugin-owned equivalent of shipped
  `readTextSelection().source`, i.e. the assistant Markdown root carrying
  `data-text-interaction-source` semantics), not the Range's start element or an
  SVG/text node inside it; state that the ancestor overflow walk starts there
  and that selection-internal SVG/glyph ancestors are not overflow bounds. Align
  `chatVisibleBounds`/`assistantAddPlacement` accordingly and add an I-012
  regression with a selection starting inside a rendered link glyph. Re-seal and
  rerun I-013. The expected-position-only prior-test adaptation cannot fix this
  because the test fails at the Add-presence expectation.

### N-INT006-R7-1 — NIT — G-INT006-2 parenthetical can still read as "the other 15 tests unchanged"

- **Affected spec/IDs:** G-INT006-2 line 659 (`other 15 top-level tests ...
  unchanged`) versus SD-027 line 554 / I-013 line 582 (geometry helper shared by
  several of those 15 tests).
- **Authority/evidence:** The sentence also says "otherwise-unauthorized
  controls/assertions unchanged," and SD-027/I-013 explicitly authorize the
  helper/assertion change. It is worded awkwardly rather than substantively
  contradictory.
- **Impact:** Editorial only; could mislead a reader checking the adaptation
  diff. **Block/defer:** Defer. **Correction:** Reword to "all 15 other
  top-level tests remain present and only the SD-027-authorized helper/assertion
  changes are allowed" once F-INT006-21/22 are fixed.

### Prior WARN/NITs

F-INT006-18 (same-frame stale-click hidden/invalid conflation), F-INT006-19
(live preview 404 console noise), F-INT006-20 (I-012 PDF/Office direct-body
fixture), W-INT006-R6-1 (generic SD-030 root/composer naming), N-INT006-R6-1
(horizontal centering nit), and the earlier F-INT006-04–13 remain non-blocking;
no new blocking evidence was found for them in this review. **W-INT006-R6-2 is
no longer merely a wording warning**: its concern (SD-030's no-fit rule is wider
than R-025's "tight viewport") is demonstrated by F-INT006-21.

## Verified trace coverage

| Authority | Spec coverage | Result |
|---|---|---|
| INT-006 (`state.yaml:306–310`) | R-025–R-029; F-022–F-024; UC-037–UC-042; G-INT006-1..3 | Covered as wording; R-025's visible-selection guarantee conflicts with SD-030's demonstrated normal-viewport hide (F-INT006-21/22). |
| DEC-015 (`312–314`) | R-025–R-029; SD-023–SD-030; F-022–F-024 | Covered; placement model is not consistent with the preceding visible-selection contract for the blocked edge cases. |
| INS-012 (`316–318`) | T-011; I-012–I-014; G-INT006-1..3 | Covered; live scope remains chat/Code/Plain/Markdown with live PDF/Office deferred to INT-007; offline I-012/I-013 retained. |
| INS-013 (`319–321`) | Non-goals; G-INT006-4 | Covered; delivery/version-bump authority unchanged. |
| H22/H23 (`181–190`) | Purpose/scope; native Quote evidence | Covered; no new human escalation needed; findings are agent-resolvable spec/model corrections. |
| Prior INT-001–INT-005 contracts | Prefix bytes; prior replay; counts | Prefix hash matches; prior behavior preservation fails for two assistant-chat edge cases (F-INT006-21/22). |
| ASM-001 (`361–366`) | Assumptions section | Remains soft, unchanged, no INT-006 consequence. |
| F-INT006-17 requested delta | SD-027, SD-030, R-028, I-013, G-INT006-2 | Text implemented and narrow; geometry helper feasible; gate still not satisfiable due to F-INT006-21/22. |
| Merged INT-007 section | Lines 662–776 | Byte-identical to HEAD; preserved. |

## PASS evidence

No PASS evidence is available: F-INT006-21 and F-INT006-22 are SPEC_BLOCKERs and
required G-INT006-2 cannot reach 88/88 on the reviewed sealed client. The
preconditions that did verify are the worktree identity, valid state, unchanged
prefix/merged section, spec/state/pin hashes, and the feasibility of the
expected-position helper remap itself (the previously failing geometry assertions
now pass with anchor-distinction assertions retained; INT-004 test 4 then fails
at Add presence). Those do not cure the two required behavioral failures.

## Probe artifacts

- `logs/hai-spec-loop/INT-006/probe-r7-feasibility.py` — run-owned-copy staging,
  authorized environment/pin/client-id/digest adaptations, SD-030 expected-position
  helper, stale ordinary-button adaptation, and both runner invocations.
- `probe-r7-final-int004.log`, `probe-r7-final-int005.log` — final probe results
  (15/16, 11/12; sealed client `5dceaa…`; Node `v24.21.0`; Chrome 144).
- `probe-r7-baseline-main-int004.log`, `probe-r7-baseline-main-int005.log` —
  control runs of the two failing tests against main client `631991…` (both pass).
- `probe-r7-debug-causes.log`, `probe-r7-debug-katex-cause.log` — placement/B/
  anchor diagnostics for the two failures.
- `probe-r7-native-source.txt` — installed DSH 0.3.0-rc.5 native
  `readTextSelection`/`firstVisibleLine`/`visibleBounds` excerpts with SHA-256.
- `probe-r7-INT-004-links.test.mjs.diff`,
  `probe-r7-INT-005-file-math.test.mjs.diff` — exact run-owned runner diffs.

No tracker writes; no commit/push.
