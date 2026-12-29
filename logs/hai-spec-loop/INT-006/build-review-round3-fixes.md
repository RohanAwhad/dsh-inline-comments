# INT-006 spec revision — build-review round 3 SPEC_CHANGE_REQUESTED fix

Spec: `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup/spec.md`
Version: INT-006 **Version 7**
SHA-256: `25abda10b6f16b692ef0475d2d64b2158f490e1237a84211faa588efaa482bb2`
Preserved prefix (lines 1–484): `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`
State: `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4` (unchanged)

Addressed F-INT006-17 only:
- SD-027 (line 554), I-013 (line 582), G-INT006-2 (line 659), R-028 (line 503), SD-030 (line 557), Escalations (line 561), and the I-013 trailing paragraph (line 614) now explicitly authorize a recorded run-owned-copy adaptation in staged INT-004-links and INT-005-file-math runners ONLY: update assistant-chat expected popup-position helper/assertions from pre-SD-030 `popupPosition` to the approved SD-030 placement model (expected native band with first-visible-line/clamp, primary opposite side, side fallback right-then-left, hidden on no fit). The adaptation preserves exact equality/tolerance, the tests' text-anchor vs visible-anchor distinction, all quote/source/editor/Save/write/exclusion/native-Quote-neutrality/negative assertions, all top-level tests and counts (INT-004 16/16, INT-005 12/12); sidebar/preview geometry expectations remain unchanged. Exact diff/hash recording is required; no product change/re-seal.
- I-013 explicitly retains 44 item (1) + 16 rendered (8/8 rc2 + 8/8 rc5) + 16 INT-004 + 12 INT-005 = 88/88 total, zero fail/cancel/skip/todo, with live PDF/Office deferral unchanged.
- Version header bumped to v7 and prior v6 SHA-256 recorded (line 488).

Not acted on: WARN F-INT006-18/F-INT006-19, NIT F-INT006-20, and prior unrelated WARN/NITs. No product code, tests, `.hai` or devlogs edited; no commit/push.
