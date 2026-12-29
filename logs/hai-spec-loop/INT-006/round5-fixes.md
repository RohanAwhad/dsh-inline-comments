# INT-006 spec revision — round 5 SPEC_BLOCKER fixes

Spec: `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup/spec.md`
Version: INT-006 **Version 6**
SHA-256: `9946dea66e804be27f74a3c4064e65c10a4defc11bbb1f0cb69c98421eb73577`
Preserved prefix (lines 1–484): `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`
State: `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4` (unchanged)

Addressed only the round-5 SPEC_BLOCKERs:
- **F-INT006-17:** Manual verification checklist (line 653) now covers isolated-host chat and Code/Plain/Markdown previews only; explicitly defers live PDF/Office selection/scroll/zoom to sibling INT-007's DSH 0.3 PreviewFrame wrapper/Office native-slot compatibility and live gates; points to offline I-012 PDF/Office logic and I-013 prior suites for required PDF/Office coverage; keeps native Quote coexistence/tight-viewport fallback checks.
- **F-INT006-18:** Swept and qualified residual absolute wording with SD-030: SD-023 (line 550), UC-039 (line 569), UC-042 (line 572), and manual checklist item (2) (line 653); also rechecked Purpose, R-025/R-026, R-029, SD-026, F-022, UC-037, UC-041, T-011, I-012, I-014 and G-INT006-3. Elsewhere a safe non-overlapping placement exists normal visibility/liveness remains; in assistant-chat tight viewports with no safe placement Add hides without dismissal, pending selection is retained, native Quote stays unobstructed, and Add restores when placement fits. R-025/R-026 were not weakened.
- **F-INT006-19:** SD-030 (line 557) now mirrors shipped native geometry from plugin-owned live geometry: visible bounds B (viewport/overflow/composer exclusion), `firstVisibleLine` same-line merge of Range client rects clipped to B, native `above>=B.top ? above : anchor.bottom+G`, gap 8, measured native height 30, `top=clamp(preferred, B.top, B.bottom-Hn)`, and expected clamped band `Nb`; plugin primary/side placement accepts only full Add rect within B inset 12 and vertical interval disjoint from Nb, else hide-without-dismissal. R-029 (line 504), I-012 (line 580) fixture geometry + multi-line/partial/tight case, I-014 (line 616) multi-line selection at top of clip, and G-INT006-3 (line 660) updated. No native Quote DOM/handler read or hook.
- Version bumped to v6 and prior v5 SHA-256 recorded (line 488).

No product code, tests, `.hai` or devlogs edited by this revision; no commit/push. Prior unrelated WARN/NITs were not acted on.
