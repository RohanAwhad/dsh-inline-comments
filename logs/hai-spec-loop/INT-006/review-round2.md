# INT-006 spec review — round 2

**Role:** SPEC_REVIEWER (fresh independent reviewer; writer summary not used).
**Verdict:** **PASS**
**Spec:** `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup/spec.md` (INT-006 Version 2, lines 486–653)
**Reviewed spec SHA-256:** `0fa09d694ec73436620075b546de51a2053127f6712d6869154ee902750fcbeb`
**Preserved prefix (lines 1–484) SHA-256:** `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`
**State:** `.hai/state.yaml` SHA-256 `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`, `captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`
**Authority:** `.hai/state.yaml` INT-006, DEC-015, INS-012–INS-013, H22/H23; prior INT-001–INT-005 contracts [DEC-005/INS-002 deferral preserved].

## Verified workspace, state, and preservation

- Ran `python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root <worktree>` before and after review: `source_root`, `worktree_root`, `branch=hai/INT-006-scroll-popup`, `base_commit=eb097dc95e569b7c1e062c511d6358cb03c0ac31`; `source_changes: []`.
- Ran state validator independently: `valid: 7 intents, 16 decisions, 15 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 32 evidence, 0 open questions`. State hash and `captured_through` match the spec header.
- `spec.md` is 653 lines. `git show HEAD:spec.md | sha256sum` = `29d01c17…`, equal to `head -n 484 spec.md | sha256sum`; prior bytes are preserved exactly. `git diff --stat` shows only `spec.md` (+169 lines); no product code, tests, `.hai`, or devlogs changed. No commits/pushes.
- Baseline independently rerun with `CHROME_BIN=/usr/bin/google-chrome npm test`: **107 tests, 107 pass, 0 fail/cancelled/skipped/todo** (9/21/17/8/8/44). Pins verify (`sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256`: both OK). Installed DSH `0.3.0-rc.5`; Node v24.24.0 default, v24.21.0 at the stated mise path; Chrome `/usr/bin/google-chrome`; `dsh --profile web` supports `--port`, `--no-open`, `--host`.
- Prior inputs exist: commit `51c4a845`, commit `5347c1f`, `origin/pr-evidence/int-004-links-f5ca4410` (16 tests), `origin/pr-evidence/int-005-file-math` (12 tests); `INT-003-rendered.test.mjs` has 8 tests (16 for rc2/rc5). Prior suite counts 4/7 and 5/4/18/6 match. `shasum` exists on Linux; `sandbox-exec` is absent and is covered by SD-027's OS-network-wrapper substitution.
- `logs/hai-spec-loop/INT-006/probe-old-uc002-geometry.log` reproduced the old fixture geometry: selection y=101..116; preview body clip top=76, scrollHeight=1953/clientHeight=884; after pad + `scrollTop=100`, selection y=1..16, wholly above the clip. `probe-old-uc002-client-id.log` shows the old fixture fails only on `@rohanawhad/dsh-inline-comments`; current `package.json`/`build.mjs`/`test/bundle.test.ts` confirm the released id and unchanged source (`dsh-inline-comments`).
- Old-pin fallback probe verified public npm 0.2.0-rc.2/0.2.1-rc.5 hashes, `pinnedBrowserSource` compilation with old line offsets, required INT-004/005 pin shape strings, and the React 19.2.8 fixture-deps tree digest `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28`.

## Round-1 blockers — verified resolved

**F-INT006-01 (resolved).** SD-027 (line 554), I-013 (line 580), Escalations (line 559) and G-INT006-2 (line 651) now explicitly authorize run-owned-copy-only replacement of the prior client-id/registration expected string `@local/dsh-inline-comments` with `@rohanawhad/dsh-inline-comments`. I independently found every old-id occurrence and mapped it to the authorization:

- Staged from prior-inputs: `logs/hai-build-loop/INT-003/prior-inputs/M1-r1/browser-host.js:85`, `M2-r1/oracle.mjs:21`, `M1-codec.test.mjs:73` — all named.
- Extracted from commit `51c4a845`: `INT-002-M1-codec.test.mjs:104`, `INT-002-M2-reviewer/oracle.mjs:21`, `INT-002-M2-reviewer/browser-host.js:85` — all named. (The commit also has `M1-r1/browser-host.js:85`, but the wrapper does not extract that path; the prior-inputs/current M1-r1 browser-host files are named.)
- INT-004 runner line 360 and INT-005 runner line 742 — both named.
- Current `logs/hai-build-loop/M1-r1/browser-host.js:85` and `INT-002-M2-reviewer/browser-host.js:85` are also named.
- Only the identity string/registration assertion changes; `source` stays `dsh-inline-comments`; every behavioral assertion is preserved and diffs/hashes must be recorded. No contradiction with the released package/client id.

**F-INT006-02 (resolved).** SD-027 and I-013 now explicitly allow run-owned-copy-only remapping of ONLY the historical `SEALED_CLIENT_SHA256` constants in the INT-004/INT-005 runners (and optional `INT004_CLIENT_SHA256`/`INT005_CLIENT_SHA256` env expectations) to the final sealed `INT006_CLIENT_SHA256`, preserving every behavioral assertion. Verified: INT-004 runner constant `9e2ac115…` at line 19; every other use (lines 56, 57, 508, 727, 730) derives from that constant. INT-005 runner constant `53b3684b…` at line 18; every other use (lines 93, 94, 883, 1149, 1152) derives from that constant. No other hardcoded client digest exists in either runner; INT-003-rendered uses env `INT003_CLIENT_SHA256`, not a hardcoded digest. The 16+12 cases become executable on the final sealed client without touching behavioral assertions.

**F-INT006-03 (resolved).** I-013 lines 582–610 replace the old `M2-sidebar.test.mjs` UC-002 scroll-dismissal step with hidden-not-dismissed assertions and the true geometry comment ("selection y≈1..16 wholly above the preview clip (top 76)"). The snippet:

- uses `.dic-selection button`, matching the `button(p)` oracle helper (`oracle.mjs:6`);
- calls `settle(p)` (three rAFs, `oracle.mjs:5`) after `scrollTop=100`;
- asserts no editor, no draft/send state change, and `actionHit() === false`, where `actionHit` accepts any compliant hiding approach (unmounted, `display:none`, `visibility:hidden`, opacity/zero-size, or not hit-tested at stale position);
- scrolls back to `scrollTop=0`, waits for the same one Add, asserts existence, visibility/hittability, no editor, and unchanged state — no new selection gesture.
- The false "still visible" premise is gone; the geometry matches the independent probe. Pending selection retention is proven observably by restoration without a new gesture (the `state(p)` helper tracks session/draft/writes/sends, not the pending record itself). No stale painted/clickable action can pass.

## Remaining findings (non-blocking)

| ID | Category | Block/defer | Affected | Evidence / impact | Correction |
|---|---|---|---|---|---|
| F-INT006-04 | WARN | defer | G-INT006-4 (line 653); non-goals line 494 | INS-013/H22 require draft PR → review/babysit → main, which needs commits/pushes; G-INT006-4 still says "does not … commit or push on its own." Ambiguous, no feature impact. | Rewrite to allow commits/pushes only in the INS-013 flow; no other commits/pushes; no package version bump (lead after both PRs merge). |
| F-INT006-05 | WARN | defer | R-029 (line 504), SD-025 (line 552) | Human authority (INT-006/DEC-015) fixes observable liveness/neutrality, not capture-phase/rAF/no-polling mechanics. Trace overstates authority; no behavioral blocker. | Keep observable contract in R-029; leave mechanics in SD-025 or label them agent-owned implementation constraints. |
| F-INT006-06 | WARN | defer | R-025 (line 500), F-022 (line 528), T-011 (line 576), I-012 line 578, I-014 line 614 | R-025/F-022 include page/window scroll, but no named test/use-case sentence requires a page/window scroll case. Gate can pass with it missing. | Add explicit page/window scroll coverage (offscreen/restore) to T-011/I-012/I-014, or narrow R-025/F-022 as an SD choice. |
| F-INT006-07 | WARN | defer | SD-027 (line 554), I-013 line 580; `pin-staging-probe.log` | Fallback is now described and probed, but the actual INT-003 pin inputs/constant (`logs/hai-build-loop/INT-003/fixture-primitives/pinned-components.mjs` `PIN_SHA256`, and the `logs/hai-spec-loop/INT-003/pins/*` directory read by it) are still not named in SD-027. The probe log's statement that INT-003 has a `pins.sha256` manifest remains inaccurate (only INT-004/INT-005 have manifests; INT-003 uses `PIN_SHA256` + pin files). No gate-blocking evidence found; public-npm reconstruction was probed successfully. | Name the exact missing pin files and `PIN_SHA256` update in SD-027/I-013 and correct the probe-log sentence; keep the "blocked gate if shape predicates fail" rule. |
| F-INT006-08 | NIT | defer | R-025–R-029 trace cells (lines 500–503) | This file contains R-003–R-020 only; R-021–R-024 are sibling INT-007 requirements. Reference is editorial only. | Scope preservation traces to R-001/R-003–R-020, or state R-021–R-024 are reserved for INT-007. |
| F-INT006-09 | WARN | defer | SD-027 line 554, I-013 line 580; tracked `logs/hai-build-loop/INT-003-prior-behavior.sh:38,40,42,45` | Linux has no `sandbox-exec` (explicitly substituted by SD-027) but also GNU `cp` rejects `cp -cR`; the tracked replay wrapper uses `cp -cR` four times. The new INT-006 wrapper can stage natively and the spec broadly authorizes Linux/environment staging, so this is not blocking, but if the wrapper executes a run-owned copy of the old script the `cp -R` substitution is not explicitly listed with the environment adaptations. | In SD-027/I-013, explicitly list Linux-equivalent staging-command substitutions (e.g. `cp -cR`→`cp -R`) as recorded run-owned-copy environment staging when prior wrappers are executed. |
| F-INT006-10 | NIT | defer | SD-027 line 554 | Current `logs/hai-build-loop/INT-002-M1-codec.test.mjs:104` and `INT-002-M2-reviewer/oracle.mjs:21` still contain the old id but are not named. Neither is staged/used by I-013 (archived/prior-inputs copies are), so no gate impact. | Name them too if any new or future runner reuses the current fixtures. |

## Verified trace coverage

| Authority | Spec coverage | Result |
|---|---|---|
| INT-006 (state lines 306–310) | Purpose/outcome; R-025–R-029; F-022–F-024; UC-037–UC-042; G-INT006-1..3 | Covered: Add stays available/anchored during scroll; hidden-not-dismissed offscreen; invalidation only on selection/owner/content changes; installed-host scope is rc.5. Page/window scroll clause remains a WARN (F-INT006-06). |
| DEC-015 (312–314) | R-025–R-029, SD-023–SD-026, F-022–F-024 | Covered: native Quote unchanged; dismiss only invalid/owner change; hide-not-dismiss interpretation is agent-owned SD-023. |
| INS-012 (316–318) | T-011; I-012–I-014; G-INT006-1..3 | Covered: independent spec/build review, unit/browser/live on installed rc.5 host, headless Playwright, loop until green with no regressions. |
| INS-013 (319–321) | Non-goals line 494; G-INT006-4 | Draft PR/code-review/babysit-to-main and lead-only version bump covered; delivery wording remains WARN F-INT006-04. |
| H22/H23 (181–190) | Purpose, scope, native Quote requirement | H22 authorizes the flow; H23 records scroll loss and native Quote staying. INT-007 chip/link scope explicitly excluded. |
| Prior INT-001–INT-005 contracts | Prefix bytes; R-008/DEC-005/INS-002 deferral; prior replay | Prefix hash matches exactly; R-008/UC-014 unchanged; all 88 prior cases and counts mapped; only authorized run-owned adaptations. R-021–R-024 citation is NIT F-INT006-08. |
| ASM/SD/UC/test trace | ASM-001 unchanged; SD-023–SD-028; flows/use cases/tests/gates | ASM-001 remains soft with no INT-006 consequence; SDs scoped and reversible; R-025–R-029 traces are real except R-029's over-broad mechanics WARN. UC-037–UC-042 and T-011/I-012–I-014 cover happy paths, offscreen/partial, invalidation, stale click, native parity, cleanup. |
| Linux gates / prior replay | T-011/I-012/I-013/I-014; pins/fallback | Baseline 107 pass; Node v24.21.0/Chrome/shasum present; branches/commits present; pin fallback probed. Remaining staging clarity in F-INT006-07/09; no unsatisfiable gate. |

## Independent commands run (round 2)

```text
python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root <worktree>
npm --prefix .hai run validate-state -- state.yaml
wc -l spec.md; sha256sum spec.md .hai/state.yaml; head -n 484 spec.md | sha256sum
CHROME_BIN=/usr/bin/google-chrome npm test                    # 107 pass, 0 fail
sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256           # both OK
git show HEAD:spec.md | sha256sum                             # 29d01c17…
git rev-parse --verify 51c4a845 5347c1f origin/pr-evidence/int-004-links-f5ca4410 origin/pr-evidence/int-005-file-math
rg/count prior runner tests (16/12/8; 8/7/5/4/18/6) and old-id/seal occurrences
dsh --profile web --help; node --version; /usr/bin/google-chrome --version; shasum/sandbox-exec probe
```

## PASS evidence and conclusion

All three round-1 SPEC_BLOCKER findings (F-INT006-01..03) are fixed in the specification itself, not merely reworded: the client-id adaptation names every old-id file staged by I-013 and limits the edit to that identity string; the sealed-client constants are explicitly remappable only in run-owned copies with all behavioral assertions preserved; and the adapted UC-002 step is implementation-neutral, matches the measured geometry, checks hidden/not-hittable state and scroll-back restoration, and removes the false visibility premise.

State, prefix, hashes, worktree verification, validator, baseline tests, pins, prior evidence branches/commits/counts, and fallback probes all check out. No HUMAN_ESCALATION or SPEC_BLOCKER remains. F-INT006-04..10 are WARN/NIT follow-ups and do not block the MVP or any mandatory gate. Verdict: **PASS**.
