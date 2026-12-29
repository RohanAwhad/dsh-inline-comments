# INT-006 M1 independent build review — round 2

**Verdict: FAIL** (2 SPEC_CHANGE_REQUESTED, 0 CODE_BLOCKER, 0 HAI_CHANGE_REQUESTED,
0 WARN, 1 NIT; 3 round-1 findings resolved).

Reviewed workspace verified before/after with
`python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root "$PWD"`:
source_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`, worktree_root
`/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup`,
branch `hai/INT-006-scroll-popup`, base_commit `eb097dc95e569b7c1e062c511d6358cb03c0ac31`;
HEAD `decae54ae3e6efdf404493333b52eb43b49c9bb2`, index 0 staged, worktree
`M client.js`, `M src/client.tsx`, `M src/selection.ts`, `?? test/scroll.test.ts`
(`r2-verify-before.json`, `r2-verify-final.json`, `r2-hashes.txt`).
Sealed reviewed `client.js` SHA-256
`c301279d951df00da6fe41b590830e2cc69fde545e72ddbcdce4ba424bd7aac2`, stable
across two builds. Authority state SHA-256
`c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`
(`captured_through: 2d4fbb6d...`); spec v4 SHA-256
`5893b56e3aecc8c88ccdcf0b466d39466887cb8eb5001d26a7b9be176fb5647c`;
preserved prefix SHA-256 `29d01c17...1ab39ed`. No `.hai`/spec/package/
dependency/DSH/API/storage/version change; no INT-007 product change.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| G-INT006-0 authority/workspace | PASS (verified) | `r2-verify-final.json`; `r2-hashes.txt`; spec/state hashes above |
| G-INT006-1 M1 unit/component | **PASS** | `r2-check.log`, `r2-build-1.log`, `r2-build-2.log`, `r2-test.log:121-127`; 116/116, stable client |
| G-INT006-2 M1 integration/preservation | **PASS** | I-012 8/8 (`r2-i012.log:74-80`); I-013 88/88 (`r2-prior-behavior.log:1596`); CfT 148 rendered 8+8 |
| G-INT006-3 M1 live acceptance | **FAIL** | `reviewer-live-run5.log:80-175`: 54 checks, 46 pass, 8 fail (2 native Quote, 6 PDF/Office/zoom-blocked); isolation/cleanup green |
| G-INT006-4 delivery | not opened | blocked by G-INT006-3 |

## Independent checks run

- Component: `CHROME_BIN=/usr/bin/google-chrome npm run check`, `npm run build`
  twice (exit 0; `client.js` stable), `npm test` → 116 tests / 116 pass / 0
  fail/cancelled/skipped/todo; baseline 107 + 9 new; only `src/client.tsx`,
  `src/selection.ts`, `client.js` and new `test/scroll.test.ts` changed.
- I-012 reviewer runner (hash `f4a9ba74...`): 8/8 offline real React/browser
  cases on sealed client, React 19.2.8, fixture-deps tree digest
  `3c38f7fc...`, pins OK, Chrome 144, cleanup (`servers:0`, sends 0).
- I-013 reviewer wrapper (hash `2b955d45...`): 88/88 (I-003 4, I-004 7,
  I-005 5/4/18/6, rendered rc2 8 + rc5 8 on hash-verified CfT 148, INT-004
  16, INT-005 12), zero fail/cancel/skip/todo; 36 run-owned adaptations
  recorded; INT-004 other 15 tests unchanged; Node v24.21.0 preserved;
  public-npm pin reconstruction verified; temp removed.
- Page/window semantics probe on real Chrome 144 (`r2-page-scroll-probe.log`):
  capture-phase document scroll target captured for programmatic and wheel
  window scroll; `scrollTouchesOwner` true for document/window/documentElement/
  body, false for unrelated (resolves F-INT006-01 semantics).
- I-014 live run5 (`INT006_LIVE=1`, isolated DSH 0.3.0-rc.5 host, temp
  DSH_HOME/profile, worktree plugin link, port 41323, `--no-open`, disposable
  fixture/session/browser, CfT 148 hash/API verified): served combined plugin
  bytes include sealed `c301...` and not main `631991...`; one authorized
  prompt (model `deepseek-official/deepseek-flash`, 21,273 ms, 1 request, no
  Send); UC-037 chat Add/scroll/offscreen/editor/Save/Edit/source pass;
  Markdown/Code/Plain preview scroll/offscreen pass; invalidation clear/stale/
  resize/file-switch pass; cleanup pass; native Quote interception and
  PDF/Office Add absence fail. Full details in `integration.md`.
- Final isolation: no run-owned processes/temp; 3080 user listener and active
  profile/main checkout unchanged; worktree unchanged
  (`r2-final-isolation-check.log`).

## Round-1 findings — resolved

- **F-INT006-01 (CODE_BLOCKER, duplicate scroll listener)** — resolved.
  `src/selection.ts:1049` now registers exactly one document capture `scroll`
  listener (no window listener); removal at `:1058`; built `client.js` has one
  add/remove pair; page/window semantics independently probed; I-013 prior
  suites now green 4/7/5/4/18/6. No prior test weakening.
- **F-INT006-02 (SPEC_CHANGE_REQUESTED, Chrome 144 lacks PDF API)** — resolved.
  Hash-verified CfT 148 (`adc1c21c...05c6f`, API `function`) used for rendered
  cases; 8/8 rc2 + 8/8 rc5; I-014 also used CfT for the whole run.
- **F-INT006-03 (SPEC_CHANGE_REQUESTED, stale INT-004 chip negative)** —
  resolved. Run-owned adaptation changes only the title words and the
  `file-chip-button` fixture to a genuine non-chip `ordinary-button`; other 15
  tests unchanged; 16/16.

## Findings

### F-INT006-14 — SPEC_CHANGE_REQUESTED — live PDF/Office Add absent on DSH 0.3.0-rc.5 (PreviewFrame content wrapper)

- **Affected gate/spec:** G-INT006-3, I-014, UC-038/UC-039/UC-040, SD-029;
  spec claims PDF/Office live checks are part of I-014 and "unaffected by
  INT-007" (`spec.md:613`; I-014 at `spec.md:615`; related R-029/UC-041 lines
  504/553/570).
- **Evidence:**
  - `src/selection.ts:674-675` requires `body.parentElement === owner` (and
    `frameInBody`) for PDF/Office selections.
  - Live run5, CfT 148, hash-verified previews: PDF opens (`reviewer-live-run5.log:142`)
    and Office opens (`:151`), but both leaf wrappers report
    `bodyParentTag=DIV`, `data-textpreview-content=true`,
    `bodyParentIsOwner=false`, `directBodyChildren=0`,
    `contentWrapperPresent=true` (`:143`, `:152`); selections "second" yield
    `addCount:0` (`:146`, `:155`); scroll and zoom checks are blocked
    (`:147-148`, `:156-157`). Offline I-012 fixtures use the old direct-body
    shape and pass.
  - Sibling INT-007's worktree has an approved spec delta/commit `bb5c97d`
    ("approve DSH 0.3 preview wrapper spec delta") with `previewFrameBody` and
    pin evidence for this exact DSH 0.3 `PreviewFrame` wrapper; INT-006 spec
    says not to fix INT-007 scope or change eligibility (`spec.md:494,560`).
- **Impact:** Required live PDF/Office acceptance cannot be green on this
  branch without changing PDF/Office eligibility/ownership or landing INT-007's
  wrapper fix. The spec's premise that PDF/Office live behavior is unaffected
  by INT-007 is factually wrong for DSH 0.3.0-rc.5.
- **Block:** yes (G-INT006-3).
- **Acceptance (spec delta):** reconcile I-014/G-INT006-3 with the approved
  INT-007 wrapper delta: either (a) explicitly exclude/sequence live PDF/Office
  selection checks out of INT-006's gate (defer to/after INT-007's landing) and
  state the remaining live coverage, or (b) authorize the minimal shared
  wrapper-compatibility ownership change in INT-006 and coordinate it with
  INT-007 (remove the "unaffected by INT-007" claim and update tests/gates).
  Re-seal and rerun I-012/I-013/I-014 after any product/test change.

### F-INT006-15 — SPEC_CHANGE_REQUESTED — plugin Add popover intercepts native Quote text on the same chat selection

- **Affected gate/spec:** G-INT006-3, I-014, UC-041; R-029
  (`spec.md:504`), SD-026 (`spec.md:553`), UC-041 (`spec.md:570`), SD-026's
  requirement that the plugin not intercept/suppress/depend on the native
  Quote bar and that Native Quote "remains available and behaves as shipped on
  the same selection".
- **Evidence:**
  - Live run5 on a real assistant selection: native bar and button present
    (`reviewer-live-run5.log:81`), but `hittable:false`, hit target is
    `BUTTON.dic-button` in `[data-inline-comments-ui]` (`:97`,
    `reviewer-live-run5.log:168`); the plugin Add rect
    `{left:692.5,top:464.5,width:119.2,height:29.5}` fully overlaps the native
    Quote rect `{left:712.19,top:468,width:79.98,height:30}`
    (`:97`). The behavior check is blocked ("native Quote text is not
    hittable") (`:99`, `:169`); screenshot
    `reviewer-live-run5-native-quote-overlap.png` visually shows only the Add
    button over the Quote area. Earlier failed run2 Playwright error already
    reported the `dic-button` subtree intercepting pointer events
    (`reviewer-live-run2.log:76,85`).
  - `src/client.tsx:138-165` renders the pending Add as a shell overlay popover;
    `src/comments.ts:161-166` places it above the selection; no coexistence
    placement is specified in the approved spec. R-029/SD-026 forbid depending
    on the native bar; the pending-overlay boundary allows a placement-only
    adjustment only "if strictly necessary" (`spec.md:512`) but gives no
    placement contract, while I-012 asserts the current exact popup position.
    A deterministic plugin-only placement contract is needed.
- **Impact:** On DSH 0.3.0-rc.5 every assistant selection shows both controls
  but the native Quote button is not pointer-accessible, violating R-029/UC-041
  despite plugin Add being visible. This is a required live gate item, not a
  visual warning.
- **Block:** yes (G-INT006-3; final verdict must not be warning-only per
  G-INT006-3).
- **Acceptance (spec delta):** define and authorize a plugin-only pending-Add
  placement that keeps both the Add action and native Quote text hittable on the
  same selection across viewport positions (without reading/hooking native
  Quote DOM), and update R-029/SD-026/UC-041 plus I-012/I-014 and offline
  expectations accordingly; alternatively explicitly scope native Quote
  coexistence out of INT-006 with human/spec approval. Re-seal and rerun.

### F-INT006-16 — NIT — offline fixtures do not model the new DSH 0.3 preview wrapper or native Quote coexistence

- **Affected gate/spec:** I-012/UC-041 fixture breadth; non-blocking follow-up
  to F-INT006-14/15.
- **Evidence:** I-012/fixture PDF/Office owners use direct
  `data-document-preview > data-textpreview-body` shape and no native Quote bar
  (`r2-i012.log:2`, fixture `7 pages`); all I-012 cases passed while live
  run5 failed those same behaviors. I-014 was the only gate that caught them.
- **Impact:** Future regressions in 0.3 wrapper/Quote coexistence would not be
  caught offline until live. Not an additional gate failure.
- **Block:** no.
- **Acceptance:** after the spec deltas above, add a 0.3 PreviewFrame content
  wrapper fixture and native Quote coexistence/hit-test fixture to the
  reviewer-owned/offline integration set (or document the live-only boundary
  deliberately).

## Blocked gates and residual

- G-INT006-3 is blocked by F-INT006-14 and F-INT006-15; G-INT006-4 is not
  opened. G-INT006-1 and G-INT006-2 are green on the exact sealed client.
- Residual human UX: run5 records a visual overlap screenshot; PDF/Office live
  scroll/zoom remains unverified because no Add is offered (offline I-012
  covers zoom/mode/content invalidation). No other required live checks remain
  unexecuted. Raw logs: `reviewer-live-run1.log` through
  `reviewer-live-run5.log`, `reviewer-live-run5.json`, `r2-*`, evidence
  `integration.md`; all run-owned processes/temp/ports cleaned
  (`r2-final-isolation-check.log`). No tracker issues created; no commit/push.
