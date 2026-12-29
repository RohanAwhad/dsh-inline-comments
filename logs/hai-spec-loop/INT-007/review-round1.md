FAIL

# INT-007 canonical spec — independent spec review, round 1

Orchestrator transcription of the SPEC_REVIEWER round-1 closing message (reviewer context did not write a file).

No `HUMAN_ESCALATION` findings. Two `SPEC_BLOCKER`s; the rest are `WARN`/`NIT`.

## INT007-R1-01 · SPEC_BLOCKER · block-now — 0.3 file-chip icons also carry `vector-effect`, so real 0.3 chips remain rejected

- **Spec/IDs:** R-023, F-020, SD-021, T-010, I-009, plus the renderer-fact statement at spec.md:502.
- **Evidence:** Both chip shapes render `LinkIconMedium` with a non-url kind (primitives render.tsx:368 and :654). All non-url LinkIcon artworks used by chips (Globe, CodeBrackets, Folder, Photo, PaperDoc, Paper) set `vectorEffect="non-scaling-stroke"` on their paths (LinkIcon.tsx:54-75 and 89-96; shared-artwork.tsx:26-45 and 66-70). `gateway.py` resolves to code artwork; `INT-027` resolves to PaperGlyph. `validChip` still calls `chipIcon` -> `glyphTree`, whose `GLYPH_SHAPE_ATTRS` has no `vector-effect` (selection.ts:26, 318-320). R-023 as written says to keep R-017/SD-017's icon subtree, so real 0.3 chips stay rejected. The writer probe used a vector-effect new icon for chips, so its chip failures were attributed to class/tabindex and masked this icon gap. A naive addition to shared `GLYPH_SHAPE_ATTRS` would also widen `MATH_SHAPE_ATTRS` (selection.ts:37) and violate R-024.
- **Impact:** Core R-021/DEC-016 file-chip behavior fails for actual 0.3 output; T-010/I-009 could pass synthetic 0.3 fixtures without `vector-effect`.
- **Correction requested:** Separate 0.3 LinkIcon allowlist permitting exact `vector-effect="non-scaling-stroke"` on `path` descendants for both external-link glyphs and chip icons; keep old 0.2.1 chip icons and math shape allowlist unchanged. Update R/F/SD/UC/T-010/I-009 with real category-artwork positives and wrong-value/non-path negatives; correct line 502 renderer statement.

## INT007-R1-02 · SPEC_BLOCKER · block-now — I-010 clones HEAD, so it replays base source instead of the sealed implementation

- **Spec/IDs:** I-010, command block, G-INT007-2.
- **Evidence:** The build tree is uncommitted and HEAD is base eb097dc. `git clone --no-hardlinks "$PWD"` copies only committed objects and the block copies only `client.js`. Every test imports src/*.ts (selection.test.ts:73 builds src/selection.ts at runtime); only bundle tests read client.js. The cloned selection source remains base code, so all 107 old tests would run against old code regardless of implementation.
- **Impact:** Required prior-behavior gate could go green without testing the new implementation.
- **Correction requested:** Copy current production working-tree snapshot into the clone, restore six test files from base, verify cloned src/selection.ts equals current source and cloned client.js matches sealed T-010 hash, assert exactly 107 pass / 0 fail/cancelled/skipped/todo.

## Non-blocking findings (deferred)

- `INT007-R1-03` WARN: optional `tabindex="0"` wording makes old+tabindex and new-without-tabindex combinations accepted; contradicts per-shape narrative. Optional correction: per-generation exactness or document/test broader rule.
- `INT007-R1-04` WARN: I-011 does not specify model-credential seeding or how live assistant produces file chips. Verify before G-INT007-3.
- `INT007-R1-05` WARN: G-INT007-0 claims command block asserts DSH probes; block only checks pin extracts. Narrow wording or add version/package-hash/probe assertions.
- `INT007-R1-06` NIT: profile install plus `--patch` insert can duplicate plugin row. Choose one staging method.

## Verified by round 1

- Trace: R-021 -> INT-007/DEC-016; R-022 extends R-013 and preserves INT-004/DEC-009–011; R-023 extends R-017 and preserves INT-005/DEC-012–013; R-024 preserves INT-005/DEC-012–014 and R-012–R-020. No new human authority or human conflict.
- IDs R-021–R-024, F-019–F-021, SD-020–SD-022, UC-032–UC-036, T-010, I-009–I-011, G-INT007-0..3 present; no collisions. Prior L1–L483 prefix byte-identical (134644 bytes, SHA-256 29d01c17…).
- State validator passed 7/16/15/4/1/6/32/0; worktree verify OK; state SHA c116ca1c…; spec SHA 8870c613….
- Node v24.24.0, Chrome 144, DSH 0.3.0-rc.5 package hash fe1647…; 31 pins verified; old tokens absent; new tokens present; current `npm run check` pass; base suite 107/107; probe reproduced old/new shape failures and root-class math difference; sidebar still renders no chips; native Quote separate.
