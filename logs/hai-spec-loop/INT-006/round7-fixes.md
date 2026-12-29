# INT-006 spec revision — round 7 SPEC_BLOCKER fixes

Spec: `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup/spec.md`
Version: INT-006 **Version 8**
SHA-256: `262225016216f9a358d7df6b491a149f0428aa43adcfa25b763f6bd2ec4c5d73`
Preserved prefix (lines 1–484): `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`
Preserved merged INT-007 section (lines 662–776): `a2e0231115fd761abb4b55249d398c0a83324e0db0222ee2d039ca9cad10deea`
State: `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4` (unchanged)

Addressed round-7 findings:
- **F-INT006-21:** SD-030 now uses B itself for assistant-chat Add fitting (drops the 12px inset; horizontal clamp uses native-style [B.left, B.right-W]; accepts full Add rect inside B touching edges and vertical interval disjoint from Nb), with right-then-left side fallback and hide only when no non-overlapping placement fits B. R-025/R-026/R-029/SD-023/SD-026/SD-030/UC-037/UC-041/UC-042/I-012/I-014/G-INT006-2/G-INT006-3 now explicitly keep normal-viewport edge and glyph-start selections visible/hittable; left-edge math/chip case added to I-012 and I-014-where-fixture-permits. No prior Add/editor/quote case is superseded.
- **F-INT006-22:** SD-030 defines `S` as the plugin-owned assistant Markdown source root equivalent to shipped `readTextSelection().source`/`[data-text-interaction-source]`, never `range.startContainer` or a text/glyph/SVG descendant; the overflow/visible-bounds walk starts at S, excludes selection-internal SVG/glyph/descendant overflow boxes, and adds composer exclusion. R-029/SD-026/R-028/UC-037/UC-041/UC-042/I-012/I-013/I-014/G-INT006-2/G-INT006-3 updated; I-012 adds a selection-starting-inside-glyph/SVG regression, and I-013 explicitly preserves the prior INT-004 `start-inside-glyph` and INT-005 `katex-whole` Add/editor/quote cases.
- **N-INT006-R7-1:** G-INT006-2 now says all 15 other top-level tests remain present and all other prior assertions are preserved, with only the SD-027-authorized SD-030 expected-position helper/assertions adapted. I-013 still requires 88/88 total (44 + 16 rendered + 16 INT-004 + 12 INT-005), with expected-position adaptation only for assistant-chat helpers and all behavioral assertions/counts preserved.

Not acted on: WARN/NIT F-INT006-18/19/20 and prior unrelated findings. No product code, tests, `.hai` or devlogs edited; no commit/push.
