# SPEC_APPROVED — INT-004 · Rendered links in assistant responses and rendered Markdown previews

Independent spec reviewer verdict: **SPEC_PASS** (round 2). Round 1 returned SPEC_BLOCKER (INT004-R1-B1, web-search/tool-call links out of authority) plus WARNs/NITs; the writer revised to v6 and the fresh round-2 reviewer verified every finding resolved. Full reviews: `review-round1.md`, `review-round2.md`. No HUMAN_ESCALATION.

## Handoff facts

- Workspace: source_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`; worktree_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-004-rendered-links`; branch `hai/INT-004-rendered-links`; base commit `03346e0573dbbf1f4fe95217d177fa585302793c` (recorded in `workspace.json`).
- Session: `session-766a1f34-7972-46ab-9776-5bafe428d564`.
- Authority: `.hai/state.yaml` SHA-256 `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5`, captured through `ceacd1b9-4ac3-4653-a87d-4ff1e1ed33f8`; INT-004 (L213-L237) with DEC-009–011 and INS-007–009; evidence H14/A6/H15 and H16–H18; validator valid (4 intents, 11 decisions, 9 instructions, 3 research, 0 assumptions, 5 observations, 24 evidence, 0 open questions).
- Spec: `spec.md` SHA-256 `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`; INT-004 section "Version 6" at L280–L372; prefix L1–L278 SHA-256 `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061` = `git show HEAD:spec.md` (INT-002 v2 + INT-003 v4 bytes preserved).
- Pins: `pins.sha256` verified (3/3 OK) — rc.5 web shell (L134 icons, L172 `lU`/`cU`/`fU`, L176 `ww`), rc.5 documentpreview (L1616 MarkdownText), rc.2 documentpreview; provenance in `pin-map.txt` and `probe.log`.

## Trace coverage

- R-012 → INT-004, DEC-009, DEC-010; R-013 → INT-004, DEC-010, DEC-011; R-014 → DEC-009, DEC-010 + preserves R-003–R-007, R-010, R-011; R-015 → INT-004, DEC-011.
- F-014/SD-014 (capture + fail-closed leading-glyph predicate), F-015 (pending/editor/Save unchanged), SD-015 (glyph-scoped text-fragment anchor).
- UC-020–UC-023 offline behavior; UC-024 live env-gated (INS-007); delivery gates INS-008 (draft PR) and INS-009 (babysit).
- Scope explicitly excludes web-search/tool-call views, file chips/buttons, images/media, forms, code toolbars, PDF/Office, plain/code, rendered HTML, plugin UI.

## Automated gates and commands

Commands are in `spec.md` L336–L372 (state/prefix/pin assertions, T-009, I-006, I-007, final client hash and workspace verify):

- T-009: `npm run check && npm run build && npm test` — 87 existing tests (9/21/17/8/8/24) + new browser-DOM cases in `test/selection.test.ts`; rebuilt sealed `client.js` SHA recorded.
- I-006: reviewer-owned new offline runner `logs/hai-build-loop/INT-004-links.test.mjs` (hash-recorded; ignored `logs/` retention rule) — real pointer drags across rendered links, positives for assistant + rendered Markdown preview, quote/source, text-fragment anchor, zero draft writes/sends, zero page errors, scope negatives (PDF/Office/plain/code/rendered HTML/plugin UI), glyph allowlist violations; pins verified first.
- I-007: tracked `logs/hai-build-loop/INT-003-prior-behavior.sh` at the same sealed client, via disposable local clone on its asserted branch `hai/INT-003-rendered-sidebar-comments`, cleanup via trap on success/failure, suites 4/7/5/4/18/6 zero skips, no edits to prior tests/oracles.
- I-008: live env-gated (e.g. `INT004_LIVE=1`), never in `npm test`, real running DSH Desktop app, UC-024 + prior-intent live regressions; blocked live app must be reported, not faked.

## Manual use cases

UC-020 assistant rendered-link selections; UC-021 rendered Markdown sidebar preview; UC-022 rejection matrix; UC-023 preservation; UC-024 live acceptance.

## Done gates

G-INT004-0 spec (met), G-INT004-1 M1 T-009 component, G-INT004-2 M1 I-006 + I-007, G-INT004-3 M1 live I-008 + final PASS (not warning-only) then draft PR (INS-008) and babysit (INS-009).

## Non-blocking reviewer notes carried forward

- WARN R2-W1: pin both renderer icon variants (GA favicon and X3 fallback) as explicit positive fixtures in T-009/I-006.
- NITs: clarify shape-only `<g>` attribute list; clarify SD-015 anchor as bounding rect of clipped text slices; tighten empty-link cause wording.
