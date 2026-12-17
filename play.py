"""Offline PR smoke: set PR_REPO and PR_TEST_ROOT to the source repo and disposable test archive.
Run from a temporary evidence directory with browser-smoke.mjs: uv run python play.py > play.py.output 2>&1
"""
import hashlib
import json
import os
from pathlib import Path
import subprocess

BASE = '96840c48286e5d409566380fc868d246d4e26d52'
HEAD = '1c1e2cc0376d38207299fd3d0f7201ce0c4d8126'
NODE = os.environ.get('PR_NODE', '/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin/node')
repo = Path(os.environ['PR_REPO']).resolve(strict=True)
tested = Path(os.environ['PR_TEST_ROOT']).resolve(strict=True)
out = Path.cwd().resolve()
assert tested != repo and tested.is_relative_to(Path('/tmp').resolve()) and not (tested / '.git').exists()
assert out.is_relative_to(Path('/tmp').resolve()) and not out.is_relative_to(tested)
assert subprocess.check_output([NODE, '--version'], text=True).strip() == 'v24.21.0'


def committed(ref, name):
    return subprocess.check_output(['git', '-C', str(repo), 'show', f'{ref}:{name}'])


def sha(data):
    return hashlib.sha256(data).hexdigest()


base = committed(BASE, 'client.js')
head = committed(HEAD, 'client.js')
assert head == (tested / 'client.js').read_bytes()
base_path = out / 'base-client.js'
base_path.write_bytes(base)
print(f'base {BASE}: {sha(base)}', flush=True)
print(f'head {HEAD}: {sha(head)}', flush=True)

relative = Path('logs/hai-build-loop/INT-002-M2-reviewer/fixture.mjs')
fixture_path = tested / relative
pinned_fixture = committed(HEAD, str(relative))
assert fixture_path.read_bytes() == pinned_fixture
fixture = pinned_fixture.decode()


def change(old, new):
    global fixture
    assert fixture.count(old) == 1, old
    fixture = fixture.replace(old, new)


# The retained review fixture still supplies the same real RC.2 renderers. Adapt only
# its browser entry, compared bundle, and video options in a disposable sibling module.
change('export async function start(t) {', 'export async function start(t, {clientPath, digest, label, recordDir}) {')
change("const plugin=readFileSync(resolve(W,'client.js'));", 'const plugin=readFileSync(clientPath);')
change("assert.equal(createHash('sha256').update(plugin).digest('hex'),expectedSha);", "assert.equal(createHash('sha256').update(plugin).digest('hex'),digest);")
change("const html=markup(peerStyles()+'\\n'+readFileSync(resolve(base,'17-peer-frame.css'),'utf8'));", "const badge='<div style=\"position:fixed;bottom:24px;right:28px;z-index:50;padding:10px 14px;background:#eaf1f7;border:1px solid #cad8e5;border-radius:8px;color:#132039;font:14px system-ui;pointer-events:none\">Offline fixture · '+label+'</div>'; const html=markup(peerStyles()+'\\n'+readFileSync(resolve(base,'17-peer-frame.css'),'utf8')).replace('<div id=\"frame\"', badge+'<div id=\"frame\"');")
change('headless:true,args:', 'headless:false,args:')
change("assert.ok(headlessFlag,'CDP must attest an actual headless Chrome process');console.log('M2 fixture actual CDP mode:',headlessFlag);", "assert.equal(headlessFlag,undefined);console.log('PR smoke: headed Chrome, isolated temporary profile');")
change("reducedMotion:'reduce',serviceWorkers:'block',offline:true});", "reducedMotion:'reduce',serviceWorkers:'block',offline:true,...(recordDir ? {recordVideo:{dir:recordDir,size:{width:1440,height:960}}} : {})});")
# The accessibility control belongs to I-004. Keep this walkthrough on the comment flow.
marker = '  // Control run: no plugin apply/slots/source/listeners.'
assert fixture.count(marker) == 1
fixture = fixture.split(marker)[0] + '  return page;\n}\n'
fixture_path.with_name('fixture-pr-smoke.mjs').write_text(fixture)
driver = fixture_path.with_name('playwright-test-pr-smoke.mjs')
driver.write_bytes(Path(__file__).with_name('browser-smoke.mjs').read_bytes())
args = json.dumps({'out': str(out), 'base': {'clientPath': str(base_path), 'digest': sha(base), 'label': 'Before · ' + BASE[:7]}, 'head': {'clientPath': str(tested / 'client.js'), 'digest': sha(head), 'label': 'After · ' + HEAD[:7], 'recordDir': str(out / 'videos')}})
env = {key: value for key, value in os.environ.items() if key not in ('NODE_OPTIONS', 'HAI_LEGACY_CLIENT')}
subprocess.run(['/usr/bin/sandbox-exec', '-p', '(version 1)(allow default)(deny network-outbound (remote ip))', NODE, str(driver), args], cwd=tested, env=env, check=True)
