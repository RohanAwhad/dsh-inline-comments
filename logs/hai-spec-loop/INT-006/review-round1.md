# INT-006 spec review — round 1

**Role:** SPEC_REVIEWER (independent; writer summary not used).
**Verdict:** **FAIL**
**Spec:** `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup/spec.md` (Version 1, lines 486–633)
**Authority:** `.hai/state.yaml` INT-006, DEC-015, INS-012, INS-013; human evidence H22/H23; prior human-approved INT-001–INT-005 records (R-008 deferral preserved); INS-013 requires draft PR → code-review + babysit → main, with the lead bumping the package version after both bug-fix PRs merge.

## Verified workspace, state, and spec preservation

- `worktree.py verify --worktree-root ...` passed: `source_root`, `worktree_root`, `branch=hai/INT-006-scroll-popup`, `base_commit=eb097dc95e569b7c1e062c511d6358cb03c0ac31`; source inputs unchanged.
- `.hai/state.yaml` validates: `valid: 7 intents, 16 decisions, 15 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 32 evidence, 0 open questions`; SHA-256 `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`; `captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`.
- `spec.md` is 633 lines, SHA-256 `6061896d59490a5711b30aee9ae43787a8431b758a7e8b6b64f4f246210bbce2`; `head -n 484 spec.md | sha256sum` is `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`, exactly the prior full spec hash. Prior bytes 1–484 are preserved.
- No new `ASM-*`; ASM-001 (INT-005) remains the only residual. INT-007 is correctly kept out of scope; R-008/UC-014 rendered HTML remains deferred and unchanged.
- Installed tooling: DSH `0.3.0-rc.5` (`@deepseek-ai/dsh` and `dsh --version`), default Node `v24.24.0`, replay Node `v24.21.0` at the stated mise path, Chrome `/usr/bin/google-chrome` `144.0.7559.96`. `dsh web --help` confirms `--profile`, `--port`, `--no-open`; installed `profile-boot` reads `DSH_HOME`. The isolation approach in SD-028 is technically feasible in principle.
- Baseline independently re-run with `CHROME_BIN=/usr/bin/google-chrome npm test`: **107 tests, 107 pass, 0 fail/skip/todo**; per-file counts `9/21/17/8/8/44`. `fixture-deps.sha256` verifies (86 entries); the spec's exact tree-digest command yields `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28`.
- `sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256` passes. Installed rc.5 `@deepseek-ai/dsh-client-ui-chat/lib/client.js` contains the `useTextInteraction` pin verbatim; installed `@deepseek-ai/dsh-message-quotes/lib/client.js` equals the pin exactly (`e44443c5...`). The spec's native-behavior facts (capture-phase scroll → rAF placement, visibility hiding when no anchor intersects visible bounds, active-target retention, native Quote bar) are accurate for that pin.
- Code claims independently checked: `src/selection.ts:965` registers `document.addEventListener('scroll', dismiss, true)`; `sameSelection` at 902–909 includes anchor equality and PDF layout items; `pdfSelection` at 653–722 embeds `scrollLeft/scrollTop`, port/pane rects and viewport size; `src/client.tsx:55–72` (`usePopupPosition`) only recomputes on ResizeObserver/window resize; `SelectionButton` and `Overlay` behavior matches the spec's described cause.
- Prior input existence/counts verified: `INT-002-M1-codec` 4, `INT-002-M2-sidebar` 7 (prior script receipts and current files); old INT-001 suites 5/4/18/6; `INT-003-rendered` top-level 8 tests; `origin/pr-evidence/int-004-links-f5ca4410:logs/hai-build-loop/INT-004-links.test.mjs` 16 tests; `origin/pr-evidence/int-005-file-math:logs/hai-build-loop/INT-005-file-math.test.mjs` 12 tests; total 88. Required commits (51c4a845, 5347c1f), branches, prior scripts/inputs, and the INT-005 live harness on the evidence branch exist.
- Public-npm fallback is feasible: public `0.2.0-rc.2`/`0.2.1-rc.5` package hashes match the probe log; public `0.2.1-rc.5` preview/PDF line slices compile under the old `PIN_SHA256` line offsets (rc2/rc5 `pinnedBrowserSource` both esbuild-compiled in a probe; public preview has the required Markdown owner/token strings). Original Desktop-built legacy pins are absent in this worktree and the source root.
- No live gate was attempted (correctly not implemented yet at spec stage); no human escalation found.

## Findings

### F-INT006-01 — SPEC_BLOCKER — prior replay harnesses reject the released client identity
**Affected spec:** SD-027 (line 554), I-013 (lines 580–592), G-INT006-2 (line 631), Escalations (line 559).
**Authority/evidence:** INS-012 requires all prior behavioral tests green; H22 authorizes the full flow. Base commit `09fe8d3` renamed the plugin package/client id to `@rohanawhad/dsh-inline-comments` (`package.json`, `build.mjs`), and the current tests assert that id (`test/bundle.test.ts:11`). Every archived replay host still asserts the old identity:
- `logs/hai-build-loop/INT-003/prior-inputs/M1-r1/browser-host.js:85` (`id === '@local/dsh-inline-comments'`);
- `logs/hai-build-loop/INT-003/prior-inputs/M2-r1/oracle.mjs:21`;
- `logs/hai-build-loop/INT-003/prior-inputs/M1-codec.test.mjs:73`;
- `git show 51c4a845...:logs/hai-build-loop/INT-002-M1-codec.test.mjs:104`, `INT-002-M2-reviewer/oracle.mjs:21`, `INT-002-M2-reviewer/browser-host.js:85`;
- `logs/hai-build-loop/M1-r1/browser-host.js:85`, `logs/hai-build-loop/INT-002-M2-reviewer/browser-host.js:85`;
- `origin/pr-evidence/int-004-links-f5ca4410:logs/hai-build-loop/INT-004-links.test.mjs:360`;
- `origin/pr-evidence/int-005-file-math:logs/hai-build-loop/INT-005-file-math.test.mjs:742`.

I staged the old INT-001 M2 fixture and ran it under Node v24.21.0 against the current worktree's pre-INT-006 `client.js`; it aborts at load with `fixture: wrong client id @rohanawhad/dsh-inline-comments` (evidence: `logs/hai-spec-loop/INT-006/probe-old-uc002-client-id.log`). The spec does not authorize this rename adaptation; its SD-027 allows only macOS/environment path replacement and the OS network wrapper, and I-013 says all prior assertions remain byte-identical except the UC-002 scroll step. Without an adaptation, I-013 fails before any of the 88 cases run; the prior replay gate is unsatisfiable as written.
**Impact:** Mandatory gate G-INT006-2 / I-013 cannot pass; the build loop cannot establish the required no-regression evidence. Not fixable by product code (the package id must remain the released one).
**Correction (agent-resolvable):** In SD-027 and I-013, explicitly authorize run-owned-copy-only replacement of the prior **client-id/registration identity assertion** from `@local/dsh-inline-comments` to `@rohanawhad/dsh-inline-comments` wherever the staged old harnesses assert it (the files/lines above, including files extracted inside `INT-003-prior-behavior.sh`'s replay), recording the exact diff/hashes. All behavioral assertions remain unchanged. Clarify that "byte-identical in intent" excepts these identity/seal constants.

### F-INT006-02 — SPEC_BLOCKER — INT-004/INT-005 runners hardcode historical sealed-client digests
**Affected spec:** I-013 (lines 580–592), SD-027 (line 554), G-INT006-2 (line 631).
**Authority/evidence:** INS-012's no-regression requirement. The runners are the required 16 + 12 prior cases:
- `origin/pr-evidence/int-004-links-f5ca4410:logs/hai-build-loop/INT-004-links.test.mjs`: line 19 `SEALED_CLIENT_SHA256 = 9e2ac115...`; line 56 asserts `clientSha === SEALED_CLIENT_SHA256` at module load; lines 57, 727, 730 repeat/record it; line 360 asserts the old client id.
- `origin/pr-evidence/int-005-file-math:logs/hai-build-loop/INT-005-file-math.test.mjs`: line 18 `SEALED_CLIENT_SHA256 = 53b3684b...`; line 93 asserts it at module load; lines 94, 1149, 1152 repeat it; line 742 asserts the old client id.

The final INT-006 sealed `client.js` necessarily has a new digest, so both runners fail on load before any test. SD-027's phrase "update only pin manifests/hash constants" is located in the DSH-pin fallback and is ambiguous about these runner seal constants; I-013's "preserve every prior test case/assertion" would otherwise forbid changing them.
**Impact:** I-013 cannot execute the 28 INT-004/005 cases; G-INT006-2 unattainable. This is an identity/seal environment adaptation, not a behavior change.
**Correction:** Add an explicit run-owned-copy adaptation: replace only the historical `SEALED_CLIENT_SHA256` constants in both runners (and align the optional `INT004_CLIENT_SHA256`/`INT005_CLIENT_SHA256` env expectations) with the final sealed INT-006 digest (`INT006_CLIENT_SHA256`), recording exact hashes/diffs; preserve every behavioral assertion. State that only these identity/seal constants and the plugin-id assertion are excepted from "byte-identical".

### F-INT006-03 — SPEC_BLOCKER — the one-step UC-002 replacement is based on a false visibility premise and does not verify R-026
**Affected spec:** I-013 lines 582–590 (especially comment line 585), SD-023 line 550, R-026 line 501, G-INT006-2 line 631.
**Authority/evidence:** DEC-015 + SD-023 (hide-not-dismiss when the valid passage is wholly outside its owning clip). I ran the prior INT-001 M2 fixture with public DSH 0.2.0-rc.2 peers, the only adaptation being the client-id assertion, and measured:
- before pad/scroll: selection `second phrase` rect `y=101..116`; `[data-textpreview-body]` rect `y=76..960`, `overflow:auto`;
- after appending 1800px pad and setting `scrollTop=100`: selection rect `y=1..16`, preview body clip top `76`; the selected passage is **wholly clipped** (scrollTop=100; body scrollHeight 1953, clientHeight 884); the current baseline loses the action (`actionCount=0`).

Evidence: `logs/hai-spec-loop/INT-006/probe-old-uc002-geometry.log`. So the comment "the fixture's selected passage is still visible after scrollTop=100" is false. The replacement asserts only `await button(p).count() === 1`—DOM presence, not visibility/hittability or hidden pending state. A compliant implementation that hides by unmounting/removing the action would report 0 and fail; an implementation that leaves a stale visible action at y≈1 would report 1 and pass (violating R-026). The replacement therefore encodes DOM retention rather than the contract.
**Impact:** Mandatory I-013's adapted UC-002 expectation contradicts R-026/SD-023 and can produce both false negatives (compliant hidden handling via unmount) and false positives (stale painted action). I-012/I-014 cover hidden behavior, but I-013 is a mandatory gate and its expected outcome must match the contract.
**Correction:** Replace the step with hidden-state assertions: after `scrollTop=100`, assert the pending selection is retained (no draft/editor/send), the Add/editor is not visible or hit-tested at a stale position (e.g. computed visibility/hit-test or absence of any `.dic-selection` click target), and after scrolling the passage back into view the same one Add is visible/hittable at the selection, with no new gesture; or reduce the pad/scroll so the passage actually remains visible if the step is only testing no-dismissal. Correct the fixture-geometry comment.

### F-INT006-04 — WARN — G-INT006-4 delivery wording conflicts with INS-013's commit/push path
**Affected spec:** G-INT006-4 (line 633); non-goals line 494.
**Authority/evidence:** INS-013/H22 explicitly require opening a draft PR, spawning code-review/babysit sub-agents, and driving the fix to `main`; that requires commits and pushes. G-INT006-4 says "This intent does not ... commit or push on its own." The qualifier "on its own" may be intended to exclude unauthorized writes, but the sentence directly follows an explicit delivery authorization and is ambiguous.
**Impact:** A builder may stop at the draft PR or treat the push/merge step as unauthorized, stalling the human-required delivery. No feature behavior impact.
**Correction:** Rewrite to: commits/pushes are permitted only within the INS-013 draft-PR/review/babysit-to-main flow; no other commits/pushes; no package-version bump (lead handles after both bug-fix PRs merge).

### F-INT006-05 — WARN — R-029 promotes agent implementation mechanics to human-traced requirements
**Affected spec:** R-029 line 504; SD-025 line 552; trace column.
**Authority/evidence:** INT-006/DEC-015 mandate observable scroll liveness, native Quote neutrality and no dismissal on pure scroll. They do not mandate "capture-phase", "one placement refresh per animation frame" or "no polling"; those are already explicitly recorded as reversible agent choices in SD-025. R-029's trace to INT-006/DEC-015/INS-012 overstates authority for those mechanics.
**Impact:** Over-constrains implementation and creates an inaccurate human-authority trace; does not block behavior. No human decision is needed.
**Correction:** Keep the observable neutrality/lifecycle contract in R-029; move/retain capture-phase/rAF/no-polling solely as SD-025 agent choices (or clearly label them agent-owned implementation constraints, not human-traced requirements).

### F-INT006-06 — WARN — page/window scroll is required by R-025/F-022 but has no named test case
**Affected spec:** R-025 line 500, F-022 line 528, T-011 line 576, I-012 line 578, I-014 line 594.
**Authority/evidence:** R-025 and F-022 explicitly include "page/window scroll". The enumerated verification cases cover chat scroll container, preview body and PDF/Office zoom scrollport, plus unrelated scroll; no T-011/I-012/I-013/I-014 sentence names a page/window scroll case. A builder could implement only the container listeners and still satisfy every named gate.
**Impact:** A required normative behavior is not independently verified; the gate can pass with page/window scroll missing. (The live I-014 might exercise it incidentally, but it is not required by the text.)
**Correction:** Add explicit page/window scroll coverage to T-011/I-012 and I-014 (including offscreen hide/restore and scroll-back), or, if page/window scroll is not intended, narrow R-025/F-022 as an agent scope choice with rationale rather than leaving an untested normative clause.

### F-INT006-07 — WARN — pin-fallback instructions do not identify the actual INT-003 pin hash manifest/constant
**Affected spec:** SD-027 line 554, I-013 lines 580–592; evidence `pin-staging-probe.log`.
**Authority/evidence:** `logs/hai-spec-loop/INT-003/pins/` and `logs/hai-spec-loop/INT-003/pins.sha256` are absent in this worktree (only `SPEC_APPROVED.md`, `input-digests.log`, `review2-input.sha256` exist). The INT-003 pin hashes live in the tracked `logs/hai-build-loop/INT-003/fixture-primitives/pinned-components.mjs` `PIN_SHA256` constant, not a pin manifest. The probe log's sentence "INT-003/INT-004 pins.sha256 declare their entries" is inaccurate for INT-003. I verified the public-npm reconstruction works, including updating that constant to the public `0.2.1-rc.5` documentpreview/PDF hashes (see `probe-pin-fallback.log`).
**Impact:** The I-013 wrapper may assume a missing manifest or fail its pin-shape gate for lack of an explicit allowed constant edit; the gate is feasible but under-specified.
**Correction:** Name the exact missing paths/files and the `PIN_SHA256` constant update in SD-027/I-013, record the public hashes, and correct the probe-log statement. Preserve the "blocked gate if shape predicates fail" rule.

### F-INT006-08 — NIT — preservation traces reference sibling-only R-021–R-024
**Affected spec:** R-025–R-029 trace cells (lines 500–503); intro line 492.
**Authority/evidence:** This canonical file currently contains R-003–R-020 only; R-021–R-024 exist in the sibling INT-007 worktree/spec, which is explicitly not part of this run. Saying "preserves R-003–R-024" therefore references unverifiable sibling requirements in the INT-006 worktree.
**Impact:** Editorial/trace clarity only; no behavior or gate impact.
**Correction:** Scope the preservation claim to R-001/R-003–R-020 present here, or explicitly state that R-021–R-024 are reserved for sibling INT-007 and are not part of this review.

## Verified trace coverage

| Authority | Spec coverage | Result |
|---|---|---|
| INT-006 (`state.yaml:306–309`) | Purpose/outcome; R-025–R-029; F-022–F-024; UC-037–UC-042; G-INT006-1..4 | Normative behavior covered; scroll liveness and anchoring covered; installed host scoped to rc.5; no contradiction. |
| DEC-015 (`312–314`) | R-025–R-029, SD-023–SD-026, F-022–F-024 | Covered: add stays available/anchored during scroll; hidden-but-pending interpretation is SD-023 (SD-026); dismiss only on invalid selection/owner change; native Quote unchanged. |
| INS-012 (`316–318`) | R-025–R-029; T-011; I-012/I-013/I-014; G-INT006-1..3 | Covered: independent spec/build review, unit/browser/live on installed DSH host, headless Playwright, loop until green; fails only on the I-013 execution issues above. |
| INS-013 (`319–321`) | Non-goals line 494; G-INT006-4 line 633 | Draft PR, code-review/babysit sub-agents and drive-to-main covered; no version bump except lead after both PRs merge; wording conflict F-INT006-04. |
| H22/H23 (`181–190`) | Evidence links and scope | H22 authorizes the flow; H23 is the scroll-loss observation. INT-007 chip/link failure kept out of scope; no invention of authority. |
| Prior INT-001–INT-005 contracts | Prefix bytes 1–484; R-008 deferred; INT-002–INT-005 preserved | Byte prefix verified; R-008/UC-014 remains deferred; no prior contract silently changed except the explicitly authorized scroll delta/old UC-002 step. R-021–R-024 reference is sibling-only (NIT). |
| ASM/SD/UC/flow/test trace | R-025–R-029 -> INT/DEC/INS; F-022–F-024; UC-037–UC-042; T-011; I-012–I-014 | Mostly real; R-029's implementation-mechanics trace overstates authority (WARN). No fake source traces otherwise. |

## Independent verification commands run

```text
python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root <worktree>
npm --prefix .hai run validate-state -- state.yaml
wc -l spec.md; sha256sum spec.md; head -n 484 spec.md | sha256sum
CHROME_BIN=/usr/bin/google-chrome npm test                      # 107 pass
sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256            # both pins OK
# installed DSH rc.5 pin provenance, CLI help/DSH_HOME, Node/Chrome checks
# prior branch/files/count checks and public-npm fallback probe
# old INT-001 M2 fixture probes (client-id failure; UC-002 scroll geometry)
```

Probe evidence saved under `logs/hai-spec-loop/INT-006/`:
`probe-old-uc002-client-id.log`, `probe-old-uc002-geometry.log`, `probe-pin-fallback.log`.

**Conclusion:** FAIL. F-INT006-01, F-INT006-02, and F-INT006-03 block the mandatory I-013 prior-replay gate and prevent a trustworthy build handoff. No HUMAN_ESCALATION is required; all blockers are agent-resolvable in the spec.
