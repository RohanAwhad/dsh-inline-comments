#!/bin/bash
# Reviewer D I-007 runner: disposable local clone on the asserted branch, same sealed client.js.
set -euo pipefail
mode=${1:-run}
worktree=$(cd "$(dirname "$0")/../../.." && pwd -P)
export PATH='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin':"$PATH"
export npm_config_offline=true npm_config_audit=false npm_config_fund=false
export CHROME_BIN=${CHROME_BIN:-'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}
unset HAI_LEGACY_CLIENT DSH_PINNED
sealed=$(shasum -a 256 "$worktree/client.js" | awk '{print $1}')
head=$(git -C "$worktree" rev-parse HEAD)
tracked="$worktree/logs/hai-build-loop/INT-003-prior-behavior.sh"
tracked_sha=$(shasum -a 256 "$tracked" | awk '{print $1}')
fixture_src="$(dirname "$worktree")/INT-003-rendered-sidebar-comments/logs/hai-build-loop/M1-r1/fixture-deps"
sha_dir() { (cd "$1" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 shasum -a 256 | shasum -a 256 | awk '{print $1}'); }
echo "MODE=$mode"
echo "worktree=$worktree"
echo "head=$head"
echo "sealed_client_sha256=$sealed"
echo "tracked_script=$tracked"
echo "tracked_script_sha256=$tracked_sha"
echo "fixture_src=$fixture_src"
echo "fixture_src_tree_sha256=$(sha_dir "$fixture_src")"
raw=$(mktemp -d "$worktree/logs/hai-build-loop/INT-004/reviewerD-i007-clone.XXXXXX")
clone=$(cd "$raw" && pwd -P)
cleanup() {
  local status=$? target
  set +e
  target=$(cd "$clone" 2>/dev/null && pwd -P)
  if [[ -n "${target:-}" && "$target" == "$clone" && ${target%/*} == "$worktree/logs/hai-build-loop/INT-004" && ${target##*/} == reviewerD-i007-clone.* ]]; then
    rm -rf -- "${target:?}"
    echo "CLEANUP clone_removed=true path=$target exit=$status"
  else
    echo "CLEANUP clone_target_unverified path=${target:-<none>} exit=$status"
  fi
  exit "$status"
}
trap cleanup EXIT
echo "clone=$clone"
git clone --quiet "$worktree" "$clone"
git -C "$clone" checkout --quiet -B hai/INT-003-rendered-sidebar-comments "$head"
echo "clone_head=$(git -C "$clone" rev-parse HEAD)"
echo "clone_branch=$(git -C "$clone" branch --show-current)"
cp "$worktree/client.js" "$clone/client.js"
cp -cR "$worktree/node_modules" "$clone/node_modules"
cp -cR "$worktree/.hai/node_modules" "$clone/.hai/node_modules"
if [[ "$mode" == "fail-probe" ]]; then
  echo "STAGING skip_fixture_deps=true (intentional failure cleanup probe)"
else
  mkdir -p "$clone/logs/hai-build-loop/M1-r1"
  cp -cR "$fixture_src" "$clone/logs/hai-build-loop/M1-r1/fixture-deps"
  echo "fixture_clone_tree_sha256=$(sha_dir "$clone/logs/hai-build-loop/M1-r1/fixture-deps")"
fi
echo "clone_client_before=$(shasum -a 256 "$clone/client.js" | awk '{print $1}')"
echo "clone_script_before=$(shasum -a 256 "$clone/logs/hai-build-loop/INT-003-prior-behavior.sh" | awk '{print $1}')"
cd "$clone"
set +e
bash "$clone/logs/hai-build-loop/INT-003-prior-behavior.sh"
rc=$?
set -e
echo "tracked_script_exit=$rc"
echo "clone_client_after=$(shasum -a 256 "$clone/client.js" | awk '{print $1}')"
echo "clone_script_after=$(shasum -a 256 "$clone/logs/hai-build-loop/INT-003-prior-behavior.sh" | awk '{print $1}')"
echo "worktree_client_after=$(shasum -a 256 "$worktree/client.js" | awk '{print $1}')"
[[ "$(shasum -a 256 "$clone/client.js" | awk '{print $1}')" == "$sealed" ]] || { echo "ERROR clone client drift"; rc=1; }
[[ "$(shasum -a 256 "$clone/logs/hai-build-loop/INT-003-prior-behavior.sh" | awk '{print $1}')" == "$tracked_sha" ]] || { echo "ERROR clone script drift"; rc=1; }
[[ "$(shasum -a 256 "$worktree/client.js" | awk '{print $1}')" == "$sealed" ]] || { echo "ERROR worktree client drift"; rc=1; }
exit "$rc"
