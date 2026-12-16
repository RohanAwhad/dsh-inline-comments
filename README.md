# Inline comment panel — PR evidence

This branch stores review artifacts, not a plugin release. All browser images and the video use synthetic text. No live DSH session, draft, model request, or user attachment was used.

- Base client: `572123e85edab98eeb5a72a39431ac6ed40fb646` (`main` at verification).
- Head client: `8f5f35ae1557d74fffd1a5dceb4751c2a138e3cb` (`fix/remove-duplicate-comment-panel`).
- `plugin-tests.output`: exact combined output of `npm run check && npm run build && npm test` on Node 24.21.0. All 46 plugin tests passed, and the rebuilt bundle matched the committed bytes.
- `dashboard-unit.output`: exact output of the dashboard type check and all 27 Vitest tests, using standard Node on macOS.
- `dashboard-browser.output`: exact output of all four dashboard browser tests using installed Chrome. These specs use the four-intent dataset in `.hai/example-state.yaml`, so this dataset was copied to `state.yaml` in a disposable copy of `.hai`. The included config only selects Chrome; the original test cases and project state were not changed.

## Browser evidence

`before.png` and `after.png` show the same mixed draft on base and head. `edit.png` is the smoke's `editor.png`: the existing chip editor opened by clicking the sidebar chip. `saved.png` shows the edited draft. `walkthrough.mp4` is the Playwright recording of both revisions and the edit, encoded as H.264 (1080×720, 8.04 seconds).

## Reproduce

From a full clone of the product repository with Chrome, Node, and `uv` installed:

```sh
export SMOKE_REPO="$(git rev-parse --show-toplevel)"
git fetch origin main fix/remove-duplicate-comment-panel pr-evidence/inline-comments-8f5f35a
work=$(mktemp -d)
for source in play.py browser-smoke.cjs; do
  git show "origin/pr-evidence/inline-comments-8f5f35a:$source" > "$work/$source"
done
(
  cd "$work"
  npm install --no-save esbuild@0.25.12 playwright@1.62.1 react@19.2.8 react-dom@19.2.8
  npx playwright install ffmpeg
  uv run python play.py > play.py.output 2>&1
)
```

The test reads both committed browser bundles and the historical session fixture directly from Git. The host chip rendering and editor facade are synthetic; the dock, editor, edit targeting, and draft updates run the actual plugin. The browser test serves assets in memory: no local server or live session is required.
