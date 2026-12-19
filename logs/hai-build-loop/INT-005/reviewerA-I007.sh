#!/bin/bash
set -euo pipefail
ROOT='/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments'
cd "$ROOT"
FIXTURE_DEPS='/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-003-rendered-sidebar-comments/logs/hai-build-loop/M1-r1/fixture-deps'
export PATH='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin':"$PATH"
export npm_config_offline=true npm_config_audit=false npm_config_fund=false
export CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
export INT005_CLIENT_SHA256="$(shasum -a 256 client.js | awk '{print $1}')"
echo "worktree HEAD: $(git rev-parse HEAD)"
echo "worktree branch: $(git branch --show-current)"
echo "worktree sealed client SHA-256: $INT005_CLIENT_SHA256"
git diff --exit-code HEAD -- logs/hai-build-loop/INT-003-prior-behavior.sh >/dev/null && echo 'I-007 script matches HEAD (unchanged)'
test "$(cd "$FIXTURE_DEPS" && find node_modules -type f | LC_ALL=C sort | xargs shasum -a 256 | shasum -a 256 | awk '{print $1}')" = "3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28"
echo 'fixture-deps tree digest verified: 3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28'
INT005_REPLAY="$(mktemp -d)"
cleanup() { status=$?; trap - EXIT; rm -rf -- "${INT005_REPLAY:?}"; echo "cleanup: removed $INT005_REPLAY (exit $status)"; exit "$status"; }
trap cleanup EXIT
git clone --no-hardlinks "$PWD" "$INT005_REPLAY/repo"
git -C "$INT005_REPLAY/repo" checkout -B hai/INT-003-rendered-sidebar-comments "$(git rev-parse HEAD)"
echo "clone HEAD: $(git -C "$INT005_REPLAY/repo" rev-parse HEAD)"
echo "clone branch: $(git -C "$INT005_REPLAY/repo" branch --show-current)"
cp client.js "$INT005_REPLAY/repo/client.js"
cp -cR node_modules "$INT005_REPLAY/repo/node_modules"
cp -cR .hai/node_modules "$INT005_REPLAY/repo/.hai/node_modules"
mkdir -p "$INT005_REPLAY/repo/logs/hai-build-loop/M1-r1/fixture-deps"
cp -cR "$FIXTURE_DEPS/node_modules" "$INT005_REPLAY/repo/logs/hai-build-loop/M1-r1/fixture-deps/node_modules"
test "$(cd "$INT005_REPLAY/repo/logs/hai-build-loop/M1-r1/fixture-deps" && find node_modules -type f | LC_ALL=C sort | xargs shasum -a 256 | shasum -a 256 | awk '{print $1}')" = "3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28"
echo "clone client SHA-256 before replay: $(shasum -a 256 "$INT005_REPLAY/repo/client.js" | awk '{print $1}')"
test "$(shasum -a 256 "$INT005_REPLAY/repo/client.js" | awk '{print $1}')" = "$INT005_CLIENT_SHA256"
( cd "$INT005_REPLAY/repo" && bash logs/hai-build-loop/INT-003-prior-behavior.sh )
echo "clone client SHA-256 after replay: $(shasum -a 256 "$INT005_REPLAY/repo/client.js" | awk '{print $1}')"
test "$(shasum -a 256 "$INT005_REPLAY/repo/client.js" | awk '{print $1}')" = "$INT005_CLIENT_SHA256"
test "$(shasum -a 256 client.js | awk '{print $1}')" = "$INT005_CLIENT_SHA256"
echo "I-007 replays and clone client hash verified"
