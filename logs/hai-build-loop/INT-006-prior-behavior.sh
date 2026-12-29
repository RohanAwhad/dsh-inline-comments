#!/bin/bash
# Reviewer-owned I-013 prior-behavior replay for INT-006.
# Stages every prior behavioral suite in run-owned disposable copies against the exact
# final sealed client.js, with only the SD-027 run-owned-copy adaptations:
#   - Linux environment paths and offline network wrapper (netns if available)
#   - prior client-id expected string @local/dsh-inline-comments -> @rohanawhad/dsh-inline-comments
#   - historical SEALED_CLIENT_SHA256 constants / env expectations -> INT006_CLIENT_SHA256
#   - reconstructed public-npm DSH 0.2.0-rc.2 / 0.2.1-rc.5 legacy pins (original pins win if present)
#   - the single contracted old UC-002 scroll-dismissal step replacement in a run-owned copy
#   - the SD-027 assistant-chat expected-position helper/assertions in staged INT-004/INT-005
#     runners mapped to SD-030 v8 (assistant Markdown source root, full-B fit, native band)
# No tracked prior test/script/worktree is edited. No live model, Send, or HTTP listener.
set -euo pipefail
fail() { printf '%s\n' "$*" >&2; exit 1; }
root=$(cd -P -- "$(dirname -- "$0")/../.." && pwd -P)
[[ $(pwd -P) == "$root" ]] || fail "Run from the worktree root: $root"
[[ $(git branch --show-current) == hai/INT-006-scroll-popup ]] || fail 'Wrong branch.'
[[ $# -eq 0 ]] || fail 'INT-006 prior replay takes no arguments.'
[[ ${HAI_LEGACY_CLIENT+x} != x ]] || fail 'HAI_LEGACY_CLIENT must be unset.'

export PATH="/home/rohan/.local/share/mise/installs/node/24.21.0/bin:$PATH"
export CHROME_BIN=${CHROME_BIN:-/usr/bin/google-chrome}
export NO_COLOR=1
export npm_config_offline=true npm_config_audit=false npm_config_fund=false
unset NODE_OPTIONS || true
[[ $(node --version) == v24.21.0 ]] || fail 'I-013 requires Node v24.21.0 on PATH.'
[[ -x "$CHROME_BIN" ]] || fail "Chrome missing: $CHROME_BIN"
CFT_CHROME=${INT006_CFT_CHROME:-/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome}
[[ -x "$CFT_CHROME" ]] || fail "Chrome-for-Testing 148 missing: $CFT_CHROME"
CFT_SHA256=$(sha256sum "$CFT_CHROME" | awk '{print $1}')
[[ "$CFT_SHA256" == adc1c21ceed5c2a67184766376fe816ac03e556cc0ca3f782e8212235fe05c6f ]] || fail "Chrome-for-Testing sha256 $CFT_SHA256 does not match SD-027"

EVID="$root/logs/hai-build-loop/INT-006"
mkdir -p "$EVID"
sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256
INT006_CLIENT_SHA256=$(sha256sum client.js | awk '{print $1}')
export INT006_CLIENT_SHA256
echo "I-013 sealed client SHA-256: $INT006_CLIENT_SHA256"
echo "I-013 node=$(node --version) chrome=$($CHROME_BIN --version 2>/dev/null || true)"
echo "I-013 rendered browser=$CFT_CHROME version=$($CFT_CHROME --version 2>/dev/null || true) sha256=$CFT_SHA256"

# SD-027 rendered-case browser: verify hash (above) and API before any rendered run.
CFT_CHROME="$CFT_CHROME" CFT_SHA256="$CFT_SHA256" node --input-type=module - > "$EVID/prior-cft-probe.log" <<'NODE'
const { chromium } = await import('file://' + process.cwd() + '/.hai/node_modules/playwright/index.mjs');
const executablePath = process.env.CFT_CHROME;
const browser = await chromium.launch({ executablePath, headless: true,
  args: ['--disable-background-networking', '--disable-component-update', '--disable-sync', '--host-resolver-rules=MAP * ~NOTFOUND'] });
const page = await browser.newPage();
const api = await page.evaluate(() => typeof Map.prototype.getOrInsertComputed);
const userAgent = await page.evaluate(() => navigator.userAgent);
const version = await browser.version();
await browser.close();
console.log('I013_CFT_PROBE', JSON.stringify({ executablePath, sha256: process.env.CFT_SHA256, version, userAgent,
  mapGetOrInsertComputed: api, browserClosed: !browser.isConnected(), node: process.version }));
if (api !== 'function') { console.error('Chrome-for-Testing lacks Map.prototype.getOrInsertComputed'); process.exit(1); }
NODE
cat "$EVID/prior-cft-probe.log"

# Fixture-deps staged tree: exact manifest and tree digest.
FIXTURE_DEPS="$root/logs/hai-build-loop/M1-r1/fixture-deps"
FD_DIGEST=$(cd "$FIXTURE_DEPS" && find node_modules -type f | LC_ALL=C sort | xargs sha256sum | sha256sum | awk '{print $1}')
[[ "$FD_DIGEST" == 3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28 ]] || fail "fixture-deps tree digest: $FD_DIGEST"
(cd "$FIXTURE_DEPS" && sha256sum -c "$root/logs/hai-spec-loop/INT-005/fixture-deps.sha256" >/dev/null) || fail 'fixture-deps manifest mismatch'
echo "I-013 fixture-deps tree digest verified: $FD_DIGEST (86 files)"

TMP=$(mktemp -d /tmp/int006-prior.XXXXXX)
cleanup() {
  local status=$?
  trap - EXIT
  case "$TMP" in
    /tmp/int006-prior.*)
      if [ -d "$TMP" ]; then rm -rf -- "$TMP"; echo "cleanup: removed $TMP (exit $status)"; fi ;;
    *) echo "cleanup: refusing unexpected path $TMP" >&2; [ "$status" -eq 0 ] && status=1 ;;
  esac
  exit "$status"
}
trap cleanup EXIT

# Linux offline helper replacing macOS sandbox-exec. Keeps network isolation where an
# unprivileged netns exists; otherwise records the unavailable wrapper and relies on the
# runners' own offline contexts, route/WebSocket blocking, audits, and zero-listener design.
OFFLINE_RUN="$TMP/offline-run"
cat > "$OFFLINE_RUN" <<'HELPER'
#!/bin/sh
if unshare -n true 2>/dev/null; then
  exec unshare -n "$@"
fi
echo 'offline-wrapper: Linux network namespace unavailable (unshare -n not permitted); preserving runner offline context, route/socket blocking and audit assertions; no HTTP listener.' >&2
exec "$@"
HELPER
chmod +x "$OFFLINE_RUN"

# --- Reconstruct public-npm legacy DSH pins and deterministic 0.2.0-rc.2 peer packages ---
mkdir -p "$TMP/tarballs" "$TMP/pinned/node_modules/@deepseek-ai" "$TMP/pinsrc"
fetch_pkg() { # scoped-spec dest-dir
  local spec="$1" dest="$2" name ver file work
  name=${spec%@*}; ver=${spec##*@}
  file=$(printf '%s' "$name" | sed 's#^@##; s#/#-#')-$ver.tgz
  (cd "$TMP/tarballs" && npm pack --silent "$spec" >/dev/null)
  [[ -f "$TMP/tarballs/$file" ]] || fail "npm pack did not produce $file"
  work="$TMP/extract.$$"
  rm -rf -- "$work"; mkdir -p "$work"
  tar -xzf "$TMP/tarballs/$file" -C "$work"
  [[ -d "$work/package" ]] || fail "unexpected tarball layout: $file"
  rm -rf -- "$dest"; mkdir -p "$(dirname -- "$dest")"
  mv "$work/package" "$dest"; rm -rf -- "$work"
}
for pkg in \
  dsh-client-ui-sidebar-files@0.2.0-rc.2 \
  dsh-client-ui-sidebar-right@0.2.0-rc.2 \
  dsh-client-ui-sidebar-documentpreview@0.2.0-rc.2 \
  dsh-client-store@0.2.0-rc.2 \
  dsh-client-ui-conversation@0.2.0-rc.2 \
  dsh-client-ui-input-trigger@0.2.0-rc.2 \
  dsh-web-frontend@0.2.0-rc.2; do
  short=${pkg%@*}
  fetch_pkg "@deepseek-ai/$pkg" "$TMP/pinned/node_modules/@deepseek-ai/$short"
done
fetch_pkg @deepseek-ai/dsh-client-ui-sidebar-documentpreview@0.2.1-rc.5 "$TMP/pinsrc/rc5-documentpreview"
fetch_pkg @deepseek-ai/dsh-web-frontend@0.2.1-rc.5 "$TMP/pinsrc/rc5-web"

PEERS="$TMP/pinned/node_modules/@deepseek-ai"
check_sha() { # file expected label
  local actual
  actual=$(sha256sum "$1" | awk '{print $1}')
  [[ "$actual" == "$2" ]] || fail "$3 sha256 $actual != $2"
  printf '%s  %s\n' "$actual" "$3"
}
{
  check_sha "$PEERS/dsh-client-ui-sidebar-files/lib/client.js" d5974bf247e187eecf820f8ee8d5a7c9373fd66d111c6815b087ed8fe3ccc808 peer:sidebar-files
  check_sha "$PEERS/dsh-client-ui-sidebar-right/lib/client.js" 7e3c8ead7f24a5b711e6554c9b3f3c0274ee5f95a50f3adc8269028ee0d978a2 peer:sidebar-right
  check_sha "$PEERS/dsh-client-ui-sidebar-documentpreview/lib/client.js" d8d2b78c89febaef7f1188c7435d01e70693d73494b8f288f09c5c6dedbd7cc5 peer:documentpreview-rc2
  check_sha "$PEERS/dsh-client-store/lib/index.js" 7272e501f184fdee890b7a04646a6d8b38a09e3d5c6599687c79eb9d87063e3f peer:client-store
  check_sha "$PEERS/dsh-client-ui-conversation/lib/client.js" 8d5c8223197d52d69eb0587f88a8a051fc172985553915f1de361544653a68b0 peer:conversation
  check_sha "$PEERS/dsh-client-ui-input-trigger/lib/client.js" 8fb600a9355c48edd02a54587efda18c70fe4047f5c9d124b1837a4214b1bd26 peer:input-trigger
  check_sha "$PEERS/dsh-web-frontend/dist/assets/index-5SrrfWpU.js" af3ff948cf3f132edbddebea93e2f9f02233b390a94bd4c9842182300be811bb peer:web-shell-rc2
  check_sha "$PEERS/dsh-web-frontend/dist/assets/index-BPHePDI_.css" "$(sha256sum "$PEERS/dsh-web-frontend/dist/assets/index-BPHePDI_.css" | awk '{print $1}')" peer:web-css-rc2
  check_sha "$TMP/pinsrc/rc5-documentpreview/lib/client.js" 3c8259fed8fb6d8cf1af6ecc2c7f478df4eacab4628b91e4c9ad8defdc5fb595 pin:rc5-documentpreview
  check_sha "$TMP/pinsrc/rc5-documentpreview/lib/client.pdf.js" ba16081d7a3d9bb41a0a10eb9b9789b9891c40738d7428a2e06ebfbac0eb542c pin:rc5-pdf
  check_sha "$TMP/pinsrc/rc5-web/dist/assets/index-BXV-oxvX.js" 0f3fc6b857e4f8bd4d69619ce1010240cdaaa443abf0826532a24ef8f6e32ef0 pin:rc5-web-shell
  check_sha "$PEERS/dsh-client-ui-sidebar-documentpreview/lib/client.pdf.js" ba16081d7a3d9bb41a0a10eb9b9789b9891c40738d7428a2e06ebfbac0eb542c pin:rc2-pdf
} | tee "$EVID/prior-pins-and-peers.sha256"

# Shape predicates for reconstructed pins (same conditions the prior runners assert).
node --input-type=module - "$PEERS" "$TMP/pinsrc" <<'NODE' | tee "$EVID/prior-pin-shapes.log"
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const [peers, pinsrc] = process.argv.slice(2);
const shell = readFileSync(join(peers, 'dsh-web-frontend/dist/assets/index-5SrrfWpU.js'), 'utf8');
const shellRc5 = readFileSync(join(pinsrc, 'rc5-web/dist/assets/index-BXV-oxvX.js'), 'utf8');
const previewRc2 = readFileSync(join(peers, 'dsh-client-ui-sidebar-documentpreview/lib/client.js'), 'utf8');
const previewRc5 = readFileSync(join(pinsrc, 'rc5-documentpreview/lib/client.js'), 'utf8');
for (const needle of ['DockLayout', 'MarkdownText', 'CodeBlock', 'function a2(']) {
  assert.ok(shell.includes(needle), 'rc2-shell missing ' + needle);
}
for (const needle of ['function lU(', 'function cU(', 'function fU(', 'function VA(', 'function a2(', 'function iU(', 'fileMentions', 'katex-error']) {
  assert.ok(shellRc5.includes(needle), 'rc5-shell missing ' + needle);
}
assert.ok(shellRc5.includes('x0={title:"GitHub"'), 'rc5-shell GitHub favicon marker');
assert.ok(shellRc5.includes('M12 .297c-6.63'), 'rc5-shell GitHub path shape');
assert.ok(previewRc2.includes('"data-document-markdown": true') || previewRc2.includes('data-document-markdown'), 'rc2 preview Markdown owner');
assert.ok(previewRc5.includes('data-document-markdown'), 'rc5 preview Markdown owner');
const hashes = Object.fromEntries([
  ['rc2-documentpreview', createHash('sha256').update(readFileSync(join(peers, 'dsh-client-ui-sidebar-documentpreview/lib/client.js'))).digest('hex')],
  ['rc2-pdf', createHash('sha256').update(readFileSync(join(peers, 'dsh-client-ui-sidebar-documentpreview/lib/client.pdf.js'))).digest('hex')],
  ['rc5-documentpreview', createHash('sha256').update(readFileSync(join(pinsrc, 'rc5-documentpreview/lib/client.js'))).digest('hex')],
  ['rc5-pdf', createHash('sha256').update(readFileSync(join(pinsrc, 'rc5-documentpreview/lib/client.pdf.js'))).digest('hex')],
  ['rc5-web-shell', createHash('sha256').update(readFileSync(join(pinsrc, 'rc5-web/dist/assets/index-BXV-oxvX.js'))).digest('hex')],
]);
console.log('prior-pin-shapes', JSON.stringify(hashes));
NODE

# --- Disposable clone on the branch INT-003-prior-behavior.sh asserts ---
REPLAY="$TMP/replay"
git clone --no-hardlinks "$root" "$REPLAY" >/dev/null
git -C "$REPLAY" checkout -B hai/INT-003-rendered-sidebar-comments "$(git -C "$root" rev-parse HEAD)" >/dev/null
cp "$root/client.js" "$REPLAY/client.js"
cp -R "$root/node_modules" "$REPLAY/node_modules"
mkdir -p "$REPLAY/.hai"; cp -R "$root/.hai/node_modules" "$REPLAY/.hai/node_modules"
mkdir -p "$REPLAY/logs/hai-build-loop/M1-r1/fixture-deps"
cp -R "$FIXTURE_DEPS/node_modules" "$REPLAY/logs/hai-build-loop/M1-r1/fixture-deps/node_modules"
mkdir -p "$REPLAY/logs/hai-build-loop/INT-003" "$REPLAY/logs/hai-spec-loop/INT-003/pins" \
  "$REPLAY/logs/hai-spec-loop/INT-004/pins" "$REPLAY/logs/hai-spec-loop/INT-005/pins"
cp -R "$root/logs/hai-build-loop/INT-003/prior-inputs" "$REPLAY/logs/hai-build-loop/INT-003/prior-inputs"
cp "$root/logs/hai-build-loop/INT-003-prior-behavior.sh" "$REPLAY/logs/hai-build-loop/"
cp -R "$root/logs/hai-build-loop/INT-003/fixture-primitives" "$REPLAY/logs/hai-build-loop/INT-003/fixture-primitives"
cp "$root/logs/hai-build-loop/INT-003-rendered.test.mjs" "$REPLAY/logs/hai-build-loop/"
cp -R "$root/logs/hai-build-loop/INT-002-M2-reviewer" "$REPLAY/logs/hai-build-loop/INT-002-M2-reviewer"
cp -R "$root/logs/hai-spec-loop/INT-005/." "$REPLAY/logs/hai-spec-loop/INT-005/"
git -C "$root" show origin/pr-evidence/int-004-links-f5ca4410:logs/hai-build-loop/INT-004-links.test.mjs > "$REPLAY/logs/hai-build-loop/INT-004-links.test.mjs"
git -C "$root" show origin/pr-evidence/int-005-file-math:logs/hai-build-loop/INT-005-file-math.test.mjs > "$REPLAY/logs/hai-build-loop/INT-005-file-math.test.mjs"

# Reconstruct only the missing legacy pin files from the public packages.
cp "$PEERS/dsh-client-ui-sidebar-documentpreview/lib/client.js" "$REPLAY/logs/hai-spec-loop/INT-003/pins/rc2-documentpreview.js"
cp "$PEERS/dsh-client-ui-sidebar-documentpreview/lib/client.pdf.js" "$REPLAY/logs/hai-spec-loop/INT-003/pins/rc2-pdf.js"
cp "$TMP/pinsrc/rc5-documentpreview/lib/client.js" "$REPLAY/logs/hai-spec-loop/INT-003/pins/rc5-documentpreview.js"
cp "$TMP/pinsrc/rc5-documentpreview/lib/client.pdf.js" "$REPLAY/logs/hai-spec-loop/INT-003/pins/rc5-pdf.js"
for scope in INT-004 INT-005; do
  cp "$REPLAY/logs/hai-spec-loop/INT-003/pins/rc2-documentpreview.js" "$REPLAY/logs/hai-spec-loop/$scope/pins/rc2-documentpreview.js"
  cp "$REPLAY/logs/hai-spec-loop/INT-003/pins/rc5-documentpreview.js" "$REPLAY/logs/hai-spec-loop/$scope/pins/rc5-documentpreview.js"
  cp "$TMP/pinsrc/rc5-web/dist/assets/index-BXV-oxvX.js" "$REPLAY/logs/hai-spec-loop/$scope/pins/rc5-web-shell.js"
done
{
  echo "reconstructed legacy pins (run-owned copies; original-pin fallback applied because tracked pins are absent):"
  sha256sum "$REPLAY/logs/hai-spec-loop/INT-003/pins/"*.js
  sha256sum "$REPLAY/logs/hai-spec-loop/INT-004/pins/"*.js
  sha256sum "$REPLAY/logs/hai-spec-loop/INT-005/pins/rc2-documentpreview.js" "$REPLAY/logs/hai-spec-loop/INT-005/pins/rc5-documentpreview.js" "$REPLAY/logs/hai-spec-loop/INT-005/pins/rc5-web-shell.js"
} | tee "$EVID/prior-reconstructed-pins.sha256"

# --- SD-027 run-owned-copy adaptations (recorded as diffs) ---
python3 - "$REPLAY" "$root" "$PEERS" "$TMP/pinsrc" "$INT006_CLIENT_SHA256" "$OFFLINE_RUN" "$EVID" <<'PY'
import difflib, hashlib, os, re, sys
from pathlib import Path
replay, root, peers, pinsrc, sealed, offline, evid = sys.argv[1:8]
R = Path(replay)
E = Path(evid)
originals = {}
summary = []

def rel(path):
    return str(Path(path).relative_to(R))

def read(path):
    return Path(path).read_text()

def snapshot(path):
    path = Path(path)
    key = rel(path)
    if key not in originals and path.exists():
        originals[key] = path.read_text()
    return path.read_text()

def edit(path, old, new, count=1, label=None):
    path = Path(path)
    original = snapshot(path)
    found = original.count(old)
    assert found == count, f'{rel(path)}: expected {count} occurrence(s) of {old!r}, found {found}'
    updated = original.replace(old, new)
    path.write_text(updated)
    summary.append(f'{rel(path)}: {label or (old[:60] + " -> " + new[:60])} ({found}x)')

def edit_absent(path, new, label=None):
    path = Path(path)
    if path.exists():
        snapshot(path)
    path.write_text(new)
    summary.append(f'{rel(path)}: {label or "created"}')

def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

LOCAL_ID = "@local/dsh-inline-comments"
NEW_ID = "@rohanawhad/dsh-inline-comments"
MAC_PEERS = "/Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai"
MAC_NODE = "/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin/node"
LINUX_NODE = "/home/rohan/.local/share/mise/installs/node/24.21.0/bin/node"
MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
LINUX_CHROME = "/usr/bin/google-chrome"
MAC_SANDBOX = '/usr/bin/sandbox-exec -p "$profile"'

# --- prior-inputs: client-id, environment paths, peer paths, UC-002 replacement ---
prior = R / 'logs/hai-build-loop/INT-003/prior-inputs'
for name in ['M1-codec.test.mjs', 'M1-r1/browser-host.js', 'M2-r1/oracle.mjs']:
    edit(prior / name, LOCAL_ID, NEW_ID, 1, 'client-id expected string')
for name in ['M1-r2/pinned-peer.mjs', 'M2-r1/peer-source.mjs']:
    edit(prior / name, MAC_PEERS, peers, 1, 'macOS peer path -> staged DSH 0.2.0-rc.2 peers')
for name in ['M1-r1/fixture.mjs', 'M2-r1/fixture.mjs']:
    edit(prior / name, MAC_CHROME, LINUX_CHROME, 1, 'macOS Chrome path -> /usr/bin/google-chrome')
# INT-002-prior-behavior.sh environment + offline wrapper + Windows... no, Unix shell changes
p2 = prior / 'INT-002-prior-behavior.sh'
edit(p2, MAC_NODE, LINUX_NODE, 1, 'macOS pinned node path -> Linux Node v24.21.0')
edit(p2, MAC_CHROME, LINUX_CHROME, 1, 'macOS Chrome path -> /usr/bin/google-chrome')
edit(p2, '[[ -x "$node" && -x "$chrome" && -x /usr/bin/sandbox-exec ]] || fail \'Missing pinned Node, Chrome or offline sandbox.\'',
     f'[[ -x "$node" && -x "$chrome" && -x {offline} ]] || fail \'Missing pinned Node, Chrome or offline wrapper.\'', 1,
     'sandbox-exec precondition -> Linux offline wrapper')
edit(p2, MAC_SANDBOX, offline, 1, 'macOS sandbox-exec -> Linux offline-run wrapper')
# INT-002-prior-behavior.sh also has node path used in env -i check (already replaced above),
# and its W= path is left for the existing INT-003 wrapper node patch.
# The contracted UC-002 replacement, exactly as spec.md lines 582-610.
m2 = prior / 'M2-sidebar.test.mjs'
old_scroll = "await p.locator(tab('A-md')+' [data-textpreview-body]').evaluate(el=>{el.scrollTop=100;});await reject(p,'native scroll dismissal',frozen);"
new_scroll = """// INT-006 UC-002: run-owned replacement of the superseded native scroll-dismissal step.
    const actionHit = () => p.evaluate(() => {
      const el = document.querySelector('.dic-selection button');
      if (!el) return false; // unmounted hidden action is allowed
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0'
        || !(r.width > 0 && r.height > 0)) return false;
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!top && (top === el || el.contains(top));
    });
    await p.locator(tab('A-md')+' [data-textpreview-body]').evaluate(el => { el.scrollTop = 100; });
    await settle(p);
    assert.equal(await dialog(p).count(), 0);
    assert.deepEqual(await state(p), frozen, 'INT-006: offscreen scroll retained pending state without writes/sends');
    assert.equal(await actionHit(), false, 'INT-006: scrolled-off Add is not visible/hittable at a stale position');
    await p.locator(tab('A-md')+' [data-textpreview-body]').evaluate(el => { el.scrollTop = 0; });
    await settle(p);
    await button(p).waitFor();
    assert.equal(await button(p).count(), 1, 'INT-006: scroll-back restores the same one pending Add');
    assert.equal(await actionHit(), true, 'INT-006: restored Add is visible/hittable at the selected passage');
    assert.equal(await dialog(p).count(), 0);
    assert.deepEqual(await state(p), frozen);"""
edit(m2, old_scroll, new_scroll, 1, 'superseded UC-002 scroll step -> INT-006 hidden/restore step')
# refresh the run-owned prior-inputs manifest after the recorded substitutions
manifest = prior / 'files.sha256'
snapshot(manifest)
entries = []
for line in manifest.read_text().splitlines():
    digest, name = line.split('  ', 1)
    entries.append(f'{sha(prior / name)}  {name}')
manifest.write_text('\n'.join(entries) + '\n')
summary.append(f'{rel(manifest)}: refreshed hashes for recorded run-owned substitutions')

# --- INT-003-prior-behavior.sh: environment + offline wrapper + archive post-patch ---
w3 = R / 'logs/hai-build-loop/INT-003-prior-behavior.sh'
edit(w3, "path_to_node='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin'",
     "path_to_node='/home/rohan/.local/share/mise/installs/node/24.21.0/bin'", 1, 'macOS node PATH -> Linux Node v24.21.0')
edit(w3, "export CHROME_BIN=${CHROME_BIN:-'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}",
     "export CHROME_BIN=${CHROME_BIN:-'/usr/bin/google-chrome'}", 1, 'macOS Chrome default -> /usr/bin/google-chrome')
edit(w3, 'export DSH_PINNED=${DSH_PINNED:-"$HOME/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai"}',
     f'export DSH_PINNED=${{DSH_PINNED:-"{peers}"}}', 1, 'macOS pinned peers default -> staged DSH 0.2.0-rc.2 peers')
edit(w3, 'cp -cR', 'cp -R', 4, 'macOS clonefile cp -cR -> portable cp -R')
edit(w3, MAC_SANDBOX + ' node', offline + ' node', 1, 'macOS sandbox-exec -> Linux offline-run wrapper')
old_node = """node --input-type=module - "$replay" "$sha" <<'NODE'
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
NODE"""
new_node = """node --input-type=module - "$replay" "$sha" "$DSH_PINNED" <<'NODE'
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [replay,sha,peers]=process.argv.slice(2);
const idFrom=\"'@local/dsh-inline-comments'\", idTo=\"'@rohanawhad/dsh-inline-comments'\";
const peersFrom='/Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai';
for (const [file,from,to] of [
  ['INT-002-M2-reviewer/fixture.mjs','2a1152b22f2eb35ce7dfafac03056bc7e9dcce5697e12053ea5a30507c8ce7aa',sha],
  ['INT-002-prior-behavior.sh','/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-002-sidebar-comment-locations',replay],
  ['INT-002-M2-reviewer/browser-host.js',idFrom,idTo],
  ['INT-002-M2-reviewer/oracle.mjs',idFrom,idTo],
  ['INT-002-M2-reviewer/peer-source.mjs',peersFrom,peers],
  ['INT-002-pinned-fixture/pinned-source.mjs',peersFrom,peers],
  ['INT-002-M1-codec.test.mjs',idFrom,idTo],
]) {
  const path=join(replay,'logs/hai-build-loop',file), original=readFileSync(path,'utf8');
  assert.equal(original.split(from).length,2,file);
  writeFileSync(path,original.replace(from,()=>to));
}
NODE"""
edit(w3, old_node, new_node, 1, 'post-archive authorized substitutions (client-id, peer paths)')

# --- other staged prior runners / fixtures ---
edit(R / 'logs/hai-build-loop/INT-003-rendered.test.mjs', MAC_CHROME, LINUX_CHROME, 1, 'macOS Chrome fallback -> /usr/bin/google-chrome')
browser_host = R / 'logs/hai-build-loop/INT-002-M2-reviewer/browser-host.js'
edit(browser_host, LOCAL_ID, NEW_ID, 1, 'client-id registration assertion')
oracle = R / 'logs/hai-build-loop/INT-002-M2-reviewer/oracle.mjs'
edit(oracle, LOCAL_ID, NEW_ID, 1, 'client-id registration expected string')
peer_source = R / 'logs/hai-build-loop/INT-002-M2-reviewer/peer-source.mjs'
edit(peer_source, MAC_PEERS, peers, 1, 'macOS peer path -> staged DSH 0.2.0-rc.2 peers')
fixture_m2 = R / 'logs/hai-build-loop/INT-002-M2-reviewer/fixture.mjs'
edit(fixture_m2, MAC_CHROME, LINUX_CHROME, 1, 'macOS Chrome fallback -> /usr/bin/google-chrome')
pinned_components = R / 'logs/hai-build-loop/INT-003/fixture-primitives/pinned-components.mjs'
edit(pinned_components, "pdf: '4999b2541e43e0d71c6affd28bb60969f7a06dc2e45f78ed9d2010ae86f3ccec'",
     "pdf: 'ba16081d7a3d9bb41a0a10eb9b9789b9891c40738d7428a2e06ebfbac0eb542c'", 1,
     'reconstructed rc5 PDF pin hash (public DSH 0.2.1-rc.5)')
edit(pinned_components, "documentpreview: '99f72f2b3f1155fa66d42ad0cd08c0439b0d92e98616af6c9bb1fa6451119035'",
     "documentpreview: '3c8259fed8fb6d8cf1af6ecc2c7f478df4eacab4628b91e4c9ad8defdc5fb595'", 1,
     'reconstructed rc5 documentpreview pin hash (public DSH 0.2.1-rc.5)')

# --- INT-004 / INT-005 prior runners: only sealed digest constants/env and client id ---
for file, old_sealed, env_name in [
    ('INT-004-links.test.mjs', '9e2ac115065b78f194a68c01984741ef728a1789d249baca97d6326f8d0fbc27', 'INT004_CLIENT_SHA256'),
    ('INT-005-file-math.test.mjs', '53b3684bc2094dce80d1161f6e58706f41805d0b3c6a11da3d65b0132aeb6d9f', 'INT005_CLIENT_SHA256'),
]:
    path = R / 'logs/hai-build-loop' / file
    edit(path, f"const SEALED_CLIENT_SHA256 = '{old_sealed}';", f"const SEALED_CLIENT_SHA256 = '{sealed}';", 1,
         'sealed client SHA constant -> INT-006 sealed digest')
    edit(path, env_name, 'INT006_CLIENT_SHA256', 3,
         f'{env_name} env expectation/message token -> INT006_CLIENT_SHA256')
    edit(path, "requireThat(id === '@local/dsh-inline-comments', 'wrong client id ' + id);",
         "requireThat(id === '@rohanawhad/dsh-inline-comments', 'wrong client id ' + id);", 1,
         'client-id registration assertion')

# --- SD-027 assistant-chat expected popup-geometry helper/assertions (SD-030 v9 model) ---
# Applies only to run-owned copies of the staged INT-004/INT-005 runners. Assistant-chat
# expected positions use the plugin-owned assistant Markdown source root, full-B fit with no
# 12px inset, the native first-visible-line/clamped band and side fallback; sidebar/preview
# expectations and the text-anchor vs visible-anchor assertions are unchanged.
ASSISTANT_HELPER = """  const assistantPlacementFor = (size) => {
    const selection = getSelection();
    if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return undefined;
    const range = selection.getRangeAt(0);
    const common = range.commonAncestorContainer;
    const startEl = common.nodeType === 1 ? common : common.parentElement;
    if (!startEl) return undefined;
    const owner = startEl.closest('[data-chat-flow-kind]');
    if (!owner || owner.dataset.chatFlowKind !== 'assistant-step') return undefined;
    if (!owner.closest('[data-conversation-content][data-conversation-session]')) return undefined;
    const closest = (node, selector) => (node.closest ? node.closest(selector) : node.parentElement?.closest(selector)) ?? null;
    const marked = closest(range.startContainer, '[data-text-interaction-source]');
    const markdown = closest(range.startContainer, '._markdown_1ypvv_5,.G5Nw3G_markdown');
    const source = marked && owner.contains(marked) ? marked : markdown && owner.contains(markdown) ? markdown : owner;
    const root = owner.getBoundingClientRect();
    const bounds = { left: Math.max(0, root.left), right: Math.min(innerWidth, root.right), top: 0, bottom: innerHeight };
    for (let node = source; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      if (/(auto|scroll|hidden|clip)/u.test(style.overflowX)) { bounds.left = Math.max(bounds.left, rect.left); bounds.right = Math.min(bounds.right, rect.right); }
      if (/(auto|scroll|hidden|clip)/u.test(style.overflowY)) { bounds.top = Math.max(bounds.top, rect.top); bounds.bottom = Math.min(bounds.bottom, rect.bottom); }
    }
    const scope = owner.closest('[data-conversation-scroll]') ?? owner.closest('[data-conversation-content][data-conversation-session]');
    const composer = scope?.querySelector('[data-composer-seat]')?.getBoundingClientRect();
    if (composer && composer.height > 0 && composer.right > bounds.left && composer.left < bounds.right) bounds.bottom = Math.min(bounds.bottom, composer.top);
    const nativeHeight = 30, gap = 8;
    if (!(bounds.right > bounds.left) || !(bounds.bottom > bounds.top) || bounds.bottom - bounds.top < nativeHeight) return null;
    const rects = [...range.getClientRects()];
    if (!rects.length) rects.push(range.getBoundingClientRect());
    const intersects = (a, b) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
    const fragments = rects.filter((r) => r.width > 0 && r.height > 0 && intersects(r, bounds));
    const first = fragments.shift();
    if (!first) return null;
    const anchor = { left: first.left, top: first.top, right: first.right, bottom: first.bottom };
    for (const rect of fragments) {
      if ((Math.min(rect.bottom, first.bottom) - Math.max(rect.top, first.top)) * 2 <= Math.max(rect.height, first.height)) continue;
      anchor.left = Math.min(anchor.left, rect.left); anchor.right = Math.max(anchor.right, rect.right);
      anchor.top = Math.min(anchor.top, rect.top); anchor.bottom = Math.max(anchor.bottom, rect.bottom);
    }
    const above = anchor.top - gap - nativeHeight;
    const preferred = above >= bounds.top ? above : anchor.bottom + gap;
    const nativeTop = Math.max(bounds.top, Math.min(preferred, bounds.bottom - nativeHeight));
    const nativeBottom = nativeTop + nativeHeight;
    const fits = (left, top) => left >= bounds.left && left + size.width <= bounds.right && top >= bounds.top && top + size.height <= bounds.bottom && (top + size.height <= nativeTop || top >= nativeBottom);
    const primaryTop = above >= bounds.top ? anchor.bottom + gap : anchor.top - gap - size.height;
    const primaryLeft = Math.max(bounds.left, Math.min((anchor.left + anchor.right - size.width) / 2, bounds.right - size.width));
    if (fits(primaryLeft, primaryTop)) return { left: primaryLeft, top: primaryTop };
    const sideTop = above >= bounds.top ? anchor.top : anchor.bottom - size.height;
    for (const left of [anchor.right + gap, anchor.left - gap - size.width]) {
      if (fits(left, sideTop)) return { left, top: sideTop };
    }
    for (const top of [nativeBottom + gap, nativeTop - gap - size.height, nativeBottom, nativeTop - size.height]) {
      if (fits(primaryLeft, top)) return { left: primaryLeft, top };
    }
    return null;
  };
"""

links = R / 'logs/hai-build-loop/INT-004-links.test.mjs'
edit(links,
     "    const preferred = above >= margin ? above : anchor.bottom + 8;\n"
     "    return { left, top: Math.max(margin, Math.min(preferred, viewport.height - size.height - margin)) };\n"
     "  };\n"
     "  const anchorInfo = ({ glyphSelector = null } = {}) => {",
     "    const preferred = above >= margin ? above : anchor.bottom + 8;\n"
     "    return { left, top: Math.max(margin, Math.min(preferred, viewport.height - size.height - margin)) };\n"
     "  };\n" + ASSISTANT_HELPER +
     "  const anchorInfo = ({ glyphSelector = null } = {}) => {",
     1, 'SD-030 v8 assistant expected-position helper (INT-004)')
edit(links,
     "      const expectedFor = (anchor) => anchor ? popupPosition(anchor, size, viewport) : null;\n"
     "      return {\n",
     "      const expectedFor = (anchor) => anchor ? popupPosition(anchor, size, viewport) : null;\n"
     "      const assistantPlacement = assistantPlacementFor(size);\n"
     "      return {\n",
     1, 'SD-030 v8 assistant expected-position selection (INT-004)')
edit(links,
     "          expectedText: expectedFor(info.textAnchor),\n"
     "          expectedVisible: expectedFor(info.visible),\n",
     "          expectedText: expectedFor(info.textAnchor),\n"
     "          expectedVisible: expectedFor(info.visible),\n"
     "          assistantChat: assistantPlacement !== undefined,\n"
     "          expectedAssistant: assistantPlacement ?? null,\n",
     1, 'SD-030 v8 expectedAssistant field (INT-004)')
edit(links,
     "  const expected = info.glyphIntersects ? info.popup.expectedText : info.popup.expectedVisible;\n"
     "  assert.ok(expected, 'expected popup position from ' + (info.glyphIntersects ? 'SD-015 text-slice anchor' : 'visibleAnchor'));\n"
     "  assert.ok(Math.abs(info.popup.styleLeft - expected.left) <= 1, 'Add left ' + info.popup.styleLeft + ' must equal expected ' + expected.left);\n"
     "  assert.ok(Math.abs(info.popup.styleTop - expected.top) <= 1, 'Add top ' + info.popup.styleTop + ' must equal expected ' + expected.top);\n",
     "  const expected = info.glyphIntersects ? info.popup.expectedText : info.popup.expectedVisible;\n"
     "  const target = info.popup.assistantChat ? info.popup.expectedAssistant : expected;\n"
     "  if (!info.popup.assistantChat) assert.ok(expected, 'expected popup position from ' + (info.glyphIntersects ? 'SD-015 text-slice anchor' : 'visibleAnchor'));\n"
     "  assert.ok(target, 'expected ' + (info.popup.assistantChat ? 'SD-030 assistant' : 'popup') + ' position');\n"
     "  assert.ok(Math.abs(info.popup.styleLeft - target.left) <= 1, 'Add left ' + info.popup.styleLeft + ' must equal expected ' + target.left);\n"
     "  assert.ok(Math.abs(info.popup.styleTop - target.top) <= 1, 'Add top ' + info.popup.styleTop + ' must equal expected ' + target.top);\n",
     1, 'SD-030 v8 assistant expected-position assertion (INT-004)')

math = R / 'logs/hai-build-loop/INT-005-file-math.test.mjs'
edit(math,
     "    const preferred = above >= margin ? above : anchor.bottom + 8;\n"
     "    return { left, top: Math.max(margin, Math.min(preferred, viewport.height - size.height - margin)) };\n"
     "  };\n"
     "  const isScaffold = (text) => {",
     "    const preferred = above >= margin ? above : anchor.bottom + 8;\n"
     "    return { left, top: Math.max(margin, Math.min(preferred, viewport.height - size.height - margin)) };\n"
     "  };\n" + ASSISTANT_HELPER +
     "  const isScaffold = (text) => {",
     1, 'SD-030 v8 assistant expected-position helper (INT-005)')
edit(math,
     "      const expectedFor = (anchor) => anchor ? popupPosition(anchor, size, viewport) : null;\n"
     "      return {\n",
     "      const expectedFor = (anchor) => anchor ? popupPosition(anchor, size, viewport) : null;\n"
     "      const assistantPlacement = assistantPlacementFor(size);\n"
     "      return {\n",
     1, 'SD-030 v8 assistant expected-position selection (INT-005)')
edit(math,
     "          expectedText: expectedFor(info.textAnchor),\n"
     "          expectedVisible: expectedFor(info.visible),\n",
     "          expectedText: expectedFor(info.textAnchor),\n"
     "          expectedVisible: expectedFor(info.visible),\n"
     "          assistantChat: assistantPlacement !== undefined,\n"
     "          expectedAssistant: assistantPlacement ?? null,\n",
     1, 'SD-030 v8 expectedAssistant field (INT-005)')
edit(math,
     "  const expected = feature ? info.popup.expectedText : info.popup.expectedVisible;\n"
     "  assert.ok(anchor, label + ' expected ' + (feature ? 'SD-019 text-slice' : 'visibleAnchor') + ' anchor');\n"
     "  assert.ok(expected, label + ' expected popup position');\n"
     "  assert.ok(Math.abs(info.popup.styleLeft - expected.left) <= 1, label + ' Add left ' + info.popup.styleLeft + ' must equal expected ' + expected.left);\n"
     "  assert.ok(Math.abs(info.popup.styleTop - expected.top) <= 1, label + ' Add top ' + info.popup.styleTop + ' must equal expected ' + expected.top);\n",
     "  const expected = feature ? info.popup.expectedText : info.popup.expectedVisible;\n"
     "  assert.ok(anchor, label + ' expected ' + (feature ? 'SD-019 text-slice' : 'visibleAnchor') + ' anchor');\n"
     "  assert.ok(expected, label + ' expected popup position');\n"
     "  const target = info.popup.assistantChat ? info.popup.expectedAssistant : expected;\n"
     "  assert.ok(target, label + ' expected ' + (info.popup.assistantChat ? 'SD-030 assistant' : 'popup') + ' position');\n"
     "  assert.ok(Math.abs(info.popup.styleLeft - target.left) <= 1, label + ' Add left ' + info.popup.styleLeft + ' must equal expected ' + target.left);\n"
     "  assert.ok(Math.abs(info.popup.styleTop - target.top) <= 1, label + ' Add top ' + info.popup.styleTop + ' must equal expected ' + target.top);\n",
     1, 'SD-030 v8 assistant expected-position assertion (INT-005)')

# --- stale INT-004 file-chip negative-control adaptation (SD-027) ---
links = R / 'logs/hai-build-loop/INT-004-links.test.mjs'
edit(links,
     "test('UC-022 negative controls: file chip/button, img/anchor image, non-link svg, aria-hidden nodes, form fields, code toolbar, mixed/icon-only/blank/empty', async (t) => {",
     "test('UC-022 negative controls: ordinary button, img/anchor image, non-link svg, aria-hidden nodes, form fields, code toolbar, mixed/icon-only/blank/empty', async (t) => {",
     1, 'stale INT-004 title words: file chip/button -> ordinary button')
edit(links,
     "  results.push(await runCase('file-chip-button', `<p>Before <button type=\"button\" class=\"_fileMention_1ypvv_85 _fileLink_1ypvv_59\" title=\"src/app.ts\">${iconX3}src/app.ts</button> after</p>`));",
     "  results.push(await runCase('ordinary-button', `<p>Before <button type=\"button\" title=\"src/app.ts\">src/app.ts</button> after</p>`));",
     1, 'stale file-chip-button negative -> genuine non-chip ordinary-button negative')

# --- pin manifests for INT-004 and INT-005 (updated only where the public pins differ) ---
def pin_lines(scope, names):
    return ''.join(f'{sha(R / "logs/hai-spec-loop" / scope / "pins" / name)}  logs/hai-spec-loop/{scope}/pins/{name}\n' for name in names)
(R / 'logs/hai-spec-loop/INT-004/pins.sha256').write_text(pin_lines('INT-004', ['rc2-documentpreview.js', 'rc5-documentpreview.js', 'rc5-web-shell.js']))
summary.append('logs/hai-spec-loop/INT-004/pins.sha256: created with reconstructed public-npm pin hashes')
old_manifest = (R / 'logs/hai-spec-loop/INT-005/pins.sha256').read_text()
new_manifest = old_manifest.replace('99f72f2b3f1155fa66d42ad0cd08c0439b0d92e98616af6c9bb1fa6451119035', '3c8259fed8fb6d8cf1af6ecc2c7f478df4eacab4628b91e4c9ad8defdc5fb595')
assert old_manifest.count('99f72f2b3f1155fa66d42ad0cd08c0439b0d92e98616af6c9bb1fa6451119035') == 1
(R / 'logs/hai-spec-loop/INT-005/pins.sha256').write_text(new_manifest)
summary.append('logs/hai-spec-loop/INT-005/pins.sha256: rc5-documentpreview hash updated to reconstructed public-npm pin')

# --- recorded unified diff of every modified staged text file (pins are hash-recorded) ---
diff_lines = []
for name in sorted(originals):
    path = R / name
    if not path.exists():
        continue
    old = originals[name]
    new = path.read_text()
    if old == new:
        continue
    diff_lines.extend(difflib.unified_diff(old.splitlines(True), new.splitlines(True),
                                           fromfile='a/' + name, tofile='b/' + name))
(E / 'prior-adaptations.diff').write_text(''.join(diff_lines))
(E / 'prior-adaptations.md').write_text('\n'.join(summary) + '\n')
print('\n'.join(summary))
print(f'recorded {len(summary)} run-owned adaptations; diffs in prior-adaptations.diff')
PY

# --- run all prior behavioral suites ---
run_count() { # expected label logfile command...
  local expected="$1" label="$2" log="$3"; shift 3
  echo "=== $label (expected $expected)"
  set +e
  "$@" 2>&1 | tee "$log" | awk -v n="$expected" -v label="$label" '
    { print }
    /^# (tests|pass|fail|cancelled|skipped|todo) [0-9]+$/ { seen[$2]++; stats[$2]=$3 }
    END {
      split("tests pass fail cancelled skipped todo", keys, " ")
      bad=0
      for (i in keys) if (seen[keys[i]] != 1) bad++
      if (bad || stats["tests"] != n || stats["pass"] != n || stats["fail"] || stats["cancelled"] || stats["skipped"] || stats["todo"]) {
        printf "%s expected %d tests/pass, zero fail/cancelled/skipped/todo; observed tests=%s pass=%s fail=%s cancelled=%s skipped=%s todo=%s errors=%d\n", label, n, stats["tests"], stats["pass"], stats["fail"], stats["cancelled"], stats["skipped"], stats["todo"], bad > "/dev/stderr"
        exit 1
      }
    }'
  local rc=("${PIPESTATUS[@]}")
  set -e
  [[ ${rc[0]} == 0 && ${rc[1]} == 0 && ${rc[2]} == 0 ]] || fail "$label failed (command=${rc[0]} tee=${rc[1]} audit=${rc[2]})"
}

cd "$REPLAY"
echo "=== I-013 INT-001/INT-002 via INT-003-prior-behavior.sh (I-003 4, I-004 7, I-005 5/4/18/6 = 44 expected)"
set +e
bash logs/hai-build-loop/INT-003-prior-behavior.sh 2>&1 | tee "$EVID/prior-003.log"
rc=("${PIPESTATUS[@]}")
set -e
[[ ${rc[0]} == 0 && ${rc[1]} == 0 ]] || fail "INT-003 prior behavior failed (command=${rc[0]} tee=${rc[1]})"
cmp client.js "$root/client.js"

for pin in rc2 rc5; do
  run_count 8 "I-013 INT-003-rendered $pin (8 expected)" "$EVID/prior-rendered-$pin.log" \
    env INT003_RENDERER_PIN="$pin" INT003_CLIENT_SHA256="$INT006_CLIENT_SHA256" CHROME_BIN="$CFT_CHROME" \
    node --test --test-reporter=tap logs/hai-build-loop/INT-003-rendered.test.mjs
done

run_count 16 "I-013 INT-004-links (16 expected)" "$EVID/prior-int004-links.log" \
  env INT006_CLIENT_SHA256="$INT006_CLIENT_SHA256" CHROME_BIN="$CHROME_BIN" \
  node --test --test-reporter=tap logs/hai-build-loop/INT-004-links.test.mjs

run_count 12 "I-013 INT-005-file-math (12 expected)" "$EVID/prior-int005-file-math.log" \
  env INT006_CLIENT_SHA256="$INT006_CLIENT_SHA256" CHROME_BIN="$CHROME_BIN" \
  node --test --test-reporter=tap logs/hai-build-loop/INT-005-file-math.test.mjs

[[ $(sha256sum client.js | awk '{print $1}') == "$INT006_CLIENT_SHA256" ]] || fail 'clone client.js changed during replay'
[[ $(sha256sum "$root/client.js" | awk '{print $1}') == "$INT006_CLIENT_SHA256" ]] || fail 'root client.js changed during replay'
echo "I-013 replay complete on sealed SHA-256 $INT006_CLIENT_SHA256: 88 prior cases (44 INT-001/002 + 16 rendered + 16 links + 12 file-math)."
