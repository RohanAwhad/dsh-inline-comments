# DSH Inline Comments

Select passages in assistant responses, add comments, and send them together with your normal message. A standalone DSH Web UI plugin; no core patches and no runtime npm dependencies.

## Usage

1. Select text in a completed assistant response. **Add comment** appears above the selection.
2. Write a comment, then choose **Add comment**. `Ctrl/Cmd + Enter` also saves; `Escape` cancels.
3. Repeat for other passages. Draft quote/comment pairs appear above the composer, with compact reference chips inside it.
4. Edit or remove individual comments from the draft list. The normal textbox stays available for general feedback.
5. Press the normal **Send** button, or use the normal composer submission shortcut. Comments and general text are delivered as **one user message**. Comments can also be sent without general text.

Saving a comment never starts a model request. The existing composer still owns attachments, queuing/steering, optimistic submission, and failure recovery.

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
- Each chip contains its complete selected quote, comment, and source message/session coordinates. Nothing depends on an in-memory annotation lookup table. Its compact persistence envelope uses one physical line; sending expands it into readable quoted feedback.
- After a refresh, persisted comments are restored as chips. Native revision checks and exact-envelope validation prevent recovery from overwriting newer edits.
- On a session view's unmount or plugin disable, this plugin's editable chips are demoted to their readable text representation; other reference chips are left alone.
- Selecting text and drafting comments make no external service calls. DSH may persist drafts through its normal Host connection.
- Quotes contain the selected **rendered text**, not the original Markdown source. Completed and interrupted assistant responses are supported; user messages, tool cards, and active streaming responses are excluded.
- The comment editor is a temporary draft until saved. Cancel or changing sessions closes that editor. Saved comments remain in the native draft.

## Development

Node **24.21+** is used for the TypeScript-stripping test runner. No dependency install scripts are needed:

```sh
npm ci --ignore-scripts --legacy-peer-deps
npm run check
npm run build
npm test
```

The peer is supplied by the installed DSH runtime; `--legacy-peer-deps` avoids installing another Harness checkout into the development directory.

The build emits the classic Client module format expected by DSH. Only `react` is external, supplied by the page's module loader; no Harness Client package is imported at runtime. Styles use DSH theme tokens; labels use its locale service.

- [Selection UI and slot registration](src/client.tsx)
- [Native draft integration](src/draft.ts)
- [Comment codec and coordinate mapping](src/comments.ts)
- [Tests](test/comments.test.ts), [draft tests](test/draft.test.ts), [bundle tests](test/bundle.test.ts)
- [Implementation history](devlogs.md)

After editing, rebuild the browser artifact, reload the linked plugin through DSH's plugin reload tool, and refresh the existing GUI. A separate Vite server does not update an already running DSH Web UI.

## Verification

- **22 tests** cover serialization, fractional interrupted-response coordinates, native atomic spans, exact-target edits, stale recovery refusal, duplicate chip ambiguity, safe demotion, and bundle cleanup.
- Real DSH GUI: selection/add/edit/remove, multiple unsent drafts, general textbox preservation, repeated refresh recovery, empty-save refusal, Escape cancellation, and narrow popup bounds.
- Real native Send: two comments plus general text became one user message, followed by `COMBINED_OK`; comment-only sending also verified.
- Light/dark styling checked with native theme controls; original theme restored. No captured console errors during final acceptance.

See the [development log](devlogs.md) for compatibility details and verification scope.
