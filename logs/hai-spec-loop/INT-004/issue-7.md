## Current Behavior

Selecting text that includes a rendered link in an assistant response (or in a rendered right-sidebar Markdown preview) shows no **Add comment** tooltip, even though the native text selection exists. Selecting plain text in the same message works. This was reproduced on the installed plugin build (`e9483940…`, `main` @ `87a753c`, DSH Desktop `0.2.1-rc.5`).

Repro: drag from plain text into or across a rendered link — for example select whole bullet lines containing links, or drag from the words before a link to the end of the link text. The browser highlights the passage, but **Add comment** never appears.

![User selection containing GitHub links — no Add comment tooltip](https://github.com/RohanAwhad/dsh-inline-comments/blob/8b6a495d142bdac78b42604366c48d10c0669420/artifacts/user-selection-redacted.png?raw=true)

### Root cause found in the installed build

1. **Links carry a leading `<svg>` icon inside the anchor.** DSH's markdown renderer (the shared `MarkdownText` component in the installed `dsh-web-frontend` shell; assistant responses and the sidebar Markdown preview both use it) renders every external `http(s)` link — markdown links, autolinks and web-search source links — as `<a href="…" target="_blank" rel="noopener noreferrer" onclick=…><svg aria-hidden …/>…text…</a>`. The icon is a domain favicon path, or a generic link glyph fallback. Every rendered link therefore contains an `<svg>` element before its text.
2. **The comment selection guard excludes controls, including `svg`.** `cleanRange()` in `src/selection.ts` walks every element intersected by the selection and rejects the range if any matches `CONTROL`, which includes `svg`, `button`, `img`, `canvas`, `video`, `audio`, `iframe`, `[role="button"]`, etc. Any selection that spans a link necessarily intersects the link's `<svg>` icon → no candidate is produced → no tooltip.

Two confirming controls (same probe): removing the `<svg>` from the anchor makes the same cross-link selection produce **Add comment** with the exact quote; and a selection *inside* the link text that does not touch the icon (script-created range) also produces **Add comment**.

Native gesture note: on a bare page without the plugin, Chrome 159 gives no text selection at all for double-click or drag that starts on an `<a href>` (link handling); dragging from adjacent text across a link is the only mouse route to select link text, and that always includes the icon. That is why the gap looks like "any selection with a link fails".

### What was tested

Installed bundle `e9483940…`, headless Chrome 159.0.8154.60, offline synthetic fixture replicating the shipped DOM (anchor + leading `<svg>` + text; real pointer gestures). All cases: 0 draft writes, 0 sends.

| Case | Native selection | Add comment |
|---|---|---|
| Plain assistant text (control) | `second` | yes |
| Plain text next to a link, link not in selection | `Issue ` | yes |
| Double-click / drag starting on link text | — (no selection) | no |
| Selection inside link text without the icon (scripted range) | `second` | **yes** |
| Selection across a link, icon inside the range | `Issue #6` | **no** |
| Same selection across a link **without** the `<svg>` | `Issue #6` | **yes** |
| Sidebar rendered Markdown — plain text | `second` | yes |
| Sidebar rendered Markdown — selection across a link | `Issue #6` | **no** |
| File-reference chip (renders as `<button>`) | — | no |

Reproduction receipts: [probe.log](https://github.com/RohanAwhad/dsh-inline-comments/blob/8b6a495d142bdac78b42604366c48d10c0669420/artifacts/probe.log) · [bare-page anchor gesture check](https://github.com/RohanAwhad/dsh-inline-comments/blob/8b6a495d142bdac78b42604366c48d10c0669420/artifacts/bare.log)

![Synthetic selection across a link — no Add comment](https://github.com/RohanAwhad/dsh-inline-comments/blob/8b6a495d142bdac78b42604366c48d10c0669420/artifacts/link-repro-contains.png?raw=true)

![Synthetic selection inside link text without the icon — Add comment appears](https://github.com/RohanAwhad/dsh-inline-comments/blob/8b6a495d142bdac78b42604366c48d10c0669420/artifacts/link-repro-text-add.png?raw=true)

![Sidebar rendered Markdown selection across a link — no Add comment](https://github.com/RohanAwhad/dsh-inline-comments/blob/8b6a495d142bdac78b42604366c48d10c0669420/artifacts/sidebar-link-repro-contains.png?raw=true)

### Where it can happen (same root cause)

Any selection that contains one of these rendered links includes its icon and is rejected:
- external markdown links `[text](https://…)` and bare autolinks in assistant responses;
- the same links in the right-sidebar rendered Markdown preview;
- web-search source links (`<a …><svg/>label</a>`).

Selections that do not include a link (plain text adjacent to links) keep working. File-reference chips render as `<button>` and are excluded as controls too; that is a separate interactive-chip case to decide if it should be supported.

## Desired Behavior

- Selecting text that includes a rendered link in an assistant response or in a rendered Markdown preview offers **Add comment** near the selection, with the exact native quote and the existing source attribution (existing rules: filename-only for rendered previews; no invented line numbers).
- Link text and its leading icon are treated as part of the commentable passage.
- Existing exclusions stay unchanged: interactive controls (buttons, file-reference chips, form fields), images/media, code-block toolbars, etc. Selections containing genuinely non-commentable controls still do not offer Add comment.
- No regressions for plain assistant text, Code, Plain text, rendered Markdown, sidebar previews, or currently working selections.
