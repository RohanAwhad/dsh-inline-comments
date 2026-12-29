# INT-006 spec revision — spec-review round 3 SPEC_BLOCKER fix

Spec: `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup/spec.md`
Version: INT-006 **Version 4**
SHA-256: `5893b56e3aecc8c88ccdcf0b466d39466887cb8eb5001d26a7b9be176fb5647c`
Preserved prefix (lines 1–484): `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`
State: `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4` (unchanged)

Addressed only F-INT006-11 (SPEC_BLOCKER):
- Added **SD-029** (line 556): live PDF/Office browser compatibility authorizes the hash-verified Chrome-for-Testing `/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome` (`148.0.7778.96`, SHA-256 `adc1c21ceed5c2a67184766376fe816ac03e556cc0ca3f782e8212235fe05c6f`, API verified) for I-014 live browser contexts that can load installed DSH PDF/Office previews (or the whole live run), with the documented hash-recorded standards-equivalent shim only as fallback; `/usr/bin/google-chrome` remains for non-PDF live checks when split and other prior suites; no DSH/product/pin/package change.
- Updated I-014 (line 615), Escalations (line 560), command block live invocation (lines 640–643 with `CHROME_BIN=/usr/bin/google-chrome` and `INT006_CFT_CHROME=<CfT path>`), and G-INT006-3 (line 657) to require/record browser path/version/SHA-256 (or shim hash), API probe, and live PDF/Office results.
- Version header bumped to v4 and prior v3 SHA-256 recorded (line 488).

Not addressed: WARN F-INT006-12 and prior WARN/NITs (F-INT006-04..10) as instructed. No product code, tests, `.hai` or devlogs edited by this revision; only `spec.md` and ignored spec-loop evidence changed.
