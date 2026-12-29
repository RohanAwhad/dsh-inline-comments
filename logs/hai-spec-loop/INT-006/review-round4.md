# INT-006 spec review — round 4

**Role:** SPEC_REVIEWER (fresh independent reviewer; round 4; writer summary not used).
**Verdict:** **PASS**
**Spec:** `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup/spec.md` (INT-006 **Version 4**, lines 486–658)
**Reviewed spec SHA-256:** `5893b56e3aecc8c88ccdcf0b466d39466887cb8eb5001d26a7b9be176fb5647c`
**Preserved prefix (lines 1–484) SHA-256:** `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`
**State:** `.hai/state.yaml` SHA-256 `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`, `captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`
**Authority:** `.hai/state.yaml` INT-006 (306–310), DEC-015 (312–314), INS-012–INS-013 (316–321), H22/H23 (181–190); prior INT-001–INT-005 contracts preserved in lines 1–484.

## Verified workspace, state, preservation, and current status

- Ran `python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root <worktree>` before and after the audit: `source_root` / `worktree_root` / `branch=hai/INT-006-scroll-popup` / `base_commit=eb097dc95e569b7c1e062c511d6358cb03c0ac31`, `source_changes: []` (`probe-round4-evidence.log`; `verify-round4-after.json`).
- Branch HEAD is `c1de894a8d90512494b7208c9c974fd635c1dcf5` (`docs: approve scroll-stable comment action spec`). The working-tree v4 spec revision is uncommitted. The only spec-loop change is `spec.md`; the worktree also contains **builder product/test changes** that were present before this review and were not edited or reviewed here: `M client.js`, `M src/client.tsx`, `M src/selection.ts`, untracked `test/scroll.test.ts`. No `.hai`, `package.json`, lockfile or devlogs change (`git diff --stat HEAD -- .hai package.json package-lock.json devlogs.md` empty).
- Ran the state validator independently: `valid: 7 intents, 16 decisions, 15 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 32 evidence, 0 open questions`; state SHA-256 and `captured_through` match the spec header.
- `spec.md` is 658 lines; `head -n 484 spec.md | sha256sum` is `29d01c17…`; `git diff HEAD -- spec.md` is only **15 insertions / 10 deletions**, all within the INT-006 section (v2→v4 combined; the v3→v4 delta is the version line, SD-029, Escalations live clause, I-014, command block live invocation and G-INT006-3). No changes to lines 1–484, no prior-intent contract rewrite, no `.hai` or version changes.
- `sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256`: both OK.
- Installed DSH is `0.3.0-rc.5`; `@deepseek-ai/dsh-client-ui-sidebar-documentpreview` is `0.3.0-rc.5`; package version remains `0.1.0` with no `package.json` diff.

## F-INT006-11 — resolved

The round-3 SPEC_BLOCKER was that I-014/G-INT006-3 mandated Chrome 144 for live verification while the installed DSH 0.3.0-rc.5 PDF/Office previews depend on `Map.prototype.getOrInsertComputed`, which that Chrome lacks. The v4 revision resolves it as follows.

### Spec coverage is present and correctly scoped

- **SD-029 (line 556)** authorizes, for **any I-014 live browser context that can load a DSH PDF or Office preview (or the whole live run)**, the hash-verified Chrome-for-Testing `/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome` (`148.0.7778.96`, SHA-256 `adc1c21ceed5c2a67184766376fe816ac03e556cc0ca3f782e8212235fe05c6f`), with pre-run file-hash and `typeof Map.prototype.getOrInsertComputed === 'function'` verification. The documented hash-recorded standards-equivalent shim is permitted **only** if the binary is unavailable, hash-mismatched or lacks the API, and must preserve all live assertions, native Quote behavior, the real isolated host and cleanup boundaries. No DSH, product, pin or package change.
- **I-014 (line 615)** states the same primary binary/version/hash and API check for any live context that can load an installed DSH PDF/Office preview, with the same fallback conditions, and allows either (a) `CHROME_BIN` = CfT for the whole live run or (b) `/usr/bin/google-chrome` for non-PDF checks plus the `INT006_CFT_CHROME` path for PDF/Office checks. It requires recording browser path/version/SHA-256 (or shim hash) and live PDF/Office results.
- **Escalations (line 560)** authorizes the live PDF/Office Chrome-for-Testing selection/fallback under SD-029 alongside the rendered-case prior-replay selection, while preserving all assertions.
- **Command block (lines 640–643)** passes `INT006_LIVE=1`, `CHROME_BIN='/usr/bin/google-chrome'` and `INT006_CFT_CHROME='/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome'` to the live runner.
- **G-INT006-3 (line 657)** requires live PDF/Office checks on the hash-verified CfT `148.0.7778.96` browser (or the documented SD-029 fallback shim), with browser path/version/SHA-256 and API probe recorded.
- **SD-027 (line 554) / I-013 (line 581) / G-INT006-2 (line 656)** retain the v3 rendered-case-only CfT authorization for I-013 item (2)'s 16 cases and `/usr/bin/google-chrome` for prior suites (1), (3), (4). The v3 fixes (rendered-case browser and stale INT-004 chip negative) remain intact and are not weakened by v4.

### Independent factual verification

- The CfT binary exists and is executable; its SHA-256 is exactly `adc1c21ceed5c2a67184766376fe816ac03e556cc0ca3f782e8212235fe05c6f`; `--version` reports `Google Chrome for Testing 148.0.7778.96`. Playwright launched with that executable reports browser version `148.0.7778.96` and `typeof Map.prototype.getOrInsertComputed === 'function'`.
- `/usr/bin/google-chrome` is `144.0.7559.96` (SHA-256 `a75e953f…b7b22f`) and returns `undefined` for the same API. Evidence: `logs/hai-spec-loop/INT-006/probe-round4-cft.log` (independent round-4 probe).
- Installed DSH `0.3.0-rc.5` package: `lib/client.pdf.js` contains **40** occurrences of `getOrInsertComputed`; `lib/client.js` lazy-loads it with `require.async('./client.pdf.js')`; Office converted previews register the shared PDF body through `sidebar.right.tab.document.office.pdf` (`src/client/office/index.ts:70,79` with `LazyPdfBody`); a search of the installed DSH tree found no global `Map.prototype.getOrInsertComputed` assignment/polyfill. Evidence: `probe-round4-evidence.log`.
- The concrete failure was already demonstrated by the build diagnostics on Chrome 144 (`failed: this[#methodPromises].getOrInsertComputed is not a function`, `logs/hai-build-loop/INT-006/diagnostic-rendered-rc2-getOrInsertComputed.log:3,6`). The new primary path uses a browser where the method exists.
- The rendered runner genuinely consumes `CHROME_BIN` (`logs/hai-build-loop/INT-003-rendered.test.mjs:142`); INT-004 still has 16 top-level tests.

### Consistency assessment

- Primary path, binary path, version and SHA-256 are identical across SD-027, SD-029, I-014, the command block and G-INT006-2/3.
- Fallback trigger conditions (`unavailable` / `hash-mismatched` / `API-missing` or `lacks the API`) are consistent across SD-027, SD-029 and I-014; fallback scope preserves pins/assertions/offline (replay) or live assertions/native Quote/isolated host/cleanup (live), and is hash-recorded.
- Chrome 144 remains explicitly authorized only for non-PDF live checks and prior suites (1), (3), (4); PDF/Office live checks and I-013 item (2) must use CfT (or the authorized fallback). No live context that loads a PDF/Office preview may silently use Chrome 144.
- No HUMAN_ESCALATION: this is a reversible verification-environment agent choice under INS-012's live verification instruction, recorded as SD-029 with explicit conditions and evidence requirements; it does not change human-approved product behavior.
- No remaining SPEC_BLOCKER: the blocker's concrete failure mode is addressed by the authorization and the exact current host environment satisfies the primary path.

## Full v4 delta re-audit (no new HUMAN_ESCALATION / SPEC_BLOCKER)

- **Authority trace:** R-025–R-029 remain traced to INT-006/DEC-015/INS-012. SD-029 is an agent-owned verification-environment decision traced to I-014/G-INT006-3/UC-042, not a normative human requirement. No new normative `R-*` or fake trace was added. No new `ASM-*`; ASM-001 remains a soft INT-005 residual with no INT-006 consequence. `INS-013` delivery/version-bump authority is unchanged.
- **Prior prefix preservation:** lines 1–484 hash exactly to `29d01c1778…`, so INT-002 v2, INT-003 v4, INT-004 v6 and INT-005 v13 remain byte-preserved. Only the INT-006 section changed.
- **Native Quote neutrality:** R-029, SD-026, I-014 and G-INT006-3 continue to require that DSH's native Quote text bar/DOM/handlers are not intercepted, suppressed, replaced or depended on; SD-029's fallback preserves native Quote behavior. No new plugin hook or DSH edit is authorized.
- **Prior replay CfT/Chrome/adaptations:** SD-027 and I-013 keep the v3 rendered-case CfT path, the stale INT-004 `file-chip-button` → `ordinary-button` adaptation, the client-id expected-string substitution, the sealed-client digest remap and the one superseded UC-002 scroll step; all other cases/assertions remain preserved and adaptations are diff/hash-recorded. G-INT006-2 still requires the exact per-suite counts (I-003 4/4, I-004 7/7, I-005 5/4/18/6, rendered 8/8 + 8/8, INT-004 16/16, INT-005 12/12).
- **Isolation/cleanup:** SD-028 and I-014 require a temporary `DSH_HOME`/profile, sealed worktree plugin link, dedicated loopback port other than `3080`, `--no-open`, isolated fixture workspace, disposable session/browser profile, served-byte verification, and cleanup plus confirmation that the user's `3080` GUI/profile/main checkout were untouched. SD-029's fallback preserves the real isolated host and cleanup boundary.
- **No version bump:** `package.json` stays `0.1.0`; no dependency/peer/engines change; G-INT006-4/INS-013 reserve the version bump to the lead after both bug-fix PRs merge.
- **No sibling INT-007 scope:** non-goals explicitly exclude the INT-007 rendered-link/chip selection bug and forbid altering its scope, tests or files; I-014 requires marking it out of scope rather than silently skipping it. The v4 delta adds no INT-007 behavior or assertions.
- **Escalations:** `None unresolved`; DEC-015 settles the active scroll contract, and no human-authority or R-008 deferral change is requested.

## Remaining findings (non-blocking)

### F-INT006-12 — WARN — exact command block still unconditionally requires the CfT binary

- **Affected spec:** command block line 636 (with SD-027's fallback at line 554, I-013 line 581 and I-014 line 615).
- **Evidence/impact:** The `sha256sum` equality test for the CfT binary runs under `set -euo pipefail` before the wrapper; if the CfT binary were unavailable or hash-mismatched, that line would fail before the authorized fallback path could run. The current host has the exact binary/hash/API, so the primary path is executable and the gate is not blocked.
- **Block/defer:** defer (non-blocking on this host).
- **Correction (optional):** make the CfT hash check conditional on taking the CfT primary path, or document the fallback command variant (verify the shim hash instead) while keeping the fallback constraints.

### F-INT006-13 — NIT — contingency wording in I-014 / G-INT006-3

- **Affected spec:** I-014 line 615; G-INT006-3 line 657.
- **Evidence/impact:** I-014 calls the live fallback a "fixture-page shim" while SD-029 defines it as a shim on the live PDF/Office page; G-INT006-3 says "browser path/version/SHA-256 and API probe recorded" without restating "or shim hash" for the fallback. The normative fallback authorization and shim-hash evidence requirement are explicit in SD-029/I-014, so this is editorial only.
- **Block/defer:** defer (non-blocking).
- **Correction (optional):** harmonize "fixture-page shim" with "live PDF/Office page shim" and add "(or shim hash; record the failed CfT probe)" to the G-INT006-3 evidence clause.

Prior round-2 WARN/NIT findings F-INT006-04 through F-INT006-10 remain unchanged and non-blocking; no new evidence makes them blocking. No HUMAN_ESCALATION or SPEC_BLOCKER findings remain.

## Verified trace coverage

| Authority | Spec coverage | Result |
|---|---|---|
| INT-006 (`state.yaml:306–310`) | Purpose/outcome; R-025–R-029; F-022–F-024; UC-037–UC-042; G-INT006-1..3 | Covered; scroll liveness, hidden-not-dismissed placement and live verification now consistent with the installed host. |
| DEC-015 (`312–314`) | R-025–R-029; SD-023–SD-026; F-022–F-024 | Covered; native Quote neutrality, no dismissal on pure scroll and invalidation rules unchanged. |
| INS-012 (`316–318`) | T-011; I-012–I-014; G-INT006-1..3 | Covered; live verification is executable with SD-029's hash-verified CfT browser and fallback conditions. |
| INS-013 (`319–321`) | Non-goals; G-INT006-4 | Covered; delivery/version-bump authority unchanged (prior WARN F-INT006-04 remains disclosed). |
| H22/H23 (`181–190`) | Purpose, scope, native Quote evidence | Covered; INT-007 scope remains excluded. |
| Prior INT-001–INT-005 contracts | Lines 1–484 bytes; prior replay; DEC-005/INS-002 deferral; DEC-013 chip behavior | Prefix hash verified; prior contracts preserved; only authorized run-owned adaptations. |
| ASM-001 (`361–366`) | Assumptions / agent decision log | Remains soft, unchanged, no INT-006 consequence. |
| SD-029 verification choice | SD-029; I-014; Escalations; command block; G-INT006-3 | Scoped, reversible, hash/API/evidence-qualified agent decision; no untraced normative requirement. |

## Independent commands/probes run (round 4)

```text
python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root <worktree>
npm --prefix .hai run validate-state -- state.yaml
wc -l spec.md; sha256sum spec.md .hai/state.yaml; head -n 484 spec.md | sha256sum
git show HEAD:spec.md | sha256sum; git diff --stat HEAD -- spec.md; git diff HEAD -- spec.md
git status --porcelain=v1
sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256
ls -l <CfT binary>; sha256sum <CfT binary>; <CfT binary> --version
/usr/bin/google-chrome --version; sha256sum /usr/bin/google-chrome
Playwright evaluate typeof Map.prototype.getOrInsertComputed on CfT 148 and system Chrome 144
inspect installed DSH/documentpreview package versions, client.pdf.js occurrences, lazy load, office.pdf slot, global polyfill search
check rendered runner CHROME_BIN usage and INT-004 top-level test count
```

## PASS evidence and conclusion

- Workspace identity verified before and after; `source_changes: []`.
- Spec SHA-256 `5893b56e…`; preserved prefix SHA-256 `29d01c17…`; state SHA-256 `c116ca1c…` with `captured_through: 2d4fbb6d…`; state validator clean; pins valid.
- The v3/F-INT006-11 fix is applied with consistent scope across SD-027, SD-029, I-014, Escalations, command block and G-INT006-2/3; the binary exists with the exact pinned hash/version and API; system Chrome 144 lacks the API; installed DSH 0.3.0-rc.5's PDF/Office preview path really uses the API; fallback is conditional, hash-recorded and bounded; no DSH/product/version/scope change.
- Full v4 delta re-audit found no HUMAN_ESCALATION or SPEC_BLOCKER. Remaining WARN/NIT items (F-INT006-12, new F-INT006-13 and prior F-INT006-04..10) are non-blocking.

**Verdict: PASS.**
