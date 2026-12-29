# INT-006 spec review — round 3

**Role:** SPEC_REVIEWER (fresh independent reviewer; round 3; writer summary not used).
**Verdict:** **FAIL**
**Spec:** `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup/spec.md` (INT-006 **Version 3**, lines 486–655)
**Reviewed spec SHA-256:** `3e56ce118e70703dc43c948ba385b8747cbadb31f1662eb15949c69b7139d605`
**Preserved prefix (lines 1–484) SHA-256:** `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`
**State:** `.hai/state.yaml` SHA-256 `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`, `captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`
**Authority:** `.hai/state.yaml` INT-006, DEC-015, INS-012–INS-013, H22/H23; prior INT-001–INT-005 contracts preserved (INT-005 DEC-013 is the later, specific approved chip behavior).

## Verified workspace, state, preservation, and current status

- Ran `python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root <worktree>` before and after the audit: `source_root`, `worktree_root`, `branch=hai/INT-006-scroll-popup`, `base_commit=eb097dc95e569b7c1e062c511d6358cb03c0ac31`; `source_changes: []`. Branch HEAD is `c1de894a8d90512494b7208c9c974fd635c1dcf5` (`docs: approve scroll-stable comment action spec`), which contains the **v2** approved spec (`0fa09d694ec73436620075b546de51a2053127f6712d6869154ee902750fcbeb`), spec-loop evidence and `devlogs.md`. The working-tree **v3** revision is uncommitted.
- Ran state validator independently: `valid: 7 intents, 16 decisions, 15 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 32 evidence, 0 open questions`; state SHA-256 and `captured_through` match the spec header.
- `spec.md` is 655 lines; its 484-line prefix hashes to `29d01c17…`; `git diff HEAD -- spec.md` is only **8 insertions / 6 deletions**, all within the INT-006 section (version header, SD-027, Escalations, I-013, command block, G-INT006-2). No changes to lines 1–484, no `.hai`, devlogs or prior-intent spec changes.
- Current uncommitted product/test changes from the build loop are present and were **not** made by this spec revision: `client.js` (`caa5d1669bef729d696f67f8416efa16960cb01ea63e55b25544f31769f44380`), `src/client.tsx`, `src/selection.ts`, and untracked `test/scroll.test.ts`. `spec.md` is the only spec-loop delta; ignored spec-loop evidence includes `round2-fixes.md`, `final-checks-round3.log`, `chrome-ct-probe.log` and `probe-round3-cft.log`. Reviewer made no commits/pushes and edited only ignored evidence under `logs/hai-spec-loop/INT-006/`.
- Independently re-ran `CHROME_BIN=/usr/bin/google-chrome npm test` on the current worktree: **116 tests, 116 pass, 0 fail/cancelled/skipped/todo** (prior baseline 107 plus 9 new scroll tests). Pins verify (`sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256`: both OK). Installed DSH `0.3.0-rc.5`; Node v24.24.0 / v24.21.0; Chrome `/usr/bin/google-chrome` `144.0.7559.96` (SHA-256 `a75e953f…b7b22f`); CfT `/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome` `148.0.7778.96` (SHA-256 `adc1c21c…5fe05c6f`). Evidence: `logs/hai-spec-loop/INT-006/probe-round3-cft.log`.

## Build-loop SPEC_CHANGE_REQUESTED fixes — verified with the requested narrow scope

### F-INT006-02 (build-loop) — resolved

- SD-027 (line 554), I-013 (line 580 + trailing paragraph line 612), Escalations (line 559), G-INT006-2 (line 653) and the command block (lines 635–636) now authorize/require, **for I-013 item (2)'s 16 `INT-003-rendered.test.mjs` cases only** (8 on rc2, 8 on rc5), the hash-verified real Chrome-for-Testing path `/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome` (`148.0.7778.96`, SHA-256 `adc1c21ceed5c2a67184766376fe816ac03e556cc0ca3f782e8212235fe05c6f`), with the file hash and `typeof Map.prototype.getOrInsertComputed === 'function'` verified before running.
- Independent verification: the binary exists; its SHA-256 is exactly `adc1c21c…`; it reports `Google Chrome for Testing 148.0.7778.96`; Playwright (`/home/rohan/…/.hai/node_modules/playwright`) evaluating that binary returns `function` for `Map.prototype.getOrInsertComputed`. System Chrome 144 returns `undefined` for the same probe. The binary also launches with the rendered runner's exact Playwright args. Evidence: `probe-round3-cft.log`; `chrome-ct-probe.log`.
- The rendered runner really consumes `CHROME_BIN` (`logs/hai-build-loop/INT-003-rendered.test.mjs:142`), has 8 top-level tests (16 across rc2/rc5), and its pins/fixtures/behavior assertions are not changed by this path. The spec states no pin, fixture or behavior assertion change is allowed for the compatibility path; only the browser executable is selected.
- `/usr/bin/google-chrome` is retained for the other prior suites (I-013 items (1),(3),(4) and the stage sentence) and for I-012; the Chrome-for-Testing path is scoped to I-013 item (2). The fallback is a documented standards-equivalent compatibility shim, allowed only if the specified binary is unavailable/hash-mismatched/API-missing, hash-recorded, installed in the fixture page before pinned PDF code, preserving pins/assertions/offline boundary. Records of browser path/version/SHA-256 or shim hash and 8/8 per pin are required. **No HUMAN_ESCALATION issue; this is a reversible verification-environment agent choice.**
- The concrete failure this addresses is real and independently corroborated: the reconstructed public DSH 0.2.0-rc.2/0.2.1-rc.5 PDF pins call the API (diagnostic `this[#methodPromises].getOrInsertComputed is not a function` on Chrome 144; `diagnostic-rendered-rc2-getOrInsertComputed.log:3,6`; `reviewer-chrome-api-probe.log`). The new primary path uses a browser where the API is present.

### F-INT006-03 (build-loop) — resolved

- SD-027 (line 554), I-013 item (3) and (c) (line 580), Escalations (line 559) and G-INT006-2 (line 653) authorize the one run-owned-copy adaptation of the stale `file-chip-button` negative control: replace its fixture `<p>Before <button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="src/app.ts">${iconX3}src/app.ts</button> after</p>` with the genuinely non-chip `<p>Before <button type="button" title="src/app.ts">src/app.ts</button> after</p>`, rename the case label to `ordinary-button` (descriptive title words may be updated for honesty), keep `expectNoAdd`/the no-Add assertion and every other control/assertion unchanged; alternatively assert the INT-005-approved one-Add behavior for the valid chip, choosing one deterministic diff.
- Independent checks: the quoted stale fixture is exactly the runner's `runCase('file-chip-button', …)` at `origin/pr-evidence/int-004-links-f5ca4410:logs/hai-build-loop/INT-004-links.test.mjs:1092`; the runner has exactly 16 top-level tests (other 15 unchanged); the fixture is the only `file-chip-button` label in the file. The replacement is genuinely non-chip: `src/selection.ts` defines `CONTROL` including `button` and `validChip` requires the `_fileMention_1ypvv_85` class, leading icon, exact attributes/grammar and allowed placement. A plain `<button type="button" title="src/app.ts">src/app.ts</button>` fails `validChip`, so the existing exclusion path still rejects it and `expectNoAdd` remains the correct assertion. INT-005 DEC-013 (state lines 292–294) makes the *valid* file-link chip commentable, which is why the old negative expectation is stale; the alternative one-Add assertion keeps that approved behavior and does not weaken it. The INT-005 suite remains 12/12 in the build diagnostics (`diagnostic-int005-file-math.log`), and the component suite covers both chip positives and malformed-chip/button negatives (116/116 above).
- The spec preserves the 16-test count, the other 15 top-level tests, all other negative controls, and requires exact adaptation diff/hash recording. This does not add INT-007 scope and does not change product behavior or prior human authority.

## Remaining findings

### F-INT006-11 — SPEC_BLOCKER — I-014 live acceptance still mandates Chrome 144, which cannot render the installed DSH 0.3.0-rc.5 PDF/Office previews

- **Affected spec:** I-014 (line 614), command block live command (line 640), G-INT006-3 (line 654); SD-027's new browser compatibility clause (line 554) is explicitly scoped to the prior-replay rendered cases only.
- **Authority/evidence:** INS-012 requires live browser verification on the installed DSH host; UC-038/UC-042 and I-014 require real PDF/Office document-preview verification.
  - The installed DSH is `0.3.0-rc.5`; its single installed `@deepseek-ai/dsh-client-ui-sidebar-documentpreview` package is `0.3.0-rc.5`. Its `lib/client.js` lazy-loads `./client.pdf.js` (`require.async('./client.pdf.js')`); Office converted previews register through the shared PDF body (`src/client/office/index.ts:80`, `sidebar.right.tab.document.office.pdf`).
  - `lib/client.pdf.js` contains **40** occurrences of `getOrInsertComputed`. Its source map sources are `pdfjs-dist@6.3.289` `build/pdf.mjs` (17 occurrences) and `web/pdf_viewer.mjs` (7), with calls on native `Map` instances such as `this.#methodPromises.getOrInsertComputed(...)` and `this.#objs.getOrInsertComputed(...)`. There is no definition of the method anywhere in the installed DSH and no global `Map.prototype.getOrInsertComputed` polyfill (grep over installed DSH JS returns 0 files; the one `getOrInsertComputed` definition in the conversation client is a custom immutable-Map method, not native `Map`).
  - `/usr/bin/google-chrome` `144.0.7559.96` returns `undefined` for `Map.prototype.getOrInsertComputed`; Chrome-for-Testing `148.0.7778.96` returns `function` (independent Playwright probe in `probe-round3-cft.log`). This is the same missing API that broke the reconstructed 0.2.0-rc.2/0.2.1-rc.5 PDF pins in build finding F-INT006-02.
  - The v3 fix corrects only the 16 prior-replay rendered cases. I-014 still says `CHROME_BIN=/usr/bin/google-chrome`, and the exact command block line 640 still runs the live gate with `/usr/bin/google-chrome`. I-014 simultaneously requires "real document preview" and "PDF/Office" live behavior.
- **Impact:** On the required isolated real DSH `0.3.0-rc.5` host under mandated Chrome 144, opening a PDF (and an Office document routed through the shared PDF body) throws the missing-API error before any text layer/selection/scroll can be verified. G-INT006-3 cannot pass; the build loop will stall after G-INT006-2. The plugin's product code cannot fix this without a DSH/runtime change, which the spec forbids.
- **Block:** yes (spec).
- **Correction (agent-resolvable, no human decision):** Extend the hash-verified browser compatibility authorization to the live gate. For example, authorize the same verified Chrome-for-Testing `148.0.7778.96` binary for I-014 (whole live run, or at minimum the PDF/Office preview checks) with the same SHA-256 + `Map.prototype.getOrInsertComputed` verification and recorded path/version/hash; alternatively permit the documented hash-recorded standards-equivalent shim for the live PDF/Office page only if that binary is unavailable, preserving the real isolated host, all pins/assertions, native Quote checks and offline/cleanup boundaries. Update I-014, command block line 640, G-INT006-3 and the relevant SD scoping accordingly. Keep `/usr/bin/google-chrome` for the non-PDF live checks and the other prior suites if desired; do not change DSH, product code, pins or package versions.

### F-INT006-12 — WARN — exact command block unconditionally requires the CfT binary, contradicting the authorized fallback

- **Affected spec:** command block line 635; SD-027 fallback line 554; I-013 line 580.
- **Evidence/impact:** The new `test "$(sha256sum /home/rohan/.cache/…/chrome | …)" = "adc1c21c…"` runs under `set -euo pipefail`. If the CfT binary is unavailable or hash-mismatched, the exact command sequence fails at that line before the wrapper can use SD-027's authorized shim fallback. The current environment has the binary with the exact hash/API, so the primary path is executable; this affects only the contingency fallback.
- **Block/defer:** defer (non-blocking on this host).
- **Correction:** Make the CfT hash check conditional on taking the CfT primary path, or document the fallback command variant (check the shim hash instead) while keeping the fallback's pin/assertion/offline constraints.

### Prior round-2 WARN/NIT findings remain disclosed and non-blocking

F-INT006-04 (delivery wording vs INS-013 commit/push flow), F-INT006-05 (R-029 mechanics traced to human authority), F-INT006-06 (page/window scroll coverage not named), F-INT006-07 (INT-003 pin hash manifest/constant not named), F-INT006-09 (Linux `cp -cR` staging substitution not explicit), and NITs F-INT006-08 (R-021–R-024 citation) and F-INT006-10 (current fixture old-id paths) are unchanged. No new evidence makes them blocking; the v3 revision did not address them. They remain disclosed follow-ups, not reasons for this FAIL.

## Verified trace coverage

| Authority | Spec coverage | Result |
|---|---|---|
| INT-006 (`state.yaml:306–310`) | Purpose/outcome; R-025–R-029; F-022–F-024; UC-037–UC-042; G-INT006-1..3 | Behavior/scroll liveness/hidden-not-dismissed placement remain covered; the new v3 text does not alter them. Live gate is blocked by F-INT006-11. |
| DEC-015 (`312–314`) | R-025–R-029; SD-023–SD-026; F-022–F-024 | Native Quote neutrality, no dismissal on pure scroll, invalidation rules unchanged. |
| INS-012 (`316–318`) | T-011; I-012–I-014; G-INT006-1..3 | Unit/browser/live verification covered; F-INT006-11 blocks the live browser gate because the mandated browser cannot render the installed host's PDF/Office previews. |
| INS-013 (`319–321`) | Non-goals; G-INT006-4 | Delivery/version-bump authority unchanged; prior WARN F-INT006-04 remains. |
| H22/H23 (`181–190`) | Purpose, scope, native Quote evidence | Flow authorization and scroll-loss/native-Quote evidence covered; INT-007 scope remains excluded. |
| Prior INT-001–INT-005 contracts | Prefix bytes; prior replay; DEC-005/INS-002 deferral; DEC-013 chip behavior | Prefix hash verified; only authorized run-owned adaptations; the stale INT-004 chip negative is correctly reframed under later-approved DEC-013. |
| ASM/SD/UC/test trace | ASM-001 unchanged; SD-023–SD-028; flows/use cases/tests/gates | ASM remains soft; SDs scoped and reversible; v3 test adaptations are properly under SD-027/I-013/G-INT006-2. F-INT006-11 is a verification-gate gap, not a human-authority conflict. |
| Build-loop F-INT006-02/03 | SD-027, I-013, Escalations, command block, G-INT006-2 | Both requested fixes verified resolved in the spec with exact scope and evidence. |

## Independent commands/probes run (round 3)

```text
python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root <worktree>
npm --prefix .hai run validate-state -- state.yaml
wc -l spec.md; sha256sum spec.md .hai/state.yaml; head -n 484 spec.md | sha256sum
git show HEAD:spec.md | sha256sum; git diff --stat HEAD -- spec.md; git diff HEAD -- spec.md
CHROME_BIN=/usr/bin/google-chrome npm test                      # 116 pass, 0 fail
sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256             # both OK
sha256sum <CfT binary>; <CfT binary> --version
Playwright evaluate typeof Map.prototype.getOrInsertComputed on CfT vs Chromium-free system Chrome
grep getOrInsertComputed in installed DSH client.pdf.js and its source map
inspect installed DSH documentpreview package/version and client.js lazy PDF load
git show origin/pr-evidence/int-004-links-f5ca4410:logs/hai-build-loop/INT-004-links.test.mjs
```

## Evidence for the requested fixes and conclusion

The two build-loop SPEC_CHANGE_REQUESTED fixes are correctly implemented in the spec and independently verified: the CfT binary exists with the exact pinned hash/version and API, the exact rendered runner consumes `CHROME_BIN`, all pins/fixtures/assertions remain untouched, the fallback is narrowly scoped and hash-recorded, `/usr/bin/google-chrome` is retained for the other prior suites, and the stale INT-004 chip negative is adapted to a genuinely non-chip ordinary button with `expectNoAdd` and the other 15 tests preserved. State, prefix, hashes, validator, pins, baseline/current tests and worktree identity check out.

However, the full spec still has a **SPEC_BLOCKER**: the v3 browser compatibility fix was scoped only to the 16 prior-replay rendered cases, while I-014/G-INT006-3 still mandate Chrome 144 on the installed DSH 0.3.0-rc.5 host whose PDF/Office previews depend on `Map.prototype.getOrInsertComputed`. That live gate cannot pass as written. No HUMAN_ESCALATION is required; the blocker is agent-resolvable by extending the existing hash-verified browser/shim authorization to I-014 and recording the result. Verdict: **FAIL**.
