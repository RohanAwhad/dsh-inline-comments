# SPEC_APPROVED — INT-005 · Rendered file-path chips and math

Independent spec reviewer verdict: **SPEC_PASS** (round 7). The spec went through seven review rounds; rounds 1–6 blocked on renderer/KaTeX/selection quirks (KaTeX 0.18.7 output coverage, preview chip scope, I-007 fixture staging, math quote projection). After the human chose a simplified visible-text quote for math selections (H21 / DEC-014), v13 removed the byte-exact native-parity pursuit and passed. Full reviews: `review-round1.md` … `review-round7.md`.

## Handoff facts

- Workspace: source_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`; worktree_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments`; branch `hai/INT-005-file-math-comments`; base commit `8efc4311f70bbc7761b0cd353c932db288181eb8` (see `workspace.json`).
- Session: `session-766a1f34-7972-46ab-9776-5bafe428d564`.
- Authority: `.hai/state.yaml` SHA-256 `3790ee31be272d67220aea287d982d467f131b798909e2bd4a2e98a2b22cd103`, captured through `61a48c57-61b3-491a-9587-8208d488803c`; INT-005 with DEC-012, DEC-013, DEC-014, INS-010, INS-011; evidence H19/A7/H20/A8/A9/H21; RES-004; ASM-001 residual (agent_derived, accepted by DEC-014); OBS-006; validator valid (5 intents, 14 decisions, 11 instructions, 4 research, 1 assumption, 6 observations, 30 evidence, 0 open questions).
- Spec: `spec.md` SHA-256 `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`; INT-005 section "Version 13" at L374–L484; prefix L1–L372 SHA-256 `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177` = `git show HEAD:spec.md` (INT-002/003/004 preserved).
- Pins: `pins.sha256` verifies 9 entries (rc5 web shell, rc2/rc5 documentpreview, KaTeX 0.18.7 pre/post-React renders, katex probe, scaffolding probe, fixture-deps manifest); provenance in `pin-map.txt`; fixture-deps tree digest `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28` from the named INT-003 worktree path.

## Scope (authority)

- R-016/R-017: rendered file-path chips (inline-code file mention `<code><button ...fileMention...>` and `cU` file-link chip) are commentable in assistant-step rows only; the pinned sidebar Markdown preview renders no file chips (no `fileMentions`/`openFile` provider) and stays math-only.
- R-018/R-019: rendered math (`$...$`, block math) is commentable in assistant responses and rendered Markdown previews, with an explicit KaTeX 0.18.7 allowlist (MathML incl. `linebreak`, `largeop`, narrowly scoped `style`; post-React trailing-semicolon serializations; `.katex-html`/svg scoped styles; `\phantom` visible-text behavior; U+200B omitted).
- R-020: prior behavior preserved; selections without rendered math keep the exact native quote and existing attribution (assistant message/sequence; filename-only for rendered previews, no invented lines); all prior exclusions remain (images/media, forms, code toolbars, other controls/surfaces, user messages).
- DEC-014/H21: for selections containing rendered math the quote is the simplified visible-text projection (hidden MathML and U+200B omitted; small documented separator rule); whitespace may differ from native selection copy in rare structural edge cases (empty table rows, consecutive line breaks, empty list edges); no gate requires native parity for math-containing selections.

## Trace coverage

R-016–R-020 → INT-005, DEC-012/013/014; F-016/017/018, SD-016 (quote projection), SD-017 (file-chip predicate), SD-018 (KaTeX allowlist), SD-019 (glyph/text anchor geometry); UC-025–UC-031; T-009 (98 existing tests + new browser-DOM tests), I-006 (new reviewer-owned runner `logs/hai-build-loop/INT-005-file-math.test.mjs`), I-007 (tracked INT-003 prior replay in disposable clone with fixture-deps staged from the named sibling INT-003 path/digest), I-008 (live env-gated, INS-010), gates G-INT005-0..3 (one milestone), delivery INS-011 (draft PR via draft-pr-workflow, babysit via babysit-pr).

## Non-blocking notes carried forward

- Research pins still contain superseded v12 native-parity labels (pin-map.txt, scaffolding-probe.log, katex-probe.log); spec marks them as research evidence and no gate depends on them.
- Accepted-limitation examples at spec.md:405 omit some no-synthesized edge classes (covered by "including" / H21).
- Minor wording nits around separator wording, U+200B-only partition, UC-031 quote wording, empty-cell wording, compact root class variant.
