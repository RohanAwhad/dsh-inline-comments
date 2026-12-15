#!/bin/bash
# Run from the verified INT-001 worktree. Keep previously run logs append-proof.
set -eu -o pipefail
W=/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-001-sidebar-comments
[ "$(pwd -P)" = "$W" ]
export PATH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin:$PATH"
[ "$(node -v)" = 'v24.21.0' ]
P=logs/hai-build-loop; E="$P/M2-r2"
export CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
export npm_config_cache="$W/$P/toolchain/INT001-offline-preflight/npm-cache" npm_config_offline=true npm_config_update_notifier=false npm_config_logs_max=0 npm_config_logs_dir="$W/$E/npm-logs"
export NO_COLOR=1
profile='(version 1)(allow default)(deny network-outbound (remote ip))'
run() {
  local name="$1" rc; shift; local file="$E/$name.log"
  [ ! -e "$file" ] || { echo "refuse to overwrite $file" >&2; exit 1; }
  printf '$ ' > "$file"; printf '%q ' "$@" >> "$file"; printf '\n' >> "$file"
  if /usr/bin/sandbox-exec -p "$profile" "$@" >> "$file" 2>&1; then rc=0; else rc=$?; fi
  printf 'exit=%s\n' "$rc" >> "$file"; printf '%s exit=%s\n' "$name" "$rc"; return "$rc"
}
preload="./$P/headless.mjs"
case "$1" in
components)
  [ "$(realpath node_modules)" = "$W/node_modules" ]; [ -d "$npm_config_cache/_cacache" ]
  run 01-state npm --prefix .hai run validate-state -- state.yaml
  run 02-ci npm ci --offline --ignore-scripts --legacy-peer-deps --no-audit --no-fund
  run 03-check-build /bin/bash -ec 'npm run check && npm run build && shasum -a 256 client.js package-lock.json && npm ls --depth=0 --omit=peer'
  run 04-T001 node --import "$preload" --test test/comments.test.ts test/format.test.ts
  run 05-T002 node --import "$preload" --test test/draft.test.ts test/bundle.test.ts
  run 06-T003 node --import "$preload" --test test/selection.test.ts
  run 07-T004 /bin/bash -ec 'npm run check && npm run build && NODE_OPTIONS="--import=file://$PWD/logs/hai-build-loop/headless.mjs" npm test && shasum -a 256 client.js'
  ;;
integration)
  run 08-I001 node --import "$preload" --test "$P/M1-codec.test.mjs"
  run 09-native node --import "$preload" --test "$P/M1-r2/native-edit.test.mjs"
  run 10-I002 node --import "$preload" --test "$P/M2-sidebar.test.mjs"
  ;;
extra) run "${2:-11-repair}" node --import "$preload" --test "$E/repair-controls.test.mjs" ;;
esac
