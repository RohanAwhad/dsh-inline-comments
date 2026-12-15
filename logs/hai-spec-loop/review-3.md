PASS

## Independent spec review · round 3

```yaml
source_root: /Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments
worktree_root: /Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-001-sidebar-comments
branch: hai/INT-001-sidebar-comments
base_commit: f1064fd7fe9a67f82de94e6046d82909f6943c79
review_head: f1064fd7fe9a67f82de94e6046d82909f6943c79
session_id: session-83500ed1-32aa-4e82-9bf1-d15a53763ed3
captured_through: 8f13e0cd-18aa-4dee-be46-7c275feaa0de
spec_path: spec.md  # v3, working-tree bytes
spec_sha256: 1b623ff1b36ddc2185224a451d5cf08086d6907ea2326564b27bf7cf5adaa1bb
hai_state_path: .hai/state.yaml  # execution copy
hai_state_sha256: 9153e93b86cc056446c44109ca94322c8047ac582b14c4cd486b8cdeef22c53b
```

**G0 — verified.** The worktree verifier returned all four expected fields and no source drift. The local validator on Node v24.21.0 reported 1 intent, 1 decision, 0 instructions/assumptions/open questions; the recomputed hashes above identify this review, not a feature build.

### Authority and ownership

- **R-001 → INT-001 + DEC-001.** [H1, A1 and H2](<../../.hai/state.yaml#L14-L31>) distinguish the human selection from the proposal. [The approved records](<../../.hai/state.yaml#L33-L43>) support quoting a passage in the opened right-hand document—not a left session name or the Files button that opens it. [R-001/R-002 and scope](<../../spec.md#L16-L29>) preserve this distinction without promising guest-frame access or file annotation.
- **R-002 → INT-001** (“too”); **DEC-001** identifies only the additional source. The existing [assistant capture](<../../src/client.tsx#L157-L176>), [v1 codec](<../../src/comments.ts#L30-L67>) and [session/revision-guarded draft bridge](<../../src/draft.ts#L11-L35>) support the proposed boundary. [The I/O contract](<../../spec.md#L47-L52>) keeps only a transient candidate until Save; native draft owns persistence. [SD-001–004](<../../spec.md#L81-L94>) are engineering choices, not human policy; [agent context is empty](<../../.hai/state.yaml#L45-L51>).
- **Renderer ownership:** the real [right column](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-layout/lib/client.js#L125-L130>) and [conversation dock/session](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-conversation/lib/client.js#L16309-L16339>) bind source to destination. [Title and body share tab/occurrence markers](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-right/lib/client.js#L5555-L5565>); [preview body includes status/actions](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js#L969-L993>). [Rendered Markdown](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js#L1582-L1591>), [numbered CodeBlock](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js#L5039-L5056>) with [CSS-only numbers](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-primitives/lib/markdown/CodeBlock.module.css#L122-L145>), and [plain text lines](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js#L530-L546>) are three distinct positive targets, not interchangeable fixtures.

### Coverage and gate oracles

| Use cases | Flow and decisive observation | Required verification |
|---|---|---|
| UC-001/002/006 | F-001–003: drag across styled prose, tokens/numbered lines, and plain lines; compare exact partial quote and session. Reject left name, mixed owner and concealed copy. | T-003, T-004, I-002; [gesture rules](<../../spec.md#L128-L135>), [manual positive/negative pairs](<../../spec.md#L139-L147>). |
| UC-003/004 | F-002–005: cancel/edit/remove, coexist with foreign refs and assistant comments; restore literal legacy/sidebar refs twice, format and dispose without duplicate chips or Send. | T-001/002/004, I-001/002; [codec/draft tests](<../../spec.md#L124-L131>), [manual checks](<../../spec.md#L143-L144>). |
| UC-005 | F-001–004: switch A→B before Add/Save; stale raw span/occurrence cannot write; same-session refusal retains typed text. | T-002/003/004, I-001/002; [failure case](<../../spec.md#L104>), [manual check](<../../spec.md#L145>). |

[Ordered G1/G2](<../../spec.md#L149-L153>) specify commands, independent runners and exit-zero plus observable outcomes. G2 requires real pointer drags through the built registration to draft/codec; a synthetic range or screenshot alone cannot pass. Neither implementation gate was run or awarded here.

### Findings

- **SR2-001 — closed (R-001, SD-002, F-001, UC-006).** Collapse sets [`aria-hidden` on the common panel](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-right/lib/client.js#L5680-L5687>); [CSS hides the dock](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-right/lib/client.js#L5409>), while [the foreground float remains visible](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-right/lib/client.js#L8964-L8986>) and [inactive sessions remain hidden](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-right/lib/client.js#L5849-L5856>). [SD-002](<../../spec.md#L49-L50>) exempts only that panel's collapse flag for a verified, current, on-screen float. [I-002](<../../spec.md#L135>) requires one exact write to A from it, zero further writes from its docked twin or a hidden-session float. No blanket visibility bypass.
- **SR-003 — WARN (§10, G1/G2):** The [exact-lock control](<../hai-build-loop/toolchain/INT001-offline-preflight/locked-control.log#L12-L17>) fails offline for `@types/react@19.3.0`. The [cached registry SRI and computed digest](<../hai-build-loop/toolchain/INT001-offline-preflight/registry.log#L1-L5>), [single dev-lock diff and clean ci](<../hai-build-loop/toolchain/INT001-offline-preflight/corrected-ci.log#L12-L37>), [check/rebuild byte match](<../hai-build-loop/toolchain/INT001-offline-preflight/corrected-ci.log#L44-L59>) and [22/22 legacy tests](<../hai-build-loop/toolchain/INT001-offline-preflight/corrected-ci.log#L85-L95>) support only the 19.2.18 fallback. I also byte-compared its 14 source/test/manifest/config/bundle paths to the stated base. Use the exact lock if available; otherwise the lead may accept **only** the [specified correction](<../../spec.md#L120-L122>) and use the verified cache for clean project ci. Without either, stop before G1; no waiver and no 19.3.0 or feature-pass claim.

No open HUMAN_ESCALATION or SPEC_BLOCKER.
