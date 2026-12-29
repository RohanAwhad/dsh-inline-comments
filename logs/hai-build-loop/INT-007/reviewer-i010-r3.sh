#!/usr/bin/env bash
set -euo pipefail
WORKTREE="/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-007-rendered-selection"
BASE=eb097dc95e569b7c1e062c511d6358cb03c0ac31
LOG="$WORKTREE/logs/hai-build-loop/INT-007/reviewer-i010-r3.log"
cd "$WORKTREE"
{
  echo "=== I-010 reviewer base-107 replay (round 3, round-4 spec) ==="
  date -u +%Y-%m-%dT%H:%M:%SZ
  echo "node=$(node --version)"
  echo "worktree=$WORKTREE"
  echo "base=$BASE"
  echo "head=$(git rev-parse HEAD)"
  echo "status_before=$(git status --porcelain=v1 | tr '\n' ';')"
  echo "spec_sha=$(sha256sum spec.md | awk '{print $1}')"
  echo "state_sha=$(sha256sum .hai/state.yaml | awk '{print $1}')"
  echo "selection_sha=$(sha256sum src/selection.ts | awk '{print $1}')"
  echo "client_sha=$(sha256sum client.js | awk '{print $1}')"
} | tee "$LOG"
INT007_REPLAY="$(mktemp -d)"
INT007_CLIENT_SHA256="$(sha256sum client.js | awk '{print $1}')"
cleanup() { status=$?; trap - EXIT; echo "cleanup_status=$status replay=$INT007_REPLAY" | tee -a "$LOG"; rm -rf -- "${INT007_REPLAY:?}"; echo "replay_removed=$([ ! -e "$INT007_REPLAY" ] && echo yes || echo no)" | tee -a "$LOG"; exit "$status"; }
trap cleanup EXIT
set -o pipefail
git clone --no-hardlinks "$WORKTREE" "$INT007_REPLAY/repo" 2>&1 | tee -a "$LOG"
git -C "$INT007_REPLAY/repo" checkout --detach "$(git -C "$WORKTREE" rev-parse HEAD)" 2>&1 | tee -a "$LOG"
( cd "$WORKTREE" && tar --exclude='./.git' --exclude='./node_modules' --exclude='./.hai/node_modules' -cf - . ) | ( cd "$INT007_REPLAY/repo" && tar -xf - )
cp src/selection.ts "$INT007_REPLAY/repo/src/selection.ts"
cp client.js "$INT007_REPLAY/repo/client.js"
git ls-tree -r --name-only "$BASE" test/ | while IFS= read -r f; do git -C "$INT007_REPLAY/repo" show "$BASE:$f" > "$INT007_REPLAY/repo/$f"; done
cp -a node_modules "$INT007_REPLAY/repo/node_modules"
cp -a .hai/node_modules "$INT007_REPLAY/repo/.hai/node_modules"
{
  echo "clone_selection_sha=$(sha256sum "$INT007_REPLAY/repo/src/selection.ts" | awk '{print $1}')"
  echo "clone_client_sha=$(sha256sum "$INT007_REPLAY/repo/client.js" | awk '{print $1}')"
  echo "sealed_client_sha=$INT007_CLIENT_SHA256"
  echo "test_files=$(cd "$INT007_REPLAY/repo" && git ls-tree -r --name-only "$BASE" test/ | tr '\n' ' ')"
  echo "test_file_count=$(cd "$INT007_REPLAY/repo" && git ls-tree -r --name-only "$BASE" test/ | wc -l)"
} | tee -a "$LOG"
test "$(sha256sum "$INT007_REPLAY/repo/src/selection.ts" | awk '{print $1}')" = "$(sha256sum src/selection.ts | awk '{print $1}')"
test "$(sha256sum "$INT007_REPLAY/repo/client.js" | awk '{print $1}')" = "$INT007_CLIENT_SHA256"
( cd "$INT007_REPLAY/repo" && node --test --test-reporter=tap test/*.test.ts ) 2>&1 | tee "$INT007_REPLAY/tap.log" | tee -a "$LOG"
awk '/^# (tests|pass|fail|cancelled|skipped|todo) [0-9]+$/ { seen[$2]++; stats[$2] = $3 } END { split("tests pass fail cancelled skipped todo", keys, " "); bad = 0; for (i in keys) if (seen[keys[i]] != 1) bad++; if (bad || stats["tests"] != 107 || stats["pass"] != 107 || stats["fail"] || stats["cancelled"] || stats["skipped"] || stats["todo"]) exit 1 }' "$INT007_REPLAY/tap.log"
{
  echo "replay_test_stats:"; grep -E '^# (tests|pass|fail|cancelled|skipped|todo) ' "$INT007_REPLAY/tap.log"
  echo "clone_client_after_sha=$(sha256sum "$INT007_REPLAY/repo/client.js" | awk '{print $1}')"
  echo "worktree_client_after_sha=$(sha256sum client.js | awk '{print $1}')"
  echo "worktree_status_after=$(git status --porcelain=v1 | tr '\n' ';')"
} | tee -a "$LOG"
test "$(sha256sum "$INT007_REPLAY/repo/client.js" | awk '{print $1}')" = "$INT007_CLIENT_SHA256"
