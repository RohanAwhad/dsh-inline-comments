# INT-002 draft PR evidence

Before is `96840c48286e5d409566380fc868d246d4e26d52`; after is `1c1e2cc0376d38207299fd3d0f7201ce0c4d8126`. The browser used both exact client bundles, with pinned DSH 0.2.0-rc.2 renderers and synthetic drafts in an isolated, offline fixture. No active DSH window or profile was used. No actual Send or model call was made.

- [Before code](before-code.png) / [after code](after-code.png): identical selected quote, with and without the new source line.
- [Plain text](after-plain-text.png), [rendered Markdown](after-markdown.png), and [reopened draft](after-reopen.png).
- [Walkthrough](walkthrough.mp4): headed Playwright recording of the actual Add, save, reopen on a different preview, and Markdown selection. H.264, 1440×960, 9.4 seconds.
- Exact transcripts: [full suite](unit-tests.output), [targeted suites](targeted-tests.output), [codec](codec-tests.output), [current browser cases](sidebar-tests.output), [prior behavioral replay](historical-tests.output), and [visual smoke](play.py.output). The rebuilt client byte-matched the pushed bundle.

## Reproduce the visual smoke

Start in the retained `INT-002-sidebar-comment-locations` worktree with its matching offline dependencies and pinned host assets. Put [play.py](play.py) and [browser-smoke.mjs](browser-smoke.mjs) together in a separate temporary visual directory. Set the source and create a disposable tested archive:

```sh
export PR_REPO="$(git rev-parse --show-toplevel)"
export PR_TEST_ROOT="$(mktemp -d /tmp/int002-reviewed-head.XXXXXX)"
git archive 1c1e2cc0376d38207299fd3d0f7201ce0c4d8126 | tar -x -C "$PR_TEST_ROOT"
cmp "$PR_REPO/package-lock.json" "$PR_TEST_ROOT/package-lock.json"
cmp "$PR_REPO/.hai/package-lock.json" "$PR_TEST_ROOT/.hai/package-lock.json"
cp -R "$PR_REPO/node_modules" "$PR_TEST_ROOT/node_modules"
cp -R "$PR_REPO/.hai/node_modules" "$PR_TEST_ROOT/.hai/node_modules"
fixture=logs/hai-build-loop/INT-002-M2-reviewer
git show 5347c1f:logs/hai-build-loop/M2-r1/17-peer-frame.css > "$PR_TEST_ROOT/$fixture/17-peer-frame.css"
mkdir -p "$PR_TEST_ROOT/logs/hai-build-loop/M1-r1/fixture-deps"
cp -R "$PR_REPO/logs/hai-build-loop/M1-r1/fixture-deps/node_modules" "$PR_TEST_ROOT/logs/hai-build-loop/M1-r1/fixture-deps/node_modules"
```

From the temporary visual directory, run:

```sh
UV_OFFLINE=1 uv run python play.py > play.py.output 2>&1
```

The launcher uses the application-bundled Node 24.21.0 by default (`PR_NODE` can point to that version elsewhere) and the fixture uses installed Chrome (`CHROME_BIN` can override it). Set `DSH_PINNED` if the pinned 0.2.0-rc.2 assets are installed at a different path. The test checks the compared Git bundles and only creates sibling fixture modules in the disposable archive. It blocks outbound IP and intercepts fixture assets in memory.
