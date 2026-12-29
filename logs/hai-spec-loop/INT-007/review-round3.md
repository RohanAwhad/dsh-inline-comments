PASS

# INT-007 canonical spec — independent spec review, round 3

## Verdict

**PASS.** No `HUMAN_ESCALATION` and no `SPEC_BLOCKER`. The amendment authorizes only the narrow PDF/Office `PreviewFrame` body-wrapper tolerance needed to preserve prior PDF/Office selection behavior, keeps the existing glyph/chip/math/surface boundaries unchanged, and is backed by installed-source and live-run evidence. The WARN/NIT items below are non-blocking and deferred.

Reviewed artifacts: `spec.md` SHA-256 `e75efdf2679a225edd429e31c754a037dd95443445d9ac435053751a32e8a26d`; `.hai/state.yaml` SHA-256 `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`; preserved prior spec bytes (first `134644`) SHA-256 `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`; workspace/session unchanged from `logs/hai-spec-loop/INT-007/workspace.json`.

## Findings

- **INT007-R3-W1 — WARN — trace authority for the PDF/Office preservation clause.**
  - Spec location: R-024 authority cell (L497), F-021 (L515), SD-022 (L522), intro authority sentence (L488: "only INT-007/DEC-016 authorize the behavior").
  - Authority/evidence: the wrapper clause preserves prior PDF/Office behavior, whose direct authority is prior spec R-009 (base spec L201) traced to `INT-003`/`DEC-006` (`.hai/state.yaml#L224-L236`) and R-015 (base spec L291, `INT-004`/`DEC-011`); the current R-024 authority cell cites `INT-007, DEC-016, INS-014` and "preserves ... R-012–R-020". The section does state that prior INT-003 v4 is preserved byte-for-byte, so the contract is still normative.
  - Impact: the trace chain is indirect and the intro sentence can be read as attributing the wrapper compatibility to INT-007/DEC-016 rather than to the existing INT-003/DEC-006 behavior. No new surface or human decision is involved, so no gate breaks.
  - Correction/question: cite `INT-003`/`DEC-006` (and R-009) explicitly in the R-024/F-021/SD-022 trace for the PDF/Office wrapper preservation, and scope the intro sentence to the new link/chip behavior. **Defer.**

- **INT007-R3-W2 — WARN — "missing wrapper" negative wording conflicts with the old direct-body positive.**
  - Spec location: T-010 (L542) and I-009 (L544) list "missing ... `[data-textpreview-content]` wrappers" among fail-closed negatives, while the same sentence and R-024 (L497)/F-021 (L515) require the old direct-body shape with no wrapper as a positive.
  - Authority/evidence: the old shape has the body directly under the owner and no content wrapper; the only failing "missing wrapper" case is when the body is not a direct child of the owner, which is already covered by "unpermitted body parent" / "wrapper not a direct child of the owner".
  - Impact: a test author could build a contradictory "missing wrapper" negative against the required old-shape positive. The normative requirement is unambiguous, so no implementation decision or gate is blocked.
  - Correction/question: qualify it as "wrapper missing while the body is not a direct child of the owner", or drop "missing" and rely on the unpermitted-parent and mixed/foreign-structure negatives. **Defer.**

- **INT007-R3-N1 — NIT — stale summary wording.**
  - Spec location: "Strictness retained" (L509: "All existing owner ... checks remain") and "Private interface sketch (none)" (L516: production changes are internal to `src/selection.ts` for token/attribute predicates plus the root scaffold class check).
  - Authority/evidence: R-024 (L497), F-021 (L515) and G-INT007-1 (L553) explicitly extend the owner/body wrapper check and add the PDF/Office wrapper predicate.
  - Impact: editorial only; the explicit requirement and gates govern.
  - Correction/question: qualify L509 as all *other* existing owner checks, and include the PDF/Office wrapper predicate in the L516 parenthetical. **Defer.**

- **INT007-R3-N2 — NIT — compiled wrapper pin-map offset off by one.**
  - Spec location: referenced evidence `logs/hai-spec-loop/INT-007/pin-map.txt` line 87.
  - Authority/evidence: `pins/previewframe-lib-content-wrapper.txt` is 902 bytes and occurs verbatim in installed `dsh-client-ui-sidebar-documentpreview/lib/client.js` line 2 at 1-based offsets 8050-8951; the map says 8050-8952. `pins.sha256` verifies the pin.
  - Impact: metadata-only; pin content and digest are correct.
  - Correction/question: change the map range to 8050-8951. **Defer.**

- **INT007-R3-N3 — NIT — live PDF/Office browser selection detail.**
  - Spec location: I-011 (L548), UC-036 (L536).
  - Authority/evidence: `logs/hai-build-loop/INT-007/integration-i011.md` records that bundled Playwright Chromium 151.0.7922.34 rendered PDF/Office, while system Chrome 144 failed PDF.js with `Map.prototype.getOrInsertComputed`.
  - Impact: repeatability/retry risk only for the newly expanded live PDF/Office gate; the gate is proven executable with Playwright's bundled Chromium and the spec says headless Playwright. No gate break.
  - Correction/question: record that the live PDF/Office runner must use a PDF.js-capable Chromium (bundled Playwright Chromium 151 as exercised); system `/usr/bin/google-chrome` remains usable for offline T-010/I-009 if intended. **Defer.**

### Carried round-2 deferred findings (not reopened)

`INT007-W-TABINDEX`, `INT007-W-PROBE-ASSERT`, `INT007-W-PROFILE`, `INT007-W-LIVE-DETAIL` remain deferred as accepted in round 2. This amendment adds no new evidence of blocking impact and does not change those mechanisms; the G-INT007-0 pin clause now correctly includes the new wrapper/live-evidence pins, and I independently verified the DSH version/package hash and PreviewFrame source shape.

## Verified amendment scope (fail-closed)

- Only the INT-007 section changed: hunks at L488, L497, L506-L508, L515, L522, L526, L535-L536, L538, L542, L544, L548, L552-L555. The first `134644` bytes of `spec.md` are byte-identical to base commit `eb097dc...` (prior INT-002/003/004/005 sections preserved; base spec is 484 lines — the prompt's "L1–483" label is off by one, while the spec's byte-based gate passes).
- Authority scope: PDF/Office wrapper compatibility is preservation of existing PDF/Office behavior only; it introduces no new commentable surface and no new `CONTROL`/sidebar tolerance. It is confined to the `pdfSelection` owner/body check; markdown/code/plain/HTML are explicitly excluded (R-024, F-021, SD-022).
- Fail-closed shape: accepts exactly (i) old direct-body owner shape with no wrapper and (ii) 0.3 single direct child HTML `div[data-textpreview-content]` containing the body directly; requires exactly one `[data-textpreview-body]` under the owner and one wrapper in the 0.3 shape; rejects any other parent, wrapper, nesting, multiple body/wrapper or foreign structure. All other PDF/Office page, text-layer, slot, visibility, range, geometry and location checks remain unchanged.
- No new IDs: only R-021–R-024, F-019–F-021, SD-020–SD-022, UC-032–UC-036, T-010, I-009–I-011, G-INT007-0–G-INT007-3 are used; R-021–R-023, F-019/F-020 and the prior accepted requirements remain intact.
- Boundaries unchanged: 0.3 LinkIcon allowance remains separate and never applied to math/old chip icons; shared SD-018/R-019 math allowlist unchanged; non-math native quote and assistant trim unchanged; icon characters excluded; sidebar stays chip-free; native Quote and `data-text-interaction-source` untouched; INT-006 out of scope; no DSH/DOM/CSS/package-version/API/dependency/storage/wire/UI/slot/panel changes; INS-015 package bump still deferred to the lead.
- State unchanged and validated; no new human authority requested.

## Verified trace coverage

- Stable ID and authority checks:
  - R-024 → F-021/SD-022, T-010, I-009, I-011, G-INT007-0..3; preserves R-012–R-020 and prior INT-003/R-009/R-015 behavior (see W1 for explicit-citation improvement).
  - R-021/R-022/R-023 → unchanged from accepted round 2: F-019/F-020/SD-020/SD-021, T-010, I-009, UC-032–UC-034, INT-007/DEC-016 and preserved INT-004/INT-005 contracts.
  - UC-035 (L535) and UC-036 (L536) now include old/new PDF/Office wrapper preservation and live PDF/Office positives respectively.
  - T-010 (L542) and I-009 (L544) require old direct-body positives, new 0.3 wrapper positives, and malformed/multiple/nested/non-div/foreign wrapper, unpermitted-parent, non-direct-wrapper and mixed-structure negatives (with the W2 wording caveat); both retain all existing PDF/Office checks.
  - I-011 (L548) explicitly requires live PDF/Office positives on the 0.3 content-wrapper shape: ready text layers and sentinels, one Add for selection "second" with filename-only source, and recorded wrapper facts. This matches the authorized R-024/F-021/SD-022 scope and prior R-009/INT-003/DEC-006 authority; old-shape live is not required on the 0.3 host because the real host has only the wrapper (old shape remains covered offline by T-010/I-009/I-010).
  - G-INT007-1/2/3 (L553-L555) update the patch scope, offline integration, and live gate for the wrapper predicate/tests.
- Flow/interface consistency: F-021 extends only `isScaffoldNewline` and the PDF/Office owner/body wrapper check; no new exported function/type/module/API/state owner; candidate/editor/draft/Save/invalidation rules unchanged. Manual checklist includes the wrapper pin.
- No authority trace is invented and no human-approved requirement is weakened; prior spec and authority remain preserved.

## PASS evidence (commands/results)

- Workspace: `worktree.py verify --worktree-root "$PWD"` exit 0; source_root/worktree_root/branch/base_commit match `logs/hai-spec-loop/INT-007/workspace.json`; session `session-d1e4ef6b-ade7-4cdb-994f-85a0cdca9afa`.
- State: `npm --prefix .hai run validate-state -- state.yaml` exit 0 (`valid: 7 intents, 16 decisions, 15 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 32 evidence, 0 open questions`); state SHA-256 `c116ca1c...`; `captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425` occurs exactly once; `git diff --quiet HEAD -- .hai/state.yaml` (state unchanged).
- Spec integrity: current `spec.md` SHA-256 `e75efdf...`; `head -c 134644 spec.md | sha256sum` = `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`; `diff` of the preserved prefix with base spec is empty.
- Pins: `sha256sum -c logs/hai-spec-loop/INT-007/pins.sha256` — 38/38 OK, including `previewframe-PreviewFrame.tsx` (`77a589d6...`), `previewframe-lib-content-wrapper.txt` (`a65af009...`), `reviewer-i011-wrapper-evidence.txt` (`d367bb03...`).
- Installed DSH: version `0.3.0-rc.5`; installed package.json SHA-256 `fe1647c581a684e0ed0ae5b7ac223965cf57720957a98107286a88c3d83a6399`, matching the spec.
- Installed source verification: `pins/previewframe-PreviewFrame.tsx` is byte-identical to installed `dsh-client-ui-sidebar-documentpreview/src/client/PreviewFrame.tsx` (diff empty); L64-L82 show the preview root, header, and L76 `<div className={css.content} data-textpreview-content>{children}<NavigatorSeat/></div>`. Installed `TextPreview.tsx` passes that body as PreviewFrame children (call L321, `data-document-preview={selected.id}` L325, body `data-textpreview-body` L431, close L507); PDF/Office live evidence confirms rendering through this shell.
- Evidence record: the compiled pin occurs verbatim in installed `lib/client.js` line 2 (902 bytes, 1-based offsets 8050-8951; see N2 for the pin-map end-offset typo); `pins/reviewer-i011-wrapper-evidence.txt` is byte-identical to `sed -n '90,98p;110p' logs/hai-build-loop/INT-007/reviewer-i011-run7.log` (diff empty). Log lines 92-98 show the live PDF/Office wrapper (`bodyParentIsOwner=false`, `directBodyChildren=0`, `contentWrapperPresent=true`) and failed `preview-pdf-select`/`preview-office-select`.
- Plugin predicate: `src/selection.ts:668-676` contains `pdfSelection` and L672 `body.parentElement !== owner || owner.querySelectorAll(':scope > [data-textpreview-body]').length !== 1`, confirming the failure mechanism cited by the spec and build-reviewer log. (The uncommitted builder fix was not reviewed or used as acceptance.)
- Executability: Node `v24.24.0`; `/usr/bin/google-chrome` present; `git diff --check` exit 0. The command block's state hash, capture, `head -c 134644` prefix hash and pin verification pass. The command block still has no explicit DSH-version/probe assertion (`INT007-W-PROBE-ASSERT`, carried from round 2); I independently verified the installed version/package hash and PreviewFrame source shape.
- Reviewer actions: no spec/state/product code modified and no issues published; only this ignored review log was written.
