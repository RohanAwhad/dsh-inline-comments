#!/bin/bash
set -euo pipefail
ROOT='/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments'
cd "$ROOT"
FIXTURE_DEPS='/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-003-rendered-sidebar-comments/logs/hai-build-loop/M1-r1/fixture-deps'
export PATH='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin':"$PATH"
export npm_config_offline=true npm_config_audit=false npm_config_fund=false
export CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
unset HAI_LEGACY_CLIENT || true
echo "worktree HEAD: $(git rev-parse HEAD)"
echo "worktree branch: $(git branch --show-current)"
echo "worktree sealed client SHA-256: $(shasum -a 256 client.js | awk '{print $1}')"
INT005_CLIENT_SHA256="$(shasum -a 256 client.js | awk '{print $1}')"
test "$INT005_CLIENT_SHA256" = "53b3684bc2094dce80d1161f6e58706f41805d0b3c6a11da3d65b0132aeb6d9f"
git diff --exit-code HEAD -- logs/hai-build-loop/INT-003-prior-behavior.sh >/dev/null
echo "tracked replay script unchanged vs HEAD: $(shasum -a 256 logs/hai-build-loop/INT-003-prior-behavior.sh | awk '{print $1}')"
test "$(shasum -a 256 logs/hai-build-loop/INT-003-prior-behavior.sh | awk '{print $1}')" = "f54e9386e40b6a5e86f88091c3587132b3094aae8a8a5d692c2709d5ff47b008"
test -d "$FIXTURE_DEPS/node_modules/react-dom"
FD_DIGEST="$(cd "$FIXTURE_DEPS" && find node_modules -type f | LC_ALL=C sort | xargs shasum -a 256 | shasum -a 256 | awk '{print $1}')"
test "$FD_DIGEST" = "3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28"
echo "fixture-deps tree digest verified: $FD_DIGEST"
REPLAY="$(mktemp -d)"
cleanup() {
  status=$?
  trap - EXIT
  tmp_root="${TMPDIR:-/tmp}"; tmp_root="${tmp_root%/}"
  case "${REPLAY:-}" in
    "$tmp_root"/tmp.*|/tmp/tmp.*)
      if [ -d "$REPLAY" ]; then
        rm -rf -- "${REPLAY:?}"
        echo "cleanup: removed $REPLAY (exit $status)"
      fi
      ;;
    *)
      echo "cleanup: refusing unexpected path ${REPLAY:-<unset>}" >&2
      [ "$status" -eq 0 ] && status=1
      ;;
  esac
  exit "$status"
}
trap cleanup EXIT
git clone --no-hardlinks "$PWD" "$REPLAY/repo"
git -C "$REPLAY/repo" checkout -B hai/INT-003-rendered-sidebar-comments "$(git rev-parse HEAD)"
echo "clone HEAD: $(git -C "$REPLAY/repo" rev-parse HEAD)"
echo "clone branch: $(git -C "$REPLAY/repo" branch --show-current)"
cp client.js "$REPLAY/repo/client.js"
cp -cR node_modules "$REPLAY/repo/node_modules"
cp -cR .hai/node_modules "$REPLAY/repo/.hai/node_modules"
mkdir -p "$REPLAY/repo/logs/hai-build-loop/M1-r1/fixture-deps"
cp -cR "$FIXTURE_DEPS/node_modules" "$REPLAY/repo/logs/hai-build-loop/M1-r1/fixture-deps/node_modules"
echo "clone fixture-deps digest: $(cd "$REPLAY/repo/logs/hai-build-loop/M1-r1/fixture-deps" && find node_modules -type f | LC_ALL=C sort | xargs shasum -a 256 | shasum -a 256 | awk '{print $1}')"
test "$(shasum -a 256 "$REPLAY/repo/client.js" | awk '{print $1}')" = "$INT005_CLIENT_SHA256"
echo "clone client SHA-256 before replay: $(shasum -a 256 "$REPLAY/repo/client.js" | awk '{print $1}')"
( cd "$REPLAY/repo" && bash logs/hai-build-loop/INT-003-prior-behavior.sh )
echo "clone client SHA-256 after replay: $(shasum -a 256 "$REPLAY/repo/client.js" | awk '{print $1}')"
test "$(shasum -a 256 "$REPLAY/repo/client.js" | awk '{print $1}')" = "$INT005_CLIENT_SHA256"
test "$(shasum -a 256 client.js | awk '{print $1}')" = "$INT005_CLIENT_SHA256"
echo "I-007 replays and clone client hash verified"
echo "REPLAY_PATH=$REPLAY"
