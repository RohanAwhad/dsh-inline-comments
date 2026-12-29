# INT-006 M1 independent build review

**Verdict: FAIL** (1 CODE_BLOCKER, 2 SPEC_CHANGE_REQUESTED, 0 WARN, 0 NIT).

Workspace verified before and after review with
`python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root "$PWD"`:
source_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`, worktree_root
`/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup`, branch
`hai/INT-006-scroll-popup`, base_commit `eb097dc95e569b7c1e062c511d6358cb03c0ac31`, HEAD
`c1de894a8d90512494b7208c9c974fd635c1dcf5`, index clean, `source_changes: []`
(`logs/hai-build-loop/INT-006/reviewer-verify-final.json`). Sealed reviewed `client.js` SHA-256
`caa5d1669bef729d696f67f8416efa16960cb01ea63e55b25544f31769f44380`. Authority state SHA-256
`c116ca1c...c2891c4` (`captured_through: 2d4fbb6d...`); spec full SHA-256 `0fa09d69...0fcbeb`, 484-line
preserved prefix SHA-256 `29d01c17...1ab39ed`. Hashes/modes snapshot: `logs/hai-build-loop/INT-006/reviewer-hashes.txt`.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| G-INT006-0 authority/workspace | verified | `reviewer-verify-final.json`; state/spec/pin hashes above |
| G-INT006-1 M1 unit/component | **PASS** | `reviewer-check.log`, `reviewer-build.log`, `reviewer-test.log:121-127` |
| G-INT006-2 M1 integration/preservation | **FAIL** | I-012 8/8 (`reviewer-i012.log`); I-013 blocked at item (1) (`prior-behavior.log`, `prior-003.log`) |
| G-INT006-3 M1 live acceptance | **BLOCKED / not run** | upstream G-INT006-2 blockers; sealed client and spec must change first |
| G-INT006-4 delivery | orchestrator-owned | not opened |

## Component review (G-INT006-1) — PASS

Commands run by the reviewer from the worktree root:

- `CHROME_BIN=/usr/bin/google-chrome npm run check` → exit 0 (`reviewer-check.log`).
- `CHROME_BIN=/usr/bin/google-chrome npm run build` → exit 0; `client.js` SHA-256 before and after build
  was `caa5d166...f44380`, deterministic (`reviewer-build.log`, `reviewer-hashes.txt`).
- `CHROME_BIN=/usr/bin/google-chrome npm test` → 116 tests, 116 pass, 0 fail, 0 cancelled, 0 skipped,
  0 todo (`reviewer-test.log:121-127`). Baseline 107 = 9/21/17/8/8/44; new `test/scroll.test.ts` contributes
  9 tests (lines 95,157,188,256,346,437,479,531,572). The six baseline test files have zero diff vs HEAD;
  no package.json, lockfile, dependency/peer, version, `.hai`, spec or DSH change; changed product files are
  limited to `src/selection.ts`, `src/client.tsx` and built `client.js`; no INT-007 chip/link scope.
- Code reading: semantic identity vs scroll placement is split cleanly (`selection.ts:932-979`), page/window
  and element scroll are observed in capture phase and coalesced to one rAF (`selection.ts:1006-1061`),
  hidden-not-dismissed state is retained, PDF identity includes mode/zoom/content, and listeners are removed
  on teardown. No further component defect found beyond F-INT006-01.
- Note: `tsconfig.json` includes only `src`, so `npm run check` does not typecheck `test/scroll.test.ts`
  (pre-existing repository setup; tests compile via esbuild). Not a finding.

## Findings

### F-INT006-01 — CODE_BLOCKER — duplicate scroll listener registration breaks prior VM codec suite

- **Affected gate:** G-INT006-2, I-013 item (1) (INT-001/INT-002 via `INT-003-prior-behavior.sh`); the
  first required prior suite (I-003 4 tests) fails 3/4.
- **Evidence:**
  - `src/selection.ts:1049-1050` registers capture-phase `scroll` on **both** `document` and `window`;
    `src/selection.ts:1059-1060` removes both.
  - The prior INT-002-M1-codec VM harness in `logs/hai-build-loop/INT-002-M1-codec.test.mjs:95`
    (identical archived copy from commit `51c4a845`) implements a single shared listener map and asserts
    `assert.ok(!listeners.has(name))`; its fake `window.addEventListener` aliases
    `document.addEventListener`. The second `scroll` registration trips the assertion during
    `observeSelection` (rebuilt client), so tests 2–4 fail before any behavior assertion runs.
  - Raw: `logs/hai-build-loop/INT-006/prior-behavior.log:96,105,113` (`not ok 2`,
    `assert.ok(!listeners.has(name))`, stack `INT-002-M1-codec.test.mjs:95:41` via `observeSelection`
    in `rebuilt-client.js`), repeated at `:134,163`, summary `:183-186` tests 4 / pass 1 / fail 3,
    wrapper blocked `:192`; `logs/hai-build-loop/INT-006/prior-003.log:28,57,86,115-118`.
  - Diagnostic confirmation (not a gate run): removing only the two `window` scroll listener lines from a
    throwaway copy of `client.js` (hash `c9ea1b47...`, NOT sealed) makes I-003 4/4, I-004 7/7 and I-005
    5/4/18/6 pass (`diagnostic-prior-replay-patched-listener.log:3,85,115-117,123,593-595,601,670-672,
    729-731,1016-1018,1119-1121`). The required `document` capture listener alone receives both element
    and viewport scroll events in Chrome 144 (reviewer browser probe), so a single capture listener
    preserves R-025/R-029.
- **Impact:** I-013 cannot proceed; old INT-001/INT-002 behavior is not proven preserved. This is not a
  test-only issue: the old VM's no-duplicate-listener assertion is a behavioral assertion the spec
  requires preserved, and the implementation can satisfy it without changing approved behavior.
- **Block:** yes.
- **Acceptance:** register scroll observation exactly once in capture phase (document capture is
  sufficient for element, preview/PDF scrollport and page/window scroll; or single window capture),
  preserving rAF coalescing and teardown; then `npm run check && npm run build && npm test` must keep
  116/116, and a fresh I-013 wrapper run must report I-003 4/4, I-004 7/7 and I-005 5/4/18/6 with zero
  fail/cancel/skip/todo, rerunning I-012 on the new sealed bytes.

### F-INT006-02 — SPEC_CHANGE_REQUESTED — required Chrome 144 cannot run the pinned PDF fixture

- **Affected gate:** G-INT006-2, I-013 item (2) (`INT-003-rendered.test.mjs` 8 tests on pins rc2/rc5 = 16);
  spec SD-027 and I-013 require Chrome `/usr/bin/google-chrome` (`spec.md:554,580`).
- **Evidence:**
  - `prior-behavior.log:4` records required Chrome `144.0.7559.96`. `reviewer-chrome-api-probe.log:3-4`
    records `Map.prototype.getOrInsertComputed` is `undefined` on that Chrome; Playwright's bundled
    Chrome-for-Testing 148/151/161 have it.
  - The declared/reconstructed rc2 and rc5 PDF pins are the public DSH client.pdf.js bytes
    (`prior-pins-and-peers.sha256:10,12`, hash `ba16081d...0eb542c`; rc5 pin reconstructed from public
    DSH 0.2.1-rc.5 because the tracked pin is absent — allowed by SD-027). That bundle calls
    `getOrInsertComputed` (40 occurrences) while rendering.
  - On the sealed client with the required Chrome, PDF mounting fails with
    `failed: this[#methodPromises].getOrInsertComputed is not a function`, text layer has 0 spans, and
    all six PDF-dependent rendered cases time out at `waitPdfReady`
    (`diagnostic-rendered-rc2-getOrInsertComputed.log:3,6`;
    `diagnostic-prior-replay-patched-listener.log:1130,1246-1249`). The failure is independent of the new
    plugin client (it is in the pinned renderer fixture).
  - Historical INT-003 pass used Chrome `159.0.8154.60`
    (`logs/hai-build-loop/INT-003/reviewer-i006-rc2.log:2,87-89`), so the spec's recorded Chrome 144
    environment and its I-013 requirement are inconsistent.
- **Impact:** without a new authorized environment delta, the 16 rendered cases cannot be green on the
  required Chrome; no product change can fix it without violating the spec's renderer/pin rules.
- **Block:** yes (spec).
- **Acceptance (spec delta requested):** authorize a run-owned, hash-recorded compatibility shim for this
  replay (e.g., define a standards-equivalent `Map.prototype.getOrInsertComputed` in the fixture page
  before pinned PDF code executes, or use an available newer Chrome-for-Testing binary for these 16 cases),
  preserving all fixture assertions, pins, and offline boundaries; then report 8/8 on rc2 and 8/8 on rc5
  with exact browser/shim hash.

### F-INT006-03 — SPEC_CHANGE_REQUESTED — stale `file-chip-button` negative control conflicts with approved INT-005 DEC-013

- **Affected gate:** G-INT006-2, I-013 item (3) (`INT-004-links.test.mjs` from
  `origin/pr-evidence/int-004-links-f5ca4410`, 16 tests).
- **Evidence:**
  - That staged runner's `UC-022 negative controls` renders
    `<button class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="src/app.ts">…src/app.ts</button>`
    and expects no Add for `file-chip-button`.
  - `.hai/state.yaml:292-294` (DEC-013, approved and unchanged) makes rendered file-path chips — their
    label and leading icon — part of the commentable passage. The current client therefore correctly
    offers one Add for this valid file-link chip.
  - Sealed-client diagnostic: `diagnostic-int004-links.log:62,69` (`file-chip-button: no Add popup`,
    `1 !== 0`), summary `:158-161` 16 tests / 15 pass / 1 fail. The INT-005 suite passes 12/12 on the same
    client (`diagnostic-int005-file-math.log:115-118`), and the T-011/116-test component suite confirms
    chip eligibility is required prior behavior.
  - Spec lines 554/580 require replaying all 16 tests with only the listed run-owned adaptations and
    preserving every behavioral assertion. This assertion was superseded by approved INT-005 behavior.
- **Impact:** I-013 item (3) cannot be green without either breaking approved INT-005 behavior (not
  allowed) or exceeding SD-027's authorized adaptations.
- **Block:** yes (spec).
- **Acceptance (spec delta requested):** authorize the smallest run-owned adaptation of this one stale
  negative control to the INT-005-approved contract (valid file-link chip → one Add, exact quote; or
  replace the fixture with a genuinely non-chip ordinary button while keeping the button-negative), record
  the diff/hash, preserve the other 15 assertions, and report 16/16.

## Live acceptance

G-INT006-3 / I-014 was **not run**. G-INT006-2 has a code blocker that requires a new sealed `client.js`
and two spec deltas; no live DSH host, browser profile, model call, Send, or fixture was created, and the
user's 3080 GUI/profile/main checkout were not touched. This gate is blocked, not passed.
