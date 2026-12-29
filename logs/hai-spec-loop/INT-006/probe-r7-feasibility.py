#!/usr/bin/env python3
"""Feasibility probe for INT-006 spec v7 SD-027 assistant-chat expected-position adaptation.

Stages the two prior INT-004/INT-005 runners in a disposable clone against the current
sealed client, applies ONLY:
  - the already-authorized environment/client-id/sealed-digest substitutions, and
  - an assistant-chat expected-position helper mirroring SD-030,
then runs both suites to see whether preserving all other assertions is feasible.
Run-owned copies only; no tracked product/test/spec/.hai edits.
"""
from __future__ import annotations

import difflib
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

WORK = Path('/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup')
EVID = WORK / 'logs/hai-spec-loop/INT-006'
NODE21 = '/home/rohan/.local/share/mise/installs/node/24.21.0/bin'
SEALED = '5dceaac16dfe04234fc38fc79b997cc54d473b90b4e0400bcc4e64c74798ad80'
PUBLIC = Path('/tmp/int006-public-probe')

HELPER = r'''
  const assistantPlacementFor = (size) => {
    const selection = getSelection();
    if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return undefined;
    const range = selection.getRangeAt(0);
    const common = range.commonAncestorContainer;
    const startEl = common.nodeType === 1 ? common : common.parentElement;
    if (!startEl) return undefined;
    const owner = startEl.closest('[data-chat-flow-kind]');
    if (!owner || owner.dataset.chatFlowKind !== 'assistant-step') return undefined;
    if (!owner.closest('[data-conversation-content][data-conversation-session]')) return undefined;
    const root = owner.getBoundingClientRect();
    const bounds = { left: Math.max(0, root.left), right: Math.min(innerWidth, root.right), top: 0, bottom: innerHeight };
    for (let node = startEl; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      if (/(auto|scroll|hidden|clip)/u.test(style.overflowX)) { bounds.left = Math.max(bounds.left, rect.left); bounds.right = Math.min(bounds.right, rect.right); }
      if (/(auto|scroll|hidden|clip)/u.test(style.overflowY)) { bounds.top = Math.max(bounds.top, rect.top); bounds.bottom = Math.min(bounds.bottom, rect.bottom); }
    }
    const scope = owner.closest('[data-conversation-scroll]') ?? owner.closest('[data-conversation-content][data-conversation-session]');
    const composer = scope?.querySelector('[data-composer-seat]')?.getBoundingClientRect();
    if (composer && composer.height > 0 && composer.right > bounds.left && composer.left < bounds.right) bounds.bottom = Math.min(bounds.bottom, composer.top);
    const nativeHeight = 30, gap = 8, margin = 12;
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
    const safe = { left: bounds.left + margin, right: bounds.right - margin, top: bounds.top + margin, bottom: bounds.bottom - margin };
    const fits = (left, top) => left >= safe.left && left + size.width <= safe.right && top >= safe.top && top + size.height <= safe.bottom && (top + size.height <= nativeTop || top >= nativeBottom);
    const primaryTop = above >= bounds.top ? anchor.bottom + gap : anchor.top - gap - size.height;
    const primaryLeft = Math.max(bounds.left, Math.min((anchor.left + anchor.right - size.width) / 2, bounds.right - size.width));
    if (fits(primaryLeft, primaryTop)) return { left: primaryLeft, top: primaryTop };
    const sideTop = above >= bounds.top ? anchor.top : anchor.bottom - size.height;
    for (const left of [anchor.right + gap, anchor.left - gap - size.width]) {
      if (fits(left, sideTop)) return { left, top: sideTop };
    }
    return null;
  };
'''

POPUP_POSITION_004 = """  const popupPosition = (anchor, size, viewport) => {
    const margin = 12;
    const left = Math.max(margin, Math.min((anchor.left + anchor.right - size.width) / 2, viewport.width - size.width - margin));
    const above = anchor.top - size.height - 8;
    const preferred = above >= margin ? above : anchor.bottom + 8;
    return { left, top: Math.max(margin, Math.min(preferred, viewport.height - size.height - margin)) };
  };
"""

POPUP_POSITION_005 = """  const popupPosition = (anchor, size, viewport) => {
    const margin = 12;
    const left = Math.max(margin, Math.min((anchor.left + anchor.right - size.width) / 2, viewport.width - size.width - margin));
    const above = anchor.top - size.height - 8;
    const preferred = above >= margin ? above : anchor.bottom + 8;
    return { left, top: Math.max(margin, Math.min(preferred, viewport.height - size.height - margin)) };
  };
"""


def patch_004(text: str) -> str:
    assert text.count("const SEALED_CLIENT_SHA256 = '9e2ac115065b78f194a68c01984741ef728a1789d249baca97d6326f8d0fbc27';") == 1
    text = text.replace("const SEALED_CLIENT_SHA256 = '9e2ac115065b78f194a68c01984741ef728a1789d249baca97d6326f8d0fbc27';", f"const SEALED_CLIENT_SHA256 = '{SEALED}';")
    assert text.count("requireThat(id === '@local/dsh-inline-comments', 'wrong client id ' + id);") == 1
    text = text.replace("requireThat(id === '@local/dsh-inline-comments', 'wrong client id ' + id);", "requireThat(id === '@rohanawhad/dsh-inline-comments', 'wrong client id ' + id);")
    assert text.count(POPUP_POSITION_004) == 1
    text = text.replace(POPUP_POSITION_004, POPUP_POSITION_004 + HELPER)
    old = """      const size = { width: rect.width, height: rect.height };
      const viewport = { width: innerWidth, height: innerHeight };
      const expectedFor = (anchor) => anchor ? popupPosition(anchor, size, viewport) : null;
      return {"""
    new = """      const size = { width: rect.width, height: rect.height };
      const viewport = { width: innerWidth, height: innerHeight };
      const expectedFor = (anchor) => anchor ? popupPosition(anchor, size, viewport) : null;
      const assistantPlacement = assistantPlacementFor(size);
      return {"""
    assert text.count(old) == 1
    text = text.replace(old, new)
    old = """          expectedText: expectedFor(info.textAnchor),
          expectedVisible: expectedFor(info.visible),
          inViewport: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,"""
    new = """          expectedText: expectedFor(info.textAnchor),
          expectedVisible: expectedFor(info.visible),
          assistantChat: assistantPlacement !== undefined,
          expectedAssistant: assistantPlacement,
          inViewport: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,"""
    assert text.count(old) == 1
    text = text.replace(old, new)
    old = """  const expected = info.glyphIntersects ? info.popup.expectedText : info.popup.expectedVisible;
  assert.ok(expected, 'expected popup position from ' + (info.glyphIntersects ? 'SD-015 text-slice anchor' : 'visibleAnchor'));
  assert.ok(Math.abs(info.popup.styleLeft - expected.left) <= 1, 'Add left ' + info.popup.styleLeft + ' must equal expected ' + expected.left);
  assert.ok(Math.abs(info.popup.styleTop - expected.top) <= 1, 'Add top ' + info.popup.styleTop + ' must equal expected ' + expected.top);
"""
    new = """  if (info.popup.assistantChat) {
    const expected = info.popup.expectedAssistant;
    assert.ok(expected, 'expected SD-030 assistant placement');
    assert.ok(Math.abs(info.popup.styleLeft - expected.left) <= 1, 'Add left ' + info.popup.styleLeft + ' must equal expected SD-030 ' + expected.left);
    assert.ok(Math.abs(info.popup.styleTop - expected.top) <= 1, 'Add top ' + info.popup.styleTop + ' must equal expected SD-030 ' + expected.top);
  } else {
    const expected = info.glyphIntersects ? info.popup.expectedText : info.popup.expectedVisible;
    assert.ok(expected, 'expected popup position from ' + (info.glyphIntersects ? 'SD-015 text-slice anchor' : 'visibleAnchor'));
    assert.ok(Math.abs(info.popup.styleLeft - expected.left) <= 1, 'Add left ' + info.popup.styleLeft + ' must equal expected ' + expected.left);
    assert.ok(Math.abs(info.popup.styleTop - expected.top) <= 1, 'Add top ' + info.popup.styleTop + ' must equal expected ' + expected.top);
  }
"""
    assert text.count(old) == 1
    text = text.replace(old, new)
    # SD-027's already-authorized stale INT-004 negative control (deterministic
    # ordinary-button choice); applied so the probe reflects ALL v7-authorized
    # INT-004 run-owned adaptations.
    old = "results.push(await runCase('file-chip-button', `<p>Before <button type=\"button\" class=\"_fileMention_1ypvv_85 _fileLink_1ypvv_59\" title=\"src/app.ts\">${iconX3}src/app.ts</button> after</p>`));"
    new = "results.push(await runCase('ordinary-button', `<p>Before <button type=\"button\" title=\"src/app.ts\">src/app.ts</button> after</p>`));"
    assert text.count(old) == 1
    return text.replace(old, new)


def patch_005(text: str) -> str:
    assert text.count("const SEALED_CLIENT_SHA256 = '53b3684bc2094dce80d1161f6e58706f41805d0b3c6a11da3d65b0132aeb6d9f';") == 1
    text = text.replace("const SEALED_CLIENT_SHA256 = '53b3684bc2094dce80d1161f6e58706f41805d0b3c6a11da3d65b0132aeb6d9f';", f"const SEALED_CLIENT_SHA256 = '{SEALED}';")
    assert text.count("requireThat(id === '@local/dsh-inline-comments', 'wrong client id ' + id);") == 1
    text = text.replace("requireThat(id === '@local/dsh-inline-comments', 'wrong client id ' + id);", "requireThat(id === '@rohanawhad/dsh-inline-comments', 'wrong client id ' + id);")
    assert text.count(POPUP_POSITION_005) == 1
    text = text.replace(POPUP_POSITION_005, POPUP_POSITION_005 + HELPER)
    old = """      const size = { width: rect.width, height: rect.height };
      const viewport = { width: innerWidth, height: innerHeight };
      const expectedFor = (anchor) => anchor ? popupPosition(anchor, size, viewport) : null;
      return {"""
    new = """      const size = { width: rect.width, height: rect.height };
      const viewport = { width: innerWidth, height: innerHeight };
      const expectedFor = (anchor) => anchor ? popupPosition(anchor, size, viewport) : null;
      const assistantPlacement = assistantPlacementFor(size);
      return {"""
    assert text.count(old) == 1
    text = text.replace(old, new)
    old = """          expectedText: expectedFor(info.textAnchor),
          expectedVisible: expectedFor(info.visible),
          inViewport: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,"""
    new = """          expectedText: expectedFor(info.textAnchor),
          expectedVisible: expectedFor(info.visible),
          assistantChat: assistantPlacement !== undefined,
          expectedAssistant: assistantPlacement,
          inViewport: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,"""
    assert text.count(old) == 1
    text = text.replace(old, new)
    old = """  const anchor = feature ? info.textAnchor : info.visible;
  const expected = feature ? info.popup.expectedText : info.popup.expectedVisible;
  assert.ok(anchor, label + ' expected ' + (feature ? 'SD-019 text-slice' : 'visibleAnchor') + ' anchor');
  assert.ok(expected, label + ' expected popup position');
  assert.ok(Math.abs(info.popup.styleLeft - expected.left) <= 1, label + ' Add left ' + info.popup.styleLeft + ' must equal expected ' + expected.left);
  assert.ok(Math.abs(info.popup.styleTop - expected.top) <= 1, label + ' Add top ' + info.popup.styleTop + ' must equal expected ' + expected.top);
"""
    new = """  const anchor = feature ? info.textAnchor : info.visible;
  const expected = feature ? info.popup.expectedText : info.popup.expectedVisible;
  assert.ok(anchor, label + ' expected ' + (feature ? 'SD-019 text-slice' : 'visibleAnchor') + ' anchor');
  assert.ok(expected, label + ' expected popup position');
  const target = info.popup.assistantChat ? info.popup.expectedAssistant : expected;
  assert.ok(target, label + ' expected ' + (info.popup.assistantChat ? 'SD-030 assistant' : 'popup') + ' position');
  assert.ok(Math.abs(info.popup.styleLeft - target.left) <= 1, label + ' Add left ' + info.popup.styleLeft + ' must equal expected ' + target.left);
  assert.ok(Math.abs(info.popup.styleTop - target.top) <= 1, label + ' Add top ' + info.popup.styleTop + ' must equal expected ' + target.top);
"""
    assert text.count(old) == 1
    return text.replace(old, new)


def run(cmd, cwd, env=None, log=None):
    print('+', ' '.join(cmd), flush=True)
    result = subprocess.run(cmd, cwd=cwd, env=env, text=True, capture_output=True)
    if log is not None:
        log.write_text(result.stdout + result.stderr)
    return result


def main() -> int:
    assert subprocess.run(['git', 'rev-parse', '--abbrev-ref', 'HEAD'], cwd=WORK, capture_output=True, text=True).stdout.strip() == 'hai/INT-006-scroll-popup'
    tmp = Path(tempfile.mkdtemp(prefix='int006-r7-feas.', dir='/tmp'))
    print('probe temp', tmp)
    replay = tmp / 'replay'
    replay.mkdir()
    subprocess.run(f'git archive HEAD | tar -x -C "{replay}"', shell=True, cwd=WORK, check=True)
    # sealed client and deps
    shutil.copy2(WORK / 'client.js', replay / 'client.js')
    shutil.copytree(WORK / 'node_modules', replay / 'node_modules', symlinks=True)
    shutil.copytree(WORK / '.hai/node_modules', replay / '.hai/node_modules', symlinks=True)
    shutil.copytree(WORK / 'logs/hai-build-loop/M1-r1/fixture-deps/node_modules', replay / 'logs/hai-build-loop/M1-r1/fixture-deps/node_modules', symlinks=True)
    # pins: reconstructed public DSH files (same hashes the prior wrapper stages)
    pins = {
        'logs/hai-spec-loop/INT-004/pins/rc2-documentpreview.js': PUBLIC / 'pins/rc2-documentpreview.js',
        'logs/hai-spec-loop/INT-004/pins/rc5-documentpreview.js': PUBLIC / 'pins/rc5-documentpreview.js',
        'logs/hai-spec-loop/INT-004/pins/rc5-web-shell.js': PUBLIC / 'deepseek-ai-dsh-web-frontend-0.2.1-rc.5/package/dist/assets/index-BXV-oxvX.js',
        'logs/hai-spec-loop/INT-005/pins/rc2-documentpreview.js': PUBLIC / 'pins/rc2-documentpreview.js',
        'logs/hai-spec-loop/INT-005/pins/rc5-documentpreview.js': PUBLIC / 'pins/rc5-documentpreview.js',
        'logs/hai-spec-loop/INT-005/pins/rc5-web-shell.js': PUBLIC / 'deepseek-ai-dsh-web-frontend-0.2.1-rc.5/package/dist/assets/index-BXV-oxvX.js',
    }
    for rel, src in pins.items():
        dst = replay / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
    for scope in ('INT-004', 'INT-005'):
        manifest = replay / f'logs/hai-spec-loop/{scope}/pins.sha256'
        lines = []
        for line in manifest.read_text().splitlines():
            if 'rc2-documentpreview.js' in line:
                lines.append('d8d2b78c89febaef7f1188c7435d01e70693d73494b8f288f09c5c6dedbd7cc5  ' + f'logs/hai-spec-loop/{scope}/pins/rc2-documentpreview.js')
            elif 'rc5-documentpreview.js' in line:
                lines.append('3c8259fed8fb6d8cf1af6ecc2c7f478df4eacab4628b91e4c9ad8defdc5fb595  ' + f'logs/hai-spec-loop/{scope}/pins/rc5-documentpreview.js')
            elif 'rc5-web-shell.js' in line:
                lines.append('0f3fc6b857e4f8bd4d69619ce1010240cdaaa443abf0826532a24ef8f6e32ef0  ' + f'logs/hai-spec-loop/{scope}/pins/rc5-web-shell.js')
            else:
                lines.append(line)
        manifest.write_text('\n'.join(lines) + '\n')
    # runners
    for name, branch, patcher in [
        ('INT-004-links.test.mjs', 'origin/pr-evidence/int-004-links-f5ca4410', patch_004),
        ('INT-005-file-math.test.mjs', 'origin/pr-evidence/int-005-file-math', patch_005),
    ]:
        src = subprocess.run(['git', 'show', f'{branch}:logs/hai-build-loop/{name}'], cwd=WORK, capture_output=True, text=True, check=True).stdout
        dst = replay / 'logs/hai-build-loop' / name
        dst.write_text(patcher(src))
        diff = ''.join(difflib.unified_diff(src.splitlines(True), dst.read_text().splitlines(True), fromfile=f'a/logs/hai-build-loop/{name}', tofile=f'b/logs/hai-build-loop/{name}'))
        (EVID / f'probe-r7-{name}.diff').write_text(diff)
    final_hashes = {}
    for name in ('INT-004-links.test.mjs', 'INT-005-file-math.test.mjs'):
        p = replay / 'logs/hai-build-loop' / name
        final_hashes[name] = subprocess.run(['sha256sum', str(p)], capture_output=True, text=True).stdout.split()[0]
    env = os.environ.copy()
    env['PATH'] = NODE21 + ':' + env.get('PATH', '')
    env['CHROME_BIN'] = '/usr/bin/google-chrome'
    env['NO_COLOR'] = '1'
    env['npm_config_offline'] = 'true'
    env['npm_config_audit'] = 'false'
    env['npm_config_fund'] = 'false'
    results = {}
    for name in ('INT-004-links.test.mjs', 'INT-005-file-math.test.mjs'):
        log = EVID / ('probe-r7-final-int004.log' if name.startswith('INT-004') else 'probe-r7-final-int005.log')
        result = run(['node', '--test', '--test-reporter=tap', f'logs/hai-build-loop/{name}'], cwd=replay, env=env, log=log)
        results[name] = {'exit': result.returncode, 'log': str(log), 'runner_sha256': final_hashes[name]}
        print(name, 'exit', result.returncode)
    summary = tmp / 'summary.json'
    import json
    summary.write_text(json.dumps({'sealed_client_sha256': SEALED, 'results': results}, indent=2) + '\n')
    (EVID / 'probe-r7-final-summary.json').write_text(summary.read_text())
    # check worktree untouched
    status = subprocess.run(['git', 'status', '--short'], cwd=WORK, text=True, capture_output=True).stdout
    print('worktree status:\n' + status)
    print('temp retained for inspection:', tmp)
    return 0 if all(item['exit'] == 0 for item in results.values()) else 1


if __name__ == '__main__':
    sys.exit(main())
