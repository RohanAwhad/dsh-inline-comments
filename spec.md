# INT-001 · Inline comments on right-hand document passages

**Version 3 · Writer draft for independent review.** Select part of an opened document, choose **Add comment**, and save the quote and note to the current conversation draft. This is not build authorization.

```yaml
workspace:
  source_root: /Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments
  worktree_root: /Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-001-sidebar-comments
  branch: hai/INT-001-sidebar-comments
  base_commit: f1064fd7fe9a67f82de94e6046d82909f6943c79
session_id: session-83500ed1-32aa-4e82-9bf1-d15a53763ed3
hai_captured_through: 8f13e0cd-18aa-4dee-be46-7c275feaa0de
hai_state_sha256: 9153e93b86cc056446c44109ca94322c8047ac582b14c4cd486b8cdeef22c53b
```

## 1. Purpose and non-goals

The new source is the **passage in the right-hand file/document preview**, not the item used to open it. Acceptance covers rendered Markdown, syntax-rendered code and the plain-text renderer, including a substring or adjacent lines. Eligibility follows the displayed content, not the filename extension.

Left project/session names, Files rows, tab titles, paths, toolbars, status text, editors and the composer are not sidebar passages. Embedded HTML/browser documents, webviews, terminals and viewer-specific image/PDF/Office surfaces are not integration targets here. No guest inspection, sandbox change, file read or claim about what happens *inside* a guest. No file annotations, new store, send path, host changes or production install.

## 2. Traceability and normative requirements

| ID | Required observable behavior | Human-approved trace |
|---|---|---|
| R-001 | A user can highlight a passage in the right-hand file/document preview and add a comment about **only the selected text**. A Markdown sentence and lines of code are positive examples; selecting a left project/session name is not. | [INT-001 + DEC-001](<.hai/state.yaml#L33-L43>); [H1, A1 → H2](<.hai/state.yaml#L14-L31>) |
| R-002 | The new comment works like an assistant-selection comment in the conversation draft. Adding the right-hand source does not replace or change the existing assistant-comment experience. | [INT-001](<.hai/state.yaml#L33-L39>) (“too” in H1); [DEC-001](<.hai/state.yaml#L40-L43>) identifies the **added** source only. |

These are the two normative requirements. The interfaces, exclusions at renderer boundaries and verification choices below implement them; they are not additional human decisions. A1 is evidence of which option H2 selected, not authority for the unselected options.

## 3. Architecture and component boundaries

Extend the [dock's selection capture](<src/client.tsx#L127-L192>) and [private comment codec](<src/comments.ts#L30-L81>). Keep the [existing overlay/editor](<src/client.tsx#L68-L123>), [session draft bridge](<src/draft.ts#L11-L35>) and [rail, codec registration and cleanup](<src/client.tsx#L194-L249>). Capture reads the host document; only the native composer owns the resulting draft. Nothing needs to change in a Files provider.

**Host evidence for the resolver and fixture.** Locators below are one-based lines in the [declared peer](<package.json#L20-L22>), `0.2.0-rc.2`: `@deepseek-ai/dsh-client-ui-<name>/lib/client.js` except where noted. These are compatibility facts, not guesses from labels or hashed CSS class names.

| Boundary | Observed host contract |
|---|---|
| Visible source and destination | The real shell has a `[data-rightbar-col]` beside main and overlay (`layout:125–130,334–346`). The right session view has `[data-sidebar-right-session]` and hides retained background sessions. The host panel `[data-sidebar-right-panel]` encloses both `[data-dockkit-pane]` and `[data-dockkit-float]`. On collapse it loses `[data-sidebar-right-open]` and gains `aria-hidden="true"`. The dock slides out of view; the foreground session's float can remain visible **under that very panel**, not in a portal (`sidebar-right:5409,5438–5450,5680–5687,8964–8986`). **Both title and body** carry `[data-sidebar-right-tab][data-sidebar-right-occurrence]` (`sidebar-right:45–80,5555–5565,5673–5698,5849–5864`). The session-bound dock is inside `[data-conversation-content][data-conversation-session]` (`conversation:16309–16339`). |
| Preview body | A Files row opens a resource; it is not the document (`sidebar-files:522–536,644–652`). In the opened tab, `[data-document-preview]` holds the selected renderer ID; `[data-textpreview-body]` contains the document **and can also contain status/actions** (`sidebar-documentpreview:835–849,956–988`). Use the content roots below, not the entire body. |
| Markdown | Renderer `@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown`: `[data-document-markdown]` wraps rendered `MarkdownText` (`sidebar-documentpreview:1582–1591,1611–1615`). Visible words across inline emphasis are prose; formatting delimiters, link destinations and renderer chrome are not part of the quote. |
| Code | Renderer `…/code`: `[data-code-preview]` wraps a `CodeBlock` with `lineNumbers: true` (`sidebar-documentpreview:5034–5057,5076–5092`). The code is in `[data-code-block-content] pre code`, with `.line` spans and possibly nested syntax tokens, **not** the sibling toolbar/banner. Newlines separate lines; displayed numbers are CSS counters on `.line::before`, not source bytes (`primitives/lib/index.js:10760–10771,10866–10914`; `primitives/lib/markdown/CodeBlock.module.css:122–145`). |
| Plain text | Renderer `…/text`: `[data-textpreview-plain]` contains `pre[data-textpreview-page]` and `[data-textpreview-line]` elements with text and a newline (`sidebar-documentpreview:526–546,550–575`). The line attribute is a navigation coordinate, not text to quote. This is a separate renderer, not evidence for the syntax-code case. |

The installed [application archive](</Applications/DeepSeek Harness.app/Contents/Resources/app.asar>) (`0.2.1-rc.5`, `sidebar-documentpreview:526–545,1613–1621,5434–5456`) corroborates these three host-document surfaces. Its sandboxed HTML frames (`4411–4418,4463–4470`) are a different document. The installed version does not replace the pinned peer as the test baseline.

## 4. Data model, I/O, validation and state ownership

- **Selection → candidate (SD-001).** Read one noncollapsed native range with nonblank selected passage text and a usable viewport rect. Accept forward/backward selection and element/text endpoints. Validate the material between the offsets, not just two matching ancestors: it belongs to one connected, visible passage surface. Keep only selected rendered characters, meaningful line breaks, indentation and Unicode; do not expand to whole lines, copy gutter numbers or serialize DOM/Markdown markup. Literal code characters such as `<` or `#` remain text. A caret, blank-only range, zero-area rect or range crossing into another owner/control produces no action.
- **Source and destination (SD-002).** Establish ownership from the actual shell right column, its foreground session, the visible pane's current tab **body/occurrence**, and its matching renderer content. Docked content requires an open panel; a visible split pane need not be the last focused pane. **Collapsed-panel exception:** only for a positively owned, current, rendered float with an on-screen selection, disregard the collapse-derived `aria-hidden="true"` on its own verified host `[data-sidebar-right-panel]` lacking `[data-sidebar-right-open]`. Do not change the DOM. A float marker or nonzero rect alone is insufficient. Reject `[hidden]`, `inert`, CSS concealment or wholly offscreen selection even in that float; honor `aria-hidden="true"` on every other ancestor. Background sessions, stale occurrences, detached or nested imitation roots never qualify. Match the source session to the foreground conversation's bound dock/bridge. Never infer the destination from a filename, `session-id` in a quote, coordinates, or listener order. Missing/ambiguous binding → no candidate or write. Before opening the editor, invalidate a stale selection if its occurrence, preview, visibility or session changed.
- **Save → native reference (SD-003/004).** Candidate owner, anchor, popup and unsaved text are transient. Add snapshots quote, origin and destination before focus collapses the range. Save in that session's `plain` draft appends one `{ source: 'dsh-inline-comments', ref, label, clipboardText: ref }` at the current atomic span/revision. DSH owns occurrences, order, general text, attachments, persistence and ordinary submission. The rail derives from occurrences, not a second copy. Nothing is written simply by selecting text.
- **Wire compatibility.** Keep assistant v1 writes byte-compatible and read both existing compact and historical multiline `<dsh-response-comment>` values, including valid fractional `seq`. Use a distinct sidebar envelope, e.g. `<dsh-sidebar-comment version="1" id="n1" session-id="A"><quote>second phrase</quote><comment>Why here?</comment></dsh-sidebar-comment>`. Validate ID/session and nonblank quote/comment, use the existing escaping including newlines/tabs, and write one physical line. No fake assistant message/sequence, inferred path or line number. Both kinds parse, restore and format without their source UI: existing assistant output unchanged; sidebar output identifies *selected sidebar text*, quotes each selected line and includes the user's note. Unknown/malformed envelopes are not promoted; invalid/aborted codec requests retain existing failure behavior.

## 5. User/system flows

| ID | Interaction and outcome |
|---|---|
| F-001 · Capture | Highlight a valid passage → one **Add comment** near the selection. With the dock collapsed, the visible current float qualifies under SD-002; its docked twin does not. Replacing it with an invalid range, clearing it, losing the owner or dismissing it on scroll clears the pending action; no draft write or navigation interception. |
| F-002 · Draft | Add → editor shows the captured quote. Cancel/Escape or blank input inserts nothing. A nonblank Save inserts once and closes; a same-session busy/unavailable/refused write keeps the typed note and changed/unavailable feedback. After Add a rerender or closed preview cannot change the snapshotted quote. A destination switch/unmount dismisses the popup, never writes into the replacement session. |
| F-003 · Use draft | Both kinds coexist with general text and foreign refs. Edit/remove only the targeted `source + occurrenceId + ref` at the current revision. Native activation by raw ref refuses ambiguous duplicates. The registered codec formats for ordinary host use; plugin actions never submit. |
| F-004 · Restore/dispose | Scan raw refs outside existing occurrences; recheck raw bytes, revision and parsed value before rehydrating. Two reloads neither duplicate notes nor grow blank paragraphs. On teardown demote only owned chips via the existing lifecycle and release listeners, scheduled updates and popups. |
| F-005 · Assistant regression | Keep the existing eligible assistant-step flow, final message ID (or node-key fallback) and sequence. Running, reasoning, hidden or nonassistant rows are not promoted via the new sidebar path. |

## 6. Private interface sketch

```ts
type Candidate = { quote: string; anchor: Rect; sessionId: string; origin: 'sidebar' | 'assistant' };
type Saved = { id: string; sessionId: string; quote: string; comment: string } & (
  | { origin?: 'assistant'; messageId: string; seq: number }
  | { origin: 'sidebar'; messageId?: never; seq?: never }
);
// Internal shape only. The caller retains the live owner/bridge; assistant capture retains its coordinates.
resolveSidebar(selection: Selection | null, activeDock: DockBinding): Candidate | undefined
parseComment(ref: string): Saved | undefined
serializeComment(note: Saved): string
formatComment(note: Saved): string
```

Reuse [`DraftBridge.put(note, target?)`](<src/draft.ts#L5-L8>) and [native session/reference contracts](<src/contracts.ts#L4-L23>); `false` means no successful write. No public SDK additions.

## 7. Assumptions and agent decision log

[No ASMs or INSs](<.hai/state.yaml#L33-L51>); no requirement depends on an assumption. These are reversible engineering choices:

| ID | Choice and reason | Affects |
|---|---|---|
| SD-001 | Resolve the selected content locally before the common popup. Narrow renderer boundaries avoid quoting chrome without changing the host. | R-001/002; F-001/005 |
| SD-002 | Bind to the foreground destination and actual occurrence; snapshot at Add, recheck destination at Save. Identical text in another pane/session cannot redirect a note. | R-001/002; F-001/002 |
| SD-003 | Add a distinct self-contained sidebar variant with truthful generic provenance. Leave previously emitted assistant bytes/readers intact. | R-001/002; F-002–005 |
| SD-004 | Reuse native editor, bridge, rail, codec and cleanup. Prove the boundary locally rather than dispatch a real Send. | R-002; F-002–004 |

## 8. Escalations

**E-001 closed.** H2 selected A1's right-hand document option; [DEC-001](<.hai/state.yaml#L40-L43>) records it. No unresolved product question. The offline tooling prerequisite in §10 is not a scope decision or a waived gate.

## 9. Use cases and acceptance observations

| ID | Observable case | Requirements / flows |
|---|---|---|
| UC-001 | Select `second phrase` in rendered Markdown across inline styling (not the surrounding sentence); add `Why here?`. The editor, one saved rail card and decoded native ref all carry the same quote and note in A. | R-001/002; F-001–003 |
| UC-002 | A reverse or element-boundary selection of one passage works, including adjacent paragraphs. Caret, whitespace, unrelated/hidden content, controls, mixed owners or stale geometry clear the action and leave the draft unchanged. | R-001; F-001 |
| UC-003 | With general text and a foreign chip, cancel and try blank input; then add one sidebar and one assistant note, edit one and remove the other. Exact targeted changes only; valid assistant coordinates, no promotion of a running row and no submit. | R-001/002; F-002/003/005 |
| UC-004 | Restore literal compact and historical multiline assistant v1 refs (fractional sequence), a sidebar ref with multiline Unicode and literal `<quote>`, and malformed/foreign data. Reload twice, edit/reopen, format and dispose: correct attribution/bytes, no duplicates or unrelated mutations. | R-002; F-003–005 |
| UC-005 | Retain A and B; switch away from A with a candidate, then with an open editor. No stale action or write to either session. Separately refuse a same-session Save, replace a raw span and remove/duplicate an edit target; stale writes are refused and failed Save keeps typed text. | R-001/002; F-001–004 |
| UC-006 | In a syntax-rendered code document and separately in plain text, select from **inside** one line to **inside** the next. Each quote contains exactly that slice and its line break. Collapse A's dock with identical text in its still-visible current float and docked copy. A drag in the float can save one note to A; the collapsed docked copy and a hidden/retained float offer no Add and write nothing. A replaced occurrence, Files row/header or range across panes still fails. | R-001/002; F-001–003 |

## 10. Automated test plan

Future commands, not implementation results. From each role shell:

```sh
cd /Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-001-sidebar-comments
export PATH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin:$PATH"
python3 /Users/rawhad/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root "$PWD"
node --version
npm --prefix .hai run validate-state -- state.yaml
shasum -a 256 .hai/state.yaml spec.md
```

**Tooling prerequisite (SR-003; not a product requirement).** Use Node `v24.21.0` and worktree-local dev tools. Prefer the original lock: [SR-003](<logs/hai-spec-loop/review-1.md#L32>) found the [locked React types 19.3.0](<package-lock.json#L461-L465>) tarball absent from the default cache, not proven unbuildable. The actual build starts with a clean `npm ci --offline --ignore-scripts --legacy-peer-deps --no-audit --no-fund` from its checked-in lock and a complete integrity-verified cache. No loose dependency overrides.

Only if the exact input remains unavailable, the lead may accept **one reversible, dev-only lock correction** to `@types/react@19.2.18`, already within the [unchanged manifest range](<package.json#L20-L27>). First require independent tooling evidence: verify the candidate tarball against registry integrity; show the lock diff changes only that package's version/resolution/integrity; build the isolated, unmodified base sources with that lock via clean offline `npm ci`, `npm run check && npm run build && npm test`; byte-compare the rebuilt bundle with the base's shipped bundle and pass all 22 legacy tests. Record exact commands, hashes and raw results. No manifest/peer/other version, compiler setting or test changes. This does **not** test 19.3.0. Without the exact input or this verified baseline, G1/G2 remain blocked; neither route waives any implementation or reviewer gate.

| ID / owner | Exact command | Coverage / oracle |
|---|---|---|
| T-001 · builder + reviewer | `node --test test/comments.test.ts test/format.test.ts` | R-001/002; F-003–005; UC-003/004. Both wire kinds, literal historical refs, escaped/malformed values, multiline formatting and mixed scanning. |
| T-002 · builder + reviewer | `node --test test/draft.test.ts test/bundle.test.ts` (after build) | R-002; F-002–004; UC-003–005. Exact guarded insert/replace/demote, registered codec, additive slots and unload. |
| T-003 · builder + reviewer | `node --test test/selection.test.ts` (new) | R-001/002; F-001/002/005; UC-001/002/005/006. Ownership, endpoints, mixed/stale ranges, direction and destination. With the host panel collapsed, accept the visible current float only; reject its docked twin, retained float, hidden/inert or separately `aria-hidden` boundary, and the same words in a left session name. Not a substitute for a browser gesture. |
| T-004 · builder + reviewer | `npm run check && npm run build && npm test` | Both R; F-001–005; UC-001–006. Strict types, freshly built shipped artifact, complete suite with legacy assertions intact. |
| I-001 · independent build reviewer | `node --test logs/hai-build-loop/M1-codec.test.mjs` | R-002; F-002–005; UC-003–005 (draft/codec). Drive built registration and session facade with literal refs; inspect raw restoration spans, writes and registered serialization, not just helper output. |
| I-002 · independent build reviewer | `node --test logs/hai-build-loop/M2-sidebar.test.mjs` | Both R; F-001–005; UC-001–006. Drive the built plugin from actual pointer selection to popup, editor, native reference, codec result and draft side effects, including refusals. |

**One disposable reviewer fixture.** Mount the rebuilt registration's dock and overlay with real React/DOM in local Chromium, pinned-peer markup and selection-affecting styles (§3). Render A/B conversation bindings, actual-shaped preview bodies and exclusion controls; a minimal per-session DSH double records revisions, refs, spans and writes. Reuse the fixture for both milestones and the manual checklist. Existing [bundle](<test/bundle.test.ts#L7-L30>) and [draft](<test/draft.test.ts#L8-L21>) doubles are starting points, not the independent oracle. Use worktree Playwright and installed Chrome; isolated fixture React can be prepared with `npm install --prefix logs/hai-build-loop/fixture-deps --offline --ignore-scripts --no-audit --no-fund --no-save --no-package-lock react@19.2.8 react-dom@19.2.8`. Serve only local/intercepted fixture assets. No personal profile, live Host, Send or model endpoint.

I-002 requires real **pointer drags** in Markdown across inline runs, syntax code across token spans/lines with numbered styling, and native plain text across lines. Also run the **collapsed pair**: under A's same `aria-hidden="true"` host panel with no open marker, retain the concealed docked copy and a visible non-inert current float with the same Markdown text. Drag in the float and save one exact quote to A. Probe the docked copy and a float under a hidden/retained session without revealing them: no Add, zero additional writes in A or B. Drag the same words in a left-hand session name: no Add or write. Use known strings and partial endpoints (§11). Before Add, observe the browser's actual noncollapsed selection, endpoints/owner and rect; after Save, compare the editor quote, native ref/codec and destination with the independently known passage. Do not stub selection, geometry, resolver, editor or codec. A range installed by script may supplement edge cases, never stand in for these drags. Unexpected network, page errors or wrong draft writes fail the runner.

## 11. Manual verification checklist (same disposable fixture)

| UC | Action | Expected observation |
|---|---|---|
| UC-001 | In A open Markdown `Choose **second** phrase now.` rendered as prose. **Drag** only `second phrase`, click Add, type `Why here?`, save. | One button near the actual highlight; editor and saved ref quote `second phrase` without `**`, surrounding words or filename. One card in A only. |
| UC-002 | Reverse-drag across two paragraphs in one Markdown body. Clear, click without dragging, then select across bodies, in a header and in an imitation preview in main. Drag the same words in a left-hand session name; click a Files row normally. | One valid reverse selection; no Add or draft write for the left-hand label or other non-targets. Normal row opening is unaffected. |
| UC-003 | Seed general text/foreign chip; Escape once and try blank Save. Add one sidebar and one completed assistant note, edit/remove by occurrence and try a running assistant row. | Only intended occurrences change. Assistant output still identifies its message and sequence. No send. |
| UC-004 | Seed the mixed persisted refs from UC-004, reload twice, reopen/edit a restored chip, inspect registered codec output and dispose. | Same quotes/source attributes, no duplicate chips or extra blank paragraphs; only owned chips demote. |
| UC-005 | Switch A→B before Add, repeat before Save. In A force a refused insert, change a raw span and remove an edit target; unmount. | No cross-session or stale write, same-session feedback with note intact, no resurrected popup. |
| UC-006 | Open numbered **syntax code** with `const alpha = 1;` then `  return alpha + 2;`. **Drag** from the first `a` of `alpha` through `alpha` on line two; Add, save. In **plain text** `prefix middle` then `  second tail`, **drag** from `middle` through `second`; Add, save. Compare an identical string in another visible pane, hidden/replaced occurrence, tab title or Files row. | Code quote is `alpha = 1;\n  return alpha`; plain quote is `middle\n  second` (`\n` denotes one actual line break). No display numbers, token markup, toolbar or unselected characters. Each note goes only to A; only a current, visible, wholly selected document passage qualifies. |
| UC-006 · collapsed pair | Float a second copy of A's Markdown document; collapse A's dock. Verify both copies remain under its `aria-hidden="true"` panel. **Drag** `second phrase` in the visible float, Add, save. Use the fixture to probe the collapsed docked copy and a retained float in hidden B without revealing them. | Exactly one new note (`second phrase`) in A from the float. Neither negative offers Add or changes A or B. |

## 12. Done gates

1. **G0 · Authority.** Verify all four workspace fields and §10 state/hash against these bytes. Require a fresh independent spec review against INT-001 + DEC-001 before any authorized build. The writer does not approve G0.
2. **M1/G1 · Value → native draft.** After prerequisite verification, run `npm run check && npm run build`, T-001, T-002, `npm test`, then reviewer-owned I-001. All exit zero; literal assistant compatibility, readable sidebar formatting and guarded writes are evidenced in `logs/hai-build-loop/M1-integration.md`.
3. **M2/G2 · Selection → saved comment.** Run T-003, T-004 and independent reviewer reruns, then I-002 **and** §11. Require all exits zero and recorded actual/expected results for UC-001–006, including all three renderer drags, the additional collapsed-panel float drag versus docked/retained negatives, the left-session-name negative, the unchanged assistant path, refusal/ownership checks and no unexpected calls. Preserve raw results, spec/state hashes, tested snapshot and cleanup in `logs/hai-build-loop/M2-integration.md`. A missing prerequisite or failed gesture is not a pass; prior live devlogs, screenshots alone and synthetic ranges do not satisfy this gate.
