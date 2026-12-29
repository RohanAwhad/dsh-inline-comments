# INT-006 spec review — round 5

**Role:** SPEC_REVIEWER (fresh independent reviewer; round 5; writer summary not used).
**Verdict:** **FAIL**
**Spec:** `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup/spec.md` (INT-006 **Version 5**, lines 486–661)
**Reviewed spec SHA-256:** `fea31174ba8c9e1b68bfd03857bfb0a47e17bc4917068f4765029fdb235ea1b1`
**Preserved prefix (lines 1–484) SHA-256:** `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`
**State:** `.hai/state.yaml` SHA-256 `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`, `captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`
**Authority:** `.hai/state.yaml` INT-006 (`306–310`), DEC-015 (`312–314`), INS-012–INS-013 (`316–321`), H22/H23 (`181–190`); prior INT-001–INT-005 contracts in lines 1–484; sibling INT-007 spec commits `bb5c97d`/`65e0d0f` (read-only) own the DSH 0.3 PreviewFrame wrapper and Office native-slot compatibility.

## Verified workspace, state, preservation, and current status

- Ran `python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root <worktree>` **before and after** the audit: `source_root` `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`, `worktree_root` `.../.hai-worktrees/INT-006-scroll-popup`, `branch=hai/INT-006-scroll-popup`, `base_commit=eb097dc95e569b7c1e062c511d6358cb03c0ac31`; both runs `source_changes: []`.
- Branch HEAD is `decae54ae3e6efdf404493333b52eb43b49c9bb2` (`docs: authorize INT-006 replay and live browser compatibility`). The reviewed v5 spec is **uncommitted** in the working tree (HEAD's spec is prior v4, SHA-256 `5893b56e3aecc8c88ccdcf0b466d39466887cb8eb5001d26a7b9be176fb5647c`). The worktree also contains pre-existing uncommitted **builder product/test changes** that this review did not edit or treat as spec evidence: `M client.js`, `M src/client.tsx`, `M src/selection.ts`, `?? test/scroll.test.ts`. `git status --porcelain=v1` therefore shows `M client.js`, `M spec.md`, `M src/client.tsx`, `M src/selection.ts`, `?? test/scroll.test.ts`.
- No `.hai`, `package.json`, `package-lock.json` or `devlogs.md` change (`git diff HEAD -- .hai package.json package-lock.json devlogs.md` empty); package version remains `0.1.0`; DSH engine peer remains `^0.3.0-rc.5`.
- Independently ran `npm --prefix .hai run validate-state -- state.yaml`: `valid: 7 intents, 16 decisions, 15 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 32 evidence, 0 open questions`. Pins verify (`sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256`: both OK).
- Spec hashes re-checked: full v5 `fea31174…`; prefix lines 1–484 `29d01c17…`; HEAD v4 `5893b56e…`; state `c116ca1c…`. `spec.md` is 661 lines; working-tree diff vs HEAD is only the INT-006 section (57 lines changed, 30 insertions/27 deletions).
- Installed DSH is `0.3.0-rc.5` at `/home/rohan/.local/share/mise/installs/node/24.24.0/lib/node_modules/@deepseek-ai/dsh/node_modules/@deepseek-ai`. Both `data-selection-action-bar` (`dsh-message-quotes/lib/client.js`) and `data-textpreview-content` (`dsh-client-ui-sidebar-documentpreview/lib/client.js`) are present. Sibling commits `bb5c97d` and `65e0d0f` exist on the INT-007 branch and add exactly the PreviewFrame wrapper and Office native-slot spec deltas referenced by INT-006; INT-007 spec text says those predicates do not apply to markdown/code/plain or HTML.
- Browser probes: `/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome` is Google Chrome for Testing `148.0.7778.96`, SHA-256 `adc1c21ceed5c2a67184766376fe816ac03e556cc0ca3f782e8212235fe05c6f`, `typeof Map.prototype.getOrInsertComputed === 'function'`; `/usr/bin/google-chrome` is `144.0.7559.96`, SHA-256 `a75e953fc0fa6108e4fbe67fc9ab8ff8800b851f914b63504a4e26a431b7b22f`, API `undefined`. This matches SD-027/SD-029.

## Requested fix audit

### F-INT006-14 — mostly resolved, one residual inconsistency (F-INT006-17)

Resolved in the intended places: non-goals line 494, Escalations line 561, SD-029 line 556, UC-038–UC-042 lines 568–572, the I-013 trailing paragraph line 614, I-014 line 616, command block lines 641–646 and G-INT006-3 line 660 all explicitly defer/sequence live PDF/Office selection/scroll/zoom checks to sibling INT-007's PreviewFrame wrapper/Office native-slot compatibility and live gates, remove them from required I-014/G-006-3, keep offline I-012 PDF/Office logic and I-013 prior suites required, exclude live PDF/Office from the INT-006 gate, and state that INT-006 must not implement or claim wrapper/Office changes. The old "PDF/Office unaffected by INT-007" live claim is gone. The two INT-007 commits and their ownership were independently verified.

**Residual:** the manual verification checklist at line 653 still says to verify in the isolated host "preview body/PDF scrollport keeps Add tracking" and "zooming dismisses Add", without the deferred/out-of-scope note. See F-INT006-17.

### F-INT006-15 / F-INT006-16 — mostly resolved, but two blocking gaps remain (F-INT006-18, F-INT006-19)

- SD-030 (line 557) now defines a deterministic plugin-only assistant-chat placement from gap `G=8px`, expected bar height `Hn=30px`, measured Add size `W×P`, clip `B`, anchor `A`: primary opposite vertical side, right-then-left side fallback, then hide-without-dismissal. It never authorizes reading/hooking native Quote DOM/handlers. Sidebar/preview and editor geometry are explicitly unchanged (R-028, SD-030, architecture line 512). The hidden fallback is defined.
- R-025 (line 500) and R-026 (line 501) now contain the SD-030 tight-viewport exception. The specific round-5 check that R-025's "exactly one Add visible/hittable" contradiction was fixed **passes**: R-025 qualifies "except that ... SD-030 finds no non-overlapping placement ... Add is hidden without dismissal ...". R-029 (line 504), R-028 (line 503), SD-026 (line 553), F-022 (line 528), UC-037 (line 567), UC-041 (line 571), T-011 (line 578), I-012 (line 580), I-014 (line 616), G-INT006-3 (line 660) all carry the coexistence contract.
- I-012 now requires a fixture-only shipped native `[data-selection-action-bar]`/`Quote text` bar (~30px, centered above when it fits else below with 8px gap, inert), both controls visible/hittable/non-overlapping at top/middle/bottom and after scroll where SD-030 has a safe placement, the tight-viewport fallback, and present/absent-hidden fixture runs to prove no native DOM/handler dependency.
- I-014 requires native Quote hittable/clickable and unchanged, plugin Add hittable/editor/Save, and no native DOM read/hook.

**Residual internal inconsistency:** SD-023 (line 550) still says "partial visibility stays anchored to the visible portion"; UC-039 (line 569) still says "partial visibility keeps it shown"; UC-042 (line 572) says "native Quote + plugin Add visible/hittable/non-overlapping/clickable coexistence" without the SD-030 condition; manual checklist item (2) (line 653) says Add stays "visible while the passage is visible". These contradict R-026's and SD-030's new hidden fallback. See F-INT006-18.

**Residual DSH accuracy gap:** SD-030's expected native band is derived from `A` (the plugin's visible selection bbox) with "above when `A.top - G - Hn >= B.top`, else below 8px from the selection". The shipped `useTextInteraction` in DSH 0.3.0-rc.5 anchors the native Quote bar on `firstVisibleLine(rects, visible)` (same-line merged), not the whole-selection bbox, and clamps `top` to `visible.bottom - size.height`. For multi-line/partially clipped selections the expected band can differ from the actual native bar, so SD-030 can accept a placement that overlaps the shipped Quote bar. Independent probe and evidence: `logs/hai-spec-loop/INT-006/probe-round5-native-geometry.txt:18–29`; pinned useTextInteraction line 1 contains `anchor=firstVisibleLine(rects,visible)`; plugin `visibleAnchor` (`src/selection.ts:124–129`) returns the clipped full Range bounding box; the native bar height is measured (`reviewer-gates-r2.md:128`). I-012's fixture mirrors the simplified whole-selection model, so the offline gate cannot catch this. See F-INT006-19.

## Findings

### F-INT006-17 — SPEC_BLOCKER — manual verification checklist still requires live PDF/Office checks deleted from the gate

- **Affected spec:** line 653 (manual verification checklist, items (1), (2), (4)); conflicts with lines 494, 561, 556, 568–572, 614, 616, 641–646, 660.
- **Authority/evidence:** INT-006/INS-012; build-review F-INT006-14; the reviewed spec now explicitly defers live PDF/Office selection/scroll/zoom to sibling INT-007's wrapper/Office compatibility and live gates and excludes them from I-014/G-INT006-3. Line 653 still directs a human to verify "in the isolated host" that "preview body/PDF scrollport keeps Add tracking" and that "zooming dismisses Add", with no deferral/out-of-scope note.
- **Impact:** the manual acceptance checklist conflicts with the stated live gate scope. A human/reviewer following it must either attempt the known-blocked live PDF/Office path or silently skip it, which is exactly the dishonest deferral the fix was meant to remove. The deferral is therefore not recorded consistently across the spec.
- **Block:** yes (mandatory spec consistency / verification boundary).
- **Correction:** update line 653 so the isolated-host checklist covers chat and Code/Plain/Markdown previews only, states that live PDF/Office selection/scroll/zoom checks are deferred to INT-007's wrapper/Office compatibility and live gates, and points to offline I-012 PDF/Office logic plus I-013 prior suites for the required PDF/Office coverage. Keep the native Quote coexistence and tight-viewport fallback checks in the checklist.

### F-INT006-18 — SPEC_BLOCKER — residual absolute partial-visibility/coexistence wording contradicts SD-030's hidden-not-dismissed fallback

- **Affected spec:** SD-023 line 550; UC-039 line 569; UC-042 line 572; manual checklist item (2) line 653; compare R-025 line 500, R-026 line 501 and SD-030 line 557.
- **Authority/evidence:** DEC-015 does not dismiss on pure scroll; R-026 now has an explicit SD-030 exception; SD-030 rule (3) hides pending Add without dismissal when neither primary nor side placement fits, including while the passage is partially visible. The listed locations still state an unqualified "partial visibility stays anchored"/"keeps it shown", "native Quote + plugin Add visible/hittable/non-overlapping/clickable coexistence", or "Add keeping visible while the passage is visible".
- **Impact:** internal contradiction about the exact new behavior. A tester using UC-039 or SD-023 would expect Add shown on partial visibility in all cases, while the required I-012/I-014 tight-viewport fallback expects Add hidden (pending retained) in an eligible assistant-chat case. This can produce conflicting acceptance expectations and violates the spec requirement that use cases/decisions be internally consistent with normative requirements.
- **Block:** yes (internal consistency of the central F-INT006-15 fix).
- **Correction:** qualify SD-023, UC-039, UC-042 and manual checklist item (2) with SD-030: normal partial-visibility anchoring and coexistence visibility apply wherever SD-030 has a safe placement; in an assistant-chat tight viewport with no safe non-overlapping placement Add is hidden without dismissal, pending selection retained, native Quote unobstructed, and Add restores when placement fits. R-025/R-026 already carry the exception; do not weaken them.

### F-INT006-19 — SPEC_BLOCKER — SD-030's expected native band does not model the shipped first-visible-line anchor or native clamping

- **Affected spec:** SD-030 line 557; R-029 line 504; I-012 line 580; I-014 line 616; G-INT006-3 line 660.
- **Authority/evidence:**
  - Pinned installed DSH 0.3.0-rc.5 [`useTextInteraction`](<logs/hai-spec-loop/INT-006/pins/rc5-030-chat-useTextInteraction.js#L1>) anchors the native surface on `firstVisibleLine(rects, visible)` computed from `range.getClientRects()`; the installed `dsh-client-ui-chat/lib/client.js` helper merges only same-line rects. Native then uses `above=anchor.top-gap-size.height`, `below=anchor.bottom+gap`, chooses above iff `above>=visible.top`, and clamps `top` to `visible.bottom-size.height`.
  - The plugin's only defined visible anchor is `visibleAnchor` (`src/selection.ts:124–129`), the clipped full Range bounding box. SD-030 calls the coexistence input "selected visible anchor rect `A`" without defining a first-visible-line rect, so for multi-line selections `A` differs from the native anchor; SD-030 also does not model the native clamp.
  - Independent probe `logs/hai-spec-loop/INT-006/probe-round5-native-geometry.txt:18–29`: valid narrow two-line assistant-chat selection near the top of the clip (`A={100,10,130,50}`, native anchor `{100,10,130,30}`, native Quote `{75,38,155,68}`). SD-030 expected a native band at `y=58..88` and accepted side fallback `{138,20.5,257.2,50}`; that rect overlaps the actual native Quote rect at `{138,38,155,50}`. The deterministic rule therefore does not guarantee its own "No overlap with native Quote is permitted" clause or R-029's non-overlap requirement.
  - I-012 line 580's fixture uses "centered above the selection when it fits in visible bounds else below with 8px gap" without `firstVisibleLine` or clamping, so the offline coexistence gate mirrors the simplification and cannot detect this case; I-014 live would only catch it if the chosen selection shape happens to expose it.
- **Impact:** R-029/UC-041/G-INT006-3 require plugin Add and native Quote both visible/hittable/non-overlapping on the same assistant selection across viewport positions and scrolling. A specification-conformant SD-030 implementation can overlap the shipped Quote bar for valid multi-line/partially clipped (and native-clamped) selections, so the native Quote can be partially obscured on the exact bug-fix path.
- **Block:** yes (core native Quote coexistence requirement).
- **Correction:** define the coexistence model from plugin-owned live Range geometry: compute the native-equivalent anchor as the first visible line (same-line merge of `getClientRects()` clipped to `B`, mirroring the pinned helper), use the measured/expected native size and the shipped gap, and model the native `below` clamp against `B`; or reserve a conservative union band that covers the first-line anchor and clamped positions. Keep the no-native-DOM/no-native-handler rule. Update I-012's fixture to model `firstVisibleLine` and clamping and add a multi-line/partially clipped/tight-viewport case; include a multi-line selection at the top of the clip in I-014's live coexistence checks. No human decision and no product wrapper change is needed.

## Prior WARN/NIT findings (non-blocking)

F-INT006-04 (delivery wording vs INS-013), F-INT006-05 (R-029 mechanics trace), F-INT006-06 (page/window scroll test coverage naming), F-INT006-07 (INT-003 pin manifest/`PIN_SHA256` naming), F-INT006-08 (R-021–R-024 citation NIT), F-INT006-09 (Linux `cp -cR` staging substitution), F-INT006-10 (current fixture old-id path NIT), F-INT006-12 (unconditional CfT hash check in command block), and F-INT006-13 (fixture-page vs live shim wording) remain as previously disclosed. None is a cause of this verdict.

## Verified trace coverage

| Authority | Spec coverage | Result |
|---|---|---|
| INT-006 (`state.yaml:306–310`) | Purpose/outcome; R-025–R-029; F-022–F-024; UC-037–UC-042; G-INT006-1..3 | Covered; scroll liveness, hidden-not-dismissed, and native Quote coexistence are now specified, but internal residual wording (F-INT006-18) and native geometry accuracy (F-INT006-19) block. |
| DEC-015 (`312–314`) | R-025–R-029; SD-023–SD-030; F-022–F-024 | Covered; SD-030 hide fallback is an agent-owned interpretation that retains pending selection and does not dismiss. Residual absolute SD-023/UC-039 wording (F-INT006-18). |
| INS-012 (`316–318`) | T-011; I-012–I-014; G-INT006-1..3 | Covered; live scope is now chat/Code/Plain/Markdown with PDF/Office deferred. Manual checklist line 653 still overstates live PDF (F-INT006-17). |
| INS-013 (`319–321`) | Non-goals; G-INT006-4 | Covered; delivery/version-bump authority unchanged; no version bump; prior WARN F-INT006-04 remains. |
| H22/H23 (`181–190`) | Purpose, scope, native Quote evidence | Covered; INT-007 chip/link and wrapper/Office scope explicitly excluded. |
| Prior INT-001–INT-005 contracts | Prefix bytes; prior replay; DEC-005/INS-002 deferral; DEC-013 chip behavior | Prefix SHA-256 matches; prior contracts preserved; only authorized run-owned adaptations. |
| ASM-001 (`361–366`) | Assumptions section | Remains soft, unchanged, no INT-006 consequence. |
| SD-030 verification choice | SD-030; R-025–R-029; UC-041; I-012; I-014; G-INT006-3 | Plugin-owned and deterministic in form, but its native band model is inaccurate for first-visible-line/clamped native geometry (F-INT006-19). |
| Build-review F-INT006-14/15/16 | Non-goals, Escalations, SD-029/SD-030, UC-038–UC-042, I-013/I-014, commands, G-INT006-3 | F-INT006-14 mostly resolved; F-INT006-15/16 mostly resolved; residuals F-INT006-17/18/19 block. |

## Independent commands/probes run (round 5)

```text
python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root <worktree>   # before and after: source_changes []
npm --prefix .hai run validate-state -- state.yaml                     # valid, expected counts
sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256                    # both OK
wc -l spec.md; sha256sum spec.md .hai/state.yaml; head -n 484 spec.md | sha256sum
git show HEAD:spec.md | sha256sum; git diff --stat HEAD -- spec.md; git status --porcelain=v1
git diff HEAD -- .hai package.json package-lock.json devlogs.md        # empty
git show --stat bb5c97d 65e0d0f; git show bb5c97d:spec.md; git show 65e0d0f:spec.md   # read-only sibling context
installed DSH 0.3.0-rc.5 package/source inspection: data-selection-action-bar, data-textpreview-content, useTextInteraction firstVisibleLine/clamping
Playwright API probe: CfT 148 function, Chrome 144 undefined; both hashes/versions verified
python3 probe script -> logs/hai-spec-loop/INT-006/probe-round5-native-geometry.txt
```

## Evidence summary

- The two requested round-2 build-review fixes are substantively implemented in v5: PDF/Office live checks are deferred from I-014/G-INT006-3 with offline I-012/I-013 retained and no product wrapper authorization; SD-030 provides a deterministic plugin-only coexistence rule, R-025/R-026 carry the tight-viewport exception, and the I-012 fixture/native-bar and I-014 native Quote checks are specified.
- However, the consistency sweep is incomplete in the manual checklist, SD-023, UC-039, UC-042 and the manual checklist item (2), and SD-030's native-band model does not match the shipped `firstVisibleLine`-anchored/clamped Quote bar, allowing overlap for valid multi-line selections.
- No HUMAN_ESCALATION: all three blocking findings are agent-resolvable wording/contract fixes without changing human authority. No tracker writes, no commit/push; only ignored review/probe files under `logs/hai-spec-loop/INT-006/` were written.

**Verdict: FAIL.**
