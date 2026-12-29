# SPEC_APPROVED — INT-007 · DSH 0.3 rendered links and file-path chips

Independent spec reviewer verdict: **PASS** (round 4; rounds 1/2 resolved, plus two post-build SPEC_CHANGE_REQUESTED amendments). The first draft was blocked on two SPEC_BLOCKERs: 0.3 chip icons also carry `vector-effect`; and I-010's replay command would have tested base source. The build review then failed live I-011 on PDF/Office because DSH 0.3 wraps `[data-textpreview-body]` in `[data-textpreview-content]`; and the round-2 live review then failed Office because DSH 0.3 adds a `sidebar.right.tab.document.office.native` slot between the document slot and OfficeBody. Both were amended narrowly and re-reviewed to PASS. Reviews: `review-round1.md` (orchestrator transcription), `review-round2.md`, `review-round3.md`, `review-round4.md`.

## Handoff facts

- Workspace: source_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`; worktree_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-007-rendered-selection`; branch `hai/INT-007-rendered-selection`; base commit `eb097dc95e569b7c1e062c511d6358cb03c0ac31` (see `workspace.json`).
- Session: `session-d1e4ef6b-ade7-4cdb-994f-85a0cdca9afa`.
- Authority: `.hai/state.yaml` SHA-256 `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`, captured through `2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`; INT-007 with DEC-016 and INS-014/INS-015; evidence H22/H23; prior INT-004/INT-005 contracts preserved; validator valid (7 intents, 16 decisions, 15 instructions, 4 research, 1 assumption, 6 observations, 0 unapproved actions, 32 evidence, 0 open questions).
- Spec: `spec.md` SHA-256 `b9717407d793ec5de907741020ff78b18edb423fe0452d3ef6fe4a821c45edf3` (round 4 amendment); INT-007 section starts at L484; prefix L1–L483 SHA-256 `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed` (INT-002/003/004/005 preserved).
- Installed DSH: 0.3.0-rc.5, package.json SHA-256 `fe1647c581a684e0ed0ae5b7ac223965cf57720957a98107286a88c3d83a6399`; Node v24.24.0; Chrome 144 via `/usr/bin/google-chrome`.
- Evidence: `pins.sha256` (44 entries verified after adding PreviewFrame and Office native-slot evidence), `pin-map.txt`, `pins/`, `probe.mjs`/`probe.log` (current-source selection probe), `preflight.log`, `workspace.json`, `logs/hai-build-loop/INT-007/reviewer-i011-run7.log` (live PDF/Office wrapper failure evidence), and `logs/hai-build-loop/INT-007/integration-i011-r2.md` + run8/run9 logs (live Office native-slot failure evidence).

## Scope (authority)

- R-021/R-022: assistant-response selections spanning rendered external links and/or rendered file-path chips offer Add with exact native quote and existing assistant message/sequence attribution; reference paths are preserved; chips remain assistant-only (sidebar 0.3 still renders no chips). External links use the shared MarkdownText renderer in assistant rows and sidebar Markdown; the 0.3 LinkIcon allowlist permits exact `vector-effect="non-scaling-stroke"` on `path` only for both external-link glyphs and 0.3 chip icons, while old 0.2.1 chip icons and the SD-018 math shape allowlist stay unchanged.
- R-023: accept old 0.2.1 and new 0.3 chip shapes with exact token sets/icon pairing; optional exact `tabindex="0"` on the two button shapes; reject mixed/extra/renamed/malformed shapes, images, forms, toolbars, reference chips, sidebar/preview chips and other surfaces.
- R-024 (amended in round 3): math scaffold newline check accepts both `_markdown_1ypvv_5` and `G5Nw3G_markdown`; existing PDF/Office selection accepts exactly the old direct-body owner shape or the DSH 0.3 single `div[data-textpreview-content]` wrapper shape (single body, no mixed/nested/multiple/foreign structures), preserving all page/text-layer/slot/visibility/range/geometry/location checks; no new normalization/UI/API/storage/wire/dependency/package-version change; native Quote and `data-text-interaction-source` untouched; INT-006 scroll out of scope.

## Trace coverage

R-021–R-024 → INT-007/DEC-016/INS-014; wrapper preservation additionally preserves INT-003/INT-004 existing PDF/Office behavior; F-019–F-021, SD-020–SD-022; UC-032–UC-036; T-010 (107 existing tests + new browser-DOM positives/negatives including PDF/Office wrapper); I-009 (reviewer-owned offline shapes runner, including wrapper positives/negatives); I-010 (Linux-runnable base 107-test replay over current production source); I-011 (env-gated live acceptance on an isolated DSH 0.3.0-rc.5 host, including PDF/Office wrapper and Office native-slot chain); gates G-INT007-0..3; delivery INS-015 (draft PR, code-review, babysit; lead bumps package version after both bug-fix PRs merge).

## Non-blocking notes carried forward

- Optional tabindex wording accepts unshipped old+tabindex/new-without-tabindex combinations; exact attribute still narrow (WARN).
- G-INT007-0 command block verifies pin extracts but not installed DSH version/package hash or probe rerun; reviewer independently verified them (WARN).
- I-011 staging must use one plugin-install mechanism to avoid a duplicate row; isolated host recipe with disposable DSH_HOME/custom profile is documented in `logs/hai-build-loop/INT-007/env-notes.md` (WARN).
- Live credential seeding, model/prompt details and chip production (assistant closing turn must produce the files) are operational details in env-notes; no secrets may be logged (WARN).
