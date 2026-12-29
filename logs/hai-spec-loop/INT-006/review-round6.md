# INT-006 spec review — round 6

**Role:** SPEC_REVIEWER (fresh independent reviewer; round 6; writer summary not used).
**Verdict:** **PASS**
**Spec:** `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup/spec.md` (INT-006 **Version 6**, lines 486–661)
**Reviewed spec SHA-256:** `9946dea66e804be27f74a3c4064e65c10a4defc11bbb1f0cb69c98421eb73577`
**Preserved prefix (lines 1–484) SHA-256:** `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`
**State:** `.hai/state.yaml` SHA-256 `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`, `captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`
**Authority:** `.hai/state.yaml` INT-006 (`306–310`), DEC-015 (`312–314`), INS-012/INS-013 (`316–321`), H22/H23 (`181–190`); prior INT-001–INT-005 contracts in lines 1–484; sibling INT-007 commits `bb5c97d`/`65e0d0f` (read-only) own the DSH 0.3 PreviewFrame wrapper and Office native-slot compatibility.

## Verified workspace, state, preservation, and status

- Ran `python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root <worktree>` before and after the audit: `source_root` `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`, `worktree_root` `.../.hai-worktrees/INT-006-scroll-popup`, `branch=hai/INT-006-scroll-popup`, `base_commit=eb097dc95e569b7c1e062c511d6358cb03c0ac31`; both runs `source_changes: []`.
- Branch HEAD is `decae54ae3e6efdf404493333b52eb43b49c9bb2` (`docs: authorize INT-006 replay and live browser compatibility`). The reviewed v6 spec is **uncommitted** in the working tree (HEAD's spec is v4, SHA-256 `5893b56e3aecc8c88ccdcf0b466d39466887cb8eb5001d26a7b9be176fb5647c`, 658 lines). Working-tree spec diff vs HEAD is only the INT-006 section: 32 insertions/29 deletions; prefix lines 1–484 byte-identical (`29d01c17…`).
- Pre-existing uncommitted **builder** product/test files remain: `M client.js`, `M src/client.tsx`, `M src/selection.ts`, `?? test/scroll.test.ts`; this review did not edit or use them as spec evidence.
- No `.hai`, `package.json`, `package-lock.json` or `devlogs.md` change (`git diff HEAD -- .hai package.json package-lock.json devlogs.md` empty). Package version remains `0.1.0`; DSH engine peer remains `^0.3.0-rc.5`.
- Independently ran `npm --prefix .hai run validate-state -- state.yaml`: `valid: 7 intents, 16 decisions, 15 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 32 evidence, 0 open questions`.
- Pins verify (`sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256`: both OK). Spec hashes re-checked: full v6 `9946dea6…`; prefix `29d01c17…`; state `c116ca1c…`; 661 lines.
- Installed DSH is `0.3.0-rc.5`, Node defaults `v24.24.0` / replay `v24.21.0`; `/usr/bin/google-chrome` `144.0.7559.96` (SHA-256 `a75e953f…`, `typeof Map.prototype.getOrInsertComputed === 'undefined'`) and CfT `148.0.7778.96` (`/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome`, SHA-256 `adc1c21c…`, API `function`) verified by direct probe; baseline preflight records 107 passing tests (9/21/17/8/8/44).
- Sibling commits `bb5c97d` ("approve DSH 0.3 preview wrapper spec delta") and `65e0d0f` ("approve DSH 0.3 Office native-slot spec delta") exist on the INT-007 branch and cover exactly the wrapper/Office ownership cited by INT-006.

## Requested fix audit

### F-INT006-17 — RESOLVED (live PDF/Office deferral)

- The manual verification checklist (line 653) now covers live isolated-host work only for chat and Code/Plain/Markdown previews: item (1) explicitly defers live PDF/Office selection/scroll/zoom to sibling INT-007's DSH 0.3 PreviewFrame wrapper/Office native-slot compatibility and live gates and points to offline I-012 PDF/Office logic plus I-013 prior suites for required PDF/Office coverage; item (4) keeps PDF/Office zoom/mode/content invalidation required offline in I-012 and defers live PDF/Office to INT-007.
- No residual live PDF/Office requirement found: line 494 (non-goals), line 561 (Escalations), SD-029 line 556, UC-038–UC-040 lines 568–570, UC-042 line 572, I-013 line 614, I-014 line 616, command block lines 641–646, and G-INT006-3 line 660 all defer/exclude live PDF/Office and keep offline I-012/I-013 required. INT-006 is not authorized to implement or claim the INT-007 wrapper/Office changes.

### F-INT006-18 — RESOLVED (no-safe-placement wording sweep)

- SD-023 (line 550), UC-039 (line 569), UC-042 (line 572), and manual checklist item (2) (line 653) now carry the SD-030 qualification: partial-visibility anchoring and coexistence visibility apply wherever SD-030 has a safe non-overlapping placement; in an assistant-chat tight viewport with no safe placement Add hides without dismissal, pending selection is retained, native Quote remains unobstructed, and Add restores when placement fits.
- R-025 (line 500) and R-026 (line 501) retain the explicit SD-030 hidden-not-dismissed exception; they were not weakened. Purpose (line 492), pending-overlay boundary (line 512), F-022 (line 528), SD-026 (line 553), UC-037 (line 567), UC-041 (line 571), T-011 (line 578), I-012 (line 580), I-014 (line 616), and G-INT006-3 (line 660) are consistent. No contradictory absolute partial-visibility requirement remains. Remaining "tight viewport" phrasing is noted as WARN W-INT006-R6-2, not a contradiction with SD-030's rule.

### F-INT006-19 — RESOLVED (native first-visible-line/clamped coexistence model)

- SD-030 (line 557) now mirrors the installed DSH `0.3.0-rc.5` native `useTextInteraction` geometry:
  - `B` = plugin-owned chat/owner root clipped to viewport (`left=max(0,root.left)`, `right=min(innerWidth,root.right)`, `top=0`, `bottom=innerHeight`), intersected with each ancestor from the selection source up where computed `overflowX`/`overflowY` matches `auto|scroll|hidden|clip`, and `B.bottom` clamped to the composer-seat top on positive height and horizontal overlap. This matches installed `visibleBounds` (verified in `dsh-client-ui-chat/lib/client.js`: root is `scroll.columnRef`; the loop starts at `source` and checks the same overflow regex; `composerSeat(root)` is `root.closest('[data-conversation-scroll]')?.querySelector('[data-composer-seat]')`).
  - Anchor = installed `firstVisibleLine`: fragments `[...R.getClientRects()]` (or `getBoundingClientRect()` when empty), `width>0 && height>0` and positive intersection with `B`; first fragment as anchor; later fragments skipped when `(min(rect.bottom, first.bottom) - max(rect.top, first.top))*2 <= max(rect.height, first.height)`, otherwise merged left/right/top/bottom. Exact match to the pinned helper.
  - Native geometry: `above = anchor.top - 8 - 30`; preferred top = `above >= B.top ? above : anchor.bottom + 8`; native top = `clamp(preferred, B.top, B.bottom - 30)`; expected band `Nb = [nativeTop, nativeTop + 30]`; hide when B height < 30 or no placement. Installed native code measures `size.height` at runtime; the shipped message-quotes CSS makes that exactly 30px (`font: 13px/20px` plus 5px vertical padding, zero border) and live evidence records 30px, so the fixed `Hn=30` matches the installed host.
  - Plugin primary/side placement accepts only a full Add rect inside `B` inset 12px **and** vertical interval disjoint from `Nb`; otherwise it hides pending Add without dismissal. No native Quote DOM/handler read or hook is required; placement is plugin-computed from live Range/owner geometry and the known constants.
- Independent geometry probe (`logs/hai-spec-loop/INT-006/probe-round6-sd030.txt`): the round-5 overlap counterexample is now `hidden` with native band `[38,68]`; across 200,000 random single/multi-line cases with modeled `Hn=30`, 160,305 placements were accepted with **0** vertical-band overlaps and **0** modeled-band mismatches against the shipped helpers. Vertical disjointness from the exact `Nb` prevents overlap regardless of horizontal clamping/width. Sensitivity testing shows overlap only if the actual native bar height differs from 30 (e.g., 30.5/31); the installed CSS and live measurements pin it at exactly 30 for the scoped host.
- I-012 (line 580) now requires the fixture-only native bar to model `firstVisibleLine`, visible bounds/overflow/composer exclusion, above-if-fits-else-below, top clamp to `visible.bottom - 30`, and a narrow multi-line/partially clipped selection near the top with a tight/clamped case, plus present/absent-bar runs. I-014 (line 616) and G-INT006-3 (line 660) require a narrow multi-line selection at the top of the clip with first-visible-line/clamped native geometry and the tight-viewport fallback in live chat; clicking native Quote must reach its button/handler.
- Horizontal detail checked: native centers x on the *clipped* anchor (`(max(anchor.left,B.left)+min(anchor.right,B.right)-size.width)/2`) then clamps; SD-030 says centered on the anchor and clamped within B. This differs only in x and cannot permit overlap because placement requires vertical disjointness from `Nb`. Recorded as NIT N-INT006-R6-1, not blocking.
- Visible-bounds root checked: native root is the chat column (`scroll.columnRef`, `[data-chat-flow]` column); SD-030 says "plugin-owned chat/owner root". The installed assistant flow rows are full-column-width flex children, B.top/B.bottom are root-independent (only the ancestor overflow loop and composer clamp affect vertical bounds), and the selection fragments lie inside the row, so using the owner row produces the same anchor/band for eligible chat selections. Naming the exact element and scoping the composer seat is recorded as WARN W-INT006-R6-1, not a current overlap.

## Findings

### W-INT006-R6-1 — WARN (non-blocking) — SD-030 names the visible-bounds root/composer lookup generically

- **Category:** WARN.
- **Affected spec:** SD-030 line 557; R-029 line 504.
- **Authority/evidence:** Installed `useTextInteraction` calls `visibleBounds(scroll.columnRef, current.source, view)`, and `composerSeat(root)` is `root.closest('[data-conversation-scroll]')?.querySelector('[data-composer-seat]')`. The spec says "plugin-owned chat/owner root" and "if a composer seat exists" without naming the plugin-owned element or conversation-scope lookup.
- **Impact:** An implementer using the conversation-content room as root and a document-wide composer lookup could compute a wider B or the wrong composer seat in a retained/multi-session DOM; current installed geometry makes the owner row full-column-width and vertical bounds root-independent, so no overlap is permitted for eligible chat selections and the implemented model remains sound. Risk is implementation variance/future DOM drift, not a present blocker.
- **Block/defer:** Defer.
- **Correction:** Name the exact plugin-owned root (the chat column/owner row at full column width) and scope the composer seat to the owning `[data-conversation-scroll]`/conversation, while keeping the no-native-Quote-DOM rule.

### W-INT006-R6-2 — WARN (non-blocking) — "tight viewport" qualifier is narrower than SD-030's no-fit rule

- **Category:** WARN.
- **Affected spec:** R-025 line 500, R-026 line 501, SD-023 line 550, SD-026 line 553, F-022 line 528, UC-037/UC-039/UC-041/UC-042 lines 567/569/571/572, I-012 line 580, I-014 line 616, G-INT006-3 line 660, manual checklist line 653.
- **Authority/evidence:** SD-030 rule (3) hides pending Add whenever neither primary nor side placement fits inside `B` inset 12px and is disjoint from `Nb`, without limiting the condition to a small viewport. Installed geometry can produce no-fit at a normal-size viewport when the selection is near the clip edge. R-025/R-026 exceptions say "tight viewport".
- **Impact:** A reader could treat an edge-clipped normal viewport as requiring Add visible, while SD-030 deterministically hides it; the acceptance tests cover the tight-viewport fallback, and SD-030's explicit rule resolves the implementation decision. No contradictory behavior is required by the tests; clarity only.
- **Block/defer:** Defer.
- **Correction:** Define "tight viewport" as "the viewport/placement space in which SD-030 finds no safe non-overlapping placement (including edge-clipped positions)" or replace the qualifier with "where SD-030 finds no safe placement"; do not change R-025/R-026's substantive exception.

### N-INT006-R6-1 — NIT — horizontal centering differs from native's clipped-anchor x

- **Category:** NIT.
- **Affected spec:** SD-030 line 557; I-012 line 580 fixture wording.
- **Authority/evidence:** Installed native x = `(max(anchor.left,B.left)+min(anchor.right,B.right)-size.width)/2`, then clamp; spec/fixture say centered on anchor (fixture: "center/clamp horizontally on the anchor").
- **Impact:** Visual x position may differ by the clipped-anchor inset; no overlap is possible because acceptance requires vertical disjointness from `Nb`.
- **Block/defer:** Defer.
- **Correction:** Optional: mirror native's clipped-anchor x formula for visual parity.

### Prior WARN/NITs (unchanged, non-blocking)

F-INT006-04 (delivery wording vs INS-013), F-INT006-05 (R-029 mechanics trace), F-INT006-06 (page/window scroll test naming), F-INT006-07 (INT-003 pin manifest naming), F-INT006-08 (R-021–R-024 citation), F-INT006-09 (Linux `cp -cR` staging substitution), F-INT006-10 (current fixture old-id path), F-INT006-12 (unconditional CfT hash check in command block), and F-INT006-13 (fixture-page vs live shim wording) remain as previously disclosed. None is a cause of this verdict.

## Verified trace coverage

| Authority | Spec coverage | Result |
|---|---|---|
| INT-006 (`state.yaml:306–310`) | Purpose/outcome; R-025–R-029; F-022–F-024; UC-037–UC-042; G-INT006-1..3 | Covered; scroll liveness, hidden-not-dismissed and native Quote coexistence are specified and consistent. |
| DEC-015 (`312–314`) | R-025–R-029; SD-023–SD-030; F-022–F-024 | Covered; SD-030 is an agent-owned coexistence placement that preserves pending selection and does not dismiss on pure scroll. |
| INS-012 (`316–318`) | T-011; I-012–I-014; G-INT006-1..3 | Covered; live scope is chat/Code/Plain/Markdown with live PDF/Office deferred to INT-007 and offline I-012/I-013 retained. |
| INS-013 (`319–321`) | Non-goals; G-INT006-4 | Covered; delivery/version-bump authority unchanged; no version bump. |
| H22/H23 (`181–190`) | Purpose, scope, native Quote evidence | Covered; INT-007 chip/link and wrapper/Office scope excluded from product changes. |
| Prior INT-001–INT-005 contracts | Prefix bytes; prior replay; DEC-005/INS-002 deferral; DEC-013 chip behavior | Prefix SHA-256 matches; prior contracts preserved; only authorized run-owned adaptations. |
| ASM-001 (`361–366`) | Assumptions section | Remains soft, unchanged, no INT-006 consequence. |
| SD-030 verification choice | SD-030; R-025–R-029; UC-041; I-012; I-014; G-INT006-3 | Plugin-owned, deterministic, and matches installed native `firstVisibleLine`/clamp/30px height; no accepted overlap in independent probe. |
| Build-review F-INT006-14/15/16 | Non-goals, Escalations, SD-029/SD-030, UC-038–UC-042, I-013/I-014, commands, G-INT006-3 | F-INT006-14/15 resolved; F-INT006-16 addressed in I-012 fixture; residuals are WARN/NIT only. |

## Independent commands/probes run (round 6)

```text
python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root <worktree>   # before and after: source_changes []
npm --prefix .hai run validate-state -- state.yaml                     # valid, expected counts
sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256                    # both OK
sha256sum spec.md .hai/state.yaml; head -n 484 spec.md | sha256sum
git diff --stat HEAD -- spec.md; git diff -U0 HEAD -- spec.md | grep '^@@'
git diff HEAD -- .hai package.json package-lock.json devlogs.md        # empty
git show --stat bb5c97d 65e0d0f                                       # read-only sibling context
installed DSH 0.3.0-rc.5 source inspection: useTextInteraction, visibleBounds, firstVisibleLine, composerSeat, QuoteSelectionAction CSS (13px/20px + 5px padding = 30px)
Chrome/CfT direct version, SHA-256 and Map.prototype.getOrInsertComputed probe
python3 SD-030/native geometry property probe -> logs/hai-spec-loop/INT-006/probe-round6-sd030.txt
```

## Evidence summary

- All three round-5 blockers are resolved: live PDF/Office is consistently deferred with offline coverage retained; residual partial-visibility/coexistence wording is qualified with the SD-030 hidden-not-dismissed fallback without weakening R-025/R-026; and SD-030 now models the shipped native `firstVisibleLine`, visible bounds, gap 8, 30px height and top clamp, with I-012/I-014 coverage updated.
- Independent comparison with installed DSH `0.3.0-rc.5` `useTextInteraction` confirmed the model; a 200k-case geometry probe found zero accepted overlaps when `Hn=30` matches the shipped CSS, and the round-5 counterexample is now hidden. Remaining items are non-blocking wording/precision WARN/NITs.
- No HUMAN_ESCALATION, no SPEC_BLOCKER, no tracker writes, no commit/push; only ignored review/probe files under `logs/hai-spec-loop/INT-006/` were written.

**Verdict: PASS.**
