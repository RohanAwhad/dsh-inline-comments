# Integration evidence: M1/G1 · value → native draft · round 1

**FAIL — two `CODE_BLOCKER`s.** All component gates passed; reviewer-owned I-001 exited 1. Two of four integration scenarios failed (Node also counts the failing parent). Neither requires a spec or HAI change. Do not accept G1 or advance to G2 on this snapshot. [Raw verdict](<../M1-r1/11-I001-confirmed.log#L28-L46>) · [G1 contract](<../../../spec.md#L149-L153>).

1. **M1-C1 · malformed assistant envelope is promoted.** With `&undefined;` in a literal assistant quote, the registered codec formats it and passive restore rewrites it to `&amp;undefined;` in a new native chip. The same malformed sidebar entity rejects; a properly escaped assistant literal remains valid. Two native writes instead of one; draft bytes changed. Reject the malformed assistant input both when scanning and when serializing; keep all valid compact/historical v1 bytes and the escaped control. The entity check is currently inside the sidebar-only branch. [Raw inputs, codec and writes](<../M1-r1/11-I001-confirmed.log#L28-L33>) · [reader](<../../../src/comments.ts#L63-L77>) · [wire requirement](<../../../spec.md#L51-L52>).
2. **M1-C2 · passive restore changes surrounding text.** Seed `Cite ` + a valid compact sidebar envelope + `!\n\nNext line.`. No click or Save. Restoring its raw span `[5,164)` at rev 10 changes the suffix from `!\n\nNext line.` to ` !\n\nNext line.`; demotion preserves the already-mutated bytes. The pinned peer adds a separating space on `insertReference` unless the next character is a space. The bridge forwards a restore through that same insertion primitive without preserving the old boundary. Preserve the exact pre-existing suffix on recovery; normal append-on-new-Save behavior is not the defect. [Expected/actual](<../M1-r1/11-I001-confirmed.log#L34-L36>) · [assertion](<../M1-r1/11-I001-confirmed.log#L71-L79>) · [bridge](<../../../src/draft.ts#L23-L35>) · [peer insertion rule](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-conversation/lib/client.js#L13755-L13767>) and [implementation](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-conversation/lib/client.js#L13317-L13328>) · [UC-004: no unrelated mutations](<../../../spec.md#L101-L105>).

## Environment

```yaml
source_root: /Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments
worktree_root: /Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-001-sidebar-comments
branch: hai/INT-001-sidebar-comments
base_commit: f1064fd7fe9a67f82de94e6046d82909f6943c79
session_id: session-83500ed1-32aa-4e82-9bf1-d15a53763ed3
captured_through: 8f13e0cd-18aa-4dee-be46-7c275feaa0de
head: 360f9458415eafd9a36234849df9874e13ceab3a
```

- Worktree verified before and after; no source drift. The authoritative execution-state hash and spec v3 hash match the [approved packet](<../../hai-spec-loop/spec-approved.json#L3-L16>) and [independent G0 review](<../../hai-spec-loop/review-3.md#L11-L24>). State [binds the human session and capture](<../../../.hai/state.yaml#L7-L10>) and [INT-001 / DEC-001](<../../../.hai/state.yaml#L33-L43>). [Initial identity](<../M1-r1/01-authority.log#L1-L23>) · [final identity](<../M1-r1/12-final-snapshot.log#L11-L33>) · [validation/hashes](<../M1-r1/01b-authority.log#L1-L11>).
- [Before](<../M1-r1/before.json#L2-L9>) and [after](<../M1-r1/after.json#L2-L9>) include HEAD, state/spec, staged and unstaged binary diff hashes, and all non-ignored untracked paths/modes/hashes (none). [Exact binary diff](<../M1-r1/product.diff>) covers 8 product/test/lock files; [index diff](<../M1-r1/staged.diff>) empty. Snapshots compare byte-for-byte; rebuilt client SHA-256 `2b4f28c38e3965883b511bd1528a03a3831a08ee1c620862f15b027d998d7857` before, after build, in Chromium and after all gates. No reviewer product edits or commits. [Before](<../M1-r1/00-environment.log#L22-L30>) · [rebuild](<../M1-r1/03-check-build.log#L7-L16>) · [browser](<../M1-r1/11-I001-confirmed.log#L1-L3>) · [final compare and runner hashes](<../M1-r1/12-final-snapshot.log#L1-L10>).
- macOS 26.7.3 arm64; Node 24.21.0 (requested app runtime first on PATH), npm 11.3.0, Python 3.14.4; Chrome 159.0.8154.59, worktree Playwright 1.62.1, React/DOM 19.2.8. Relevant environment names: `PATH`, `npm_config_cache`, `npm_config_offline`, `npm_config_update_notifier`. No live-test gate enabled. [System/tool versions](<../M1-r1/00-environment.log#L1-L21>) · [browser/React](<../M1-r1/11-I001-confirmed.log#L1-L3>).
- **Tooling disposition (SR-003):** the lead-approved dev-only fallback is exactly the 19.2.18 version/resolution/integrity change; no manifest or compiler changes. The current lock byte-compares to the independently audited control. I read the [missing-original control](<../toolchain/INT001-offline-preflight/locked-control.log#L12-L17>), [registry SRI](<../toolchain/INT001-offline-preflight/registry.log#L1-L5>), [frozen baseline/rebuild and 22/22 result](<../toolchain/INT001-offline-preflight/corrected-ci.log#L27-L59>) and [baseline summary](<../toolchain/INT001-offline-preflight/corrected-ci.log#L85-L95>), then independently ran feature ci/check/build/tests. No claim about the unavailable 19.3.0 build. [Approval](<../../hai-spec-loop/spec-approved.json#L132-L145>) · [actual lock delta](<../M1-r1/product.diff#L102-L118>) · [direct comparison](<../M1-r1/00-environment.log#L24-L30>).

## Fixture

- The [runner](<../M1-codec.test.mjs#L5-L43>) seeds synthetic sessions A/B with raw notes `current`, `old`, `docs`, a foreign occurrence (`other-files`, ID 7) whose clipboard expansion itself contains a valid-looking sidebar envelope, unchanged general text/paragraphs and a mock attachment. No product parser or builder-produced oracle creates the input. A second scenario forces a live facade change between the dock's render snapshot and its later restore attempt.
- The [reusable browser fixture](<../M1-r1/fixture.mjs#L10-L40>) supplies peer-shaped A/B markup, actual DOM and intercepted assets. The rebuilt module's `factory(require)` resolves page React, actual `apply` registers the source and additive slots, and both registered components really mount. The [native double](<../M1-r1/browser-host.js#L17-L55>) projects UTF-16 text/atomic chips, stable occurrence IDs, revision/phase, selected-target contents and the peer's trailing-space rule; [registration and disposal](<../M1-r1/browser-host.js#L66-L92>) operate on those sessions. It does not render or emulate the plugin's rail, editor, bridge or codec. Compare [peer projection](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-conversation/lib/client.js#L12851-L12886>) and [peer occurrences](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-conversation/lib/client.js#L12979-L12997>).

## Commands and results

All project commands used the explicit worktree above. Each link is the captured command, combined stdout/stderr and exit status, not builder output.

| Command | Exit / result | Evidence |
|---|---|---|
| `python3 …/worktree.py verify --worktree-root "$PWD"`; `npm --prefix .hai run validate-state -- state.yaml`; `shasum -a 256 .hai/state.yaml spec.md` | 0, 0 after local IPC correction, 0 | [verify](<../M1-r1/01-authority.log#L1-L23>) · [validate/hash](<../M1-r1/01b-authority.log#L1-L11>) |
| `npm ci --offline --ignore-scripts --legacy-peer-deps --no-audit --no-fund` | 0; fresh ci using audited cache, installed types 19.2.18, TypeScript 5.9.3 | [ci](<../M1-r1/02-ci.log#L1-L10>) |
| `npm run check && npm run build` | 0, 0; strict no-emit check; same shipped bytes | [commands](<../M1-r1/03-check-build.log#L1-L16>) · [strict config](<../../../tsconfig.json#L2-L13>) |
| T-001: `node --test test/comments.test.ts test/format.test.ts` | 0; 15/15, zero skipped | [output](<../M1-r1/04-T001.log#L1-L25>) |
| T-002: `node --test test/draft.test.ts test/bundle.test.ts` | 0; 15/15, zero skipped | [output](<../M1-r1/05-T002.log#L1-L25>) |
| `npm test` | 0; 30/30, zero skipped | [output](<../M1-r1/06-full.log#L1-L44>) |
| Offline fixture-only install of `react@19.2.8 react-dom@19.2.8` (no saved manifest/lock) | 0; three packages under round-owned prefix | [exact command](<../M1-r1/07-fixture-ci.log#L1-L4>) |
| I-001: `node --test logs/hai-build-loop/M1-codec.test.mjs` | **1**; two passing children, two failing children, failing parent; no skipped tests | [exact final command/loaded bytes](<../M1-r1/11-I001-confirmed.log#L1-L3>) · [summary](<../M1-r1/11-I001-confirmed.log#L28-L46>) · [exit](<../M1-r1/11-I001-confirmed.log#L84-L91>) |
| `python3 logs/hai-build-loop/snapshot.py` before/after; compare; reverify | snapshots identical, final verify 0 | [snapshots, source and runner hashes](<../M1-r1/12-final-snapshot.log#L1-L33>) |

## Use cases

| Approved case (M1 portion) | Execution | Expected | Actual / result | Evidence |
|---|---|---|---|---|
| UC-003 · F-002/003/005 | Real restored rail/editor, native activation, successful assistant append and occurrence-specific remove | Blank/Escape: no write. Edit preserves neighbors; native ambiguity refused. New Save inserts once in A, never submits. | Disabled blank; cancel 0; one successful edit of ID 8, no count change; duplicate-open false, only ID 12 removed; new Save 1 insert/1 occurrence, B 0, Send 0. | [write receipts](<../M1-r1/11-I001-confirmed.log#L13-L18>) · [save/target code](<../../../src/client.tsx#L73-L85>) and [rail actions](<../../../src/client.tsx#L194-L205>) |
| UC-004 · F-003–005 | Literal mixed draft; two real page reloads; registered codec; teardown/remount | Three owned cards, no duplication/paragraph growth; valid historical normalized once; both exact attributions, foreign/general unchanged | Holds on space-delimited controls: three cards each time, one pre-existing blank paragraph, foreign 7 survives; selected-quote lines and assistant fractional coordinates preserved; only owned chips demoted. | [raw spans/reloads/format](<../M1-r1/11-I001-confirmed.log#L4-L12>) · [final demotion](<../M1-r1/11-I001-confirmed.log#L15-L18>) |
| UC-004 · malformed/adjacent negative controls | Restore malformed/escaped mirror pair; separately restore valid ref directly before punctuation | Bad input remains untouched; normal valid ref yields one chip without changing surrounding bytes | **M1-C1 and M1-C2**, detailed above. Controls establish this is neither an invalid browser fixture nor a blanket failure of historical reads. | [negative controls](<../M1-r1/11-I001-confirmed.log#L28-L36>) |
| UC-005 · F-002–004 | Refuse one insert; remove an active edit target; change raw bytes/revision or interpose foreign overlap before live input read | Keep typed input; no stale write. A fresh still-valid raw target can restore at the new revision only. | Refused write did not apply; text and alert retained. Removed target never mutated. Four stale reads made 0 native calls before fresh render; only revision-only case legitimately restored at rev 11. | [refusal/edit](<../M1-r1/11-I001-confirmed.log#L13-L14>) · [four race boundaries](<../M1-r1/11-I001-confirmed.log#L19-L27>) · [guards](<../../../src/draft.ts#L17-L35>) |

## Live calls and timings

| Service / model | Gate | Request ID | Timing | Result / evidence |
|---|---|---|---|---|
| Live Host, Send, model, external service | Not authorized; no live fixture or endpoint. Offline browser + intercepted allowlist; final command also denies outbound IP at OS level. | none | no live calls; final runner 2.87 s | Only three in-memory asset paths requested per page load, no unexpected request/failed request/WebSocket, no send. [Final environment](<../M1-r1/11-I001-confirmed.log#L1-L3>) · [send guard](<../M1-r1/browser-host.js#L5-L8>) · [observations/cleanup](<../M1-r1/11-I001-confirmed.log#L34-L46>) |

## Log review

- I read the product diff, component and browser logs and the independent evidence above directly. Component gates show no cancellations/skips/failures; final browser audit shows no page exceptions, console errors/warnings or failed requests. The final nonzero exit is due to the two behavior assertions, not an infrastructure or browser error. [Component summary](<../M1-r1/06-full.log#L36-L44>) · [browser audit and counts](<../M1-r1/11-I001-confirmed.log#L33-L46>) · [failure assertions](<../M1-r1/11-I001-confirmed.log#L49-L58>) and [second failure](<../M1-r1/11-I001-confirmed.log#L71-L79>).

## Failures and retries

- State validator: initial blanket network deny also denied `tsx`'s local Unix IPC socket (`listen EPERM`); reran the unchanged local validator with npm offline, without that blanket restriction. Clean frozen ci and all subsequent component gates retained network denial. [Failure](<../M1-r1/01-authority.log#L24-L49>) · [retry](<../M1-r1/01b-authority.log#L1-L11>).
- Browser attempt 1: Chrome did not expose the ephemeral profile path via CDP without `--enable-automation`. No page requests. Closing worked; a cleanup diagnostic on the missing path emitted a Node deprecation warning. Fixed **only** reviewer launch/diagnostic code. [Initial output](<../M1-r1/08-I001-attempt1.log#L1-L25>) · [guard and profile check](<../M1-r1/fixture.mjs#L40-L56>).
- Attempt 2: real scenarios ran, exposing M1-C1. Attempt 3 reproduced it under network denial and added an adjacent-punctuation probe: a reviewer prefix-length miscount stopped that probe before its suffix assertion. Corrected `4` to the length of `Cite ` (5), leaving the expected suffix unchanged. Attempt 4 is the final two-blocker result. No product, authority, spec or acceptance change was made between attempts. [Attempt 2](<../M1-r1/09-I001-attempt2.log#L27-L36>) · [probe diagnosis](<../M1-r1/10-I001-final.log#L69-L79>) · [final oracle](<../M1-codec.test.mjs#L148-L156>) · [actual suffix](<../M1-r1/11-I001-confirmed.log#L34-L36>).
- **Disposition:** return M1-C1 and M1-C2 to the builder. Add coverage at the parser/native boundary, rebuild, and repeat all G1 gates and this independent runner on the repaired snapshot. The earlier SR-003 disposition is not a waiver. No upstream spec/authority escalation or other outstanding M1 finding.

## Residual human UX checks

No human intervention is needed to reproduce either blocker. Sidebar gesture/foreground ownership, before-Add/Save session switching, renderer parity and running-row negatives are G2, not evidence for M1 and not claimed here. The G1 append uses the existing assistant path with a real DOM range, not a G2 pointer drag. [Gate split](<../../../spec.md#L124-L135>) · [manual checklist](<../../../spec.md#L139-L153>) · [runner](<../M1-codec.test.mjs#L101-L112>).

## Cleanup

Final run: all registration/roots disposed, in-memory sessions discarded, temporary Chrome profile absent and run-owned PID 68207 stopped. No servers/ports, personal profile, live GUI or persisted fixture records. Retain the reviewer scripts, isolated React dependency install and raw evidence for the next G1 review/G2 fixture reuse; no source-worktree deletion. [Disposal receipts](<../M1-r1/11-I001-confirmed.log#L32-L37>) · [earlier browser closures](<../M1-r1/08-I001-attempt1.log#L1-L5>), [attempt 2](<../M1-r1/09-I001-attempt2.log#L29-L32>), [attempt 3](<../M1-r1/10-I001-final.log#L31-L36>) · [unchanged tested tree](<../M1-r1/12-final-snapshot.log#L1-L10>).
