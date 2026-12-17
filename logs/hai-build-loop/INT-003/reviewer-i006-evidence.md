# I-006 Reviewer B evidence — INT-003 M1 (PDF + converted Office sidebar comments)

Verdict basis: independent acceptance runner `logs/hai-build-loop/INT-003-rendered.test.mjs` passed all 8 cases on both renderer pins, 0 skips. The runner was reviewer-owned; no product/spec/README/devlog files changed.

## Environment and versions

- Worktree: `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-003-rendered-sidebar-comments`
- Branch: `hai/INT-003-rendered-sidebar-comments`
- HEAD: `44f598fe0790794d90498ee326a92fbf651ac913` (matches review input)
- Node: `v24.21.0`
- Chrome: `159.0.8154.60` (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`)
- Playwright: `1.62.1`
- React / ReactDOM (fixture-deps): `19.2.8` / `19.2.8`
- Browser context: `offline: true`, `serviceWorkers: 'block'`, viewport `1440x1200`, reserved origin `https://int003-preview.invalid`, non-fixture HTTP + WebSockets aborted.
- Build tool: worktree esbuild `0.25.12` (host bundle built from `logs/hai-build-loop/INT-002-M2-reviewer/browser-host.js` and React ReactDOM fixture-deps).
- Runner harness: each page loaded `/fixture-host.js` (bundle) and `/inline-comments.js` (worktree `client.js` bytes) via route; page served `fixture.mount({A:["Draft before. "],B:["B general feedback"]})`. Pinned body source injected with `pinnedBrowserSource(pin)` and mounted with `createPinnedPreviewBodies` using React/ReactDOM 19.2.8.

## Hashes

- `client.js` SHA-256: `21f546983744761c7500d030739135af221e14510ddfbf767b41f2808d0eab98` (runner asserts equals `INT003_CLIENT_SHA256`)
- `spec.md` SHA-256: `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061`
- `.hai/state.yaml` SHA-256: `a465925525e73c368a142e170c5b09bbf991cd4293b1787ec208b32f4c8dcaa2`
- `logs/hai-build-loop/INT-003-rendered.test.mjs` SHA-256: `36b7b4f2d549af6b8954ce94567d1edc99b2216d26894c73a52ef9efa8087e10`
- Pin source SHA-256 (runner verified internally):
  - rc2: pdf `ba16081d7a3d9bb41a0a10eb9b9789b9891c40738d7428a2e06ebfbac0eb542c`, documentpreview `d8d2b78c89febaef7f1188c7435d01e70693d73494b8f288f09c5c6dedbd7cc5`
  - rc5: pdf `4999b2541e43e0d71c6affd28bb60969f7a06dc2e45f78ed9d2010ae86f3ccec`, documentpreview `99f72f2b3f1155fa66d42ad0cd08c0439b0d92e98616af6c9bb1fa6451119035`
- Seal before: `logs/hai-build-loop/INT-003/reviewerB-seal-before.json` (tracked hashes compared to `review-input-M1.json`: **tracked drift: none**)
- Seal after: `logs/hai-build-loop/INT-003/reviewerB-seal-after.json` (tracked drift: **none**, untracked changes: **0**, head matches)

## Exact commands

Seal verification:

```
python3 logs/hai-build-loop/INT-003/seal.py > logs/hai-build-loop/INT-003/reviewerB-seal-before.json
# python one-liner compared tracked hashes to review-input-M1.json -> tracked drift: none
python3 logs/hai-build-loop/INT-003/seal.py > logs/hai-build-loop/INT-003/reviewerB-seal-after.json
# same tracked comparison after run -> tracked drift: none
```

Runner (same command shape as supplied; note: this POSIX shell did not export a bare `for INT003_RENDERER_PIN in ...` loop variable into Node, so the pin was passed as `INT003_RENDERER_PIN=$p` in the command environment):

```
export PATH='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin':"$PATH"
export CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
export npm_config_offline=true npm_config_audit=false npm_config_fund=false
unset HAI_LEGACY_CLIENT
export INT003_CLIENT_SHA256=21f546983744761c7500d030739135af221e14510ddfbf767b41f2808d0eab98
for p in rc2 rc5; do
  INT003_RENDERER_PIN=$p /usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))' \
    node --test --test-reporter=tap logs/hai-build-loop/INT-003-rendered.test.mjs \
    > logs/hai-build-loop/INT-003/reviewer-i006-$p.log 2>&1
done
```

Logs: `logs/hai-build-loop/INT-003/reviewer-i006-rc2.log`, `logs/hai-build-loop/INT-003/reviewer-i006-rc5.log`.

## Per-pin test totals

| Pin | Tests | Pass | Fail | Skipped | Pages | Exit |
|---|---:|---:|---:|---:|---:|---:|
| rc2 | 8 | 8 | 0 | 0 | 23 | 0 |
| rc5 | 8 | 8 | 0 | 0 | 23 | 0 |

## Per-case expected vs actual (identical outcomes both pins)

1. **PDF ready flow** — Expected: forward+reverse native drags add, editor quote exact, `Source: report.pdf`, save exactly one accepted chip, surrounding draft intact, sends 0, chip round-trip edits only note, codec clipboard/ref bytes stable. Actual: forward/reverse native `second phrase`, quote `second phrase`, source `Source: report.pdf`; saved writes `1`, accepted `true`, occurrences `1`, surrounding draft `true`, sends `0`; codec `clipboardText===ref` and `serialize` stable; edit writes `2`, `onlyNoteChanged: true`, targets `[1]`, occurrences `1`. PASS.
2. **Cross-page + sentinel** — Expected: one Add with quote exactly equal to native `Selection.toString()`, zero-char page-2 offset-0 endpoint no Add, marked-content still selectable, endOfContent move alone keeps pending selection, real geometry shift dismisses. Actual: cross-page native/quote `Page one alpha.\nPage two beta.` (Add 1); zero native `""`, Add 0; marked-content native/quote `second phrase`, source `Source: report.pdf`; sentinel before 1 → geometry shift after 0, geometryMoved `true`. PASS.
3. **Zoom** — Expected: Control+wheel and zoomIn button dismiss pending Add, stale click creates nothing, fresh drag exact quote. Actual: wheel zoom `0.9479→1.4141`, geometry rect `[973,63.59,455,303.33]→[855,63.59,678.77,452.51]`; button zoom `0.9479→1.0`, rect width stays 455 but x shifts `973→960`; both afterZoomAdds `0`, stale `{dialog:false,writes:0}`, fresh quote `second phrase`, source `Source: report.pdf`. PASS.
4. **Office converted PDF** — Expected: pending no Add; failure no Add + Retry; Retry re-invokes read and ready works; source original basename `report.docx`; unsafe leaf selection works with no Source. Actual: pending native `loading`, Add 0; failed native `x`, Add 0, Retry visible 1; read calls exactly `[A/docs/report.docx, A/docs/report.docx]`; ready native/quote `second phrase`, source `Source: report.docx`; unsafe leaf native/quote `second phrase`, source `null`, writes 0. PASS.
5. **Negatives** — Expected: no Add and zero writes for all. Actual: scan PDF native `""`; hidden text layer native `""`; alert+retained text native `second phrase` (no Add); mixed PDF+chrome native `\nreport.pdf\nChoose ` (no Add); nested imitation owner native `second phrase` (no Add); other pane native `Other pane selection.` (no Add); writes 0 for all. PASS.
6. **Ownership** — Expected: active dock works; visible float works; hidden dock refuses; URL or tab-id change invalidates pending Add. Actual: active native `second phrase`, pending 1 → URL mutation → 0; float native/quote `second phrase`, source `Source: report.pdf`; hidden native `second phrase` but Add 0, writes 0; tab-id change pending 1 → 0; writes 0. PASS.
7. **HTML isolation (not a skip)** — Expected: child selection exists, parent Selection empty, no Add, 0 writes for `sandbox=""` srcdoc and `sandbox="allow-scripts"` blob iframes. Actual: sandbox child `Covered`, parent `""`, Add 0, writes 0; blob child `Blob`, parent `""`, Add 0, writes 0. PASS.
8. **Preservation quick controls** — Expected: Code/Plain/Markdown sidebar previews still offer Add with path/filename source forms; plain assistant-row selection still offers Add. Actual: Code native/quote `one = 1;\nconst two`, source `Source: src/app.ts`; Plain native `Plain line one\nPlain line two`, quote `Plain line onePlain line two`, source `Source: docs/notes.txt`; Markdown native/quote `Markdown first paragraph.`, source `Source: guide.md`; assistant row native/quote `Finished assistant passage.`, source `null` (generic). PASS.

## Request / error audit (both pins)

Aggregate per pin (`I006_AUDIT` in both logs):

- Pages closed: **23**
- Requests: **69** total — exactly `/`, `/fixture-host.js`, `/inline-comments.js` per page; no other paths
- Unexpected requests: **0**
- Failed requests: **0**
- WebSockets: **0**
- Unallowed page errors: **0**
- Unallowed console warnings/errors: **0**
- Allowed console (expected): **1** — `Warning: Indexing all PDF objects` from the deliberately corrupt PDF used in the alert-with-retained-text negative
- Allowed page errors (expected Playwright sandbox automation artifact): **3** per pin in case 7 — `SecurityError: Failed to read the 'serviceWorker' property from 'Navigator': Service worker is disabled because the context is sandboxed and lacks the 'allow-same-origin' flag.` A plugin-free control page with the same sandboxed iframes reproduces the same 3 errors (probe log `logs/hai-build-loop/INT-003/reviewer-i006-probe-iframe.log`, loadonly control); no product script executes in those opaque-origin frames, and child selection/parent isolation assertions still hold.

## Harness notes / reproducibility

- `fixture.catalog` was populated at runtime after host mount with `byId.A/B` session data (`cwd: '/work'`) because the provided `browser-host.js` exposes `sessions.list.getSnapshot: () => host.catalog` but leaves `catalog` undefined; code/plain/markdown file-label resolution otherwise hits `cwdOfResourceSession` and throws `Cannot read properties of undefined (reading 'byId')`. No product or browser-host files were edited.
- Synthetic preservation previews used the DOM shapes the plugin queries: Code = `[data-code-preview]` + `[data-code-block-content]` + `[data-textpreview-page] [data-textpreview-line]` (marker `/code`); Plain = `[data-textpreview-plain]` + `[data-textpreview-page] [data-textpreview-line]` (marker `/text`); Markdown = `[data-document-markdown]` (marker `/markdown`). Selection spans real `[data-textpreview-line]` elements for Code/Plain.
- Observed source forms: Code/Plain `.dic-source` text is `Source: <workspace-relative path>` (e.g. `Source: src/app.ts`, `Source: docs/notes.txt`) and XML `<source file-kind="workspace-relative">`; no `:line` suffix is emitted by this client build even when selection spans multiple `[data-textpreview-line]` elements. Markdown XML source is `file-kind="filename"><filename>`. PDF/Office XML source is `file-kind="filename"><basename>`. Unsafe leaf (`docs/bad%2Fname.docx`) yields no `.dic-source` line.
- Visible float DOM used: panel lacks `data-sidebar-right-open`, float section has `data-dockkit-float="f" data-dockkit-content="preview"`, and a `[data-dockkit-float-title]` container wraps the `span[data-sidebar-right-tab][data-sidebar-right-occurrence]` label; this is the condition that makes the plugin resolve the floating tab.

## Cleanup

Runner `t.after` closes every page context (`I006_PAGE` per page); top-level `after` closes the browser, asserts `browser.isConnected() === false`, and logs `I006_CLEANUP {"browserClosed":true,"pagesClosed":23}` on both pins. No live GUI, Send, model, or converter was used. No product/spec/test/.hai/README/devlog files were modified; no commit or push was made. Seal after shows no tracked drift and 0 untracked changes.
