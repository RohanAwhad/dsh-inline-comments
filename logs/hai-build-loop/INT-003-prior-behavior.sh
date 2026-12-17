#!/bin/bash
# Replay the accepted INT-001 and INT-002 scenarios against one tested bundle.
set -euo pipefail
[[ $# -eq 0 && ${HAI_LEGACY_CLIENT+x} != x ]] || { echo 'Run without arguments or a legacy client override.' >&2; exit 1; }
root=$(cd -P -- "$(dirname -- "$0")/../.." && pwd -P)
[[ $(pwd -P) == "$root" && $(git rev-parse --show-toplevel) == "$root" ]]
[[ $(git branch --show-current) == hai/INT-003-rendered-sidebar-comments ]]
path_to_node='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin'
export PATH="$path_to_node:$PATH" NO_COLOR=1
export CHROME_BIN=${CHROME_BIN:-'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}
export DSH_PINNED=${DSH_PINNED:-"$HOME/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai"}
unset NODE_OPTIONS
[[ $(node --version) == v24.21.0 ]]
p=logs/hai-build-loop
prior="$root/$p/INT-003/prior-inputs"
(cd "$prior"; shasum -a 256 -c files.sha256)
[[ ! -L client.js && -f client.js ]]
sha=$(shasum -a 256 client.js | awk '{print $1}')
echo "Replay installed-artifact SHA-256: $sha"
umask 077
replay=$(mktemp -d "$root/$p/INT-003/replay.XXXXXX")
replay=$(realpath "${replay:?}")
cleanup() {
  local status=$? target
  target=$(realpath "${replay:?}")
  [[ "$target" == "$replay" && ${target%/*} == "$root/$p/INT-003" && ${target##*/} == replay.* && ! -e "$target/.git" ]]
  rm -rf -- "${target:?}"
  printf 'Removed verified run-owned replay directory (%s exit: %s).\n' "${target##*/}" "$status"
}
trap cleanup EXIT

# Preserve the reviewed tests and their assertions. Only the pinned bundle digest,
# wrapper working directory and locally supplied licensed CSS are remapped.
git archive 51c4a84545f38abc6ae93d4e622ce584dbe05f1c \
  "$p/INT-002-M1-codec.test.mjs" "$p/INT-002-M2-sidebar.test.mjs" \
  "$p/INT-002-M2-reviewer" "$p/INT-002-pinned-fixture" | tar -x -C "$replay"
cp client.js "$replay/client.js"
cp -cR node_modules "$replay/node_modules"
mkdir "$replay/.hai"
cp -cR .hai/node_modules "$replay/.hai/node_modules"
for name in M1-r1 M1-r2 M2-r1 M2-r2 M1-codec.test.mjs M2-sidebar.test.mjs headless.mjs INT-002-prior-behavior.sh; do
  cp -cR "$prior/$name" "$replay/$p/$name"
done
mkdir "$replay/$p/M1-r1/fixture-deps"
cp -cR "$p/M1-r1/fixture-deps/node_modules" "$replay/$p/M1-r1/fixture-deps/node_modules"
cmp "$replay/client.js" client.js
git show 5347c1f:logs/hai-build-loop/M2-r1/17-peer-frame.css > "$replay/$p/INT-002-M2-reviewer/17-peer-frame.css"
node --input-type=module - "$replay" "$sha" <<'NODE'
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [replay,sha]=process.argv.slice(2);
for (const [file,from,to] of [
  ['INT-002-M2-reviewer/fixture.mjs','2a1152b22f2eb35ce7dfafac03056bc7e9dcce5697e12053ea5a30507c8ce7aa',sha],
  ['INT-002-prior-behavior.sh','/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-002-sidebar-comment-locations',replay],
]) {
  const path=join(replay,'logs/hai-build-loop',file), original=readFileSync(path,'utf8');
  assert.equal(original.split(from).length,2,file);
  writeFileSync(path,original.replace(from,()=>to));
}
NODE
cd "$replay"
profile='(version 1)(allow default)(deny network-outbound (remote ip))'
run_count() {
  local n=$1; shift
  /usr/bin/sandbox-exec -p "$profile" node --test --test-reporter=tap "$@" | awk -v n="$n" '
    { print }
    /^# (tests|pass|fail|cancelled|skipped|todo) [0-9]+$/ { seen[$2]++; stats[$2]=$3 }
    END {
      split("tests pass fail cancelled skipped todo", keys, " "); bad=0
      for (i in keys) if (seen[keys[i]] != 1) bad++
      if (bad || stats["tests"] != n || stats["pass"] != n || stats["fail"] || stats["cancelled"] || stats["skipped"] || stats["todo"]) exit 1
    }'
}
echo 'Replay I-003: unchanged registered codec tests (4 expected)'
run_count 4 "$p/INT-002-M1-codec.test.mjs"
echo 'Replay I-004: unchanged current sidebar scenarios (7 expected)'
run_count 7 "$p/INT-002-M2-sidebar.test.mjs"
echo 'Replay I-005: all four prior behavioral suites (5/4/18/6 expected)'
bash "$p/INT-002-prior-behavior.sh"
cmp client.js "$root/client.js"
echo "I-007 complete; all prior suites ran on SHA-256 $sha."
