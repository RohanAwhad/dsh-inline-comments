# Integration evidence: M2/G2 repair round 2 and final integrated build

**M2/G2: PASS. Final integrated build: PASS.** G0 matches the approved authority; G1 and G2 passed on the same freshly rebuilt artifact. Both round-1 `CODE_BLOCKER`s are closed. R-001/R-002, F-001–005 and UC-001–006 passed; no open product finding or required human UX check. All nine Chromium launches were CDP-attested headless. [Gate totals and cleanup](<M2-r2/12-final.log#L45-L60>) · [approved gates](<../../spec.md#L149-L153>).

## Repair findings

| Finding | Expected → independently observed |
|---|---|
| **M2-C1 — closed** | The current float’s Add must receive a real click, not merely exist. At the former failure point `(347.32, 405.25)`, the first hit was now **BUTTON**, not the float. The unforced click opened the exact quote; Save appended **one** native ref/card to A, zero to B. The concealed dock and retained float still did nothing. [Pinned pair, click, save and negatives](<M2-r2/10-I002.log#L163-L176>). In the additional control, hit-testing returned **BUTTON / TEXTAREA / BUTTON** for Add, editor and Save in the plugin’s open manual popovers. The textbox accepted pointer focus and typed text. The ordinary shell-overlay child stayed below the float, the unrelated open popover stayed open, and neither the sibling witnesses nor the shell attributes changed. Shell layer remained 20, float layer 60, closed panel still `aria-hidden`. [Overlay control](<M2-r2/11-repair.log#L33-L40>) · [popup implementation](<../../src/client.tsx#L59-L70>). |
| **M2-C2 — closed** | A real Files-row click reopened the retained document exactly once, **without Add or any write**, both after a real drag and after the hidden-range control. [Unchanged failing oracles, rerun](<M2-r2/10-I002.log#L144-L155>). The same raw endpoints went from zero width/empty visible text to visible `second phrase` at width 101.42 px; visibility alone did not re-arm Add. A fresh **forward drag**, **backward drag**, and **13 trusted Shift+Left keys** each selected those exact words and saved once to A in separate fresh drafts. [Forward](<M2-r2/11-repair.log#L7-L19>) · [backward](<M2-r2/11-repair.log#L21-L31>) · [keyboard](<M2-r2/11-repair.log#L47-L59>) · [selection observer](<../../src/selection.ts#L160-L196>). |

**History:** [Round 1 remains FAIL](<M2-r1/review.md#L7-L14>); its [failed 14/18 run](<M2-r1/31-headless-I002.log#L178-L187>) and immutable review were not overwritten. No round-2 gate failed or required a retry. The independent I-002, M1 oracles and fixture inputs were unchanged. [Pre-run digests](<M2-r2/immutable.sha256#L1-L19>) · [post-run verification](<M2-r2/12-final.log#L61-L81>).

## Commands and results

Run from the worktree below. The [gate script](<M2-r2/gates.sh#L4-L37>) gives exact environment and commands; each log includes its executed command and exit. Every test used the [headless preload](<headless.mjs#L3-L20>), including the npm suite via `NODE_OPTIONS`. All commands ran with outbound IP denied; npm used the audited offline cache. Integrations started only after all component gates passed.

| Gate | Independent result |
|---|---|
| G0 and clean frozen install | [State valid: one intent/decision, zero open questions](<M2-r2/01-state.log#L1-L7>); [clean offline ci: 30 packages, exit 0](<M2-r2/02-ci.log#L1-L4>). The accepted SR-003 correction changes only version/resolution/integrity of dev-only React types; recomputed the cached tarball’s SHA-512. **19.2.18 was tested, not 19.3.0.** [Lock proof](<M2-r2/lock-proof.log#L1-L4>) · [fallback approval and original base verification](<../hai-spec-loop/spec-approved.json#L137-L145>). |
| Strict check and rebuild | [TypeScript 5.9.3, esbuild 0.25.12, rebuilt bundle and frozen lock, exit 0](<M2-r2/03-check-build.log#L3-L17>). |
| T-001 / T-002 / T-003 | [Codec/format 16/16](<M2-r2/04-T001.log#L18-L26>); [draft/bundle 19/19](<M2-r2/05-T002.log#L21-L29>); [selection 10/10](<M2-r2/06-T003.log#L2-L21>). |
| T-004 / full npm suite | Strict check, build, **45/45**; second rebuild byte-identical. [Command and build](<M2-r2/07-T004.log#L1-L12>) · [full result](<M2-r2/07-T004.log#L59-L69>). |
| I-001 / native edit | [Unchanged registration/codec suite 5/5](<M2-r2/08-I001.log#L34-L47>); [pinned native editor 4/4](<M2-r2/09-native.log#L19-L32>). |
| I-002 and §11 / additive repair controls | [Unchanged I-002 18/18](<M2-r2/10-I002.log#L183-L195>); [independent additional controls 6/6](<M2-r2/11-repair.log#L57-L70>). Counts include Node’s containing tests; I-002 re-executes the four shared M1 cases. No skips or cancellations. |

## Use cases: expected versus actual

Executed the [approved manual checklist](<../../spec.md#L137-L147>) programmatically, from the rendered UI. The four mandatory drags used trusted down/move/up, **not installed ranges**. Before Add: native anchor/focus, owner, occurrence, direction, nonblank viewport rect and exact text. After Save: editor, rail, decoded native reference, registered codec output, destination, append span/revision, other draft and Sends. [Gesture and hit-test oracle](<M2-r1/oracle.mjs#L30-L42>) · [independent save oracle](<M2-r1/oracle.mjs#L44-L55>).

| Case / flow | Expected → actual (all PASS) |
|---|---|
| UC-001 · F-001–003 | Markdown crossing strong/plain: **`second phrase`**, no delimiters or surrounding text. One Add 8 px from selection; `Why here?` → one matching card and ref in A, rev 10; B unchanged. [Selection, hit, editor, wire and codec](<M2-r2/10-I002.log#L44-L51>). |
| UC-002 · F-001 | Reverse two paragraphs → `now.\n\nAnother` in editor. Clearing, caret, whitespace, mixed panes, header/tab/status/imitation, identical left-session drag and Files row offered no Add or write; ordinary Files navigation opened once; scroll dismissed. [Receipts](<M2-r2/10-I002.log#L52-L73>) · [retained-range repair above](<M2-r2/10-I002.log#L144-L155>). |
| UC-003 · F-002/003/005 | Blank shortcut/Escape: no write. Sidebar occurrence 20 and assistant 21 coexisted with general text/foreign chip 19. Only 20 edited and 21 removed; foreign survived. Assistant retained `A-message`, `seq=12.125`; running row excluded. [Draft and assistant receipts](<M2-r2/10-I002.log#L74-L91>). |
| UC-004 · F-003–005 | Literal compact/old multiline assistant refs and Unicode/sidebar ref → three correctly attributed cards, one existing blank paragraph, stable general and foreign data over two real reloads. Malformed and aborted inputs rejected; only owned chips demoted. [Restores, codec, edit and dispose](<M2-r2/08-I001.log#L5-L19>) · [malformed controls and punctuation](<M2-r2/08-I001.log#L29-L36>). Actual pinned editor activation replaced only the addressed A/B occurrence of either wire kind; punctuation, neighboring chip, paragraph and attachments preserved. [Sidebar](<M2-r2/09-native.log#L4-L10>) · [historical assistant](<M2-r2/09-native.log#L15-L21>). |
| UC-005 · F-001–004 | A→B before Add and before Save, including stale handlers, produced no write to either draft or resurrected action. Same-session refusal/busy kept text, retry saved exactly once. Removed/duplicate edit target refused; unmount only demoted the existing chip. Changed raw bytes/revision/foreign overlap produced zero stale writes. [Session checks](<M2-r2/10-I002.log#L92-L111>) · [raw races](<M2-r2/08-I001.log#L20-L28>). Positive B-only control saved to B, not retained A. [Receipt](<M2-r2/10-I002.log#L177-L184>). |
| UC-006 · F-001–003 | **Numbered syntax code:** offsets 6→14, five tokens per line, CSS-only numbers; exact `alpha = 1;\n  return alpha`. **Plain text:** offsets 7→8; exact `middle\n  second`, unchanged after the source closed in the editor. Each gesture saved one A-only native ref with that exact newline/indentation. [Code](<M2-r2/10-I002.log#L112-L119>) · [plain](<M2-r2/10-I002.log#L120-L128>). Identical visible split worked; replaced occurrence, inactive tab and offscreen range did not. [Ownership controls](<M2-r2/10-I002.log#L129-L143>). **Collapsed float:** exact `second phrase` saved once to A; identical concealed docked copy, retained B float and separately hidden body produced no further writes. [Pair and negatives](<M2-r2/10-I002.log#L156-L176>). |

## Environment and exact tested snapshot

```yaml
source_root: /Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments
worktree_root: /Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-001-sidebar-comments
branch: hai/INT-001-sidebar-comments
base_commit: f1064fd7fe9a67f82de94e6046d82909f6943c79
tested_head: 35c20ce899bded3df1b7a184df70e75b2633861e
session_id: session-83500ed1-32aa-4e82-9bf1-d15a53763ed3
captured_through: 8f13e0cd-18aa-4dee-be46-7c275feaa0de
state_sha256: 9153e93b86cc056446c44109ca94322c8047ac582b14c4cd486b8cdeef22c53b
spec_v3_sha256: 1b623ff1b36ddc2185224a451d5cf08086d6907ea2326564b27bf7cf5adaa1bb
bundle_sha256: 3a81a7859660a9126e79709755392d82c483215f7651864c5a0799d6af407826
snapshot_sha256_before_and_after: 6e0542ab82bc36208efe7a36d17b7f65e60a990baafe5f1e052d446dca81dc8d
staged_diff_sha256: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
unstaged_diff_sha256: 89db79818d6de2f60fe8c6182cbe59e2a79031a1d7045cd69c3c4b942cab6414
untracked:
  src/selection.ts:       ["0600", cffb3cc29bf92dbe7b768215ff2801186a6724dfe9536aa603be6236e3e03f2d]
  test/selection.test.ts: ["0600", 7d2bf43120610bf7b12815951f7e001b0ede6661598c3404d2e2bd89fef7bf44]
```

- [Worktree identity, dirty status and authority hashes](<M2-r2/00-identity.log#L1-L43>) match [v3 approval](<../hai-spec-loop/spec-approved.json#L3-L16>) and [independent spec PASS](<../hai-spec-loop/review-3.md#L13-L24>). R-001 traces to INT-001 + DEC-001; R-002 preserves the assistant behavior while adding only the approved source. [Human authority](<../../.hai/state.yaml#L14-L43>). No source drift before or after. [Before](<M2-r2/before.json#L2-L18>) and [after](<M2-r2/after.json#L2-L18>) are byte-identical. [Full product hashes/modes, diff and whitespace checks](<M2-r2/12-final.log#L20-L44>).
- macOS 26.7.3 arm64; Node 24.21.0, npm 11.3.0, Python 3.14.4; React/DOM 19.2.8, Playwright 1.62.1, Chrome 159.0.8154.59. [Runtime](<M2-r2/00-identity.log#L45-L52>) · [browser/loaded artifact](<M2-r2/10-I002.log#L38-L43>). Relevant environment names: `PATH`, `CHROME_BIN`, `NODE_OPTIONS`, `NO_COLOR`, `npm_config_cache`, `npm_config_offline`, `npm_config_update_notifier`, `npm_config_logs_max`, `npm_config_logs_dir`.
- Fixture: disposable A/B with seeded renderer documents and per-session recording facades; actual pinned 0.2.0-rc.2 DockLayout/MarkdownText/CodeBlock and plain TextBody, not a running Host. Native edit integration additionally used the pinned session input shell/activation. [Actual peer hashes](<M2-r2/peer-proof.log#L1-L6>) · [fixture surfaces](<M2-r1/review-host.jsx#L33-L50>) · [session boundary and Send trap](<M1-r1/browser-host.js#L40-L55>) · [native adapter](<M1-r2/pinned-peer.mjs#L30-L53>).

## Log review, cleanup and scope

- **Live calls: none.** No personal GUI/profile, HTTP listener, external/model request or Send. Three in-memory GET assets were allowlisted; unexpected requests, failed requests, sockets, page errors and plugin console diagnostics were empty. The peer-only accessibility control reproduced Chromium’s focused-float/`aria-hidden` diagnostic **before plugin activation**; no such warning in the plugin run, and no host attributes were changed to suppress it. [Control](<M2-r2/10-I002.log#L38-L43>) · [audit](<M2-r2/10-I002.log#L183-L195>) · [offline routing and audit policy](<M2-r1/fixture.mjs#L27-L48>).
- All test-owned browsers closed. The seven recorded integration PIDs were absent; their profiles were removed. No new Playwright profiles/artifact directories remained. Fixture roots, slots, sources, popups and peer surfaces were released. [Final cleanup](<M2-r2/12-final.log#L45-L60>) · [native editor disposal](<M2-r2/09-native.log#L18-L23>) · [overlay disposal](<M2-r2/11-repair.log#L35-L40>). No reviewer product/spec/state edits, commit, push or publication. No residual requiring live execution.
