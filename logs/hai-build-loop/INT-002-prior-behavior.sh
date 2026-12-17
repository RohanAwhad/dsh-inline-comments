#!/bin/bash
# I-005, for the independent final reviewer after the final build.
set -euo pipefail
fail() { printf '%s\n' "$*" >&2; exit 1; }
[[ ${HAI_LEGACY_CLIENT+x} != x ]] || fail 'I-005 refuses HAI_LEGACY_CLIENT (even an empty value).'
[[ $# -eq 0 ]] || fail 'I-005 takes no arguments.'
W='/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-002-sidebar-comment-locations'
[[ "$PWD" == "$W" && "$(pwd -P)" == "$W" ]] || fail "Run from the exact worktree cwd: $W"
P=logs/hai-build-loop
node='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin/node'
chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
profile='(version 1)(allow default)(deny network-outbound (remote ip))'
[[ -x "$node" && -x "$chrome" && -x /usr/bin/sandbox-exec ]] || fail 'Missing pinned Node, Chrome or offline sandbox.'
[[ $(/usr/bin/env -i PATH=/usr/bin:/bin "$node" --version) == v24.21.0 ]] || fail 'I-005 requires Node v24.21.0.'
for dep in node_modules/esbuild node_modules/typescript .hai/node_modules/playwright "$P/M1-r1/fixture-deps/node_modules"; do
  [[ -d "$dep" && $(cd -P -- "$dep" && pwd -P) == "$W/$dep" ]] || fail "Expected a worktree-local dependency: $dep"
done
[[ -f client.js && ! -L client.js ]] || fail 'Missing regular worktree client.js.'
bundle_hash() { local line; line=$(/usr/bin/shasum -a 256 client.js) || return; printf '%s\n' "${line%% *}"; }
bundle=$(bundle_hash)
[[ "$bundle" != ffaa55070cba4b88d4f622979673abbae874d536dc8e45adf6db50582978930e ]] || fail 'client.js is still the pre-INT-002 baseline. Build before I-005.'
printf 'I-005 cwd=%s\nclient.js sha256=%s\n' "$W" "$bundle"
run() {
  local runner="$1" tests="$2" browsers="$3"
  local cmd=(/usr/bin/env -i PATH=/usr/bin:/bin NO_COLOR=1 CHROME_BIN="$chrome" /usr/bin/sandbox-exec -p "$profile"
    "$node" --import "./$P/headless.mjs" --test --test-reporter=tap "$P/$runner")
  local rc
  printf '$ '; printf '%q ' "${cmd[@]}"; printf '\n'
  "${cmd[@]}" 2>&1 | /usr/bin/awk -v n="$tests" -v b="$browsers" -v hash="$bundle" '
    { print }
    /^# (tests|pass|fail|cancelled|skipped|todo) [0-9]+$/ { seen[$2]++; stats[$2] = $3 }
    /^# Chromium launch verified via CDP: --headless/ { launches++ }
    /^# environment / { loads++; if ($0 !~ ("\"(clientSha256|sha256)\":\"" hash "\"")) bad++ }
    /^# cleanup / { cleaned++; if ($0 !~ /"alive":false/ || $0 !~ /"(temporaryProfileExists|profileExists)":false/) bad++ }
    END {
      split("tests pass fail cancelled skipped todo", keys, " ")
      for (i in keys) if (seen[keys[i]] != 1) bad++
      if (bad || stats["tests"] != n || stats["pass"] != n || stats["fail"] || stats["cancelled"] || stats["skipped"] || stats["todo"] || launches != b || loads != b || cleaned != b) {
        printf "I-005 expected %d/%d, zero fail/cancelled/skipped/todo, %d matching headless load/cleanup receipts; observed tests=%s pass=%s fail=%s cancelled=%s skipped=%s todo=%s headless=%d loads=%d cleanup=%d receipt/summary errors=%d\n", n,n,b,stats["tests"],stats["pass"],stats["fail"],stats["cancelled"],stats["skipped"],stats["todo"],launches,loads,cleaned,bad > "/dev/stderr"
        exit 1
      }
    }'
  rc=("${PIPESTATUS[@]}")
  printf 'I-005 %s: node_exit=%s audit_exit=%s\n' "$runner" "${rc[0]}" "${rc[1]}"
  [[ ${rc[0]} == 0 && ${rc[1]} == 0 ]]
}
failed=0
run M1-codec.test.mjs 5 1 || failed=1
run M1-r2/native-edit.test.mjs 4 2 || failed=1
run M2-sidebar.test.mjs 18 2 || failed=1
run M2-r2/repair-controls.test.mjs 6 2 || failed=1
[[ $(bundle_hash) == "$bundle" ]] || fail 'client.js changed during I-005.'
exit "$failed"
