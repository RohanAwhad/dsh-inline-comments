FAIL

# INT-001 · Independent spec review, round 1

```yaml
workspace:
  source_root: /Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments
  worktree_root: /Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-001-sidebar-comments
  branch: hai/INT-001-sidebar-comments
  base_commit: f1064fd7fe9a67f82de94e6046d82909f6943c79
session_id: session-83500ed1-32aa-4e82-9bf1-d15a53763ed3
reviewed_head: f1064fd7fe9a67f82de94e6046d82909f6943c79
spec: spec.md (v1, untracked working-tree bytes)
spec_sha256: f41c5111a7d9b0abc51486282e9a5ece60895b348a7121a7954c6be55a9e5aca
state: .hai/state.yaml
state_sha256: 7766337fa2070dcdaa713969607ecc6ed4c7868ca24497d0ef8f0435cf5078d5
captured_through: b09d39dd-4160-429a-b73a-8391b48d7ad1
```

## Verified trace and contracts

- Worktree verification matched all four identity fields; `source_changes: []`. The worktree state validator exited 0 on Node v24.21.0: one intent, one evidence record, zero decisions, instructions, agent records or open questions.
- [H1 → INT-001](../../.hai/state.yaml#L14-L35) supports [R-001](../../spec.md#L24-L29) (comment on the selected passage) and [R-002](../../spec.md#L28-L31) (additive to assistant comments). Neither identifies a panel or renderer. H1’s “dont do it now” is not build authorization. No missing DEC/INS or invented trace. The [SD-001–004 choices](../../spec.md#L93-L108) are identified as engineering decisions, not human requirements; no ASM supplies missing scope.
- The current [selection listener](../../src/client.tsx#L152-L190) reads the top window and an eligible assistant row. [Save](../../src/client.tsx#L78-L83) uses a [per-session, plain-phase, revision/occurrence-guarded native write](../../src/draft.ts#L11-L35); the [codec](../../src/comments.ts#L38-L80) currently requires assistant coordinates. The [I/O and F-001–005](../../spec.md#L54-L78) preserve that path, distinguish sidebar origin, snapshot the quote before focus changes, and specify cancellation, refused writes and restoration. [T-001–004, I-001/002 and the manual checks](../../spec.md#L139-L167) cover both origins, stale/wrong-session cases and cleanup. These are plans, not evidence of a passing implementation.

## Findings

Host locators below are one-based `lib/client.js` lines in `@deepseek-ai/dsh-client-ui-<name>`. I read the SHA-512-verified **0.2.0-rc.2** cache members (the [declared peer](../../package.json#L20-L22)) and cross-checked the indicated installed **0.2.1-rc.5** members in [app.asar](</Applications/DeepSeek Harness.app/Contents/Resources/app.asar>), without starting a Host.

1. **SR-001 · HUMAN_ESCALATION — E-001 / R-001 / F-001 / UC-001,006 / G0.** [H1/INT-001](../../.hai/state.yaml#L15-L27) says only “sidebar.” Pinned `layout:300–308,334–342` mounts distinct left and right slots; `sidebar:427` and `sidebar-right:8913–8914` **both** say “Open sidebar” (installed `540` and `4804–4805`). On the right, `sidebar-files:528–536,649–650` renders a filename/open action; `sidebar-documentpreview:1583–1590` renders Markdown in the host document, while `4013–4020,4065–4072` uses iframes without `allow-same-origin` (installed `4415,4467`). Selecting any one of these cannot demonstrate success on the others. [G0 expressly fails with E-001 open](../../spec.md#L163-L167). **Question for the lead to route:** Which text should be commentable: left workspace/session labels, text in a right-hand tab/preview, or both? One example of what you would highlight on each intended side is enough. Checkpoint the answer, validate, then re-review before build; do not choose a surface by inference.
2. **SR-002 · WARN — UC-001/002; I-002 / G2.** [The fixture and manual steps](../../spec.md#L146-L157) call for markup/styles and a drag across text runs or paragraphs. If labels are chosen, the real file name is a single text node inside an actionable button; left rows also disable user selection and can open or start a drag (`sidebar-files:522–536`; `workspace:1061,1287–1295,1592–1608`). After the scope answer, use a within-label substring on those controls, preserve/observe actual click and drag behavior, and verify an ordinary click still opens while selecting does not. Reserve cross-paragraph assertions for an actual passage surface. A static, inert replacement row is not positive evidence.
3. **SR-003 · WARN — T-004 / G1–G2 feasibility.** No root `node_modules` in this worktree; the [locked React types 19.3.0](../../package-lock.json#L461-L465) tarball is absent at its SHA-512 content address in the local npm cache. Thus the [offline bootstrap](../../spec.md#L129-L137) is not presently a complete route to typecheck/build, even though worktree Playwright and installed Chrome exist. Before G1, provision the exact integrity-verified input in the run’s allowed environment or report the prerequisite as blocked. Do not substitute a different version or claim green gates.

**Route: `ASK_HUMAN` · authority: `human_required` · caller phase: `hai-spec-loop`, round 1.** No state, spec or product edits; no live sessions or build/integration runs. No build handoff.
