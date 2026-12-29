# Devlogs

## 2026-11-10 — Inline Comments: native composer integration

- New standalone bundle, scoped to this directory; no DSH core changes.
- Live inspection confirmed additive `conversation.input.dock` and `shell.overlay` slots, session selectors, and theme tokens on DSH `0.2.0-rc.2`.
- Composer references provide the native send/persistence/failure-recovery path. Each comment is an atomic reference chip with a self-contained, readable quote/comment payload. The draft rail is derived from those chips, not a parallel server-side store.
- The live Inspect catalog omits `conversation`, `inputTriggers`, and scoped slash events. Their exact contracts were read from the installed packages' README files and shipped type declarations; session input exposes `insertReference`, so the plugin need not dispatch an uncatalogued event or intercept Send.
- Reloaded persisted text is rehydrated into chips using revision-guarded spans. The draft remains readable even with the plugin disabled.
- Installed through Plugin Manager: `application: applied`, no activation warnings; additive dock and overlay registrations confirmed live.

## 2026-11-11 — Review and stabilization

- Strict type check, browser build, and 22 regression tests pass. The actual browser artifact imports only the page's React runtime.
- Independent read-only review found and prompted fixes for interrupted-response fractional sequence values, stale raw-rehydration spans, ambiguous duplicate-reference activation, locale revisions discarding unsaved editor text, and codec unload stranding draft chips.
- Native GUI checks so far: selection tooltip, two unsent comments, exact-target editing/removal, general textbox text retained, and persisted draft restored after refresh. No captured console errors.
- Observed native multiline replacement accumulating blank paragraphs on refresh. Canonical persistence now stays on one physical line (newline/tab entities preserve exact content); native Send expands chips into readable quoted feedback. Earlier multiline envelopes remain parseable.
- Live final acceptance passed: two comments plus general text submitted as exactly one ordinary user message; readable quote blocks retained both sources and both comments; the model replied `COMBINED_OK`; the native draft cleared. A separate comment-only batch also reached the model as one message.
- Two consecutive refreshes retained the same draft without further blank-paragraph growth. Actual loaded asset content confirmed the final codec and lifecycle guard, rather than inferring activation from boot metadata.
- Light and dark editor styling verified through native Settings; original dark preference restored. Empty-save refusal, Escape cancellation, and a narrow popup fitting its viewport passed. No captured console errors. Local verification images remain under ignored `logs/screenshots/`.
- Teardown/owned-chip demotion is regression-tested. Live global disable/re-enable was intentionally not performed while the feature was actively being used.
- Private repository created: https://github.com/RohanAwhad/dsh-inline-comments . The initial release includes the built browser artifact for direct installation; final publication is the initial commit/push.

## 2026-12-15 — Sidebar comment intent

- Recorded `INT-001` in `.hai/state.yaml`: let users add inline comments to selected sidebar text as they can to assistant responses. Intent only; no plugin behavior changed.

## 2026-12-15 — Right-hand document passage comments

- Spec v3 passed independent review for `INT-001` / `DEC-001`: selected passages in right-hand Markdown, syntax-code and plain-text previews, not navigation labels. Gates cover exact quotes, delivery to the foreground draft, existing assistant refs and visible floating previews when the dock is collapsed.
- M1 passed after independent browser checks caught malformed entity promotion and unwanted spaces beside restored or edited references. Both are fixed; valid assistant data stays compatible. The reviewer passed 35 component tests, the mixed-draft browser suite, and pinned Host editor checks. Offline builds use the verified, dev-only React types lock correction (19.2.18); runtime dependencies and peer scope are unchanged.
- M2 and the integrated build passed. Real drags in right-hand Markdown, numbered code and plain text saved only the highlighted substring to the foreground draft; the same worked in a floating preview with the dock collapsed. Reopening a file did not revive a stale selection. The fixes use plugin-owned top-layer popups and distinguish a fresh selection from a retained range becoming visible.
- Final independent verification ran headlessly: strict check/build, 45/45 component tests, 18/18 main integration checks and 6/6 additional repair checks, with mixed-draft and native-editor regression suites also passing. See [M2 evidence](https://github.com/RohanAwhad/dsh-inline-comments/blob/5347c1f3d5260d77e216219f3dbdf651d7969cb3/logs/hai-build-loop/M2-integration.md). No live chat message, model request, deployment or change to the running GUI.
- PR review: [spec v3 and its test evidence](https://github.com/RohanAwhad/dsh-inline-comments/tree/pr-1-build-evidence-5347c1f) are archived outside the product tree; the component tests remain in `test/`.

## 2026-12-16 — Remove the duplicate comment panel

- Draft assistant and sidebar comments now appear only as chips in the message box. The hidden marker still identifies the foreground conversation; the chip editor and send path are unchanged.
- The mixed-draft regression failed on the previous bundle and passed after rebuilding. Strict type checking and all 46 tests passed, including the offline sidebar selection tests.

## 2026-12-17 — Sidebar comment locations intent

- Checkpointed [issue #3](https://github.com/RohanAwhad/dsh-inline-comments/issues/3) as one active intent, [`INT-002`](.hai/state.yaml#L83-L101): file and reliable source lines for code/plain text, filename only for rendered Markdown, and source shown without a new panel. The intent document validated; no plugin code changed.
- M1: the optional location codec passed independent review, with 68 component tests and all registered-codec and raw-boundary probes green. The fixes retain safe basenames, keep nested malformed refs raw, and prevent native chip bytes from consuming neighboring refs. See the [M1 evidence](logs/hai-build-loop/INT-002-M1-integration-r4.md).
- M2: sidebar selections now retain the original file and reliable source lines through save, restore, edit, and normal message serialization. Rendered Markdown uses the filename only. The source appears in the existing editor, with no new panel or change to composer chips.
- Final independent PASS: 77/77 full-suite tests, 4/4 codec cases, 7/7 current browser cases, and all four archived INT-001 suites (5/4/18/6), with zero skips on the same sealed build. See the [integration evidence](logs/hai-build-loop/INT-002-M2-integration.md). No live DSH or model call was needed; the installed checkout was unchanged. The [publication tooling note](logs/hai-build-loop/M1-publication-environment.md) records the separate incidental npm probe.
- PR #4 review: use the preview header's stable PathLabel markers instead of its generated CSS class. A renamed or unstyled header still vetoes a conflicting relative path; document-body labels cannot. Rebuilt and reran 78 plugin tests, 4 codec cases, 7 browser cases, and all four prior behavioral suites; zero skips.

## 2026-12-17 — Rendered sidebar comments intent

- Checkpointed [issue #5](https://github.com/RohanAwhad/dsh-inline-comments/issues/5) as one active intent, [`INT-003`](.hai/state.yaml#L118-L135): selectable HTML, PDF, and converted Office passages, preserving HTML isolation, exact quote and filename, and the existing draft flow. Validated the state and kept the viewer audit as supporting context. Implementation did not start at the checkpoint.
- The first delivery is PDF and converted Office only; [spec v4 passed independent review](logs/hai-spec-loop/INT-003/SPEC_APPROVED.md). Rendered HTML remains unsupported because shipped DSH does not expose a supported selection for its isolated previews. [Issue #6](https://github.com/RohanAwhad/dsh-inline-comments/issues/6) tracks that capability separately; any PDF/Office PR must disclose the limitation and link to it.
- M1 (issue #5): selectable text in ready PDF and converted Office previews offers **Add comment** in the active docked preview and visible float, keeping the exact native quote and the original filename. Independent gates passed on sealed client `21f54698…`: T-009 87/87 unit tests, prior-intent behavioral suites 4/7/5/4/18/6, and the reviewer-owned two-pin integration [8/8 on rc.2 and rc.5](logs/hai-build-loop/INT-003/reviewer-i006-evidence.md), zero skips; see [gate evidence](logs/hai-build-loop/INT-003/reviewerA-gates.md). Rendered HTML remains pending #6 and was not changed.
- During final testing a separate shipped gap surfaced: selections containing rendered links (assistant responses and rendered Markdown) show no Add comment because link icons are `<svg>` controls. Researched and filed as [issue #7](https://github.com/RohanAwhad/dsh-inline-comments/issues/7) with the root cause and case matrix; not part of this milestone.

## 2026-12-17 — Rendered link selection intent

- Recorded [`INT-004`](.hai/state.yaml#L195-L210) in `.hai/state.yaml`: let users add inline comments to selections that include rendered links in assistant responses and rendered Markdown previews ([issue #7](https://github.com/RohanAwhad/dsh-inline-comments/issues/7)), keeping the exact quote and existing attribution, treating the link glyph as part of the passage, and preserving existing control exclusions. Intent only; no plugin behavior changed.

## 2026-12-17 — Rendered link selection spec

- [Spec v6 for INT-004 passed independent review](logs/hai-spec-loop/INT-004/SPEC_APPROVED.md): rendered links in assistant responses and rendered Markdown previews become part of the commentable passage (issue #7), with the exact quote and existing attribution. Only the rendered link's leading decorative glyph is tolerated, fail-closed; non-glyph selections keep today's geometry, and all prior behavior is preserved. Web-search tool-call views stay out of scope.
- The first draft was blocked for widening into unapproved web-search surfaces and was rescoped; the live-testing (INS-007), draft-PR (INS-008) and babysit (INS-009) instructions are recorded in `.hai/state.yaml`.

## 2026-12-17 — Rendered link selections

- M1 for [issue #7](https://github.com/RohanAwhad/dsh-inline-comments/issues/7): a selection that includes a rendered link in an assistant response or rendered Markdown preview now offers Add comment with the exact native quote and existing attribution. Only the rendered link's leading decorative glyph is tolerated, fail-closed; glyph-spanning selections anchor on visible text fragments, and all other selection behavior and exclusions are unchanged.
- Independent gates on final sealed client `9e2ac115…`: T-009 98/98, prior replay 4/7/5/4/18/6, reviewer-owned I-006 16/16 ([evidence](https://github.com/RohanAwhad/dsh-inline-comments/blob/pr-evidence/int-004-links-f5ca4410/logs/hai-build-loop/INT-004/integration-i006.md)), and live I-008 36/36 in the real running DSH app ([evidence](https://github.com/RohanAwhad/dsh-inline-comments/blob/pr-evidence/int-004-links-f5ca4410/logs/hai-build-loop/INT-004/integration-i008.md)); final reviewer verdict PASS ([review](https://github.com/RohanAwhad/dsh-inline-comments/blob/pr-evidence/int-004-links-f5ca4410/logs/hai-build-loop/INT-004/reviewerK-final.md)).
- Live validation surfaced a pre-existing INT-003 bug: real PDF/Office previews sit under host slot wrappers, so their text selections never offered Add. Selection validation now accepts the shipped slot/OfficeBody wrapper chains fail-closed, with wrapper fixtures in T-009 and I-006; PDF and Office pass live. The fix is included because INT-004's accepted live gate requires those regressions green. Non-blocking residuals: the spec's I-007 command block omits the ignored fixture-deps staging (staged unmodified, hash recorded), the archived live test session remains in the host's full session index, and the live run was headless (visual/accessibility checks remain manual).
- PR #9 review follow-ups: renamed the shadowed `visible` local to `visibleRect` and re-ran all gates on the rebuilt client; moved the ignored build evidence to [pr-evidence/int-004-links-f5ca4410](https://github.com/RohanAwhad/dsh-inline-comments/tree/pr-evidence/int-004-links-f5ca4410) rather than the PR diff; documented why the required INT-003 wrapper fix is included. Retained digests: I-006 runner `7700711a…`, live runner `f2c1a8e0…`, I-006 evidence `efacb290…`, I-008 evidence `bc4a3027…`, reviewer H gates `ef7ae392…`, reviewer L live log `7c06200f…`, renderer pins `c6844fd5…`.

## 2026-12-18 — File-path and math reference intent

- Recorded [`INT-005`](.hai/state.yaml#L259-L277) in `.hai/state.yaml`: let users add inline comments to selections that include rendered file-path chips and rendered math (`$...$`) in assistant responses and rendered Markdown previews ([issue #10](https://github.com/RohanAwhad/dsh-inline-comments/issues/10)), keeping the exact quote and existing attribution and preserving existing exclusions. Intent only; no plugin behavior changed.
- Renderer inspection: file-path chips are clickable `button` controls with an `svg` icon (inline-code file mentions and relative markdown links); `$...$` renders through KaTeX with MathML, aria-hidden HTML and svg nodes — the selection guard rejects those nodes. Math quote handling with hidden MathML is recorded as an unverified assumption for the spec.

## 2026-12-19 — File-path and math comment spec

- [Spec v13 for INT-005 passed independent review](logs/hai-spec-loop/INT-005/SPEC_APPROVED.md): rendered file-path chips (assistant responses only) and rendered math in assistant responses and rendered Markdown previews ([issue #10](https://github.com/RohanAwhad/dsh-inline-comments/issues/10)) become part of the commentable passage. Only the pinned KaTeX and file-chip shapes are tolerated, fail-closed; images, forms, toolbars, user messages and other surfaces stay excluded.
- The sidebar Markdown preview renders no file chips under the pinned renderer, so file chips are assistant-only and previews cover math only. After six blocker rounds the human chose a simplified visible-text quote for math selections (H21/DEC-014): hidden MathML and U+200B are omitted, block separators follow a small rule, and whitespace may differ from native copy in rare structural edge cases; selections without rendered math keep the exact native quote.

## 2026-12-19 — File-path chips and math in selections

- M1 for [issue #10](https://github.com/RohanAwhad/dsh-inline-comments/issues/10): selections that include rendered file-path chips (assistant responses only) and/or rendered math (assistant responses and rendered Markdown previews) now offer Add comment. Only the pinned file-chip shapes and KaTeX 0.18.7 output are tolerated, fail-closed; hidden MathML and U+200B are omitted from math quotes per the human's simplified visible-text decision (DEC-014/H21), and non-math quotes stay exact native.
- Independent gates on the final sealed client `53b3684b…`: T-009 107/107, prior replay 4/7/5/4/18/6, reviewer-owned I-006 12/12 ([evidence](https://github.com/RohanAwhad/dsh-inline-comments/blob/pr-evidence/int-005-file-math/logs/hai-build-loop/INT-005/integration-i006.md)), and live I-008 71/71 in the real running DSH app ([evidence](https://github.com/RohanAwhad/dsh-inline-comments/blob/pr-evidence/int-005-file-math/logs/hai-build-loop/INT-005/integration-i008.md)). Gate evidence and reviewer reports are kept on [pr-evidence/int-005-file-math](https://github.com/RohanAwhad/dsh-inline-comments/tree/pr-evidence/int-005-file-math); digests: I-006 runner `8277fd34…`, live runner `29d7f5a9…`, I-006 evidence `f4b85a29…`, I-008 evidence `4756e6c5…`.
- The first independent build review failed on two fail-closed gaps (reference chips and text-only forms); the builder rejected `[data-ref-chip]`/form nodes and required non-whitespace chip labels, and the fresh review passed. Residual notes: the live inline-code chip positive needs an assistant-produced file (a minimal tool prompt was authorized and used); the preview renders no file chips; archived disposable sessions remain in the host index; the live run was headless.

## 2026-12-26 — Public package prep

- Renamed the npm package to `@rohanawhad/dsh-inline-comments`, switched compatibility to `engines.dsh: "^0.3.0-rc.5"`, added the MIT license and package repository metadata, and updated the README install path.

## 2026-12-28 — Scroll and rendered-chip bug intents

- Checkpointed the DSH 0.3 recording as two active intents: `INT-006` keeps **Add comment** available for a valid selection while the chat or preview scrolls (the native **Quote text** pill stays), and `INT-007` restores **Add comment** for assistant selections spanning rendered links and file-path chips (recorded examples: `WLP-8086`, `INT-027`, `state.yaml`, `gateway.py`, `review.py`). Each intent has its own implementation subagent and headless live-test/PR/code-review/babysit instructions; no plugin code changed yet.

## 2026-12-28 — Scroll-stable comment action spec

- [INT-006 spec v6 passed independent review](logs/hai-spec-loop/INT-006/SPEC_APPROVED.md): a still-valid selection keeps its one **Add comment** action while the chat or supported document preview scrolls, tracks the visible passage, hides without dismissing when wholly clipped or no quote-safe placement fits, and dismisses only on invalidation/owner change. Plugin Add uses plugin-only first-visible-line/clamped geometry to coexist with DSH's native **Quote text** bar without overlap; native Quote behavior is unchanged. The delta preserves prior spec bytes and is scoped to plugin-side selection/pending placement behavior with no version bump.
- Build-review spec routing added the recorded run-owned replay adaptations: hash-verified Chrome-for-Testing 148 for rendered PDF/Office checks and live PDF/Office verification (system Chrome 144 lacks the renderer's `Map.prototype.getOrInsertComputed`), and a genuine ordinary-button negative replacing the stale INT-004 file-chip negative superseded by INT-005.
- Live PDF/Office selection/scroll/zoom checks are deferred to sibling INT-007's DSH 0.3 PreviewFrame wrapper/Office native-slot compatibility; INT-006 keeps offline PDF/Office logic coverage and chat/Code/Plain/Markdown live scope, including multi-line/partial native Quote coexistence.
- Gates cover 107 baseline tests plus new scroll/observer/pending geometry cases, reviewer-owned offline integrated browser checks (I-012), the 88-case prior-behavior replay on the sealed final client with recorded Linux/client-id/seal/UC-002 adaptations (I-013), and an env-gated isolated DSH 0.3.0-rc.5 real-host headless live acceptance (I-014). Remaining WARN/NIT items are recorded in the approved evidence.
