PASS

# INT-007 canonical spec — independent spec review, round 2

## Verdict

**PASS.** No `SPEC_BLOCKER` and no `HUMAN_ESCALATION`. Both round-1 `SPEC_BLOCKER`s are independently verified fixed; the round-2 fixes introduce no new required-gate break. The four deferred round-1 WARN/NIT items remain non-blocking and deferred for the build/live rerun.

## Findings

- **`INT007-W-TABINDEX` — WARN — R-023 (L496), F-020 (L513), SD-021 (L520).**
  Source authority/evidence: installed `render.tsx` 0.3 buttons omit `tabindex` on 0.2.1 shapes and carry the context-menu `tabindex="0"` on 0.3 shapes (`trigger.ts` L30-L32; `AssistantNodeView` L22-L37; `ChatView` L290-L291); spec allows optional exact `tabindex="0"` on both old and new button shapes.
  Impact: an unshipped old-token + `tabindex="0"` combination is accepted, a minor widening beyond the exact 0.2.1 shape. Still an exact, narrow attribute allowlist; does not break any required gate or prior exclusion.
  Correction/question: if desired, require `tabindex` only with the new tokens (or reject it on old shapes). Optional.
  **Defer** (carried from round 1; not gate-breaking).

- **`INT007-W-PROBE-ASSERT` — WARN — G-INT007-0 (L551), command block L561-L568.**
  Source authority/evidence: the command block asserts Node v24.24.0, worktree/state validation, state hash, capture line, 134644-byte spec-prefix hash and the pin hashes; it does not assert installed DSH `0.3.0-rc.5`/package SHA `fe1647…` or rerun `probe.mjs`. This review independently verified package version/hash and reran the probe; the output exactly matches `probe.log` (old shapes accepted; 0.3 fallback glyph and both 0.3 chips rejected; 0.3 site-mark accepted; 0.3 root-class math adds literal newlines; old root class preserved).
  Impact: command block alone would not catch a changed DSH install; independent spec/build gates still verify the renderer facts.
  Correction/question: add an explicit DSH version/package-hash assertion and optionally execute the probe. Optional.
  **Defer** (carried from round 1; not gate-breaking).

- **`INT007-W-PROFILE` — WARN — I-011 (L547), UC-036 (L535).**
  Source authority/evidence: `logs/hai-build-loop/INT-007/env-notes.md` records a verified Linux isolated setup (disposable `DSH_HOME`, custom profile from the shipped web template, profile dependency + `dsh.profile.bundles`, headless page load). `dsh plugin --profile <name> add` updates the profile bundle list (`dsh-plugin-manager/src/operations.ts` L100-L125), and the plugin's own `cordis.patch.yml` inserts its entry; an additional `--patch` "insert plugin entry" overlay could duplicate that insert.
  Impact: ambiguity in the live-gate staging recipe; not a product/spec correctness gate, and the working isolated setup is documented.
  Correction/question: reconcile to one mechanism (prefer the env-notes profile-bundle path, or use the `--patch` insert only if the plugin is staged as a dependency without being added to `dsh.profile.bundles`). Optional before I-011.
  **Defer** (carried from round 1; not gate-breaking).

- **`INT007-W-LIVE-DETAIL` — WARN — I-011 (L547), UC-036 (L535).**
  Source authority/evidence: I-011 requires real assistant output and live verification; `env-notes.md` supplies the credential-seeding, model, RPC/session and cleanup recipe. The spec itself does not spell every credential/model detail.
  Impact: live-run preparation detail only; env-gated and reviewer-owned, not part of `npm test`.
  Correction/question: follow `env-notes.md`, keep all secrets out of logs, record hashes/steps/cleanup. Optional.
  **Defer** (carried from round 1; not gate-breaking).

## Round-1 blocker fixes independently verified

1. **0.3 chip-icon `vector-effect` allowance (R-022/R-023/F-019/F-020/SD-020/SD-021/T-010/I-009).**
   - Installed `LinkIcon.tsx` and `icons/shared-artwork.tsx` confirm all non-URL artwork paths (Photo/PaperDoc/Paper, Globe/CodeBrackets/FolderClose) carry `vectorEffect="non-scaling-stroke"`; known-host `SiteGlyph` path is only `d` + `fill="currentColor"` with no `vector-effect`.
   - Installed `FileTypeIcon`/`code-file-types` confirm `classifyLinkPath('gateway.py')` → code/CodeBracketsArtwork and `classifyLinkPath('INT-027')` → other/PaperGlyph.
   - The spec now explicitly applies a **separate** 0.3 LinkIcon allowlist to BOTH external-link glyphs and the two 0.3 chip icon shapes, permits exact `vector-effect="non-scaling-stroke"` on `path` descendants only, requires 0.3 category-artwork chip icons as positives, rejects `vector-effect` on `svg`/`g`/non-path shapes, old 0.2.1 chip icons and math svg/path, and keeps the shared glyph/math attribute sets un-extended. The plugin's current `MATH_SHAPE_ATTRS`/`MATH_SVG_ATTRS` derive from `GLYPH_*` (`src/selection.ts` L36-L37), so this separation is required and correctly specified.
   - T-010 (L541) and I-009 (L543) require the 0.3 category-artwork positives and the wrong-value/non-path/shape-kind negatives (including old chip icons and math svg/path); no coverage gap found for the added allowance.

2. **I-010 prior-behavior replay staging (L545, command L574-L591).**
   - Ran an independent staging simulation using the exact command flow: `git clone --no-hardlinks "$PWD"` (works from the linked worktree), full worktree tar overlay excluding `.git`, `node_modules`, `.hai/node_modules`, restored all six test files from base `eb097dc…`, copied both `node_modules` trees.
   - Verified cloned `src/selection.ts` hash equals current source; all six restored test-file hashes equal the base blobs (0 mismatches); clone contains current `spec.md`.
   - `node --test --test-reporter=tap test/*.test.ts` in the staged clone: **107 tests, 107 pass, 0 fail/cancelled/skipped/todo**; the spec's awk summary assertion returns success. Cleanup trap removed the temp clone; no review temp dirs remain.
   - Per-file base counts verified as **9/21/17/8/8/44 = 107**, matching T-010 and I-010 prose. The previous blocker (old tests running against old source) is fixed.

## Trace coverage (independently checked)

- Authority line references verified against `.hai/state.yaml`: INT-007/DEC-016/INS-014–INS-015 at L322-L337; H22/H23 at L181-L190; ASM-001 at L361-L365; INT-004 decisions at L258-L272; INT-005 decisions at L283-L297.
- Stable IDs are sequential and non-duplicated in the spec: requirements R-021–R-024; flows F-019–F-021; decisions SD-020–SD-022; use cases UC-032–UC-036; tests T-010, I-009–I-011; gates G-INT007-0–G-INT007-3. All referenced IDs resolve.
- Trace matrix:
  - R-021 → F-019/F-020, UC-032/UC-033, T-010, I-009; DEC-016/H22/H23. R-022 → F-019/SD-020, extends R-013, applies to R-023, preserves INT-004/R-019; T-010/I-009; UC-032–UC-034.
  - R-023 → F-020/SD-021, extends R-017, applies R-022/SD-020, preserves INT-005; T-010/I-009; UC-032/UC-034.
  - R-024 → F-021/SD-022, preserves INT-005/R-012–R-020; T-010/I-009/I-010/I-011; UC-033–UC-036.
  - UC-036 → INS-014 and I-011; G-INT007-3 → INS-015; G-INT007-2 → I-009/I-010; G-INT007-1 → T-010.
- Scope text is consistent: plugin-side only; production changes internal to `src/selection.ts`; no package-version bump (INS-015 deferred to lead after both PRs merge); no DSH/DOM/CSS/dependency/API/slot/panel/storage/wire changes; native Quote and `data-text-interaction-source` untouched; INT-006 scroll out of scope. No new human authority is requested.
- Fail-closed/no-regression language retained: old 0.2.1 shapes remain accepted; math allowlist unchanged and explicitly non-inheriting; non-math native quote and assistant trim unchanged; icon chars excluded; sidebar chips remain absent; all prior exclusions/surfaces preserved.

## PASS evidence (commands/results)

- Workspace fields match `workspace.json`: source root, worktree root, branch `hai/INT-007-rendered-selection`, base `eb097dc95e569b7c1e062c511d6358cb03c0ac31`; `worktree.py verify` OK; session `session-d1e4ef6b-ade7-4cdb-994f-85a0cdca9afa`.
- `npm --prefix .hai run validate-state -- state.yaml`: valid (7 intents, 16 decisions, 15 instructions, 4 research, 1 assumption, 6 observations, 32 evidence, 0 open questions).
- Hashes: current `spec.md` `3502fae4d8fda07a1537b42bc2c58ab8641fd909bdf9220e57a9593fc9bef53d`; `.hai/state.yaml` `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`; preserved base prefix `head -c 134644` = `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed` (base spec is 134644 bytes / 484 lines; the new section follows after the preserved prefix).
- `sha256sum -c logs/hai-spec-loop/INT-007/pins.sha256`: all pins OK. Full-file pins are byte-identical to the installed 0.3.0-rc.5 sources; all compiled-extract pins occur verbatim in the corresponding installed `lib/client.js`/source; old tokens `_markdown_1ypvv_5`, `_fileMention_1ypvv_85`, `_fileLink_1ypvv_59`, `_linkIcon_1ypvv_94` occur 0 times in the installed primitives lib; `G5Nw3G_markdown/fileMention/fileLink/linkIcon` are present.
- Environment: Node `v24.24.0`; installed DSH `0.3.0-rc.5`, package.json SHA-256 `fe1647c581a684e0ed0ae5b7ac223965cf57720957a98107286a88c3d83a6399`; Chromium 144.0.7559.96 via `/usr/bin/google-chrome`; Playwright available.
- Re-ran `node logs/hai-spec-loop/INT-007/probe.mjs`: result object matches `probe.log` exactly; verified old shapes accepted, 0.3 fallback link/inline chip/relative chip null, 0.3 site-mark accepted, 0.3 root-class math `Before x2\n\n\n\nAfter`, old root-class math `Before x2\n\nAfter`.
- Source-shape facts independently confirmed from installed sources: `MarkdownText` root `G5Nw3G_markdown` + `data-text-interaction-source`; `MarkdownAnchor` leading `LinkIconMedium kind="url"` with class `G5Nw3G_linkIcon`, anchor `getTriggerProps`, target/rel; inline-code mention and `MarkdownFileLink` classes/attrs/tabindex; `SiteGlyph` known-host path; `classifyLinkPath` results for `gateway.py`/`INT-027`; `MarkdownBody` passes no `fileMentions`/`textInteractionSource` and sidebar package has no `MarkdownDelegateProvider`; `producedFileMentions` context-menu props; quote action bar separate.
- Base prior suite (`npm test` on the current base worktree): 107 pass, 0 fail, 0 skipped/todo. I-010 staging simulation (above): 107 pass and the exact spec awk gate succeeds.
- Working tree after review: only ` M spec.md`; no product/spec/state edits by this reviewer except this ignored review log; no temp clone remains.

## Verdict note

The round-2 changes (chip-icon `vector-effect` allowance and corrected I-010 staging) are coherent, build-ready and fail-closed. The remaining items above are the previously deferred WARN/NIT details and do not block the build or any required gate.
