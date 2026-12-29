# INT-006 spec revision — build-review SPEC_CHANGE_REQUESTED fixes

Spec: `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup/spec.md`
Version: INT-006 **Version 3**
SHA-256: `3e56ce118e70703dc43c948ba385b8747cbadb31f1662eb15949c69b7139d605`
Preserved prefix (lines 1–484): `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`
State: `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4` (unchanged)

Addressed the two build-review SPEC_CHANGE_REQUESTED findings only (CODE_BLOCKER F-INT006-01 not edited here):
- **Build F-INT006-02:** SD-027/I-013/G-INT006-2 now authorize and require, for the 16 INT-003-rendered cases only, the hash-verified Chrome-for-Testing `/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome` (148.0.7778.96, SHA-256 `adc1c21ceed5c2a67184766376fe816ac03e556cc0ca3f782e8212235fe05c6f`), API probe `typeof Map.prototype.getOrInsertComputed === 'function'`, 8/8 rc2 + 8/8 rc5 reporting, and `/usr/bin/google-chrome` retained for the other prior suites. A hash-recorded standards-equivalent fixture-page shim is fallback only if the binary is unavailable/mismatched/API-missing. Pins, fixtures and behavioral assertions remain unchanged.
- **Build F-INT006-03:** SD-027/I-013/G-INT006-2 now authorize the deterministic run-owned INT-004 copy adaptation of the stale `file-chip-button` negative control to a genuinely non-chip ordinary button fixture, renamed `ordinary-button`, preserving its `expectNoAdd` control, the other 15 top-level tests and 16/16 count, with exact diff/hash recording; valid chip eligibility remains INT-005-approved and unchanged.
- Exact commands/evidence: added hash check for the Chrome-for-Testing binary in the command block, browser/API probe evidence, and per-suite count/adaptation reporting requirements.

CODE_BLOCKER F-INT006-01 was not edited in the spec (code fix owned by builder/reviewer). No product code, tests, `.hai` or devlogs changed by this spec revision; only `spec.md` and ignored spec-loop evidence files changed.
