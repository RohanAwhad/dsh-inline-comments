# Sidebar viewer selection and Inline Comments — research

> Generated 2026-12-17 · Audit run `dsh-sidebar-viewers-xhJb` · DSH Desktop `0.2.1-rc.5` · Inline Comments [`87a753c`](https://github.com/RohanAwhad/dsh-inline-comments/commit/87a753c7c78a18217fe4217f7dbee98f8a21e61f) · 0 public web sources; installed bundles, plugin source/tests, one offline browser probe and the reporter's redacted screenshot. Tags: sidebar, preview selection, HTML, PDF, desktop.

## TL;DR

- The sidebar file preview has **eight** built-in renderers. The **selected mode**, not the suffix, determines whether Inline Comments can see and accept the passage. [Sources 1–3]
- Rendered HTML selection is in a sandboxed child document. The installed plugin watches a shell-document Range and only accepts Code, Plain text, and Markdown for file passages. Both HTML sandbox modes reproduced the gap on the installed bundle in a controlled fixture. [Sources 1, 3, 4]
- The bounded follow-on cases are **text-bearing PDF** and successfully converted **Office** previews: unlike images or workbook cells, they expose selectable page text. Their renderer identities are not currently accepted. [Sources 1, 5, 6]

## Overview

Both the workspace Files tree and the local chat Files tab open a resource in the shipped Document Preview. That preview claims a session `dsh-resource://file/…` address as the `text` sidebar **tab kind** even for binary files; its selected **renderer ID** and owned body determine the UI. Code is a source reader, not an editor. Browser pages and other right-hand tool tabs use different resource kinds. [Sources 1, 7, 8]

The current comment dock observes `selectionchange` and pointer activity in the conversation shell, then validates native Range, owner, visibility, exact renderer, and foreground session. It freezes the quote and attribution at Add and persists one native draft reference on Save. That path stays relevant; the gap is identifying an eligible selection and geometry from rendered viewers. [Source 3]

## Key findings

### File views in this build

| Renderer | What it opens | Selectability of authored content | Current comment behavior |
|---|---|---|---|
| Plain text | Readable UTF-8 source fallback | Native DOM text rows | Add, file and reliable line/range |
| Code | 115 registered syntax suffixes, including JSON, regular languages, HTML/HTM, SVG, CSV, MD/Markdown and patch/diff source | Native DOM `<pre><code>` | Add, file and reliable line/range |
| Markdown | `.md`, `.markdown` | Native rendered prose | Add, filename only, even in a Markdown code fence |
| HTML | `.html`, `.htm` | Actual selection inside the child browsing context where selectable | No Add in Static or Interactive mode |
| Image | PNG, JPEG, GIF, WebP, BMP, ICO, SVG | No native document text; even SVG is a static `<img>` in this mode | No Add; SVG can use its source mode |
| PDF | `.pdf` | PDF.js canvas plus a selectable text layer on pages with text; no OCR for image-only scans | No Add for the renderer |
| Office document | DOC/DOCX, PPT/PPTX | Same PDF text layer if Host conversion succeeds and preserves text | No Add for the renderer |
| Spreadsheet | XLS/XLSX, CSV/TSV | Read-only canvas grid with custom cell selection and copy; formula bar is chrome, not prose inside the grid | No Add in Spreadsheet; CSV/TSV Plain text and CSV Code are separate |

Sources 1–6 establish the installed behavior and limits. Nonbinary files that match a specialized view can also offer source choices. The overlapping built-ins offer **HTML → Code → Plain text**, **Markdown → Code → Plain text**, **SVG Image → Code → Plain text**, **CSV Spreadsheet → Code → Plain text**, and **TSV Spreadsheet → Plain text**. `.xhtml` and `.mdx` have source choices here, not rendered HTML/Markdown registrations. Binary-only matches remove the fallback; known unsupported binaries with no renderer go directly to the unavailable state (examples include audio/video containers, archives, HEIC/TIFF/AVIF, and design formats such as PSD/AI/Sketch). Unknown suffixes may try Plain text, but a successful text read is not guaranteed. [Sources 1–2]

### Separate right-sidebar tabs and controls

The shipped-client census checked 62 package client entries. Distinct tab registrations include Document Preview, Workspace Files, Browser, Terminal, Changes Review, Plan, Subagent Chat, and Scheduled Task detail; Start/Guide is navigation. Their presence in code does not prove a currently enabled feature preference. The local chat Files tab opens the same file preview; downloads, native Open/reveal, and dock/split/float controls are not additional file modes. [Sources 7–9]

- Browser is an HTTP(S) guest/webview or iframe; ordinary page selection depends on the page. Terminal has xterm buffer selection and Copy, not a document Range.
- Changes Review renders DOM diff lines for a turn (not a `.diff` file renderer); Plan renders read-only Markdown for a plan resource (not a `.md` file). Their visible content is not an eligible file selection in the current plugin.
- Files, Guide, Schedule details and Subagent Chat are not file viewers. The audit does not reclassify assistant-response commenting in conversations. [Sources 3, 7–9]

### What was actually verified

- Reporter: rendered local HTML selected in Desktop without Add, while Code and Plain text on the same file show it. The [reported screenshot](../artifacts/rendered-html-selection.png) retains the mode and highlight; local path, chat, and report text were excluded/redacted.
- Isolated Chrome `159.0.8154.60`, actual installed client SHA-256 `e9483940f0874a9f4f4930a0004d72d0845eb200e880b8b45b5a0f318a82ec12` with a synthetic owner and draft facade: Code/Plain/Markdown opened the actual editor with the expected file label. Static `srcDoc` and interactive blob HTML both selected the synthetic word **inside** the frame, while the shell Range and Add tooltip were absent. A same-document PDF-overlay control selected text but was rejected by the allowlist; an SVG `<img>` exposed no document text. Seven of seven controls passed, with no external requests, writes, or sends. [Synthetic repro](../artifacts/offline-html-repro.png) · [Exact receipt](../artifacts/smoke-final.log).
- No authenticated DSH browser tab was available to automation. The fixture did **not** mount the entire shipped app or replay PDF loading, Office conversion, or Excel rendering; those findings come from the verified shipped implementations. No user draft or installed code changed.

## Current vs. Recommended

| Surface | Current behavior | Expected outcome | Evidence |
|---|---|---|---|
| HTML | A valid authored-text selection is confined to the iframe; its identity is not on the plugin allowlist. | Add on the exact text in the active rendered local file preview, in both supported modes, with existing isolation intact. Filename only. | Sources 1, 3–4 and probe |
| PDF / Office | Text layer can supply real host DOM text, but PDF/Office are distinct, excluded renderers. | Add on eligible page text; no action on empty/unready/image-only layers. Attribute to original file, not the converted cache. | Sources 1, 3, 5 and probe |
| No passage or out-of-scope tools | No eligible file passage for Image pixels, grid cells, arbitrary guests, or side tools. | Preserve no-Add behavior; no OCR or grid-range serialization in this issue. | Sources 1, 3, 6–9 |

## Practical guide

Open a local `.html` in the right sidebar. Select a real partial phrase in **HTML** mode. Switch via the viewer label (accessibility name **Open with**) to **Code** or **Plain text** and select source text as controls. For PDF, compare a text-bearing page to an image-only scan; for Office, only test after successful conversion. For SVG or CSV, compare selected source to the separate Image/Spreadsheet mode. These are distinct surfaces; toggling a mode is not a workaround for binary PDF/Office. [Sources 1, 3–6]

## Gotchas and next steps

- **Next challenge:** Adding a renderer ID cannot make an isolated child selection become a shell Range. Investigate a renderer-owned, narrowly scoped selection capability in `dsh-client-ui-sidebar-documentpreview` that supplies only the actual selected visible quote and geometry to the owning shell preview, then preserve validation and the normal draft/codec path in Inline Comments. Check the safe design for Static HTML first. Do not enable scripts or grant same-origin privileges to make the current observer work. Arbitrary Browser pages and nested frames are not the file-preview target. [Sources 1, 3–4]
- For PDF/Office the shell can already see a DOM text layer. Evaluate an owner-validated renderer adapter around the existing text layer and keep attribution to the preview’s original file rather than internal conversion bytes. Eligibility for opaque iframe selection and for shell DOM text are distinct; keep their tests separate. [Sources 1, 3, 5]
- Input/output to verify: actual user selection + current owner → exact displayed quote + safe original filename + a visible Add anchor. No action for hidden, stale, unrelated, or empty selections. Save only into the matching foreground draft; reopen/edit/serialize unchanged provenance. Add browser tests for a partial phrase across inline formatting in Static and Interactive HTML, text PDF/converted Office and scan-only controls, plus existing Code/Plain/Markdown and assistant cases. [Sources 1, 3–5]
- Eliminated as fixes: merely toggling to source is a workaround, pretending clipboard grid ranges are file text loses the selection contract, and broadening the allowlist to every guest/canvas changes scope without creating a genuine text passage. [Sources 1, 3, 6–9]

## Environment and sources

All source references are for the packaged Desktop build unless otherwise stated. Package-relative paths and lines refer to shipped compiled assets, not a later upstream checkout. Office requires Host conversion; page- and file-dependent results are conditional.

1. `@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js`: definitions/suffix ranking 256–357, unsupported 362–443, Plain text 526–575, dispatch and viewer menu 595–618 and 835–984, Markdown 1582–1697, HTML 4222–4246 and 4411–4529, Image 5013 and 5031–5267, PDF 5279–5393, Code 5432–5496, Office 5771–5812 and 6037–6144, Spreadsheet 6186–6205 and 6251–6277, all eight registrations 7254–7261.
2. `@deepseek-ai/dsh-web-frontend/dist/assets/index-BXV-oxvX.js`: literal syntax language map and its exported `CODE_HIGHLIGHT_EXTENSIONS` at 120 and 188; file icons at 134 are not preview capabilities.
3. Inline Comments [`src/selection.ts`](https://github.com/RohanAwhad/dsh-inline-comments/blob/87a753c7c78a18217fe4217f7dbee98f8a21e61f/src/selection.ts#L72-L128) (owner and allowlist), [selection observer](https://github.com/RohanAwhad/dsh-inline-comments/blob/87a753c7c78a18217fe4217f7dbee98f8a21e61f/src/selection.ts#L218-L305), [editor and freeze](https://github.com/RohanAwhad/dsh-inline-comments/blob/87a753c7c78a18217fe4217f7dbee98f8a21e61f/src/client.tsx#L118-L150), and [user-facing scope](https://github.com/RohanAwhad/dsh-inline-comments/blob/87a753c7c78a18217fe4217f7dbee98f8a21e61f/README.md#L5-L17).
4. DSH Desktop `lib/preload-app.cjs:754–808,844–876` distinguishes `iframe[data-html-preview]` and Browser `webview[data-sidebar-browser-frame]`; `dsh-client-ui-settings/lib/client.js:1030–1070` supplies accepted Developer Tools preference to the HTML body.
5. `dsh-client-ui-sidebar-documentpreview/lib/client.pdf.js:32347–32379,32568–32587,32630–32644`: PDF.js TextLayerBuilder and selectable overlay drawn beside canvas. `dsh-office-to-pdf/lib/index.js:519–537,573–582,595–629`: Host conversion; Document Preview injects the same PDF body for Office.
6. `dsh-client-ui-sidebar-documentpreview/lib/client.excel.js:117164–117184,119582–119632,126747–126767,126978–127102,129447–129468,129547–129582,133758–133797`: canvas glyphs, cell range/copy, formula bar, read-only workbook.
7. `dsh-client-ui-sidebar-files/lib/client.js:491–553,644–651` and local `dsh-files-tab/client.js:539–605`: Files entry points; `dsh-client-ui-sidebar-right/lib/client.js:2292–2306,4823–4846`: resource routing and Guide.
8. `dsh-client-ui-sidebar-browser/lib/client.js:386–406,968–983,1335–1354,1595–1634`: Browser; `dsh-client-ui-sidebar-terminal/lib/client.js:438–483` and `lib/client.terminal.js:178–181,297–301,329–333,13045`: terminal buffer selection.
9. `dsh-client-ui-deliverables/lib/client.js:698–707,923–936,1001–1020,1956–1969,2280–2327`: Changes Review. `dsh-client-ui-plan/lib/client.js:172–212,628–650,672–699`: plan. `dsh-client-ui-subagent/lib/client.js:781–837`: child chat. `dsh-client-ui-schedule/lib/client.js:197–216,7453–7472`: task detail. `dsh-client-ui-open-in-app/lib/client.js:853–887`: native action slots.
