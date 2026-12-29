# INT-006 spec revision — PR #13 review F2 candidate-search fix

Spec: `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup/spec.md`
Version: INT-006 **Version 9**
SHA-256: `085d917e66e84a1ab23851f51ffabdb8bfa29411dae8af2c4eb0c2ce585687c9`
Preserved prefix (lines 1–484): `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`
Preserved merged INT-007 section (lines 662–776): `a2e0231115fd761abb4b55249d398c0a83324e0db0222ee2d039ca9cad10deea`
State: `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4` (unchanged)

PR #13 review F2:
- SD-030 (line 557) now adds a deterministic complete full-rect band fallback after primary and side candidates: below clamped native band with gap, above with gap, touching below, touching above; horizontally centered/clamped within B (no inset) and accepted only if the full Add rect lies inside B and its vertical interval is disjoint from Nb. It states the candidate set is complete for full-rect placements inside B disjoint from Nb when W<=B.width, and hides only if all candidates fail. The reproduced 800×200 multi-line case (native band [36,66], Add 127.2×37.5, space below) must use the below-band fallback and show Add.
- R-025 (line 500), R-026 (line 501), R-029 (line 504), SD-023 (line 550), SD-026 (line 553), SD-030 (line 557), UC-037 (line 567), UC-041 (line 571), UC-042 (line 572), I-012 (line 580), I-013 (line 582), I-014 (line 616), and G-INT006-3 (line 660) require Add to show whenever SD-030's complete candidate search finds any full Add rect inside B disjoint from the native band (including full-rect band fallback), and to hide only when truly no such placement fits. I-012 includes the reproduced 800×200 regression and expects the below-band fallback; I-013's authorized expected-position helper reflects the complete search; prior start-inside-glyph/katex-whole Add/editor/quote cases remain required unchanged and 88/88 total remains.
- Version header bumped to v9 and prior v8 SHA-256 recorded (line 488).

No product code, tests, `.hai` or devlogs edited; no commit/push. Prior WARN/NITs were not acted on.
