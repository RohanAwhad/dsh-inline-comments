# INT-007 I-011 round-2 reviewer evidence

**Verdict for I-011: FAIL (blocking).** The isolated DSH 0.3.0-rc.5 host, sealed client, model output, assistant link/chip selection, Save/reopen/restore, math, Markdown/Code/Plain previews, PDF preview, cleanup and all non-Office gates passed. **Office preview selection still offers no Add** because the real 0.3 Office DOM adds an extra `div[data-slot="sidebar.right.tab.document.office.native"]` slot wrapper that the unchanged `frameInBody` slot check rejects. This is not the PreviewFrame body-wrapper issue fixed in this delta and is not covered by the approved spec (which says existing PDF/Office page, text-layer and slot checks remain unchanged).

## Environment
- Workspace: source_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`; worktree_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-007-rendered-selection`; branch `hai/INT-007-rendered-selection`; base_commit `eb097dc95e569b7c1e062c511d6358cb03c0ac31`; HEAD `bb5c97d…`.
- Seals: state `c116ca1c…`, spec `e75efdf…`, client `b6cfe4e5…`, pins 38/38, DSH `0.3.0-rc.5` (`reviewer-i011-run9.log:3`).
- Tested working tree: `M client.js` + `M src/selection.ts` + `M test/selection.test.ts`; no product/spec/state changes by this review.
- Live runner: `logs/hai-build-loop/INT-007/reviewer-i011-r2-live.mjs` — SHA-256 `de4cdbf677af1e0fb03ef251113dce0484d9ad3684f4ff948755f27ddd1ff8eb`, mode `644`; env-gated with `INT007_LIVE=1`.
- Runtime: Node `v24.24.0`; bundled Playwright Chromium 151 (`browser=151.0.7922.34`); Playwright `1.62.1`; system Chrome 144 was not used for PDF/Office.
- Isolation: disposable `DSH_HOME`, custom profile `int007live` from shipped web template, profile-local link to worktree, `--patch` overlay, dedicated random loopback port (`42081` run8, `34029` run9; never 3080); `--dump-config` asserted one inline-comments row (`reviewer-i011-run9.log:7`). Active GUI/profile hashes unchanged after each run.
- Live calls (INS-014 + lead authorization): run8 and run9 each made exactly one model prompt; `deepseek-official/deepseek-flash`, ~5.6s / 5.1s; request ids `e2095ab3-8ed8-4319-a775-d552f136dffd` (run8) and `422fee05-5a9e-421a-a2e7-06879af2175e` (run9); token usage in `reviewer-i011-run8.log:39` and `reviewer-i011-run9.log:38`. Credentials seeded only into isolated temp home (mode 600); retained logs contain 0 occurrences of the secret, host launch tokens are redacted.

## Commands and results
| Command | Exit/result | Evidence |
|---|---|---|
| `INT007_LIVE=1 INT007_LIVE_RUN=run8 node logs/hai-build-loop/INT-007/reviewer-i011-r2-live.mjs` | 38 PASS / 1 FAIL (preview-office-select) | `reviewer-i011-run8.log:100,111` |
| `INT007_LIVE=1 INT007_LIVE_RUN=run9 node logs/hai-build-loop/INT-007/reviewer-i011-r2-live.mjs` (adds DOM-chain diagnostics) | 38 PASS / 1 FAIL (preview-office-select) | `reviewer-i011-run9.log:97-99,110` |
| `git diff --check` | exit 0 | final status only the three builder files |

## Use cases (UC-036)
| Spec item | Expected | Actual | Result | Evidence |
|---|---|---|---|---|
| Sealed client + single isolated profile row | exact client bytes loaded | response contains sealed client; one inline row | PASS | run9:11, 7 |
| Real assistant output with links/chips | rendered links + both chip shapes | all present with `G5Nw3G_*`, vector-effect paths, `tabindex=0` | PASS | run9:40 |
| One Add for link/chip-spanning drag | one Add, exact quote/attribution | one Add; editor quote exact; assistant message/seq saved | PASS | run9:46-50 |
| Save/reopen/restore; zero pre-Save writes/sends | chips 0→1, reload restores, no Send | chips 0→1; reload restore + Edit reopen; one prompt only | PASS | run9:48-59, 101 |
| Negatives (user message, no comment Send) | no Add/Send | user-message selection rejected; no comment Send | PASS | run9:67, 101 |
| Plain assistant, math, Markdown link, Code, Plain previews | prior behaviors green | all PASS | PASS | run9:64,66,73,83,87 |
| Pending-Add invalidation | switching preview dismisses | dismissed | PASS | run9:79 |
| PDF preview on 0.3 wrapper | ready text layer; one Add; `Source: report.pdf` | ready; wrapper facts match; quote `second`; source filename only | PASS | run9:91-93 |
| Office preview on 0.3 wrapper | ready text layer; one Add; `Source: report.docx` | ready; wrapper facts match; **no Add** for selection `second` | FAIL | run9:97-99 |
| Cleanup | browser/profile/host/fixture/home removed; active GUI untouched | removed; stray 0; active hashes identical; worktree status unchanged | PASS | run9:109 |

## Blocking finding — SPEC_CHANGE_REQUESTED (I-011 / UC-036 Office)
- The real Office frame ancestor chain in the isolated host is:
  `[data-textpreview-body] > div[data-slot="sidebar.right.tab.document"] > div[data-slot="sidebar.right.tab.document.office.native"] > div.Ku8BfW_body > div[data-slot="sidebar.right.tab.document.office.pdf"] > section[data-document-zoom-frame]`
  (`reviewer-i011-run9.log:97`, `OFFICE_WRAPPER`).
- The PDF chain has only `[data-textpreview-body] > div[data-slot="sidebar.right.tab.document"] > section[data-document-zoom-frame]` (`reviewer-i011-run9.log:91`) and PDF selection now passes.
- `src/selection.ts:656-666` (`frameInBody`) accepts the PDF document-slot wrapper directly under the body, and for Office accepts only `body > [document slot] > OfficeBody container > [office.pdf slot] > frame` (or simplified fixture forms). It does not accept the additional `sidebar.right.tab.document.office.native` slot wrapper that DSH 0.3 always renders around the Office fallback (`OfficeBody.tsx:112-117,137`). The predicate therefore returns false and no candidate is produced.
- The approved spec explicitly says: “All existing PDF/Office page, text-layer, slot, visibility, range, geometry and location checks remain unchanged” (R-024 L497; same in F-021 L515/SD-022 L522) and authorizes only the PreviewFrame body-wrapper compatibility. Satisfying live Office acceptance requires extending the Office slot-chain tolerance (and pinning/adding fixtures for the `office.native` slot); that is a contract delta the current spec forbids. Therefore this is `SPEC_CHANGE_REQUESTED`, not a builder-only code fix.
- Requested contract delta (smallest testable): for Office only, accept exactly one direct HTML `div[data-slot="sidebar.right.tab.document.office.native"]` slot wrapper between the `sidebar.right.tab.document` slot and the Office body container (i.e. `body > [document slot] > [office.native slot] > HTML div (OfficeBody container) > [office.pdf slot] > frame`), with the existing document-slot/office.pdf-slot requirements preserved, exactly one each and only in that order; reject missing/duplicate/nested/wrong-name/non-div/foreign slots and every other structure fail-closed. Update pins (installed `OfficeBody`/live DOM shape), T-010, I-009 and I-011 fixtures/gates accordingly; keep all existing slot negatives and PDF behavior unchanged.
- Gate impact: G-INT007-3 requires I-011 green including live Office selection; provisionally G-INT007-0/1/2 pass on the current working tree.

## Failures and retries
- Round-1 failed attempts `reviewer-i011-run1…run7.log` preserved unchanged; run7 was the pre-fix receipt for the PreviewFrame wrapper failure.
- Round-2 attempt run8: exact sealed client loaded, PDF passes, Office fails with wrapper facts correct; no DOM chain diagnostics yet (`reviewer-i011-run8.log:100,111`).
- Round-2 attempt run9: reran with `frameAncestorChain`/`bodySlotWrappers` diagnostics; same single failure, isolating the `office.native` slot wrapper (`reviewer-i011-run9.log:97-99`). No product fix was applied pending spec routing.

## Residual human UX checks
- Visual placement/interaction of Add near Office selections after the slot fix, multi-page PDF selection, and native Quote coexistence at full visual scale remain reviewer-observed only after the spec delta is approved and implemented; the current live gate is blocked.

## Cleanup
- Both runs: browser closed, browser profile removed, isolated host terminated (`hostPidAlive=false`), fixture directory and disposable `DSH_HOME` removed, stray-process count 0; active profile hashes (`package.json 61b948cf…`, `cordis.patch.yml 273edd4c…`, `cordis.yml c300dcf2…`), plugin link and `127.0.0.1:3080` listener (pid 362881) unchanged; worktree status unchanged (`reviewer-i011-run8.log:110`, `reviewer-i011-run9.log:109`).
