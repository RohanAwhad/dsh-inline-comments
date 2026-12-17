# INT-004 spec review — round 1 (independent SPEC_REVIEWER)

**Verdict: SPEC_BLOCKER**

Workspace/session: source_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`, worktree_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-004-rendered-links`, branch `hai/INT-004-rendered-links`, base `03346e0573dbbf1f4fe95217d177fa585302793c`; session `session-766a1f34-7972-46ab-9776-5bafe428d564`.

## Independently verified inputs

- `python3 "$HOME/.dsh/skills/hai-build-loop/scripts/worktree.py" verify --worktree-root "$PWD"`: all four identity fields match; source inputs unchanged (`source_changes: []`).
- `npm --prefix .hai run validate-state -- state.yaml`: `valid: 4 intents, 11 decisions, 9 instructions, 3 research, 0 assumptions, 5 observations, 0 unapproved actions, 24 evidence, 0 open questions`.
- `.hai/state.yaml` SHA-256: `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5`; `captured_through: ceacd1b9-4ac3-4653-a87d-4ff1e1ed33f8` (state.yaml:7-10); INT-004/DEC-009–011/INS-007–009 at state.yaml:213-237; H14/A6/H15 at 113-128; H16-H18 at 130-146; RES-003 at 251-255; no ASM at 256.
- `spec.md` SHA-256: `e87e75857c22d5b7951dad3a7078258b8b91a64d484090e4aa861da30f8e07ff` (368 lines). Lines 1-278 SHA-256 `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061` = `git show HEAD:spec.md`; only line 279 (blank) and lines 280-368 are new; no prior bytes changed. The claimed v2/v4 prefix preservation is true.
- Pins: `shasum -a 256 -c logs/hai-spec-loop/INT-004/pins.sha256` → all three `OK` (rc2-documentpreview, rc5-documentpreview, rc5-web-shell).
- T-009 baseline: static counts `9/21/17/8/8/24` = 87 tests across `test/*.test.ts`; independently ran `npm test` on the current base tree: 87 tests, 87 pass, 0 fail/cancel/skip/todo, exit 0.
- I-007 script: `logs/hai-build-loop/INT-003-prior-behavior.sh` is 82 lines; branch guard at line 7; expected suite counts 4/7 and 5/4/18/6. A trial clone/checkout of the described shape worked from this linked worktree.
- Renderer pins inspected: `lU` anchor with leading `Va`/`A_`/`GA`/`X3` aria-hidden svg (pins/rc5-web-shell.js:129,134,172), `ww` source link (pins/rc5-web-shell.js:176), `cU` button file chip and `fU` image (pins/rc5-web-shell.js:172), sidebar MarkdownText (pins/rc5-documentpreview.js:1616).
- Authority trace: INT-004 → R-012–015/F-014–015/UC-020–024; DEC-009 → R-012/R-014, DEC-010 → R-012/R-013/R-014, DEC-011 → R-013/R-015; INS-007 → I-008/UC-024/G-INT004-3, INS-008/009 → G-INT004-3. RES-003 is only cited as factual context; no OBS/ASM is used as a requirement. No invented approval found.

## Blocking finding

### INT004-R1-B1 — SPEC_BLOCKER: R-012/T-009/I-006 require web-search source-link support that the authorized two-surface scope and the plugin cannot provide

**Spec locations:** `spec.md:288` (R-012 names “web-search source link”), `spec.md:311` (UC-020 includes “web-source link”), `spec.md:319` (T-009 includes “web-source anchors”), `spec.md:321` (I-006 requires a `ww` source-link fixture, but only “assistant-step row” and sidebar `markdown` owner), and the contrary boundary at `spec.md:297` (“tolerance is limited to assistant-step rows and the sidebar `markdown` renderer”), `spec.md:302` (F-014 only “Assistant rows” and `{messageId, seq}` from `finalNode`), `spec.md:303` (SD-014 only the “validated assistant row or Markdown preview surface”).

**Authority:** the normative records define two surfaces only: INT-004 “assistant responses and rendered Markdown file previews” (`.hai/state.yaml:213-217`), DEC-009 “In assistant responses and rendered Markdown previews” (`.hai/state.yaml:219-221`), and A6, the checkpointed issue summary accepted by H15, “rendered links in assistant responses and rendered Markdown” (`.hai/state.yaml:118-128`). The web-search source link appears only in the issue's diagnostic “Where it can happen” list (`logs/hai-spec-loop/INT-004/issue-7.md:42-47`); the issue's Desired Behavior names only an assistant response or rendered Markdown preview (`issue-7.md:51-56`), and the spec itself says “no … other surfaces” (`spec.md:289`, `:297`).

**What the shipped product actually does:** the web-search source link `ww` (`logs/hai-spec-loop/INT-004/pins/rc5-web-shell.js:176`) is rendered inside `WebBlock` for the `web_search` tool view, which is a *tool-call* chat node, not an assistant-step row. Verified against the installed packages:

- `dsh-client-ui-tool/lib/client.js:1636` renders `WebBlock` inside the tool row; `:4487-4534` registers the `web_search`/`web_fetch` tool views; `:4556` registers `conversation.chat.node` with key `tool-call`.
- `dsh-client-ui-chat/lib/client.js:1765` stamps each flow row with `data-chat-flow-kind: routedNode.kind`; `:9736` defines the `tool-call` chat node kind; `:9797` stores tool-call node data as `{root: projected}` (no `finalNode`).

The plugin rejects every non-assistant-step row at `src/selection.ts:404-409` (`row.dataset.chatFlowKind !== 'assistant-step'`), and its assistant source attribution requires `node.data.finalNode` (`src/selection.ts:408-412`), which a `tool-call` node does not have. Therefore, after the proposed fix, selecting a real web-search source link still yields no candidate, and the `ww` fixture placed in an `assistant-step` row (`spec.md:321`) would test a DOM shape that never occurs in the shipped web-search surface.

**Impact:** R-012, UC-020, T-009 and I-006 cannot all be satisfied honestly; the independent gate can pass only by testing a synthetic surface that the app never renders. The spec also contradicts itself on which assistant surfaces are in scope, and gives no attribution rule or fixture for any third surface.

**Required fix (writer-resolvable, scope-preserving):** remove the web-search source-link requirement from the normative requirement/flow/test text: delete “web-search source link” from R-012 (`spec.md:288`), “web-source link” from UC-020 (`spec.md:311`), “web-source anchors” from T-009 (`spec.md:319`), and the `ww` positive fixture from I-006 (`spec.md:321`), or explicitly mark it as out of scope/deferred. Retain the `ww` shape only as diagnosis in the cause section if useful. If the product decision is instead to include web-search source links, that is a new third (tool-call) surface beyond INT-004/DEC-009/A6 and requires a human scope decision and checkpoint before a PASS; it would also need an explicit attribution rule because tool-call node data has no `finalNode`.

## Non-blocking findings

### INT004-R1-W1 — WARN: SD-015 changes anchor geometry for every non-PDF selection, not just the tolerated glyph

`spec.md:304` / `:302` replace the existing union geometry with client rects of selected text slices. `visibleAnchor` (`src/selection.ts:68-78`) is shared by assistant, code, plain and Markdown selections; DEC-010 only requires the link glyph to be part of the commentable passage, and R-014 says the existing geometry rules stay unchanged. The glyph is adjacent to the selected text, so excluding its rect to satisfy “never on the icon rect alone” is not required for the icon-only case (already rejected by an empty quote). Scope the text-slice anchor to selections that intersect a tolerated glyph (or the two affected surfaces) and add explicit no-link geometry assertions for code/plain/assistant/Markdown; otherwise this is an unnecessary cross-surface behavior change.

### INT004-R1-W2 — WARN: the fail-closed SVG predicate needs an explicit allowlist and broader negative coverage

`spec.md:289`/`:303` say “SVG shape geometry only” and list text/image/foreignObject/use/title/interactivity/nested-control, while `spec.md:313`/`:319`/`:321` test only “text-bearing/embedded/foreign/nested-control svg”, non-link svg, and aria-hidden nodes. Since `cleanRange` will walk every intersected element, the implementation needs an unambiguous allowed element/attribute set (for example path/circle/ellipse/line/polyline/polygon/rect, and whether `g` is permitted with shape-only descendants). Add explicit rejections for `<use>`, `<title>`, `<image>`, `<foreignObject>`, `<text>`, `<script>/<style>`, nested `<svg>`, `role`/`tabindex`/event-handler attributes, and a decorative svg under an `aria-hidden` wrapper. Also decide whether the glyph must be the anchor's leading/first element child as DEC-010 says; as written any `<svg aria-hidden="true">` anywhere under an `<a href>` is tolerated. This is a specification-precision/testability warning; the observed renderer only emits a leading shape-only path svg, so no concrete non-commentable control is admitted by the observed shapes.

### INT004-R1-W3 — WARN: I-006 does not independently verify the surface-scope negatives

`spec.md:321` requires negatives for button/file chip, img/anchor image, non-link svg, aria-hidden nodes, form fields and code toolbar, but not the R-013 requirement that the new tolerance never reaches PDF/Office, plain/code, rendered HTML, plugin UI or other surfaces. T-009 includes a scope check (`spec.md:319`), but the reviewer-owned integration gate should also include at least one non-eligible-surface fixture with the same anchor+glyph shape and assert no Add/draft write. Extend I-006's negative matrix accordingly.

### INT004-R1-W4 — WARN: I-007 cleanup only runs after a successful script run

The exact command at `spec.md:354-362` uses `set -euo pipefail`; if `bash logs/hai-build-loop/INT-003-prior-behavior.sh` fails, the `rm -rf` at line 362 is not reached and the disposable clone remains. Wrap the clone lifecycle in a `trap` or explicit success/failure cleanup. The branch-guard workaround (clone + `checkout -B` + copied sealed `client.js`) is otherwise sound: the script remains byte-for-byte unchanged, its prior-input hashes are self-checked, and the expected counts are 4/7 and 5/4/18/6.

### INT004-R1-N1 — NIT: G-INT004-3 requires “PASS, not PASS_WITH_WARN”

`spec.md:334` uses a verdict name that does not exist in the hai-spec-loop contract (PASS/FAIL). State “final reviewer verdict PASS (not a warning-only verdict)” or use the contract's actual verdict terms.

### INT004-R1-N2 — NIT: the executable gate list does not assert the hashes/prefix it says G-INT004-0 verifies

`spec.md:331` requires matching state/spec hashes and preserved INT-002/INT-003 prefix bytes, but the command block (`spec.md:336-368`) only prints `shasum spec.md`/state and validates state; it never checks the expected hashes or that lines 1-278 still equal `HEAD:spec.md`. Add explicit expected-hash/prefix assertions so the gate is executable without improvisation.

### INT004-R1-N3 — NIT: the cause sentence overstates that every external http(s) link contains an svg glyph

`spec.md:295` says external http(s) links render as `<a ...><svg .../></a>…text…</a>`. In the pinned renderer, `mw` passes `glyph = !hw(e.children)` and `lU` omits the glyph when all children are images (`pins/rc5-web-shell.js:172`, `lU` conditional `t && ...`). The requirement correctly keeps anchor images excluded (R-013/UC-022), so behavior is unaffected, but the factual cause statement should distinguish image-only links (no glyph, img rejected) from text links (glyph present).

### INT004-R1-N4 — NIT: evidence retention for the new reviewer runner and pins

`logs/hai-build-loop/INT-004-links.test.mjs` is described as a new ignored path (`spec.md:321`) and the INT-004 pins/evidence live under the ignored `logs/` tree. If this evidence must outlive the worktree (or be part of the handoff/PR), record its exact bytes/hashes in tracked review evidence or force-add the runner/pins; the spec currently relies on local ignored files.

## Coverage and checks that passed

- Every normative R-012–R-015 has a real INT/DEC/INS trace; no ASM exists; RES-003 is factual; OBS records are not requirements. R-013/R-015 correctly preserve DEC-011's file-chip/button, image/media, form-field, code-toolbar, concealed, mixed-pane and hidden/stale exclusions; file-reference chips cannot be mistaken for anchors.
- R-012/R-014/R-015 correctly preserve the existing assistant quote path (`selection.toString().trim()`), the sidebar Markdown native quote path, `{messageId, seq}` attribution for assistant-step rows, filename-only Markdown attribution (selection.ts:360), no new trim, no new draft/wire field, and no write/send before Save.
- The endpoint-at-anchor/glyph reasoning in F-014 is implementable with the existing `edge`/`resolveSelection` path: element offsets at the anchor resolve through the glyph or text child; `cleanRange` needs the narrow glyph exemption; icon-only/blank/collapsed/empty ranges fail the quote check; links in headings/lists/tables/blockquotes and nested inline formatting do not add new `CONTROL` matches. The mapped predicate must keep the existing `root.closest(CONTROL)`, visibility, owner, whitespace, selection-count and geometry checks.
- T-009's 87-test baseline is accurate (static counts and actual 87/87 pass on the base tree). The plan adds cases to `test/selection.test.ts` without deleting/replacing prior assertions; existing prior suites remain for I-007.
- I-006 is concrete, offline, fail-closed, uses real pointer gestures, verifies sealed `client.js` and pins, and requires cleanup; I-007's branch-guard clone workaround is sound and does not edit tests/oracles/fixtures; I-008 is explicitly live/env-gated, excluded from `npm test`, includes prior-intent live regressions and blocked-gate reporting, and G-INT004-3 sequences draft PR and babysitting after INS-007/008/009 as authorized (subject to the web-search finding above).
- The worktree helper, state validator, pin hashes, base test suite and spec-prefix hash all support the writer's hash/count claims. These do not overcome INT004-R1-B1.
