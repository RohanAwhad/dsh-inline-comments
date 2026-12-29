# INT-006 spec v5 consistency fix — SD-030 no-safe-coexistence fallback wording

Spec: `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup/spec.md`
Version: INT-006 **Version 5** (wording-only consistency fix; no version bump)
SHA-256: `fea31174ba8c9e1b68bfd03857bfb0a47e17bc4917068f4765029fdb235ea1b1`
Preserved prefix (lines 1–484): `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`
State: `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4` (unchanged)

Reconciled absolute visibility/liveness wording with SD-030/R-029's tight-viewport no-safe-coexistence hidden fallback:
- R-025 (line 500), R-026 (line 501), architecture pending-overlay boundary (line 512), F-022 (line 528), SD-026 (line 553), UC-037 (line 567), UC-041 (line 571), T-011 (line 578), I-012 (line 580), I-014 (line 616), and G-INT006-3 (line 660) now state that normal visibility/liveness remains required wherever SD-030 finds a safe non-overlapping placement, and that when no safe placement fits a tight viewport Add hides without dismissal, the pending selection is retained, native Quote remains unobstructed, and Add restores when placement fits.
- Purpose outcome (line 492) also explicitly states the same fallback. SD-030 itself is unchanged.
No product code, tests, `.hai` or devlogs changed; no commit/push.
