# Integration evidence: INT-002 M1 / G-INT002-1

**FAIL.** Two `CODE_BLOCKER`s. All M1 gates ran; I-003 did not exit zero. No M2/DOM-origin, live Send or integrated verdict is claimed.

## Environment
- Source: `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`; execution worktree: `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-002-sidebar-comment-locations`; branch `hai/INT-002-sidebar-comment-locations`; base `96840c48286e5d409566380fc868d246d4e26d52`; human session `session-766a1f34-7972-46ab-9776-5bafe428d564`.
- Reviewed HEAD `846ddb3a39e62fbac7e76925dfa7da5787830334`; staged diff empty (`e3b0c442…`), unstaged SHA-256 `9e990b900de69828b6cd02a0f4e6be930c18c63aabe6dd6f8fae1098f8325867`; both untracked source/test modes and SHA-256 in [before.json:3–18](<INT-002-M1-reviewer/before.json#L3-L18>). [Rebuilt](<INT-002-M1-reviewer/rebuilt.json>) and [after](<INT-002-M1-reviewer/after.json>) snapshots compare byte-for-byte to [lead seal](<INT-002-M1-review-input.json>); client SHA-256 `2119c04729db4b14a1f42650592272f282d1229d8dc33100ec7ecc03d36a5764` before/build/integration/after. [Final identity and status:1–34](<INT-002-M1-reviewer/identity-after.log#L1-L34>).
- Approved spec v2 SHA-256 `732beb87312d83475c8b59068d877f9ad09fdb0bc41ee0bc70e8b00f2b5cb76d`; state SHA-256 `5c9bcf7680bbd47042e6b391d39ed004ea99d1c2222e78752834211ca58b69e7`; captured-through `3b0fd429-36f3-461d-987a-b8c7445844cd`. [Spec approval:9–16](<../hai-spec-loop/spec-approved.json#L9-L16>), [independent spec review:1–7](<../hai-spec-loop/INT-002-review-2.md#L1-L7>), [current authority:83–101](<../../.hai/state.yaml#L83-L101>).
- Node `v24.21.0`; pinned DSH `0.2.0-rc.2`. I-003 uses only Node built-ins; bounded VM hook and input fixture, no browser/service. Supplemental offline pinned Host extracts have SHA-256/source ranges in [pinned-probe.log:1–5](<INT-002-M1-reviewer/pinned-probe.log#L1-L5>) and [pinned-projection.log:1–4](<INT-002-M1-reviewer/pinned-projection.log#L1-L4>).
- Environment variable names: `HOME`, `PATH`, `npm_config_offline`, `npm_config_audit`, `npm_config_fund`, `DSH_PINNED`, `CHROME_BIN`. Offline only; no live authorization exercised.

## Fixture
- [I-003 runner:1–55](<INT-002-M1-codec.test.mjs#L1-L55>) uses literal `I003-*` v1/v2, rejected refs, general text, opaque File ref `opaque-ref-003` and test attachment `offline-attachment-003`, all in memory. Emulates UTF-16 atomic reference coordinates and an inserted separator; invokes the actual registered source, dock restore and exact edit Save handler. Literal outputs do not call product helpers to compute expected values. The VM has no live input scope beyond the isolated A fixture; this is not a real DOM, composer or service.

## Commands and results
| Command | Exit/result | Evidence |
|---|---|---|
| Spec §10 initialization in explicit worktree cwd (verification, Node check, `npm --prefix .hai run validate-state -- state.yaml`, `shasum -a 256 .hai/state.yaml spec.md`) | 0; no source drift; accepted hashes and authority matched | [Component log:5–34](<INT-002-M1-reviewer/component.log#L5-L34>) |
| T-008 `npm run check && npm run build && npm test` | 0; built exact sealed artifact, 61/61, 0 skipped | [Component log:36–47,110–118](<INT-002-M1-reviewer/component.log#L36-L118>) |
| T-005 `node --test test/locations.test.ts test/comments.test.ts test/format.test.ts` | 0; 28/28, 0 skipped | [Component log:120–157](<INT-002-M1-reviewer/component.log#L120-L157>) |
| T-006 `node --test test/draft.test.ts test/bundle.test.ts` | 0; 23/23, 0 skipped | [Component log:159–195](<INT-002-M1-reviewer/component.log#L159-L195>) |
| I-003 `node --test logs/hai-build-loop/INT-002-M1-codec.test.mjs` | **1**; 3 passed, 1 failed, 0 skipped | [I-003.log:1–39](<INT-002-M1-reviewer/I-003.log#L1-L39>) |

## Use cases
| Spec use case | Execution method | Expected | Actual | Result | Evidence |
|---|---|---|---|---|---|
| UC-010 (M1 file/inert source) | Pure provenance tests plus real pinned opener/parser input and plain text projection (in memory) | Address's catalog root only, reject malformed/unsafe inputs, fall back to an identified filename, escaped source projects no chips | Component cases and pinned projection pass; POSIX absolute payload with three leading slashes loses its safe filename | **FAIL** | [Location cases:10–89](<../../test/locations.test.ts#L10-L89>); [pinned address:1–5](<INT-002-M1-reviewer/pinned-probe.log#L1-L5>); [escaped source:1–4](<INT-002-M1-reviewer/pinned-projection.log#L1-L4>) |
| UC-012; UC-011 codec/edit subset | Registered v1/v2 codec; raw mixed draft → rehydrate → two more restore/demote cycles; edit one v1 and one v2; expire raw revision/bytes and edit target; abort | Raw first guarded span becomes compact, later clipboard/ref bytes stable; quote, source and Send exact; only the targeted note changes; invalid/aborted refused | Literal v1/v2 rows, mixed clipboard/foreign ref/attachment, exact-target edits and guard/refusals pass | Passed subset | [I-003.log:2–6](<INT-002-M1-reviewer/I-003.log#L2-L6>); [I-003 runner:175–271](<INT-002-M1-codec.test.mjs#L175-L271>) |
| UC-012 invalid raw atomicity | Seed a bounded malformed v2 with an unescaped historical v1 within the outer quote, next to a valid v2 sibling. Call codec and rehydrate. | Codec rejects outer; outer stays entirely raw; only valid sibling promotes | Codec rejects outer, but restore promotes/compacts inner v1 as a second chip | **FAIL** | [I-003 runner:273–283](<INT-002-M1-codec.test.mjs#L273-L283>), [I-003.log:19–39](<INT-002-M1-reviewer/I-003.log#L19-L39>) |

## Findings and fixes
1. `CODE_BLOCKER` — [comments.ts:101–110](<../../src/comments.ts#L101-L110>), [spec v2:65–71,180](<../../spec.md#L65-L71>). Scanning only for a syntactically valid envelope finds and compacts an inner ref even though its bounded outer v2 is malformed. Discover complete outer envelopes before strict parsing so an invalid or unknown bounded envelope and all its contents stay raw. Keep adjacent valid siblings recoverable and do not swallow later siblings after a lone unmatched opener. Add same-/cross-tag and unknown-version coverage and rerun I-003 unchanged.
2. `CODE_BLOCKER` — [locations.ts:38–43,59–65](<../../src/locations.ts#L38-L65>), [spec v2:51–55](<../../spec.md#L51-L55>). The actual pinned producer/parser preserve `///fixture/project/src/tool.ts`, and the scoped POSIX path has terminal `tool.ts`; the empty UNC server discards all segments (`undefined` even with the addressed cwd). Retain a decoded, validated recognizable leaf independently of an ambiguous rooted prefix. Use file-only if containment cannot be proven. Preserve no-filename for genuine anchor-only UNC (`//Server/share`) and filename refusal for unsafe or ambiguous leaves. Add repeated-leading-slash and malformed-UNC-to-filename component regressions.

## Live calls and timings
- None. All Send assertions call registered codec serialization only.

## Log review
- [Component log:27–47,110–118,149–157,183–195](<INT-002-M1-reviewer/component.log#L27-L195>): check/build/test completed, no failures/skips/retries.
- [I-003.log:1–39](<INT-002-M1-reviewer/I-003.log#L1-L39>): one expected-to-fail external behavior assertion reproduced; no skips, unhandled rejections, slot shutdown failures or extra requests. Invalid/abort and fixture write refusals were deliberate assertions.

## Failures and retries
- I-003 ran once on the seal; only nested promotion failed. No product fix or gate retry in this review. Supplemental pinned-address command's address output is valid; the same command's initial projector extraction omitted its closing brace, a probe-only syntax error preserved in [pinned-probe.log:6–17](<INT-002-M1-reviewer/pinned-probe.log#L6-L17>). Retried the projector with its complete pinned source range: [pinned-projection.log:1–4](<INT-002-M1-reviewer/pinned-projection.log#L1-L4>).

## Residual human UX checks
- Actual preview ownership, row mapping, native drags/float/stale guards, snapshot switch/close, localized source layout and rendered behavior are M2/I-004; all prior suite replay is final I-005. No gate within M1 was skipped.

## Cleanup
- No I-003 process, browser, port, profile, service or external fixture records started. Test cleanup releases the actual plugin's registered source, locale, slots, listeners and observer, demotes only owned refs, and compares remaining foreign bytes [runner:157–166,239–246](<INT-002-M1-codec.test.mjs#L157-L166>). Evidence and verified worktree retained.
