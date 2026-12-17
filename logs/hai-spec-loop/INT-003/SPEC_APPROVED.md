# SPEC_APPROVED — INT-003 v4, issue #5 milestone only

- Source root: `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`
- Execution root: `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-003-rendered-sidebar-comments`
- Branch `hai/INT-003-rendered-sidebar-comments`; immutable base `51c4a84545f38abc6ae93d4e622ce584dbe05f1c`; human session `session-766a1f34-7972-46ab-9776-5bafe428d564`.
- [Canonical spec v4](../../../spec.md#L190-L278) SHA-256 `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061`; [.hai state](../../../.hai/state.yaml#L129-L153) SHA-256 `a465925525e73c368a142e170c5b09bbf991cd4293b1787ec208b32f4c8dcaa2`; capture `1c69d7ba-8c01-4264-b527-cd1ab0b72e4a`.

**PASS — fresh independent spec review round 2.** The reviewer independently ran the installed worktree verifier, state validator, hash checks for spec/state/five pins and all replay inputs, and confirmed the v2 prefix is byte-identical. R-009 covers DEC-006; R-010 covers DEC-007; R-011 covers DEC-008, INS-002 and regression of R-003–007. INS-003 requires a note/link in any PR. There is no human-authority or spec blocker in this milestone. The initial full-scope review failed because DEC-005 requires a supported DSH HTML selection capability that is not present; H10 explicitly approved this first milestone. No fixture smoke is a feature PASS. Reviewer warning: existing component-only fixture uses pass-through zoom and was not the v24.21.0 reviewer run. I-006 must use the pinned zoom/owner contract and a real multi-page drag; include zero-character page endpoint and PDF.js marked-content edge cases. No assumptions.

## M1 handoff: selectable PDF and converted Office passages

One small coherent slice: filename-only `pdf`/`office` private v2 refs plus renderer-local eligible shell selection and preservation tests. Input is one nonempty native same-document Range in the visible owned ready PDF/Office text layer; output is the exact native quote, clipped anchor, owner and safe original basename. Only native Save adds one draft chip; no Range or preview path is persisted. No changes to installed DSH, HTML modes, peers, normal send, or another repo. DEC-005/R-008/UC-014 stay pending in [#6](https://github.com/RohanAwhad/dsh-inline-comments/issues/6); this is not full INT-003 completion.

- **UC-015:** Forward/reverse partial quote and same-owner consecutive real pages; visible anchor, fresh after scroll/zoom, only PDF basename.
- **UC-016:** Pending, failed, reloaded and successful converted Word/PowerPoint; exact quote, original Office URI basename only.
- **UC-017:** No Add for loading/scan/hidden/failed, mixed or spoofed layers, other owners/tools, and nonselectable surfaces.
- **UC-018:** Active dock and visible float, invalidation, freeze/Save/Edit/restore/codec, generic fallback plus no writes across sessions or to unrelated draft content.
- **UC-019:** Both HTML modes remain isolated/no Add while source, Code/Plain/Markdown, assistant behavior and native chips are preserved. No actual Send.

Use [exact commands](../../../spec.md#L241-L270): T-009 `npm run check && npm run build && npm test`; I-006 `node --test --test-reporter=tap logs/hai-build-loop/INT-003-rendered.test.mjs` under outbound denial twice, `INT003_RENDERER_PIN=rc2` and `rc5`, same `INT003_CLIENT_SHA256`; I-007 `bash logs/hai-build-loop/INT-003-prior-behavior.sh` on the same artifact (4/7/5/4/18/6, zero skips). Actual pinned preview components and workers with a mocked trusted Office conversion reply; no live conversion, services or desktop mutation. Independent reviewer owns I-006 and G-INT003-2. [Done gates](../../../spec.md#L272-L278) require final exact-build PASS, cleanup, and evidence.
