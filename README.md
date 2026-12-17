# DSH Inline Comments

Quote a passage from an assistant response or the right-hand document preview, add a comment, and send it with your normal message. A standalone DSH Web UI plugin; no core patches and no runtime npm dependencies.

## Usage

1. Highlight text in a completed assistant response, or select a passage in a right-sidebar **Markdown, code, plain-text, PDF, or converted Office** preview. PDF and Office pages must have selectable text. Choose **Add comment** near the highlight.
2. Write a comment, then choose **Add comment**. `Ctrl/Cmd + Enter` also saves; `Escape` cancels.
3. Repeat for other passages. Each saved comment appears as a chip in the message box.
4. Click a chip to edit its comment. To remove it, place the cursor just after the chip and press **Backspace** (⌫ on Mac), or just before it and press **Delete** (forward delete). You can type general feedback alongside the chips.
5. Press the normal **Send** button, or use the normal composer submission shortcut. Comments and general text are delivered as **one user message**. Comments can also be sent without general text.

Only the highlighted text is quoted; gutter numbers and toolbar labels are not part of the quote. The editor and sent message show a separate **Source** line for identifiable files. Code and plain text show a workspace-relative path when known (otherwise the filename), with source lines when reliable. Rendered Markdown, PDF, and converted Office show only the original filename. A comment keeps the source it had when you opened the editor, even if you switch or close the preview.

A visible floating document also works when the right sidebar is collapsed. Image-only scans, worksheet cell ranges, Files rows, tab titles, terminals, and Browser pages are not comment sources. Rendered HTML is [tracked separately in #6](https://github.com/RohanAwhad/dsh-inline-comments/issues/6): DSH does not expose a supported selection capability for its isolated HTML previews. HTML source in Code or Plain text still works.

Selecting a passage does not change the draft. Saving adds a chip to the foreground conversation; it never starts a model request or annotates the file. The existing composer still owns attachments, queuing/steering, optimistic submission, and failure recovery.

## Install

Targets **DSH 0.2.0-rc.2**, Web UI. The exact peer requirement intentionally prevents silently loading version-specific input contracts on untested releases.

```sh
git clone https://github.com/RohanAwhad/dsh-inline-comments.git
```

Ask your DSH agent to install the cloned directory using its Plugin Manager:

```json
{
  "action": "install_bundle",
  "target": "/absolute/path/to/dsh-inline-comments",
  "enabled": true
}
```

The built browser artifact is committed, so installation does not require a build or install scripts. Refresh the existing DSH page if necessary. The bundle affects sessions in the installed profile and survives restart.

## Drafts and privacy

- Saved comments use DSH's existing per-session draft persistence; they are not a separate conversation or a server-side notes database.
- Each chip contains the quote, comment and draft session. Assistant quotes also retain the message and sequence; sidebar quotes store a safe source label when identifiable, never an absolute path. Older sidebar chips and unknown files keep generic sidebar attribution. The one-line persistence envelope expands into readable quoted feedback on Send.
- After a refresh, persisted comments are restored as chips. Native revision checks and exact-envelope validation prevent recovery from overwriting newer edits.
- On a session view's unmount or plugin disable, this plugin's editable chips are demoted to their readable text representation; other reference chips are left alone.
- Selecting text and drafting comments make no external service calls. DSH may persist drafts through its normal Host connection.
- Quotes contain the selected **rendered text**, not the original Markdown source. Completed and interrupted assistant responses are supported; user messages, tool cards, and active streaming responses are excluded.
- The comment editor is a temporary draft until saved. Cancel or changing sessions closes that editor. Saved comments remain in the native draft.

## Development

Node **24.21+** is used for the TypeScript-stripping test runner. No dependency install scripts are needed:

```sh
npm ci --ignore-scripts --legacy-peer-deps
npm --prefix .hai ci --ignore-scripts  # existing Playwright test tooling
npm run check
npm run build
npm test
```

The selection tests run in an isolated, offline browser without starting DSH. Use an installed Playwright Chromium or Google Chrome, or set `CHROME_BIN` to another Chromium executable. The DSH peer comes from the host runtime; `--legacy-peer-deps` avoids installing a second Harness checkout.

The build emits the classic Client module format expected by DSH. Only `react` is external, supplied by the page's module loader; no Harness Client package is imported at runtime. Styles use DSH theme tokens; labels use its locale service.

- [Selection ownership and quote resolution](src/selection.ts), [popup and slot registration](src/client.tsx)
- [Native draft integration](src/draft.ts)
- [Comment codec and coordinate mapping](src/comments.ts)
- [Selection tests](test/selection.test.ts), [codec tests](test/comments.test.ts), [draft tests](test/draft.test.ts), [bundle tests](test/bundle.test.ts)
- [Implementation history](devlogs.md)

After editing, rebuild the browser artifact, reload the linked plugin through DSH's plugin reload tool, and refresh the existing GUI. A separate Vite server does not update an already running DSH Web UI.

## Verification

- The automated suite covers preview eligibility, partial quotes and session ownership as well as both wire formats, native atomic spans, targeted edits, stale recovery refusal, safe demotion and bundle cleanup.
- Earlier assistant-comment checks in the real DSH GUI covered selection/add/edit/remove, general textbox preservation, repeated refresh recovery, empty-save refusal, Escape cancellation and narrow popup bounds.
- The original assistant-comment release also verified native Send with and without general text. Offline preview tests do not send messages.
- Light/dark styling checked with native theme controls; original theme restored. No captured console errors during final acceptance.

See the [development log](devlogs.md) for compatibility details and verification scope.
