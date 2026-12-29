# INT-006 M1 independent build review — round 3 (spec v6)

**Verdict: FAIL** (0 CODE_BLOCKER, **1 SPEC_CHANGE_REQUESTED**, 0
HAI_CHANGE_REQUESTED, 2 WARN, 2 NIT). The round-2 blockers F-INT006-14/15 are
resolved and F-INT006-16 is largely resolved; G-INT006-0/1/3 are green on the
sealed client, but **G-INT006-2 FAILS**: the approved spec's own
prior-preservation clause cannot be satisfied together with SD-030.

Reviewed workspace verified before/after with
`python3 /home/rohan/.dsh/harness/skills/hai-build-loop/scripts/worktree.py verify --worktree-root "$PWD"`:
source_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`,
worktree_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup`,
branch `hai/INT-006-scroll-popup`, base_commit
`eb097dc95e569b7c1e062c511d6358cb03c0ac31`; HEAD
`633ef811b218e9d9f0702f08d7eb5e3bdc43d6da` (merge of origin/main `417a964`,
preserving sibling INT-007); index 0 staged; worktree `M client.js`,
`M src/client.tsx`, `M src/selection.ts`, `?? test/scroll.test.ts`; `git diff
--check` clean (`reviewer-r3-snapshot.txt`, `reviewer-r3-final-snapshot.txt`,
`reviewer-r3-verify-final.json`). Sealed `client.js` SHA-256
`5dceaac16dfe04234fc38fc79b997cc54d473b90b4e0400bcc4e64c74798ad80`, stable
across two builds. State SHA-256
`c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`
(`captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`); spec v6 SHA-256
`ffe939c2345f2b8d502c0c9b0364ce5e65d42d5b8d41dd3a10a536679e383888`;
prefix 1–484 SHA-256 `29d01c17...1ab39ed`. No product/test/spec/.hai/devlogs
edits by this reviewer; reviewer-owned runners/logs only; no commit/push.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| G-INT006-0 authority/workspace | PASS (verified) | `reviewer-r3-verify-final.json`; snapshot; spec/pin hashes |
| G-INT006-1 M1 unit/component | **PASS** | `reviewer-r3-gate.log:147-153`: 134/134, zero fail/cancel/skip/todo; two builds stable |
| G-INT006-2 M1 integration/preservation | **FAIL** | I-012 13/13 (`reviewer-r3-i012.log:114-121`); I-013 wrapper stops at INT-004 11/16, five failures (`reviewer-r3-prior.log:1336,1356,1376,1415,1471,1527-1536`) |
| G-INT006-3 M1 live acceptance | **PASS** | I-014 56/56 (`reviewer-live-r3-1.log:179`); system Chrome, sealed client, one model call, cleanup; PDF/Office deferred and not claimed |
| G-INT006-4 delivery | not opened | blocked by G-INT006-2 |

## Independent checks run

- **T-011 / component:** `CHROME_BIN=/usr/bin/google-chrome npm run check &&
  npm run build && npm test` exit 0; 134/134 tests (121 merged baseline
  including sibling INT-007 14 tests + 13 scroll tests), zero
  fail/cancelled/skipped/todo; `client.js` rebuilt to the sealed digest
  `5dceaa...d80` twice (`reviewer-r3-gate.log:147-153`,
  `reviewer-r3-build-*`, `reviewer-r3-client-sha-*`). Read the diff and
  surrounding `src/selection.ts`/`src/client.tsx`; baseline assertions and
  `test/selection.test.ts` (sibling INT-007) are unmodified; only reviewer
  logs/runners changed.
- **Code/geometry inspection:** compared `firstVisibleLine`,
  `chatVisibleBounds`, `assistantAddPlacement` (`src/selection.ts:1024-1119`)
  against installed DSH 0.3.0-rc.5 `text-interaction.ts`/message-quotes CSS
  (`visibleBounds`, first-visible-line merge, Hn=30, gap=8, top clamp,
  composer exclusion, clipped horizontal clamp). `useSelectionPosition`
  (`src/client.tsx:80-120`) shows the popover before measurement, measures the
  full Add rect, applies SD-030 only to assistant-chat sources, keeps
  `popupPosition` for sidebar/preview and `usePopupPosition` for the editor;
  hidden/no-fit leaves the pending record and unmounts only the Add; observer
  cleanup is preserved. Built `client.js` contains no
  `data-selection-action-bar`/`Quote text`/`useTextInteraction`/`CFlEEG`
  native references and exactly one scroll listener add/remove pair
  (`reviewer-r3-client-neutrality.log`). SD-030 helper tests plus reviewer
  I-012/live checks cover first-visible-line, clamp, side fallback, composer
  clamp, no-fit hide/restore, native-bar present/absent/hidden/mutated, and
  throwing native rect reads with zero listeners on the native bar/button.
- **I-012 (reviewer-owned updated runner):** pins verified first, sealed SHA
  from `INT006_CLIENT_SHA256`, fixture-deps tree/manifest, React 19.2.8,
  headless Chrome 144, one route origin/offline/serviceWorkers blocked, no
  HTTP listener; real built client + fixture native `[data-selection-action-bar]`
  (30px, shipped first-visible-line/visible-bounds/clamp model), chat owner and
  preview owners. Final run 13/13, zero fail/cancel/skip/todo, pages 12,
  sends 0, zero unexpected/failed/socket/page/console errors
  (`reviewer-r3-i012.log`; runner SHA `1871d02a...ec4e87`; prior attempts
  preserved as `reviewer-r3-i012-attempt1..6.log`).
- **I-013 (wrapper unchanged, SHA `2b955d45...6e6aff`):** Node v24.21.0,
  Chrome 144 for suites (1)/(3)/(4), hash-verified CfT 148 API probe for
  rendered cases (8 rc2 + 8 rc5), 36 recorded run-owned adaptations; item 1
  44/44, rendered 16/16, **INT-004-links 16 observed / 11 pass / 5 fail**,
  wrapper exits 1 before INT-005 (`reviewer-r3-prior.log:72,1134,1229,1324,1336,
  1356,1376,1415,1471,1527-1536`). Failed attempt preserved; no unauthorized
  additional adaptation was made.
- **I-014 (reviewer-owned updated live runner, SHA `95119310...69ae9c`):**
  isolated real DSH 0.3.0-rc.5 host with temp `DSH_HOME`/profile
  `int006live` linked to the worktree, `--no-open`, port 40761 (not 3080),
  disposable workspace/session/browser, one minimal authorized model call
  (`deepseek-official/deepseek-flash`, 28,396 ms, request
  `283afad8...`, response 10,885 chars), system Chrome 144 required browser
  hash `a75e953f...b22f`, served combined plugin bytes contain sealed
  `5dceaa...` and not main `631991...`. 56/56 checks pass: chat/Code/Plain/
  Markdown real pointer selection + scroll + offscreen restore + invalidation,
  native Quote + plugin Add coexistence at top/middle/after scroll, narrow
  multi-line tight-viewport fallback with Add hidden/pending retained and
  restore, native Quote click inserting its shipped quote, editor/Save/
  reopen/Edit, zero pre-Save writes, one prompt only/no comment Send, cleanup
  (`reviewer-live-r3-1.log:1-15,85-91,99-108,120-129,132-179`). Live PDF/Office is
  explicitly deferred/out of scope and recorded as such (`:15`); optional
  `INT006_LIVE_PDF=1` path uses CfT 148 but was not required or run.
- **Isolation cleanup:** post-run no `/tmp/int006-live-*`/`/tmp/int006-prior.*`,
  no run-owned processes, dedicated port free; `127.0.0.1:3080` still user pid
  362881; active profile and main checkout (`main`, client `631991...`) unchanged;
  worktree status unchanged (`reviewer-live-r3-1.log:177`, final snapshot).

## Round-2 findings — resolution verified

- **F-INT006-14 (SPEC_CHANGE_REQUESTED, live PDF/Office wrapper) — resolved.**
  Spec v6 consistently defers live PDF/Office selection/scroll/zoom to sibling
  INT-007 (`spec.md:494,556,572,616,660`) while keeping offline I-012/I-013
  PDF/Office coverage required. I-014 required run uses
  `/usr/bin/google-chrome`, excludes PDF/Office cases, explicitly records the
  deferred note (`reviewer-live-r3-1.log:15`), and does not claim a live
  PDF/Office pass.
- **F-INT006-15 (SPEC_CHANGE_REQUESTED, plugin Add intercepts native Quote) —
  resolved.** SD-030 (`spec.md:557`) implemented plugin-only first-visible-line/
  clamped-band placement (`src/selection.ts:1024-1119`), full Add rect inside
  B inset 12 and disjoint from the expected native band, side fallback, hidden
  without dismissal on no fit; `useSelectionPosition` (`src/client.tsx:80-120`)
  applies it only to assistant-chat sources and leaves sidebar/preview/editor
  geometry unchanged. I-012 5 SD-030 cases (`reviewer-r3-i012.log:72,80,88,96,104`)
  and live coexistence/fallback/native-click checks pass
  (`reviewer-live-r3-1.log:99-108,120-129`).
- **F-INT006-16 (NIT, offline fixture breadth) — addressed for native Quote
  coexistence; residual wrapper fixture NIT below.** I-012 now mounts a
  fixture native `[data-selection-action-bar]` with modeled first-visible-line/
  visible-bounds/clamp geometry and 30px height; present/absent/hidden/mutated/
  throwing-rect and 0-listener checks pass. The PDF/Office fixtures still use
  the old direct-body shape (sibling tracked tests cover the 0.3 PreviewFrame
  wrapper/Office native slot); live PDF/Office remains deferred.

## Findings

### F-INT006-17 — SPEC_CHANGE_REQUESTED — SD-030 assistant-chat geometry change conflicts with I-013's "preserve every prior assertion" contract

- **Affected gates/spec:** G-INT006-2 (I-013); R-028 (`spec.md:503`), SD-030
  (`spec.md:557`), SD-027 (`spec.md:554`), I-013 (`spec.md:582,614`),
  G-INT006-2 (`spec.md:659`), UC-041 (`spec.md:571`).
- **Evidence:**
  - R-028 explicitly allows only the "narrowly scoped SD-030 assistant-chat
    coexistence placement" exception while saying sidebar/preview/editor
    geometry stays unchanged; SD-030 requires new assistant-chat Add geometry
    (opposite native band / side fallback / hidden) for every eligible
    assistant-step chat selection. I-013/SD-027 simultaneously require
    "preserve every prior test case and behavioral assertion" and "INT-004
    16/16 with the other 15 top-level tests and all other controls/assertions
    unchanged", authorizing only environment/pin/client-id/sealed-digest/
    stale-chip/UC-002 run-owned changes.
  - Unmodified prior `origin/pr-evidence/int-004-links-f5ca4410` suite
    `logs/hai-build-loop/INT-004-links.test.mjs` has assistant-step fixtures
    (`:438`) and its shared `assertPopup` compares `styleLeft/styleTop` against
    the pre-SD-030 `popupPosition` formula (`:249,675-686`); the same old
    helper/fixture exists in `origin/pr-evidence/int-005-file-math`
    `logs/hai-build-loop/INT-005-file-math.test.mjs:475,631,814,1060-1072`.
  - Wrapper log `reviewer-r3-prior.log:1324-1536`: INT-004-links 16 observed,
    11 pass, 5 fail; all five failures are assistant-chat old-popup-geometry
    assertions: `:1336` UC-020 assistant rendered links (`Add left 150.844
    must equal expected 14.84375`), `:1356` UC-020 assistant link variants
    (`Add left 137.188 must equal expected 12`), `:1376` UC-020 edge endpoints
    (`Add left 136.453 must equal expected 32.3203125`), `:1415` R-014/SD-015
    assistant/Markdown geometry (`Add left 162.422 must equal expected
    20.6328125`), `:1471` UC-023 plain assistant/Markdown preservation (`Add
    left 144.844 must equal expected 12`). All other 11 INT-004 tests pass;
    wrapper exits 1 (`:1535-1536`) and does not reach INT-005's 12 cases
    (`reviewer-r3-prior.log:72,1134,1229` pass 44/44 + rendered 8+8).
  - This is not a product defect against SD-030: the approved behavior
    deliberately changes assistant-chat placement and cannot preserve the old
    `popupPosition` geometry without either (a) violating SD-030 for all
    assistant-chat selections, (b) reading/hooking the native Quote DOM
    (forbidden by R-029/SD-030), or (c) adding an unapproved structural gate
    (e.g. requiring a chat-flow column/composer) that I-012 and the live app do
    not share with the prior fixtures. The approved spec therefore contains an
    internal contract contradiction.
- **Impact:** Required I-013 gate cannot be green (76 observed, 71 pass/5 fail,
  12 not run; expected 88/88), so G-INT006-2 and final acceptance are blocked.
  Fixing the prior suite geometry expectations in a run-owned copy would make
  the gate pass and is exactly the kind of replay adaptation SD-027 must
  authorize, but that authorization is absent today.
- **Block:** yes (G-INT006-2).
- **Requested contract delta:** extend SD-027/I-013's authorized run-owned-copy
  adaptations (and update G-INT006-2/R-028 wording) to allow, in the staged
  prior INT-004-links and INT-005-file-math runners only, updating the
  assistant-chat expected popup geometry helper from pre-SD-030 `popupPosition`
  to the approved SD-030 placement model (same model as I-012/live: expected
  native band, primary opposite side, side fallback, hidden on no fit; keep
  sidebar/preview expectations unchanged), preserving every other test case,
  control and behavioral assertion, and recording the diff/hash in the I-013
  evidence. Re-run I-013 on the same sealed client; no product code change is
  required. (If the spec loop instead intends to gate SD-030 to a different
  surface, that is a behavior change requiring its own explicit contract and
  I-012/I-014 coverage.)
- **Acceptance:** spec v6+ delta approved and recorded; I-013 reports 88/88
  (I-003 4, I-004 7, I-005 5/4/18/6, rendered rc2 8/8 + rc5 8/8, INT-004 16/16,
  INT-005 12/12) with zero fail/cancel/skip/todo and documented run-owned
  adaptation diffs/hashes, passing against sealed client `5dceaa...`.

### F-INT006-18 — WARN — same-frame stale Add click conflates valid-hidden with invalid selection and clears pending state

- **Affected gate/spec:** R-026/R-027 hidden-not-dismissed semantics
  (`spec.md:500-503`), UC-039/UC-040; code `src/client.tsx:177` and
  `src/client.tsx:259-260`.
- **Evidence:** `clickable()` returns true only when `refreshSelection(...)`
  reports `placement === 'visible'`; `SelectionButton`'s click handler calls
  `if (!popup.selection?.clickable(...)) { store.set(undefined); return; }`.
  Thus if a pure scroll hides the still-valid selection (or makes SD-030 find
  no fit) after the user clicks an Add painted before the coalesced rAF
  placement refresh, the click path treats it like invalidation and dismisses
  the pending record instead of keeping it pending/hidden. No editor/write/Send
  occurs and the window is bounded by SD-025's one-rAF placement coalescing; it
  is not exercised by the required I-012/live scenarios.
- **Impact:** A narrow same-frame race can lose the pending selection on pure
  scroll, contrary to the hidden-without-dismissal intent. Residual risk, not
  demonstrated by an automated required gate.
- **Block:** no.
- **Acceptance:** click validation distinguishes semantic-invalid/owner-change
  from still-valid-but-hidden/no-fit (retain pending and hide rather than
  clear), with a regression test if the spec owner wants this hardened. Not a
  condition of this PASS/FAIL decision beyond disclosure.

### F-INT006-19 — WARN — live preview opens emit five console 404 resource errors despite zero page/request failures

- **Affected gate/spec:** I-014 log review (`spec.md:616`), live log
  `reviewer-live-r3-1.log:131,143,146,158,170`.
- **Evidence:** five `CONSOLE error: Failed to load resource: the server
  responded with a status of 404 (Not Found)` entries around Markdown/Code/
  Plain preview opens; `pageErrors: []`, `failedRequests: []`; the runner's
  `no-page-errors` check passes at `:172`. Host log has no errors.
- **Impact:** Log cleanliness/residual UX noise only; no plugin exception,
  failed network request, write, or Send; not claimed as green console output.
- **Block:** no.
- **Acceptance:** identify the 404 resource (likely a preview/file auxiliary
  resource) or document it as a non-plugin DSH asset 404; keep page errors and
  failed requests at zero.

### F-INT006-20 — NIT — I-012 PDF/Office fixtures still use the pre-0.3 direct-body shape

- **Affected gate/spec:** I-012 fixture breadth / prior F-INT006-16 residual;
  `logs/hai-build-loop/INT-006-scroll.test.mjs` `pdfPane` fixture.
- **Evidence:** I-012 `pdfPane` builds `owner > [data-textpreview-body] >
  [data-document-zoom-frame]`; tracked sibling INT-007 tests cover the DSH 0.3
  `data-textpreview-content` wrapper and Office native-slot chains and pass in
  T-011 (134/134), while live PDF/Office is deferred. The v6 I-012 required
  scope calls for offline PDF/Office logic, not a wrapper fixture.
- **Impact:** Offline INT-006 runner would not catch a future regression in
  0.3 wrapper eligibility; sibling tests currently do. No gate failure.
- **Block:** no.
- **Acceptance:** optional reviewer-side 0.3 wrapper fixture in I-012; keep
  live PDF/Office deferred to INT-007.

## Blocked gates and residual

- G-INT006-2 is blocked by F-INT006-17; G-INT006-4 is not opened. G-INT006-0,
  G-INT006-1 and G-INT006-3 are green on the exact sealed client
  `5dceaac...8ad80`.
- Deferred/out-of-scope: live PDF/Office selection/scroll/zoom (sibling
  INT-007; recorded in live log `:15`; not required or claimed); offline I-012
  PDF/Office logic and prior I-013 suites remain the required coverage.
- Residual human UX: visual polish of side/tight placements and screenshot
  inspection; automation verified DOM visibility/hittability/non-overlap,
  selection retention, native Quote click, editor/Save, no pre-Save writes,
  one model call/no comment Send, and cleanup.
- Raw evidence: `reviewer-r3-gate.log`, `reviewer-r3-build-*`,
  `reviewer-r3-i012.log` (plus attempts 1–6 and debug logs),
  `reviewer-r3-prior.log`, `reviewer-live-r3-1.{log,json,console.log}`,
  `reviewer-live-r3-1-host.log`, `reviewer-r3-*` snapshots/hashes; prior
  round-2 evidence preserved in `integration-round2.md`, `reviewer-gates-r2.md`,
  and round-1 logs. No tracker issues created; no commit/push; worktree and
  main checkout preserved.
