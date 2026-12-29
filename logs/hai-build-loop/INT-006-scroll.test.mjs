// Reviewer-owned offline integrated browser runner for INT-006 I-012 (UC-037..UC-040, plugin-side UC-041).
// Headless Chromium against the final sealed client.js with a real React 19.2.8 fixture host and
// real native pointer drags/scroll geometry. Route-fulfilled https://<fixture>.invalid only.
// No HTTP listener, no live DSH, no model call, no Send, no external request.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import { build } from '../../node_modules/esbuild/lib/main.js';
import { chromium } from '../../.hai/node_modules/playwright/index.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const ORIGIN = 'https://int006-scroll.invalid';
const PREVIEW = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/';
const FIXTURE_DEPS = resolve(ROOT, 'logs/hai-build-loop/M1-r1/fixture-deps');
const FIXTURE_MANIFEST = resolve(ROOT, 'logs/hai-spec-loop/INT-005/fixture-deps.sha256');
const EXPECTED_FIXTURE_TREE = '3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28';
const PINS = 'logs/hai-spec-loop/INT-006/pins.sha256';

assert.equal(process.env.HAI_LEGACY_CLIENT, undefined, 'HAI_LEGACY_CLIENT must be unset');
assert.ok(process.env.CHROME_BIN, 'CHROME_BIN must name the real Chrome binary');
assert.ok(existsSync(process.env.CHROME_BIN), 'CHROME_BIN must exist: ' + process.env.CHROME_BIN);
assert.ok(process.env.INT006_CLIENT_SHA256, 'INT006_CLIENT_SHA256 must carry the sealed digest');

// 1) pins verified first
const pinCheck = spawnSync('sha256sum', ['-c', PINS], { cwd: ROOT, encoding: 'utf8' });
assert.equal(pinCheck.status, 0, 'INT-006 pins must verify:\n' + pinCheck.stdout + pinCheck.stderr);
const pinOk = pinCheck.stdout.split('\n').filter(line => /: OK$/.test(line));
assert.equal(pinOk.length, 2, 'both INT-006 pins must verify:\n' + pinCheck.stdout);
for (const expected of ['rc5-030-chat-useTextInteraction.js: OK', 'rc5-030-message-quotes.js: OK']) {
  assert.ok(pinOk.some(line => line.includes(expected)), 'missing verified pin ' + expected);
}
const useText = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-006/pins/rc5-030-chat-useTextInteraction.js'), 'utf8');
const quotes = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-006/pins/rc5-030-message-quotes.js'), 'utf8');
assert.ok(useText.includes('function useTextInteraction('), 'pinned hook shape');
assert.ok(useText.includes('schedulePlacement'), 'pinned hook scroll placement');
assert.ok(quotes.includes('QuoteSelectionAction') && quotes.includes('quote.add'), 'pinned native Quote bar shape');

// 2) sealed client by SHA
const clientBytes = readFileSync(resolve(ROOT, 'client.js'));
const clientSha = createHash('sha256').update(clientBytes).digest('hex');
assert.equal(clientSha, process.env.INT006_CLIENT_SHA256, 'loaded client.js must equal INT006_CLIENT_SHA256');

// 3) staged React 19.2.8 fixture-deps, exact manifest + tree digest
const manifestBytes = readFileSync(FIXTURE_MANIFEST);
const fixtureTree = createHash('sha256').update(manifestBytes).digest('hex');
assert.equal(fixtureTree, EXPECTED_FIXTURE_TREE, 'fixture-deps manifest tree digest');
const manifestLines = manifestBytes.toString('utf8').trim().split('\n');
assert.equal(manifestLines.length, 86, 'fixture-deps file count');
for (const line of manifestLines) {
  const match = line.match(/^([0-9a-f]{64})  (.+)$/);
  assert.ok(match, 'fixture-deps manifest line shape: ' + line);
  const bytes = readFileSync(resolve(FIXTURE_DEPS, match[2]));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), match[1], 'fixture-deps file: ' + match[2]);
}
const nodeModules = join(FIXTURE_DEPS, 'node_modules');
const reactVersion = JSON.parse(readFileSync(join(nodeModules, 'react/package.json'), 'utf8')).version;
const reactDomVersion = JSON.parse(readFileSync(join(nodeModules, 'react-dom/package.json'), 'utf8')).version;
assert.equal(reactVersion, '19.2.8');
assert.equal(reactDomVersion, '19.2.8');
const playwrightVersion = JSON.parse(readFileSync(resolve(ROOT, '.hai/node_modules/playwright/package.json'), 'utf8')).version;

const CSS = `:root{--dsw-font-family:system-ui;--dsw-alias-bg-base:#fff;--dsw-alias-bg-overlay:#fff;--dsw-alias-label-primary:#132039;--dsw-alias-brand-primary:#14556e;--dsw-alias-label-secondary:#30455d;--dsw-alias-border-l2:#ccd3dd;--dsw-alias-bg-layer-1:#f7f8fa;--dsw-alias-bg-layer-2:#eef2f6;--dsw-alias-state-error-primary:#c00}
*{box-sizing:border-box}html,body{margin:0;height:100%;font:14px/1.4 system-ui;background:#fff}#shell{display:grid;grid-template-columns:minmax(0,1fr) 480px;height:100vh;position:relative;overflow:hidden}
main{padding:20px;min-width:0;min-height:0;display:flex;flex-direction:column}aside[data-rightbar-col]{grid-column:2;grid-row:1;min-width:0;height:100vh;overflow:hidden;border-left:1px solid #ccc;background:#fff;position:relative}
aside [data-sidebar-right-session]{height:100%}aside [data-sidebar-right-panel]{height:100%}section[data-dockkit-pane],section[data-dockkit-float]{height:100%;display:flex;flex-direction:column;min-height:0;margin:0}
[role=tab]{flex:0 0 auto;height:32px;line-height:32px;padding:0 8px;border-bottom:1px solid #ddd}div[data-dockkit-float-title]{flex:0 0 auto;padding:4px 8px;border-bottom:1px solid #ddd}
div[data-sidebar-right-tab][data-sidebar-right-occurrence]{flex:1;min-height:0;display:flex;flex-direction:column}div[data-sidebar-right-tab][data-sidebar-right-occurrence]>[data-textpreview-url]{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}div[data-textpreview-url]>div:first-child{flex:0 0 auto}
[data-textpreview-body]{height:260px;min-height:0;position:relative;overflow:auto;flex:none}[data-shell-overlay]{position:absolute;inset:0;pointer-events:none;z-index:10}[data-shell-overlay]>*{pointer-events:auto}
#chat-scroll{height:360px;overflow:auto;border:1px solid #ddd;padding:8px}#chat-pad{height:600px}#dock-A{min-height:40px;border-top:1px solid #ddd;padding:4px}
#chat-flow{display:flex;flex-direction:column;min-width:0}
[data-selection-action-bar]{position:fixed;left:0;top:0;display:inline-flex;align-items:center;overflow:hidden;border-radius:999px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.25);z-index:300}
[data-selection-action-bar][hidden]{display:none}
[data-selection-action-bar] button{font:13px/20px system-ui;color:#132039;white-space:nowrap;cursor:pointer;background:0 0;border:0;border-radius:0;padding:5px 10px}
[data-code-block-content] code{display:block;counter-reset:line;white-space:normal}.line{display:block;position:relative;padding-left:3ch;white-space:pre-wrap;counter-increment:line}.line::before{position:absolute;left:0;content:counter(line);user-select:none}
[data-document-zoom-scrollport]{width:280px;height:120px;overflow:auto}[data-pdf-preview]{display:flex;flex-direction:column;gap:8px}[data-document-zoom-surface]{position:relative;height:58px}
[data-document-zoom-surface] > canvas,[data-pdf-text]{position:absolute;inset:0;width:100%;height:100%}[data-pdf-text],.textLayer{overflow:clip}.textLayer{height:100%;white-space:pre}.textLayer [role=presentation]{user-select:text}.textLayer .markedContent{display:contents}.endOfContent{position:absolute;user-select:none}`;

// Browser-side fixture helpers (serialized into the page).
function installHelpers() {
  const $ = (selector) => {
    const el = document.querySelector(selector);
    if (!el) throw Error('missing ' + selector);
    return el;
  };
  const nodesOf = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let full = '', node;
    while ((node = walker.nextNode())) { nodes.push({ node, start: full.length }); full += node.data; }
    return { nodes, full };
  };
  const locate = (nodes, offset, end) => {
    if (end) {
      for (const { node, start } of nodes) {
        const stop = start + node.data.length;
        if (offset > start && offset <= stop) return { node, offset: offset - start };
      }
    } else {
      for (const { node, start } of nodes) {
        const stop = start + node.data.length;
        if (offset >= start && offset < stop) return { node, offset: offset - start };
      }
    }
    throw Error('text offset out of range: ' + offset);
  };
  const area = (r) => r && r.right > r.left && r.bottom > r.top && [r.left, r.top, r.right, r.bottom].every(Number.isFinite);
  const clipBounds = (start) => {
    let left = 0, top = 0, right = innerWidth, bottom = innerHeight;
    for (let el = start; el; el = el.parentElement) {
      const style = getComputedStyle(el);
      if (style.display !== 'contents' && (style.overflowX !== 'visible' || style.overflowY !== 'visible')) {
        const r = el.getBoundingClientRect();
        if (style.overflowX !== 'visible') { left = Math.max(left, r.left); right = Math.min(right, r.right); }
        if (style.overflowY !== 'visible') { top = Math.max(top, r.top); bottom = Math.min(bottom, r.bottom); }
      }
      if (style.position === 'fixed') break;
    }
    return { left, top, right, bottom };
  };
  const popupPosition = (anchor, size, viewport) => {
    const margin = 12;
    const left = Math.max(margin, Math.min((anchor.left + anchor.right - size.width) / 2, viewport.width - size.width - margin));
    const above = anchor.top - size.height - 8;
    const preferred = above >= margin ? above : anchor.bottom + 8;
    return { left, top: Math.max(margin, Math.min(preferred, viewport.height - size.height - margin)) };
  };
  const anchorInfo = () => {
    const selection = getSelection();
    if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) {
      return { text: selection ? selection.toString() : '', empty: true, visible: null, range: null };
    }
    const range = selection.getRangeAt(0);
    const common = range.commonAncestorContainer;
    const startEl = common.nodeType === 1 ? common : common.parentElement;
    if (!startEl) return { text: selection.toString(), empty: true, visible: null, range: null };
    const clip = clipBounds(startEl);
    const rangeRect = range.getBoundingClientRect();
    const rect = { left: rangeRect.left, top: rangeRect.top, right: rangeRect.right, bottom: rangeRect.bottom };
    const intersects = (r) => r.width > 0 && r.height > 0 && r.right > clip.left && r.bottom > clip.top && r.left < clip.right && r.top < clip.bottom;
    let visible = null;
    if (clip.right > clip.left && clip.bottom > clip.top && [...range.getClientRects()].some(intersects)) {
      const candidate = { left: Math.max(clip.left, rect.left), top: Math.max(clip.top, rect.top), right: Math.min(clip.right, rect.right), bottom: Math.min(clip.bottom, rect.bottom) };
      if (area(candidate)) visible = candidate;
    }
    return { text: selection.toString(), range: rect, visible, clip };
  };
  const rectBounds = (rect) => ({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom });
  const intersects = (a, b) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
  const elementOf = (node) => node.nodeType === 1 ? node : node.parentElement;
  const firstVisibleLine = (rects, visible) => {
    const fragments = rects.filter((rect) => rect.width > 0 && rect.height > 0 && intersects(rect, visible));
    const first = fragments.shift();
    if (!first) return undefined;
    const line = rectBounds(first);
    for (const rect of fragments) {
      const overlap = Math.min(rect.bottom, first.bottom) - Math.max(rect.top, first.top);
      if (overlap * 2 <= Math.max(rect.height, first.height)) continue;
      line.left = Math.min(line.left, rect.left);
      line.right = Math.max(line.right, rect.right);
      line.top = Math.min(line.top, rect.top);
      line.bottom = Math.max(line.bottom, rect.bottom);
    }
    return line;
  };
  const visibleBounds = (root, source) => {
    const rootRect = root.getBoundingClientRect();
    const bounds = { left: Math.max(0, rootRect.left), right: Math.min(innerWidth, rootRect.right), top: 0, bottom: innerHeight };
    for (let node = source; node; node = node.parentElement) {
      const style = getComputedStyle(node), rect = node.getBoundingClientRect();
      if (/(auto|scroll|hidden|clip)/u.test(style.overflowX)) { bounds.left = Math.max(bounds.left, rect.left); bounds.right = Math.min(bounds.right, rect.right); }
      if (/(auto|scroll|hidden|clip)/u.test(style.overflowY)) { bounds.top = Math.max(bounds.top, rect.top); bounds.bottom = Math.min(bounds.bottom, rect.bottom); }
    }
    const scope = root.closest('[data-conversation-scroll]') ?? root.closest('[data-conversation-content][data-conversation-session]');
    const composer = scope?.querySelector('[data-composer-seat]')?.getBoundingClientRect();
    if (composer && composer.height > 0 && composer.right > bounds.left && composer.left < bounds.right) bounds.bottom = Math.min(bounds.bottom, composer.top);
    return bounds;
  };
  const rangeParts = (owner) => {
    const selection = getSelection();
    if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return null;
    const range = selection.getRangeAt(0);
    const closest = (node, selector) => (node.closest ? node.closest(selector) : node.parentElement?.closest(selector)) ?? null;
    const marked = closest(range.startContainer, '[data-text-interaction-source]');
    const markdown = closest(range.startContainer, '._markdown_1ypvv_5,.G5Nw3G_markdown');
    const source = marked && owner.contains(marked) ? marked : markdown && owner.contains(markdown) ? markdown : owner;
    const rects = [...range.getClientRects()];
    if (!rects.length) rects.push(range.getBoundingClientRect());
    return { range, source, rects, whole: rectBounds(range.getBoundingClientRect()) };
  };
  const pluginModel = (owner, size) => {
    const parts = owner ? rangeParts(owner) : null;
    if (!parts) return null;
    const bounds = visibleBounds(owner, parts.source);
    const anchor = firstVisibleLine(parts.rects, bounds);
    const base = { bounds, anchor: anchor ?? null, whole: parts.whole, anchorValid: !!(anchor && intersects(anchor, bounds)) };
    const nativeHeight = 30, gap = 8;
    if (!(bounds.right > bounds.left) || !(bounds.bottom > bounds.top) || bounds.bottom - bounds.top < nativeHeight
      || !anchor || !intersects(anchor, bounds)) return { ...base, placement: null, nativeTop: null, nativeBottom: null };
    const above = anchor.top - gap - nativeHeight;
    const preferred = above >= bounds.top ? above : anchor.bottom + gap;
    const nativeTop = Math.max(bounds.top, Math.min(preferred, bounds.bottom - nativeHeight));
    const nativeBottom = nativeTop + nativeHeight;
    const fits = (left, top) => left >= bounds.left && left + size.width <= bounds.right && top >= bounds.top && top + size.height <= bounds.bottom
      && (top + size.height <= nativeTop || top >= nativeBottom);
    const primaryTop = above >= bounds.top ? anchor.bottom + gap : anchor.top - gap - size.height;
    const primaryLeft = Math.max(bounds.left, Math.min((anchor.left + anchor.right - size.width) / 2, bounds.right - size.width));
    const sideTop = above >= bounds.top ? anchor.top : anchor.bottom - size.height;
    const details = { ...base, above, preferred, nativeTop, nativeBottom, primary: { left: primaryLeft, top: primaryTop }, sideTop };
    if (fits(primaryLeft, primaryTop)) return { ...details, placement: { left: primaryLeft, top: primaryTop, kind: 'primary' } };
    for (const left of [anchor.right + gap, anchor.left - gap - size.width]) {
      if (fits(left, sideTop)) return { ...details, placement: { left, top: sideTop, kind: 'side' } };
    }
    for (const [top, kind] of [[nativeBottom + gap, 'below-gap'], [nativeTop - gap - size.height, 'above-gap'],
      [nativeBottom, 'touch-below'], [nativeTop - size.height, 'touch-above']]) {
      if (fits(primaryLeft, top)) return { ...details, placement: { left: primaryLeft, top, kind } };
    }
    return { ...details, placement: null };
  };
  const nativeModel = () => {
    const root = document.querySelector('[data-chat-flow]') ?? document.querySelector('[data-chat-flow-kind="assistant-step"]');
    const parts = root ? rangeParts(root) : null;
    if (!root || !parts) return null;
    const bounds = visibleBounds(root, parts.source);
    const anchor = firstVisibleLine(parts.rects, bounds);
    return { bounds, anchor: anchor ?? null, whole: parts.whole,
      valid: !!(anchor && intersects(anchor, bounds) && bounds.right > bounds.left && bounds.bottom > bounds.top) };
  };
  const placeNativeBar = () => {
    const bar = document.querySelector('[data-selection-action-bar]');
    if (!bar) return { placed: false, missing: true };
    const model = nativeModel();
    if (!model || !model.valid) { bar.hidden = true; return { placed: false, model }; }
    bar.hidden = false;
    const size = bar.getBoundingClientRect();
    const gap = 8;
    const x = (Math.max(model.anchor.left, model.bounds.left) + Math.min(model.anchor.right, model.bounds.right) - size.width) / 2;
    const above = model.anchor.top - gap - size.height;
    const below = model.anchor.bottom + gap;
    const preferred = above >= model.bounds.top ? above : below;
    const left = Math.max(model.bounds.left, Math.min(x, model.bounds.right - size.width));
    const top = Math.max(model.bounds.top, Math.min(preferred, model.bounds.bottom - size.height));
    bar.style.left = `${left}px`;
    bar.style.top = `${top}px`;
    return { placed: true, bounds: model.bounds, anchor: model.anchor, whole: model.whole, above, preferred,
      left, top, width: size.width, height: size.height, rect: { left, top, right: left + size.width, bottom: top + size.height } };
  };
  const nativeInfo = () => {
    const bar = document.querySelector('[data-selection-action-bar]');
    if (!bar) return { present: false };
    const button = bar.querySelector('button');
    if (!button) return { present: true, button: false };
    const rect = bar.getBoundingClientRect(), buttonRect = button.getBoundingClientRect();
    const hit = document.elementFromPoint(buttonRect.left + buttonRect.width / 2, buttonRect.top + buttonRect.height / 2);
    return {
      present: true, hidden: bar.hidden, display: getComputedStyle(bar).display, visibility: getComputedStyle(bar).visibility,
      bar: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
      button: { left: buttonRect.left, top: buttonRect.top, right: buttonRect.right, bottom: buttonRect.bottom, width: buttonRect.width, height: buttonRect.height },
      buttonText: button.textContent, buttonType: button.getAttribute('type'), ariaLabel: button.getAttribute('aria-label'),
      handlers: { barHasOnClick: bar.onclick !== null, buttonHasOnClick: button.onclick !== null },
      hittable: !!hit && (hit === button || button.contains(hit)), hitTag: hit ? hit.tagName : null,
      inViewport: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,
    };
  };
  let lastPopupSize = null;
  window.__i006 = {
    settle() { return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))); },
    clear() { getSelection().removeAllRanges(); },
    points({ selector, text, occurrence = 0 }) {
      const { nodes, full } = nodesOf($(selector));
      let index = -1;
      for (let i = 0; i <= occurrence; i++) {
        index = full.indexOf(text, index + 1);
        if (index < 0) throw Error('points: missing text ' + JSON.stringify(text) + ' in ' + JSON.stringify(full.slice(0, 240)));
      }
      const at = (offset, side) => {
        for (const { node, start } of nodes) {
          const stop = start + node.data.length;
          if (offset >= start && offset < stop) {
            const range = document.createRange();
            range.setStart(node, offset - start);
            range.setEnd(node, offset - start + 1);
            const box = range.getClientRects()[0] || range.getBoundingClientRect();
            if (!box || !(box.width || box.height)) throw Error('points: zero rect at ' + offset);
            return { x: side === 'start' ? box.left + box.width * 0.25 : box.left + box.width * 0.75, y: box.top + box.height / 2, left: box.left, right: box.right, top: box.top, bottom: box.bottom };
          }
        }
        throw Error('points: offset out of range ' + offset);
      };
      return { start: at(index, 'start'), end: at(index + text.length - 1, 'end') };
    },
    selectText({ selector, text, occurrence = 0, from = 0, to = undefined }) {
      const { nodes, full } = nodesOf($(selector));
      let index = -1;
      for (let i = 0; i <= occurrence; i++) {
        index = full.indexOf(text, index + 1);
        if (index < 0) throw Error('selectText: missing text ' + JSON.stringify(text) + ' in ' + JSON.stringify(full.slice(0, 240)));
      }
      const a = locate(nodes, index + from, false);
      const b = locate(nodes, index + (to === undefined ? text.length : to), true);
      getSelection().setBaseAndExtent(a.node, a.offset, b.node, b.offset);
    },
    selectElementText(selector, from = 0, to = undefined) {
      const { nodes, full } = nodesOf($(selector));
      const a = locate(nodes, from, false);
      const b = locate(nodes, to === undefined ? full.length : to, true);
      getSelection().setBaseAndExtent(a.node, a.offset, b.node, b.offset);
    },
    anchorInfo,
    popupInfo() {
      const info = anchorInfo();
      const popup = document.querySelector('.dic-selection');
      if (!popup) return { ...info, popup: null };
      const rect = popup.getBoundingClientRect();
      const button = popup.querySelector('button');
      const size = { width: rect.width, height: rect.height };
      lastPopupSize = size;
      const viewport = { width: innerWidth, height: innerHeight };
      const selection = getSelection();
      let expected = null, chatModel = null;
      if (selection && selection.rangeCount === 1 && !selection.isCollapsed) {
        const startEl = elementOf(selection.getRangeAt(0).startContainer);
        const owner = startEl?.closest('[data-chat-flow-kind="assistant-step"]') ?? null;
        if (owner) {
          chatModel = pluginModel(owner, size);
          expected = chatModel?.placement ? { left: chatModel.placement.left, top: chatModel.placement.top } : null;
        } else expected = info.visible ? popupPosition(info.visible, size, viewport) : null;
      } else expected = info.visible ? popupPosition(info.visible, size, viewport) : null;
      return {
        ...info,
        popup: {
          count: document.querySelectorAll('.dic-selection').length,
          buttonCount: popup.querySelectorAll('button').length,
          buttonText: button ? button.textContent : null,
          styleLeft: parseFloat(popup.style.left),
          styleTop: parseFloat(popup.style.top),
          rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
          expected, expectedKind: chatModel?.placement?.kind ?? null,
          chatModel: chatModel ? { bounds: chatModel.bounds, anchor: chatModel.anchor, whole: chatModel.whole,
            nativeTop: chatModel.nativeTop, nativeBottom: chatModel.nativeBottom, placement: chatModel.placement } : null,
          inViewport: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,
          hittable: (() => {
            if (!button) return false;
            const r = button.getBoundingClientRect();
            const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return !!top && (top === button || button.contains(top));
          })(),
        },
      };
    },
    editorState() {
      const dialog = document.querySelector('[role=dialog]');
      if (!dialog) return null;
      return {
        title: dialog.querySelector('.dic-title')?.textContent ?? '',
        quote: dialog.querySelector('blockquote')?.textContent ?? null,
        source: dialog.querySelector('.dic-source')?.textContent ?? null,
        note: dialog.querySelector('#dic-comment-text')?.value ?? null,
        label: dialog.querySelector('.dic-label')?.textContent ?? null,
        hint: dialog.querySelector('.dic-hint')?.textContent ?? null,
        primary: dialog.querySelector('.dic-primary')?.textContent ?? null,
        buttons: [...dialog.querySelectorAll('button')].map((button) => button.textContent),
        ui: !!dialog.closest('[data-inline-comments-ui]'),
        scrim: !!dialog.closest('.dic-scrim[popover]'),
      };
    },
    counts() {
      return {
        adds: document.querySelectorAll('.dic-selection').length,
        buttons: document.querySelectorAll('.dic-selection button').length,
        dialogs: document.querySelectorAll('[role=dialog]').length,
        writes: window.fixture.sessions.A.writes.length,
        sends: window.fixture.sends.length,
        chips: document.querySelectorAll('[data-fixture-chip]').length,
      };
    },
    fixtureState() {
      return {
        writes: window.fixture.sessions.A.writes.map((write) => ({ kind: write.kind, accepted: write.accepted, target: write.target, targets: write.targets, value: write.value, span: write.span })),
        count: window.fixture.sessions.A.writes.length,
        draft: window.fixture.sessions.A.read().draft,
        occurrences: window.fixture.sessions.A.read().occurrences.map((item) => ({ source: item.source, ref: item.ref, offset: item.offset, length: item.length, occurrenceId: item.occurrenceId })),
        sends: window.fixture.sends.length,
        chips: [...document.querySelectorAll('[data-fixture-chip]')].map((el) => ({ label: el.textContent, occurrence: el.getAttribute('data-fixture-occurrence'), source: el.getAttribute('data-fixture-chip') })),
      };
    },
    sd030Model() {
      const selection = getSelection();
      if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return null;
      const startEl = elementOf(selection.getRangeAt(0).startContainer);
      const owner = startEl?.closest('[data-chat-flow-kind="assistant-step"]') ?? null;
      const popup = document.querySelector('.dic-selection');
      const measured = popup ? popup.getBoundingClientRect() : null;
      const size = measured && measured.width && measured.height ? { width: measured.width, height: measured.height } : lastPopupSize;
      return owner && size ? pluginModel(owner, size) : null;
    },
    placeNativeBar,
    nativeInfo,
  };
}

function fixtureHostBody(React, createPortal, createRoot) {
  const host = window.fixture = { sessions: {}, slots: new Map(), effects: [], roots: [], imports: [], sends: [], listeners: { docAdd: 0, docRemove: 0, winAdd: 0, winRemove: 0 } };
  const requireThat = (ok, detail) => { if (!ok) throw Error('fixture: ' + detail); };
  const submit = (...args) => { host.sends.push(args.length); throw Error('No submit in fixture'); };
  const t = (key, args = {}) => host.strings[key].replace(/\{(\w+)\}/g, (_, k) => String(args[k]));
  const chars = (pieces) => pieces.flatMap((piece) => typeof piece === 'string' ? piece.split('') : [piece]);
  const clipboard = (cells) => cells.map((cell) => typeof cell === 'string' ? cell : cell.clipboardText).join('');
  const compact = (units) => units.reduce((parts, unit) => {
    if (typeof unit === 'string' && typeof parts.at(-1) === 'string') parts[parts.length - 1] += unit;
    else parts.push(unit);
    return parts;
  }, []);
  function session(id, seed) {
    let cells = chars(seed);
    let rev = 10;
    let phase = 'plain';
    let snap;
    let nextId = Math.max(0, ...cells.map((cell) => cell.occurrenceId || 0)) + 1;
    const writes = [];
    const listeners = new Set();
    const attachments = ['attachment:' + id];
    const snapshot = () => {
      const occurrences = [];
      let offset = 0;
      for (const unit of cells) {
        if (typeof unit === 'string') offset++;
        else { occurrences.push({ ...unit, offset, length: unit.clipboardText.length }); offset += unit.clipboardText.length; }
      }
      return { draft: clipboard(cells), occurrences, draftRev: rev, phase, attachments };
    };
    const notify = () => { for (const listener of listeners) listener(); };
    const update = () => { ++rev; snap = snapshot(); notify(); };
    snap = snapshot();
    const write = (kind, value, span) => {
      const { start, end, draftRev } = span;
      const removed = cells.slice(start, end);
      const accepted = draftRev === rev && Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start <= end && end <= cells.length
        && (kind === 'text' || phase === 'plain' || phase === 'claimed');
      writes.push({ kind, value, span: { ...span }, target: clipboard(removed), targets: removed.filter((cell) => typeof cell !== 'string').map((cell) => cell.occurrenceId), accepted, beforeRev: rev, beforeCount: snap.occurrences.length });
      if (!accepted) return false;
      const next = kind === 'text' ? value.split('') : [{ ...value, occurrenceId: nextId++ }, ...(cells[end] === ' ' ? [] : [' '])];
      cells.splice(start, end - start, ...next);
      update();
      return true;
    };
    const inputActions = { insertText: (text, span) => write('text', text, span), send: submit, submit };
    const facade = { state: { getSnapshot: () => snap }, insertReference: (ref, span) => write('reference', ref, span), focus() {}, send: submit, submit };
    const scope = {
      sessionId: id,
      get(name) {
        requireThat(name === 'conversation', 'unexpected session capability ' + name);
        return { input: { for(target) { requireThat(target === scope, 'wrong scope'); return facade; } }, send: submit, submit };
      },
    };
    const nodes = new Map(['done', 'running'].map((status) => [id + '-' + status, { kind: 'assistant-step', data: { status, finalNode: { messageId: id + '-message', seq: 12.125 } } }]));
    const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
    return {
      scope, writes, read: () => snap, parts: () => compact(cells),
      props: { sessionId: id, t, inputActions, useChat: (selector) => selector({ nodes }), useInput: (selector) => selector(React.useSyncExternalStore(subscribe, () => snap)) },
    };
  }
  function FixtureChips({ sessionId, useInput }) {
    return useInput((state) => state.occurrences).map(({ source, ref, occurrenceId, label }) => React.createElement('button', {
      key: occurrenceId, type: 'button', 'data-fixture-chip': source, 'data-fixture-occurrence': occurrenceId,
      onClick: () => {
        const ok = host.source?.name === source && host.source.openReference({ sessionId }, { ref });
        host.chipActivation = { sessionId, ref, occurrenceId, ok };
      },
    }, label));
  }
  host.registration = () => ({ id: host.pluginId, source: host.source?.name, slots: [...host.slots.keys()], imports: host.imports, react: React.version });
  window.__ModuleLoader__ = {
    load({ id, factory }) {
      requireThat(id === '@rohanawhad/dsh-inline-comments', 'wrong client id ' + id);
      host.pluginId = id;
      host.plugin = factory((name) => {
        requireThat(name === 'react', 'unexpected client import ' + name);
        host.imports.push(name);
        return React;
      });
    },
  };
  // Count scroll listeners so teardown cleanup is observable, not assumed.
  const addDoc = document.addEventListener.bind(document), remDoc = document.removeEventListener.bind(document);
  const addWin = window.addEventListener.bind(window), remWin = window.removeEventListener.bind(window);
  document.addEventListener = (type, fn, options) => { if (type === 'scroll') host.listeners.docAdd++; return addDoc(type, fn, options); };
  document.removeEventListener = (type, fn, options) => { if (type === 'scroll') host.listeners.docRemove++; return remDoc(type, fn, options); };
  window.addEventListener = (type, fn, options) => { if (type === 'scroll') host.listeners.winAdd++; return addWin(type, fn, options); };
  window.removeEventListener = (type, fn, options) => { if (type === 'scroll') host.listeners.winRemove++; return remWin(type, fn, options); };
  host.mount = ({ A = ['Draft before. '], B = ['B general feedback'] } = {}) => {
    requireThat(host.roots.length === 0, 'double mount');
    for (const [id, parts] of Object.entries({ A, B })) host.sessions[id] = session(id, parts);
    const info = (id) => ({ id, sessionId: id, cwd: '/fixture/project', cwdPath: '/fixture/project', workingDirectory: '/fixture/project', directory: '/fixture/project', root: '/fixture/project', worktreeRoot: '/fixture/project' });
    host.catalog = { byId: { A: info('A'), B: info('B') }, activeId: 'A' };
    host.plugin.apply({
      sessions: { scope: (id) => host.sessions[id]?.scope, list: { getSnapshot: () => host.catalog } },
      effect(setup) { host.effects.push(setup()); },
      locale: { bind: () => t, register(ns, dictionaries) { host.strings = dictionaries.en; return () => { host.strings = {}; }; } },
      inputTriggers: { registerSource(source) { requireThat(!host.source, 'duplicate source'); host.source = source; return () => { host.source = null; }; } },
      slots: {
        inject(name, setup) { host.effects.push(setup()); },
        register({ name, id }, view) {
          requireThat(!host.slots.has(name) && id === 'dsh-inline-comments', 'wrong slot registration');
          host.slots.set(name, view);
          return () => host.slots.delete(name);
        },
      },
      send: submit, submit,
    });
    const render = (name, el, props) => {
      const root = createRoot(el);
      const view = React.createElement(host.slots.get(name), props);
      root.render(name === 'conversation.input.dock'
        ? React.createElement(React.Fragment, null, view, createPortal(React.createElement(FixtureChips, props), el.parentElement))
        : view);
      host.roots.push(root);
    };
    render('shell.overlay', document.querySelector('[data-shell-overlay]'), { t });
    for (const id of ['A', 'B']) render('conversation.input.dock', document.querySelector('#dock-' + id), host.sessions[id].props);
  };
  host.dispose = () => {
    for (const off of host.effects.splice(0).reverse()) off();
    for (const root of host.roots.splice(0)) root.unmount();
    return { A: host.sessions.A.parts(), B: host.sessions.B.parts(), source: host.source?.name ?? null, slots: host.slots.size, roots: host.roots.length, sends: host.sends.length, listeners: { ...host.listeners } };
  };
}

const pane = ({ id, kind, content, float = false, url, label, title, marker }) => {
  const tab = `data-sidebar-right-tab="tab-${id}" data-sidebar-right-occurrence="occ-${id}"`;
  const head = float
    ? `<div data-dockkit-float-title><span ${tab}>${label}</span></div>`
    : `<div role="tab" aria-selected="true" data-dockkit-tab="tab-${id}"><span ${tab}>${label}</span></div>`;
  return `<div data-dockkit-host="${float ? 'float' : 'dock'}"><section id="${id}" data-dockkit-${float ? 'float' : 'pane'}="${id}" data-dockkit-content="tab-${id}">${head}<div ${tab}><div data-document-preview="${marker}" data-textpreview-url="${url}"><div><span data-textpreview-path data-path-label title="${title}">${label}</span></div><div data-textpreview-body>${content}</div></div></div></section></div>`;
};
const sidebar = (panes) => `<aside data-rightbar-col><div data-sidebar-right-session="A"><div data-sidebar-right-session="A" data-sidebar-right-panel="push" data-sidebar-right-open>${panes.join('')}</div></div></aside>`;
const markdownPane = ({ id, body, file = 'docs/notes.md', label = 'notes.md', float = false }) => pane({
  id, kind: 'markdown', float, marker: PREVIEW + 'markdown', url: `dsh-resource://file/session/A/${file}`, label, title: file,
  content: `<div style="height:120px"></div><div data-document-markdown>${body}</div>`,
});
const codeBody = '<div data-code-preview><div data-line-numbers="true"><div data-code-block-banner>TypeScript <button type="button">Copy</button></div><div data-code-block-content><pre><code><span class="line">const alpha = 1;</span>\n<span class="line">  return alpha + 2;</span></code></pre></div></div></div>';
const plainBody = '<div data-textpreview-plain><pre data-textpreview-page="1"><div data-textpreview-line="1">prefix middle\n</div><div data-textpreview-line="2">  second tail\n</div></pre></div>';
const glyph = (text) => `<span role="presentation">${text}</span>`;
const iconX3 = '<svg width="14" height="14" class="_linkIcon_1ypvv_94" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.5"><path d="M7.99986 14.0887C11.3626 14.0887 14.0886 11.3627 14.0886 7.99998C14.0886 4.63727 11.3626 1.91125 7.99986 1.91125C4.63715 1.91125 1.91113 4.63727 1.91113 7.99998C1.91113 11.3627 4.63715 14.0887 7.99986 14.0887Z" stroke="currentColor"></path><path d="M2.34619 8H13.6538" stroke="currentColor" stroke-linecap="square"></path><path d="M7.99976 14.0889C9.23509 14.0889 10.1743 11.3629 10.1743 8.00006C10.1743 4.63739 9.23509 1.91138 7.99976 1.91138" stroke="currentColor"></path><path d="M7.99973 14.0889C6.76445 14.0889 5.8252 11.3629 5.8252 8.00006C5.8252 4.63739 6.76445 1.91138 7.99973 1.91138" stroke="currentColor"></path></svg>';
const katexX2 = '<span class="katex"><span class="katex-mathml"><math xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msup><mi>x</mi><mn>2</mn></msup></mrow><annotation encoding="application/x-tex">x^2</annotation></semantics></math></span><span class="katex-html" aria-hidden="true"><span class="katex-base"><span class="katex-strut" style="height: 0.8141em;"></span><span class="mord"><span class="mord mathnormal">x</span><span class="msupsub"><span class="vlist-t"><span class="vlist-r"><span class="vlist" style="height: 0.8141em;"><span style="top: -3.063em; margin-right: 0.05em;"><span class="pstrut" style="height: 2.7em;"></span><span class="katex-sizing reset-size6 size3 mtight"><span class="mord mtight">2</span></span></span></span></span></span></span></span></span></span></span>';
const pdfFrame = (text) => `<section data-document-zoom-frame data-document-zoom-mode="fit-width" style="--document-zoom:1"><div data-document-zoom-scrollport><section data-pdf-preview>${text.map((t, i) => `<div data-pdf-page="${i + 1}"><div data-document-zoom-surface><canvas role="img"></canvas><div data-pdf-text><div class="textLayer">${glyph(t)}<div class="endOfContent"></div></div></div></div></div>`).join('')}</section></div><button type="button">Zoom</button></section>`;
const pdfPane = ({ id, text, file = 'docs/report.pdf', kind = 'pdf', float = false }) => pane({
  id, kind, float, marker: PREVIEW + kind, url: `dsh-resource://file/session/A/${file}`, label: file.split('/').pop(), title: file,
  content: kind === 'office' ? `<div>${pdfFrame(text)}</div>` : pdfFrame(text),
});
const longPassage = (id, words = 40) => `<p id="${id}" style="width:220px;margin:0;line-height:20px;word-break:break-word">${'passage words '.repeat(words)}</p>`;
const fixtureHtml = ({ assistant = '<p>Finished assistant passage.</p>', sidebarHtml = '', extraMain = '', extraAside = '', chatStream = true }) => `<!doctype html><html lang="en"><meta charset="utf-8"><link rel="icon" href="data:,"><title>INT-006 I-012 fixture</title><style>${CSS}</style><div id="shell"><main data-conversation-content data-conversation-session="A">${extraMain}<div id="chat-scroll" data-conversation-scroll><div id="chat-flow" data-chat-flow>${chatStream ? `<section id="assistant-row" data-chat-flow-kind="assistant-step" data-chat-node-key="A-done"><div class="_markdown_1ypvv_5" id="assistant-markdown" data-text-interaction-source="">${assistant}</div></section>` : ''}<div id="chat-pad"></div><div data-selection-action-bar hidden><button type="button" aria-label="Quote text">Quote text</button></div></div></div><div id="dock-A"></div></main><div hidden data-conversation-content data-conversation-session="B"><div id="dock-B"></div></div>${sidebarHtml}${extraAside}<div data-shell-overlay></div></div><script src="/fixture-host.js"></script><script src="/inline-comments.js"></script><script>fixture.mount({A:["Draft before. "],B:["B general feedback"]})</script></html>`;

const ALL_AUDIT = { pages: 0, requests: [], unexpected: [], failed: [], sockets: [], errors: [], console: [], sends: 0 };
let hostBundle;
let browser;
let browserPid;
let browserProfile;
let chromeVersion;
let headlessArg;

before(async () => {
  assert.equal(resolve(ROOT), process.cwd(), 'runner must be executed from the INT-006 worktree root');
  const hostEntry = [
    "import * as React from 'react';",
    "import { createPortal } from 'react-dom';",
    "import { createRoot } from 'react-dom/client';",
    `(${fixtureHostBody.toString()})(React, createPortal, createRoot);`,
  ].join('\n');
  hostBundle = (await build({
    stdin: { contents: hostEntry, resolveDir: ROOT, loader: 'js' },
    bundle: true, write: false, format: 'iife', platform: 'browser', target: 'chrome120',
    nodePaths: [nodeModules], define: { 'process.env.NODE_ENV': '"production"' },
  })).outputFiles[0].contents;
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    headless: true,
    args: [
      '--enable-automation', '--disable-background-networking', '--disable-component-update', '--disable-sync',
      '--disable-default-apps', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--no-first-run',
      '--host-resolver-rules=MAP * ~NOTFOUND',
    ],
  });
  chromeVersion = await browser.version();
  const cdp = await browser.newBrowserCDPSession();
  const processInfo = await cdp.send('SystemInfo.getProcessInfo');
  browserPid = processInfo.processInfo.find((entry) => entry.type === 'browser').id;
  const commandLine = await cdp.send('Browser.getBrowserCommandLine');
  const profileArg = commandLine.arguments.find((arg) => arg.startsWith('--user-data-dir='));
  browserProfile = profileArg ? profileArg.slice('--user-data-dir='.length) : undefined;
  headlessArg = commandLine.arguments.find((arg) => arg === '--headless' || arg === '--headless=new');
  await cdp.detach();
  assert.ok(browserPid > 0, 'browser pid must be observable');
  assert.ok(browserProfile && existsSync(browserProfile), 'browser profile must exist while running');
  assert.ok(headlessArg, 'Chrome must attest headless mode');
  console.log('I012_ENV', JSON.stringify({
    node: process.version, chrome: chromeVersion, headlessArg, playwright: playwrightVersion, react: reactVersion, reactDom: reactDomVersion,
    clientSha, sealedClientSha: process.env.INT006_CLIENT_SHA256, pins: pinOk, fixtureDeps: { path: FIXTURE_DEPS, tree: fixtureTree, files: manifestLines.length },
    origin: ORIGIN, offline: true, serviceWorkers: 'block', servers: 0, worktree: ROOT, browserPid,
    envNames: Object.keys(process.env).filter((name) => /^(INT006_|CHROME_BIN$|npm_config_)/.test(name)).sort(),
  }));
});

after(async () => {
  if (browser) {
    await browser.close();
    assert.equal(browser.isConnected(), false, 'browser must be closed');
  }
  const alive = browserPid ? spawnSync('/bin/ps', ['-p', String(browserPid), '-o', 'pid=']).status === 0 : false;
  const profileExists = browserProfile ? existsSync(browserProfile) : false;
  console.log('I012_CLEANUP', JSON.stringify({
    browserClosed: browser ? !browser.isConnected() : true, browserPid, pidAlive: alive, profileCaptured: !!browserProfile,
    profileRemoved: !profileExists, pages: ALL_AUDIT.pages, sends: ALL_AUDIT.sends,
    unexpectedRequests: ALL_AUDIT.unexpected.length, failedRequests: ALL_AUDIT.failed.length, sockets: ALL_AUDIT.sockets.length,
    pageErrors: ALL_AUDIT.errors.length, consoleWarningsErrors: ALL_AUDIT.console.length,
  }));
  assert.equal(alive, false, 'browser process must be gone after close');
  assert.equal(profileExists, false, 'browser profile must be removed after close');
  assert.deepEqual(ALL_AUDIT.unexpected, [], 'no unexpected requests across all pages');
  assert.deepEqual(ALL_AUDIT.failed, [], 'no failed requests across all pages');
  assert.deepEqual(ALL_AUDIT.sockets, [], 'no WebSockets across all pages');
  assert.deepEqual(ALL_AUDIT.errors, [], 'no page errors across all pages');
  assert.deepEqual(ALL_AUDIT.console, [], 'no console warnings/errors across all pages');
  assert.equal(ALL_AUDIT.sends, 0, 'no Send may occur in this offline gate');
});

async function openFixture(t, { label, assistant, sidebarHtml = '', extraMain = '', extraAside = '', chatStream = true }) {
  assert.ok(browser, 'browser must be started');
  const html = fixtureHtml({ assistant, sidebarHtml, extraMain, extraAside, chatStream });
  const audit = { requests: [], unexpected: [], failed: [], sockets: [], errors: [], console: [] };
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1200 }, reducedMotion: 'reduce', serviceWorkers: 'block', offline: true,
  });
  const routes = new Map([
    ['/', ['text/html; charset=utf-8', html]],
    ['/fixture-host.js', ['application/javascript; charset=utf-8', Buffer.from(hostBundle)]],
    ['/inline-comments.js', ['application/javascript; charset=utf-8', clientBytes]],
  ]);
  await context.route('**/*', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
    const allowed = request.method() === 'GET' && url.origin === ORIGIN && !url.search && routes.get(url.pathname);
    if (!allowed) {
      audit.unexpected.push([request.method(), url.origin, url.pathname]);
      return route.abort('blockedbyclient');
    }
    audit.requests.push(url.pathname);
    return route.fulfill({ status: 200, contentType: allowed[0], body: allowed[1] });
  });
  await context.routeWebSocket('**/*', (ws) => {
    audit.sockets.push(new URL(ws.url()).origin);
    ws.close();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', (error) => audit.errors.push(error.stack ?? error.message));
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) audit.console.push({ type: message.type(), msg: message.text() });
  });
  page.on('requestfailed', (request) => {
    const url = new URL(request.url());
    audit.failed.push([url.pathname, request.failure()?.errorText]);
  });
  await page.goto(ORIGIN + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.fixture?.plugin);
  await page.addScriptTag({ content: `(${installHelpers.toString()})();` });
  let closed = false;
  const handle = {
    page, context, audit,
    async close() {
      if (closed) return;
      closed = true;
      const beforeClose = await page.evaluate(() => ({
        sends: window.fixture.sends.length,
        plugin: window.fixture.registration(),
      })).catch(() => null);
      await context.close();
      const sends = beforeClose?.sends ?? 0;
      ALL_AUDIT.pages++;
      ALL_AUDIT.sends += sends;
      ALL_AUDIT.requests.push(...audit.requests);
      ALL_AUDIT.unexpected.push(...audit.unexpected.map((entry) => [label, ...entry]));
      ALL_AUDIT.failed.push(...audit.failed.map((entry) => [label, ...entry]));
      ALL_AUDIT.sockets.push(...audit.sockets);
      ALL_AUDIT.errors.push(...audit.errors.map((error) => [label, error]));
      ALL_AUDIT.console.push(...audit.console.map((entry) => [label, entry]));
      console.log('I012_PAGE', JSON.stringify({
        label, requests: audit.requests, unexpected: audit.unexpected, failed: audit.failed, sockets: audit.sockets,
        errors: audit.errors, console: audit.console, sends, serviceWorkersBlocked: 'block', host: beforeClose?.plugin ?? null,
      }));
      assert.deepEqual(audit.unexpected, [], label + ': unexpected requests');
      assert.deepEqual(audit.failed, [], label + ': failed requests');
      assert.deepEqual(audit.sockets, [], label + ': unexpected websockets');
      assert.deepEqual(audit.errors, [], label + ': page errors');
      assert.deepEqual(audit.console, [], label + ': console warnings/errors');
      assert.equal(sends, 0, label + ': Send must not be called');
      for (const path of ['/', '/fixture-host.js', '/inline-comments.js']) assert.ok(audit.requests.includes(path), label + ': missing fixture request ' + path);
      assert.equal(await context.serviceWorkers().length, 0, label + ': no service worker');
    },
  };
  t.after(() => handle.close());
  return handle;
}

const settle = (page) => page.evaluate(() => window.__i006.settle());
async function dragBetween(page, from, to) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 5; i++) await page.mouse.move(from.x + (to.x - from.x) * i / 5, from.y + (to.y - from.y) * i / 5);
  await page.mouse.up();
  await settle(page);
}
async function dragText(page, { selector, text, occurrence = 0 }) {
  const points = await page.evaluate(({ selector, text, occurrence }) => window.__i006.points({ selector, text, occurrence }), { selector, text, occurrence });
  await dragBetween(page, points.start, points.end);
  return page.evaluate(() => getSelection().toString());
}
async function waitAdd(page, count = 1, timeout = 3000) {
  await page.waitForFunction((expected) => document.querySelectorAll('.dic-selection button').length === expected, count, { timeout }).catch(() => {});
  return page.locator('.dic-selection button').count();
}
async function waitNoPopup(page, timeout = 1500) {
  await page.waitForFunction(() => document.querySelectorAll('.dic-selection, [role=dialog]').length === 0, null, { timeout }).catch(() => {});
  return page.locator('.dic-selection, [role=dialog]').count();
}
async function wheel(page, selector, deltaY) {
  const box = await page.locator(selector).boundingBox();
  assert.ok(box, 'scroll target box: ' + selector);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, deltaY);
  await settle(page);
  await page.waitForTimeout(60);
}
async function fixtureState(page) {
  return page.evaluate(() => window.__i006.fixtureState());
}
async function assertPopup(page, label = 'popup') {
  const info = await page.evaluate(() => window.__i006.popupInfo());
  assert.ok(info.popup, label + ': Add popup must be present');
  assert.equal(info.popup.count, 1, label + ': exactly one Add popup');
  assert.equal(info.popup.buttonCount, 1, label + ': exactly one Add button');
  assert.equal(info.popup.buttonText, 'Add comment', label + ': Add label');
  assert.ok(info.popup.inViewport, label + ': Add popup visible in viewport');
  assert.ok(info.popup.hittable, label + ': Add button hittable at its center');
  return info;
}
async function assertPopupAtExpected(page, label = 'popup', tolerance = 1.5) {
  const info = await assertPopup(page, label);
  assert.ok(info.visible, label + ': visible selection anchor');
  assert.ok(info.popup.expected, label + ': expected popup position');
  assert.ok(Math.abs(info.popup.styleLeft - info.popup.expected.left) <= tolerance,
    label + ': Add left ' + info.popup.styleLeft + ' vs expected ' + info.popup.expected.left);
  assert.ok(Math.abs(info.popup.styleTop - info.popup.expected.top) <= tolerance,
    label + ': Add top ' + info.popup.styleTop + ' vs expected ' + info.popup.expected.top);
  return info;
}
async function openEditor(page, label) {
  const before = await fixtureState(page);
  assert.equal(await page.locator('.dic-selection button').count(), 1, label + ': exactly one Add before click');
  await page.locator('.dic-selection button').click();
  await page.getByRole('dialog').waitFor({ state: 'visible' });
  await settle(page);
  const editor = await page.evaluate(() => window.__i006.editorState());
  const after = await fixtureState(page);
  assert.equal(after.count, before.count, label + ': editor opens with zero draft writes');
  assert.equal(after.draft, before.draft, label + ': editor opens with draft unchanged');
  assert.equal(after.sends, 0, label + ': editor opens with zero sends');
  return { editor, before, after };
}
async function cancelEditor(page) {
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'detached' }).catch(() => {});
  await settle(page);
  await page.evaluate(() => window.__i006.clear());
  await settle(page);
}
async function saveNote(page, note) {
  await page.locator('#dic-comment-text').fill(note);
  const beforeClick = await fixtureState(page);
  await page.locator('[role=dialog] .dic-primary').click();
  await page.getByRole('dialog').waitFor({ state: 'detached' }).catch(() => {});
  await settle(page);
  const after = await fixtureState(page);
  assert.equal(beforeClick.sends, 0, 'no Send before Save');
  assert.equal(after.sends, 0, 'Save never sends');
  return { beforeClick, after };
}
const near = (a, b, tolerance = 2) => Math.abs(a - b) <= tolerance;
const slot = (offset, width, height, top = 20) => ({ x: 100, y: top + offset * (height || 1) + 4 });
const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const insideBounds = (rect, bounds) => rect.left >= bounds.left - 0.5 && rect.right <= bounds.right + 0.5
  && rect.top >= bounds.top - 0.5 && rect.bottom <= bounds.bottom + 0.5;
async function positionChat(page, selector, y) {
  await page.evaluate(({ selector, y }) => {
    const scroll = document.querySelector('#chat-scroll'), target = document.querySelector(selector);
    const rb = scroll.getBoundingClientRect(), tb = target.getBoundingClientRect();
    scroll.scrollTop += tb.top - rb.top - y;
  }, { selector, y });
  await settle(page);
  await page.waitForTimeout(60);
}

test('I-012 environment: pins, sealed client, fixture-deps and headless Chrome receipts', () => {
  assert.equal(pinOk.length, 2);
  assert.equal(clientSha, process.env.INT006_CLIENT_SHA256);
  assert.equal(fixtureTree, EXPECTED_FIXTURE_TREE);
  assert.equal(manifestLines.length, 86);
  console.log('I012_SEALS', JSON.stringify({
    pins: pinOk, clientSha, expectedClientSha: process.env.INT006_CLIENT_SHA256,
    fixtureDepsTree: fixtureTree, fixtureDepsFiles: manifestLines.length, fixtureDepsPath: FIXTURE_DEPS,
    fixtureShapes: 'chat assistant row with data-text-interaction-source Markdown root, chat column/conversation-scroll and fixture native [data-selection-action-bar] Quote text bar (measured 30px), sidebar Markdown dock+float, code, plain, PDF/Office zoom-scrollport, real built client/draft bridge; SD-030 v8 left-edge whole-math/chip and glyph-start/descendant-overflow cases',
  }));
});

test('UC-037 chat scroll: one Add tracks visible selection, editor exact quote, zero pre-Save writes/sends', async (t) => {
  const h = await openFixture(t, { label: 'chat-scroll', assistant: '<div style="height:200px"></div>' + longPassage('chat-passage', 60) });
  const { page } = h;
  const selected = await dragText(page, { selector: '#chat-passage', text: 'passage words passage words passage words passage words' });
  assert.ok(selected.length > 40, 'real pointer drag produced a multi-line selection: ' + JSON.stringify(selected));
  assert.equal(await waitAdd(page, 1), 1, 'chat drag offers exactly one Add');
  const initial = await assertPopupAtExpected(page, 'chat initial');
  const before = await fixtureState(page);
  assert.equal(before.count, 0, 'zero draft writes with pending Add');
  assert.equal(before.sends, 0, 'zero sends with pending Add');
  assert.equal(await page.locator('.dic-selection').count(), 1, 'exactly one pending overlay');

  await wheel(page, '#chat-scroll', -30);
  await wheel(page, '#chat-scroll', 45);
  const moved = await assertPopupAtExpected(page, 'chat after scroll');
  assert.equal(await page.locator('.dic-selection').count(), 1, 'still one pending overlay after scroll');
  const selection = await page.evaluate(() => ({ text: getSelection().toString(), bounds: window.__i006.anchorInfo() }));
  assert.equal(selection.text, selected, 'native selection unchanged by scroll');
  assert.ok(moved.visible, 'scrolled selection still visible');
  assert.ok(moved.visible.top >= initial.visible.top - 120 && moved.visible.top <= initial.visible.top + 120, 'selection moved within scroll range');
  assert.ok(near(moved.popup.rect.left - initial.popup.rect.left, moved.visible.left - initial.visible.left, 2), 'Add left tracks selection delta');
  assert.ok(near(moved.popup.rect.top - initial.popup.rect.top, moved.visible.top - initial.visible.top, 2), 'Add top tracks selection delta');
  const afterScroll = await fixtureState(page);
  assert.equal(afterScroll.count, 0, 'scroll writes nothing');
  assert.equal(afterScroll.sends, 0, 'scroll sends nothing');
  assert.equal(await page.locator('.dic-selection button').count(), 1, 'exactly one Add after scroll');

  const opened = await openEditor(page, 'chat');
  assert.equal(opened.editor.title, 'Comment on selection');
  assert.equal(opened.editor.quote, selected.trim(), 'editor carries the exact native quote');
  assert.equal(opened.editor.source, null, 'assistant selection has no source line');
  assert.equal(opened.editor.primary, 'Add comment');
  assert.equal(opened.before.count, 0, 'zero writes before Save');
  assert.equal(opened.before.sends, 0, 'zero sends before Save');
  const saved = await saveNote(page, 'Chat scroll note.');
  assert.equal(saved.beforeClick.count, 0, 'still zero writes at Save click');
  assert.equal(saved.after.count, 1, 'Save writes exactly once');
  assert.equal(saved.after.writes[0].kind, 'reference');
  assert.equal(saved.after.writes[0].accepted, true);
  assert.equal(saved.after.sends, 0, 'Save does not send');
  assert.equal(saved.after.occurrences.length, 1, 'one chip occurrence');
  assert.equal(saved.after.chips.length, 1, 'one rendered chip');
  console.log('I012_CHAT_SCROLL', JSON.stringify({ selected, initialAnchor: initial.visible, movedAnchor: moved.visible, initialAdd: initial.popup.rect, movedAdd: moved.popup.rect, writes: saved.after.count, sends: saved.after.sends }));
});

test('UC-037 same-task scroll + non-plugin mutation keeps the pending Add and restores after scroll-back', async (t) => {
  const h = await openFixture(t, { label: 'scroll-mutation', assistant: '<div style="height:200px"></div>' + longPassage('chat-passage', 60) });
  const { page } = h;
  const selected = await dragText(page, { selector: '#chat-passage', text: 'passage words passage words passage words passage words' });
  assert.equal(await waitAdd(page, 1), 1, 'chat drag offers one Add');
  const initial = await assertPopupAtExpected(page, 'scroll+mutation initial');
  const startTop = await page.evaluate(() => document.querySelector('#chat-scroll').scrollTop);
  // MutationObserver runs as a microtask before the scroll rAF placement callback. A DOM mutation in
  // the same task must not turn the pre-scroll anchor into a dismissal.
  const task = await page.evaluate(() => {
    const scroll = document.querySelector('#chat-scroll');
    scroll.scrollTop += 12;
    const marker = document.createElement('div');
    marker.id = 'unrelatedMutation';
    marker.textContent = 'unrelated mutation';
    document.querySelector('#chat-flow').append(marker);
    return { top: scroll.scrollTop, marker: !!document.getElementById('unrelatedMutation') };
  });
  assert.equal(task.marker, true, 'same-task non-plugin mutation appended');
  assert.ok(task.top > startTop, 'scroll moved in the same task');
  await settle(page);
  await page.waitForTimeout(120);
  assert.equal(await page.locator('.dic-selection').count(), 1, 'pending survives scroll + same-task mutation');
  assert.equal(await page.locator('.dic-selection button').count(), 1, 'exactly one Add survives');
  const moved = await assertPopupAtExpected(page, 'scroll + same-task mutation');
  const selection = await page.evaluate(() => ({ text: getSelection().toString(), anchor: window.__i006.anchorInfo() }));
  assert.equal(selection.text, selected, 'native selection unchanged by scroll + mutation');
  assert.ok(near(moved.popup.rect.top, initial.popup.rect.top - (task.top - startTop), 3), 'Add tracks the scroll delta');
  const afterTask = await fixtureState(page);
  assert.equal(afterTask.count, 0, 'scroll + mutation writes nothing');
  assert.equal(afterTask.sends, 0, 'scroll + mutation sends nothing');
  await page.evaluate((top) => { document.querySelector('#chat-scroll').scrollTop = top; }, startTop);
  await settle(page);
  await page.waitForTimeout(120);
  assert.equal(await waitAdd(page, 1), 1, 'scroll-back restores one Add');
  const restored = await assertPopupAtExpected(page, 'scroll+mutation restored');
  assert.ok(near(restored.popup.rect.left, initial.popup.rect.left, 2) && near(restored.popup.rect.top, initial.popup.rect.top, 2), 'Add restored at the original anchor');
  // Same-task mutation while the scroll takes the passage wholly offscreen must hide, not dismiss.
  await page.evaluate(() => {
    const scroll = document.querySelector('#chat-scroll');
    scroll.scrollTop = 10000;
    const marker = document.createElement('div');
    marker.textContent = 'offscreen mutation';
    document.querySelector('#chat-flow').append(marker);
  });
  await settle(page);
  await page.waitForTimeout(120);
  assert.equal(await page.locator('.dic-selection').count(), 0, 'offscreen Add hidden after scroll + mutation');
  const hiddenState = await fixtureState(page);
  assert.equal(hiddenState.count, 0, 'hidden scroll + mutation writes nothing');
  assert.equal(hiddenState.sends, 0, 'hidden scroll + mutation sends nothing');
  await page.evaluate((top) => { document.querySelector('#chat-scroll').scrollTop = top; }, startTop);
  await settle(page);
  await page.waitForTimeout(120);
  assert.equal(await waitAdd(page, 1), 1, 'offscreen scroll-back restores one Add');
  const restoredOffscreen = await assertPopupAtExpected(page, 'offscreen restored');
  assert.ok(near(restoredOffscreen.popup.rect.left, initial.popup.rect.left, 2) && near(restoredOffscreen.popup.rect.top, initial.popup.rect.top, 2), 'Add restored after offscreen scroll-back');
  console.log('I012_SCROLL_MUTATION', JSON.stringify({ selected, startTop, taskTop: task.top, writes: hiddenState.count, sends: hiddenState.sends }));
});

test('UC-037 non-scroll clip mutation reconciles Add placement instead of leaving a stale Add', async (t) => {
  const h = await openFixture(t, {
    label: 'clip-mutation',
    assistant: longPassage('chat-passage', 60),
    sidebarHtml: sidebar([markdownPane({ id: 'A-md', body: longPassage('md-passage', 60) })]),
  });
  const { page } = h;
  const selected = await dragText(page, { selector: '#md-passage', text: 'passage words passage words passage words passage words' });
  assert.equal(await waitAdd(page, 1), 1, 'one Add before clip mutation');
  const before = await assertPopupAtExpected(page, 'clip-mutation before');
  // Style-only clip change, no scroll event: the selected passage is clipped out of the preview body.
  await page.evaluate(() => {
    const body = document.querySelector('#A-md [data-textpreview-body]');
    window.__savedClipHeight = body.style.height;
    body.style.height = '20px';
  });
  await settle(page);
  await page.waitForTimeout(120);
  assert.equal(await waitNoPopup(page, 1000), 0, 'Add hides after non-scroll clip mutation');
  assert.equal(await page.locator('.dic-selection').count(), 0, 'no stale Add painted after clip mutation');
  const hiddenState = await fixtureState(page);
  assert.equal(hiddenState.count, 0, 'clip mutation writes nothing');
  assert.equal(hiddenState.sends, 0, 'clip mutation sends nothing');
  assert.equal(await page.evaluate(() => getSelection().toString()), selected, 'pending selection retained while hidden');
  await page.evaluate(() => {
    const body = document.querySelector('#A-md [data-textpreview-body]');
    body.style.height = window.__savedClipHeight;
    delete window.__savedClipHeight;
  });
  await settle(page);
  await page.waitForTimeout(120);
  assert.equal(await waitAdd(page, 1), 1, 'Add restores when the non-scroll clip is reverted');
  const restored = await assertPopupAtExpected(page, 'clip-mutation restored');
  assert.ok(near(restored.popup.rect.left, before.popup.rect.left, 2) && near(restored.popup.rect.top, before.popup.rect.top, 2), 'Add restored at original anchor');
  const restoredState = await fixtureState(page);
  assert.equal(restoredState.count, 0, 'restore writes nothing');
  assert.equal(restoredState.sends, 0, 'restore sends nothing');
  console.log('I012_CLIP_MUTATION', JSON.stringify({ selected, writes: hiddenState.count, sends: hiddenState.sends }));
});

test('UC-038 preview body scroll: Markdown code and plain keep one Add, with dock/float owners', async (t) => {
  const markdown = longPassage('md-passage', 60);
  const h = await openFixture(t, {
    label: 'preview-scroll',
    sidebarHtml: sidebar([
      markdownPane({ id: 'A-md', body: markdown }),
      markdownPane({ id: 'A-float', body: longPassage('float-passage', 60), float: true, file: 'docs/float.md', label: 'float.md' }),
      pane({ id: 'A-code', kind: 'code', marker: PREVIEW + 'code', url: 'dsh-resource://file/session/A/src/steps.ts', label: 'steps.ts', title: 'src/steps.ts', content: '<div style="height:120px"></div>' + codeBody + '<div style="height:400px"></div>' }),
      pane({ id: 'A-text', kind: 'text', marker: PREVIEW + 'text', url: 'dsh-resource://file/session/A/data/one.txt', label: 'one.txt', title: 'data/one.txt', content: '<div style="height:120px"></div>' + plainBody + '<div style="height:400px"></div>' }),
    ]),
    extraAside: '<aside id="unrelated-scroll" style="position:absolute;left:4px;top:4px;width:40px;height:20px;overflow:auto"><div style="height:400px"></div></aside>',
  });
  const { page } = h;
  const drags = [
    { label: 'markdown dock', scroll: '#A-md [data-textpreview-body]', select: '#md-passage', text: 'passage words passage words passage words passage words', source: 'Source: notes.md' },
    { label: 'markdown float', scroll: '#A-float [data-textpreview-body]', select: '#float-passage', text: 'passage words passage words passage words passage words', source: 'Source: float.md' },
    { label: 'code dock', scroll: '#A-code [data-textpreview-body]', select: '#A-code code', text: 'const alpha', source: 'Source: src/steps.ts:1' },
    { label: 'plain dock', scroll: '#A-text [data-textpreview-body]', select: '#A-text [data-textpreview-line="2"]', text: 'second ta', source: 'Source: data/one.txt:2' },
  ];
  let chips = 0;
  for (const item of drags) {
    await page.evaluate(() => window.__i006.clear());
    await settle(page);
    await waitNoPopup(page);
    const selected = await dragText(page, { selector: item.select, text: item.text });
    assert.equal(selected, item.text, item.label + ': real drag quote');
    assert.equal(await waitAdd(page, 1), 1, item.label + ': one Add after drag');
    const initial = await assertPopupAtExpected(page, item.label + ' initial');
    const beforeScroll = await fixtureState(page);
    assert.equal(beforeScroll.count, chips, item.label + ': no write before scroll');
    assert.equal(beforeScroll.sends, 0, item.label + ': no Send before scroll');
    await wheel(page, item.scroll, -8);
    await wheel(page, item.scroll, 22);
    const moved = await assertPopup(page, item.label + ' scrolled');
    const afterScroll = await fixtureState(page);
    assert.equal(afterScroll.count, beforeScroll.count, item.label + ': scroll writes nothing');
    assert.equal(afterScroll.sends, 0, item.label + ': scroll sends nothing');
    assert.equal(afterScroll.draft, beforeScroll.draft, item.label + ': draft unchanged by scroll');
    assert.equal(await page.locator('.dic-selection').count(), 1, item.label + ': no duplicate overlay');
    assert.equal(await page.locator('.dic-selection button').count(), 1, item.label + ': exactly one Add');
    assert.equal(moved.text, selected, item.label + ': native selection unchanged by scroll');
    const deltaAnchor = moved.visible ? moved.visible.top - initial.visible.top : NaN;
    assert.ok(Number.isFinite(deltaAnchor), item.label + ': visible anchor after scroll');
    assert.ok(near(moved.popup.rect.top - initial.popup.rect.top, deltaAnchor, 2), item.label + ': Add top tracks anchor delta');
    // Unrelated scroll leaves the pending action untouched.
    const boxBefore = moved.popup.rect;
    await wheel(page, '#unrelated-scroll', 120);
    const unrelated = await assertPopup(page, item.label + ' unrelated scroll');
    assert.equal(unrelated.text, selected, item.label + ': unrelated scroll leaves selection');
    assert.ok(near(unrelated.popup.rect.left, boxBefore.left, 1) && near(unrelated.popup.rect.top, boxBefore.top, 1), item.label + ': unrelated scroll leaves Add anchored');
    const opened = await openEditor(page, item.label);
    assert.equal(opened.editor.quote, selected, item.label + ': exact editor quote');
    assert.equal(opened.editor.source, item.source, item.label + ': exact source');
    const saved = await saveNote(page, 'Note for ' + item.label);
    chips += 1;
    assert.equal(saved.beforeClick.count, chips - 1, item.label + ': zero writes before Save');
    assert.equal(saved.after.count, chips, item.label + ': exactly one write per Save');
    assert.equal(saved.after.sends, 0, item.label + ': no Send');
    assert.equal(saved.after.chips.length, chips, item.label + ': one chip per Save');
    console.log('I012_PREVIEW_SCROLL', JSON.stringify({ label: item.label, selected, initialAnchor: initial.visible, movedAnchor: moved.visible, addBefore: initial.popup.rect, addAfter: moved.popup.rect, source: opened.editor.source }));
  }
});

test('UC-038 PDF zoom-scrollport in dock and float: scroll keeps Add identity, source and no dismissal', async (t) => {
  const h = await openFixture(t, {
    label: 'pdf-scroll',
    sidebarHtml: sidebar([
      pdfPane({ id: 'A-pdf', text: ['First page text', 'Second page alpha', 'Third page tail', 'Fourth page', 'Fifth page', 'Sixth page'] }),
      pdfPane({ id: 'A-pdf-float', float: true, text: ['Float first', 'Float second alpha', 'Float third', 'Float fourth', 'Float fifth', 'Float sixth'], file: 'docs/float.pdf' }),
    ]),
  });
  const { page } = h;
  for (const [label, rootId, text] of [['pdf dock', '#A-pdf', 'Second page alpha'], ['pdf float', '#A-pdf-float', 'Float second alpha']]) {
    await page.evaluate(() => window.__i006.clear());
    await settle(page);
    await waitNoPopup(page);
    const selected = await dragText(page, { selector: rootId + ' [data-pdf-page="2"] .textLayer', text, occurrence: 0 });
    assert.equal(selected, text, label + ': real glyph drag quote');
    assert.equal(await waitAdd(page, 1), 1, label + ': one Add');
    const initial = await assertPopup(page, label + ' initial');
    const before = await fixtureState(page);
    await wheel(page, rootId + ' [data-document-zoom-scrollport]', 30);
    const moved = await assertPopup(page, label + ' scrolled');
    const after = await fixtureState(page);
    assert.equal(after.count, before.count, label + ': scroll writes nothing');
    assert.equal(after.sends, 0, label + ': scroll sends nothing');
    assert.equal(await page.locator('.dic-selection').count(), 1, label + ': no duplicate UI');
    assert.equal(await page.locator('.dic-selection button').count(), 1, label + ': one Add after scroll');
    assert.equal(moved.text, selected, label + ': native selection preserved through PDF scroll');
    const opened = await openEditor(page, label);
    assert.equal(opened.editor.quote, selected, label + ': exact PDF quote in editor');
    assert.equal(opened.editor.source, label === 'pdf dock' ? 'Source: report.pdf' : 'Source: float.pdf', label + ': filename-only PDF source');
    const saved = await saveNote(page, label + ' note');
    assert.equal(saved.after.sends, 0, label + ': no Send');
    assert.equal(saved.after.chips.length, label === 'pdf dock' ? 1 : 2, label + ': chip saved');
    console.log('I012_PDF_SCROLL', JSON.stringify({ label, selected, initialAnchor: initial.visible, movedAnchor: moved.visible, source: opened.editor.source }));
  }
});

test('UC-038 Office zoom-scrollport in dock and float: scroll keeps Add identity and source', async (t) => {
  const h = await openFixture(t, {
    label: 'office-scroll',
    sidebarHtml: sidebar([
      pdfPane({ id: 'A-office', kind: 'office', file: 'docs/deck.docx', text: ['Office first', 'Office second alpha', 'Office third', 'Office fourth', 'Office fifth', 'Office sixth'] }),
      pdfPane({ id: 'A-office-float', kind: 'office', float: true, file: 'docs/deck-float.docx', text: ['Float office first', 'Float office second alpha', 'Float office third', 'Float office fourth', 'Float office fifth'] }),
    ]),
  });
  const { page } = h;
  for (const [label, rootId, text, expectedSource] of [
    ['office dock', '#A-office', 'Office second alpha', 'Source: deck.docx'],
    ['office float', '#A-office-float', 'Float office second alpha', 'Source: deck-float.docx'],
  ]) {
    await page.evaluate(() => window.__i006.clear());
    await settle(page);
    await waitNoPopup(page);
    const selected = await dragText(page, { selector: rootId + ' [data-pdf-page="2"] .textLayer', text, occurrence: 0 });
    assert.equal(selected, text, label + ': real glyph drag quote');
    assert.equal(await waitAdd(page, 1), 1, label + ': one Add');
    const initial = await assertPopup(page, label + ' initial');
    const before = await fixtureState(page);
    await wheel(page, rootId + ' [data-document-zoom-scrollport]', 30);
    const moved = await assertPopup(page, label + ' scrolled');
    const after = await fixtureState(page);
    assert.equal(after.count, before.count, label + ': scroll writes nothing');
    assert.equal(after.sends, 0, label + ': scroll sends nothing');
    assert.equal(await page.locator('.dic-selection').count(), 1, label + ': no duplicate UI');
    assert.equal(moved.text, selected, label + ': native selection preserved');
    const opened = await openEditor(page, label);
    assert.equal(opened.editor.quote, selected, label + ': exact Office quote in editor');
    assert.equal(opened.editor.source, expectedSource, label + ': filename-only Office source');
    await cancelEditor(page);
    console.log('I012_OFFICE_SCROLL', JSON.stringify({ label, selected, initialAnchor: initial.visible, movedAnchor: moved.visible, source: opened.editor.source }));
  }
});

test('UC-039 offscreen hide and restore: chat, preview and PDF scrollport retain the same pending action', async (t) => {
  const h = await openFixture(t, {
    label: 'offscreen',
    assistant: '<div style="height:40px"></div>' + longPassage('chat-passage', 80),
    sidebarHtml: sidebar([
      markdownPane({ id: 'A-md', body: '<div style="height:40px"></div>' + longPassage('md-passage', 80) }),
      pdfPane({ id: 'A-pdf', text: ['First page text', 'Second page alpha', 'Third page tail', 'Fourth page', 'Fifth page', 'Sixth page'] }),
    ]),
  });
  const { page } = h;
  const cases = [
    { label: 'chat', select: '#chat-passage', scroll: '#chat-scroll', text: 'passage words passage words passage words passage words', quote: 'passage words passage words passage words passage words' },
    { label: 'preview', select: '#md-passage', scroll: '#A-md [data-textpreview-body]', text: 'passage words passage words passage words passage words', quote: 'passage words passage words passage words passage words' },
  ];
  for (const item of cases) {
    await page.evaluate(() => window.__i006.clear());
    await settle(page);
    await waitNoPopup(page);
    const selected = await dragText(page, { selector: item.select, text: item.text });
    assert.ok(selected.length > 0, item.label + ': real drag selected');
    assert.equal(await waitAdd(page, 1), 1, item.label + ': one Add before scroll');
    const initial = await assertPopup(page, item.label + ' initial');
    const before = await fixtureState(page);
    await wheel(page, item.scroll, 1500);
    await page.waitForTimeout(120);
    const hidden = await page.evaluate(() => window.__i006.counts());
    assert.equal(hidden.adds, 0, item.label + ': offscreen Add unmounted');
    assert.equal(hidden.buttons, 0, item.label + ': offscreen Add not clickable');
    assert.equal(hidden.dialogs, 0, item.label + ': offscreen opens no editor');
    assert.equal(hidden.writes, before.count, item.label + ': offscreen writes nothing');
    assert.equal(hidden.sends, 0, item.label + ': offscreen sends nothing');
    const retained = await page.evaluate(() => ({ text: getSelection().toString(), visible: window.__i006.anchorInfo().visible }));
    assert.equal(retained.text, selected, item.label + ': pending selection retained offscreen');
    assert.equal(retained.visible, null, item.label + ': no visible anchor offscreen');
    await wheel(page, item.scroll, -1500);
    await page.waitForTimeout(120);
    assert.equal(await waitAdd(page, 1), 1, item.label + ': scroll-back restores one Add');
    const restored = await assertPopupAtExpected(page, item.label + ' restored');
    assert.equal(restored.text, selected, item.label + ': restored Add keeps same selection');
    assert.ok(near(restored.popup.rect.left, initial.popup.rect.left, 2) && near(restored.popup.rect.top, initial.popup.rect.top, 2), item.label + ': restored Add at original anchor');
    const still = await fixtureState(page);
    assert.equal(still.count, before.count, item.label + ': restore writes nothing');
    assert.equal(still.sends, 0, item.label + ': restore sends nothing');
    const opened = await openEditor(page, item.label + ' restore');
    assert.equal(opened.editor.quote, item.quote, item.label + ': restored editor carries the same exact quote');
    await cancelEditor(page);
    console.log('I012_OFFSCREEN_RESTORE', JSON.stringify({ label: item.label, selected, initialAnchor: initial.visible, restoredAnchor: restored.visible }));
  }
  // PDF page scrolled wholly out then restored.
  await page.evaluate(() => window.__i006.clear());
  await settle(page);
  await waitNoPopup(page);
  const selected = await dragText(page, { selector: '#A-pdf [data-pdf-page="2"] .textLayer', text: 'Second page alpha', occurrence: 0 });
  assert.equal(selected, 'Second page alpha');
  assert.equal(await waitAdd(page, 1), 1, 'pdf: one Add');
  const initial = await assertPopup(page, 'pdf initial');
  const before = await fixtureState(page);
  await wheel(page, '#A-pdf [data-document-zoom-scrollport]', 1500);
  await page.waitForTimeout(120);
  const hidden = await page.evaluate(() => window.__i006.counts());
  assert.equal(hidden.adds, 0, 'pdf: offscreen Add unmounted');
  assert.equal(hidden.writes, before.count, 'pdf: offscreen writes nothing');
  await wheel(page, '#A-pdf [data-document-zoom-scrollport]', -1500);
  await page.waitForTimeout(120);
  assert.equal(await waitAdd(page, 1), 1, 'pdf: scroll-back restores one Add');
  const restored = await assertPopup(page, 'pdf restored');
  assert.equal(restored.text, selected, 'pdf: restored selection retained');
  assert.ok(near(restored.popup.rect.left, initial.popup.rect.left, 2) && near(restored.popup.rect.top, initial.popup.rect.top, 2), 'pdf: restored Add at original anchor');
});

test('UC-040 invalidation after scroll: clear/change/owner/file/tab/mode/hide/detach/loading/PDF zoom and stale click are inert', async (t) => {
  const h = await openFixture(t, {
    label: 'invalidation',
    assistant: longPassage('chat-passage', 60),
    sidebarHtml: sidebar([
      markdownPane({ id: 'A-md', body: longPassage('md-passage', 60) }),
      pdfPane({ id: 'A-pdf', text: ['First page text', 'Second page alpha', 'Third page tail', 'Fourth page', 'Fifth page', 'Sixth page'] }),
    ]),
  });
  const { page } = h;
  const dragMd = async () => {
    const selected = await dragText(page, { selector: '#md-passage', text: 'passage words passage words passage words passage words' });
    assert.equal(await waitAdd(page, 1), 1, 'md: one Add');
    return selected;
  };
  const dragPdf = async () => {
    const selected = await dragText(page, { selector: '#A-pdf [data-pdf-page="2"] .textLayer', text: 'Second page alpha', occurrence: 0 });
    assert.equal(await waitAdd(page, 1), 1, 'pdf: one Add');
    return selected;
  };
  const reset = async () => { await page.evaluate(() => window.__i006.clear()); await settle(page); await waitNoPopup(page); };
  // clear after scroll
  await reset();
  await dragMd();
  await wheel(page, '#A-md [data-textpreview-body]', 20);
  assert.equal(await page.locator('.dic-selection').count(), 1, 'md pending after scroll');
  await page.evaluate(() => getSelection().removeAllRanges());
  await settle(page);
  await waitNoPopup(page);
  const afterClear = await page.evaluate(() => window.__i006.counts());
  assert.equal(afterClear.adds, 0, 'clear selection dismisses Add');
  await wheel(page, '#A-md [data-textpreview-body]', -20);
  await page.waitForTimeout(120);
  assert.equal(await page.locator('.dic-selection').count(), 0, 'scroll-back cannot revive cleared selection');
  // change selection
  await reset();
  await dragMd();
  const changed = await dragText(page, { selector: '#md-passage', text: 'passage words passage words', occurrence: 5 });
  assert.equal(await waitAdd(page, 1), 1, 'changed selection offers one Add');
  const changedInfo = await assertPopup(page, 'changed selection');
  const openedChanged = await openEditor(page, 'changed');
  assert.equal(openedChanged.editor.quote, changed, 'changed selection editor quote');
  await cancelEditor(page);
  // file change after scroll
  await reset();
  await dragMd();
  await wheel(page, '#A-md [data-textpreview-body]', 15);
  await page.evaluate(() => { const owner = document.querySelector('#A-md [data-document-preview]'); window.__savedUrl = owner.dataset.textpreviewUrl; owner.dataset.textpreviewUrl = 'dsh-resource://file/session/A/docs/other.md'; });
  await settle(page);
  await waitNoPopup(page);
  assert.equal(await page.locator('.dic-selection').count(), 0, 'file change dismisses Add');
  await page.evaluate(() => { document.querySelector('#A-md [data-document-preview]').dataset.textpreviewUrl = window.__savedUrl; delete window.__savedUrl; });
  await reset();
  // mode/renderer change
  await dragMd();
  await page.evaluate(() => { const owner = document.querySelector('#A-md [data-document-preview]'); window.__savedMode = owner.dataset.documentPreview; owner.dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/text'; });
  await settle(page);
  await waitNoPopup(page);
  assert.equal(await page.locator('.dic-selection').count(), 0, 'mode change dismisses Add');
  await page.evaluate(() => { document.querySelector('#A-md [data-document-preview]').dataset.documentPreview = window.__savedMode; delete window.__savedMode; });
  await reset();
  // owner hidden
  await dragMd();
  await page.evaluate(() => { document.querySelector('#A-md [data-document-preview]').hidden = true; });
  await settle(page);
  await waitNoPopup(page);
  assert.equal(await page.locator('.dic-selection').count(), 0, 'owner hidden dismisses Add');
  await page.evaluate(() => { document.querySelector('#A-md [data-document-preview]').hidden = false; });
  await reset();
  // owner detached/replaced
  await dragMd();
  await page.evaluate(() => { const el = document.querySelector('#A-md [data-document-preview]'); window.__detachedPreview = { el, parent: el.parentElement, next: el.nextSibling }; el.remove(); });
  await settle(page);
  await waitNoPopup(page);
  assert.equal(await page.locator('.dic-selection').count(), 0, 'owner detach dismisses Add');
  await page.evaluate(() => { const saved = window.__detachedPreview; saved.parent.insertBefore(saved.el, saved.next); delete window.__detachedPreview; });
  await reset();
  // body/loading replacement
  await dragMd();
  await page.evaluate(() => { const body = document.querySelector('#A-md [data-textpreview-body]'); window.__savedBodyHtml = body.innerHTML; body.textContent = 'Loading'; });
  await settle(page);
  await waitNoPopup(page);
  assert.equal(await page.locator('.dic-selection').count(), 0, 'body/content replacement dismisses Add');
  await page.evaluate(() => { const body = document.querySelector('#A-md [data-textpreview-body]'); body.innerHTML = window.__savedBodyHtml; delete window.__savedBodyHtml; });
  await reset();
  // stale click while scrolling-visible, after clearing selection synchronously
  await reset();
  await dragMd();
  await wheel(page, '#A-md [data-textpreview-body]', 18);
  const stale = await page.evaluate(() => {
    getSelection().removeAllRanges();
    const button = document.querySelector('.dic-selection button');
    if (!button) return { missing: true };
    button.click();
    return { clicked: true, dialogs: document.querySelectorAll('[role=dialog]').length, writes: window.fixture.sessions.A.writes.length, sends: window.fixture.sends.length };
  });
  assert.equal(stale.clicked, true, 'stale Add button existed before invalidation click');
  assert.equal(stale.dialogs, 0, 'stale click opens no editor');
  assert.equal(stale.writes, 0, 'stale click writes nothing');
  assert.equal(stale.sends, 0, 'stale click sends nothing');
  await settle(page);
  await waitNoPopup(page);
  await wheel(page, '#A-md [data-textpreview-body]', -18);
  await page.waitForTimeout(120);
  assert.equal(await page.locator('.dic-selection').count(), 0, 'stale click selection does not revive on scroll');
  // fresh selection works again
  await reset();
  await dragMd();
  assert.equal(await page.locator('.dic-selection button').count(), 1, 'fresh selection after invalidation works');
  // PDF scroll then zoom/mode/content invalidation
  await reset();
  await dragPdf();
  await wheel(page, '#A-pdf [data-document-zoom-scrollport]', 20);
  assert.equal(await page.locator('.dic-selection').count(), 1, 'pdf pending after scroll');
  await page.evaluate(() => { document.querySelector('#A-pdf [data-document-zoom-frame]').dataset.documentZoomMode = 'fixed'; });
  await settle(page);
  await waitNoPopup(page);
  assert.equal(await page.locator('.dic-selection').count(), 0, 'PDF mode change invalidates pending Add');
  await page.evaluate(() => { document.querySelector('#A-pdf [data-document-zoom-frame]').dataset.documentZoomMode = 'fit-width'; });
  await reset();
  await dragPdf();
  await page.evaluate(() => { document.querySelector('#A-pdf [data-document-zoom-frame]').style.setProperty('--document-zoom', '1.3'); });
  await settle(page);
  await waitNoPopup(page);
  assert.equal(await page.locator('.dic-selection').count(), 0, 'PDF zoom change invalidates pending Add');
  await page.evaluate(() => { document.querySelector('#A-pdf [data-document-zoom-frame]').style.setProperty('--document-zoom', '1'); });
  await reset();
  await dragPdf();
  await page.evaluate(() => { const glyph = document.querySelector('#A-pdf [data-pdf-page="2"] .textLayer span[role=presentation]'); window.__savedGlyph = glyph.firstChild.nodeValue; glyph.firstChild.nodeValue = 'Changed page alpha'; });
  await settle(page);
  await waitNoPopup(page);
  assert.equal(await page.locator('.dic-selection').count(), 0, 'PDF content change invalidates pending Add');
  await page.evaluate(() => { const glyph = document.querySelector('#A-pdf [data-pdf-page="2"] .textLayer span[role=presentation]'); glyph.firstChild.nodeValue = window.__savedGlyph; delete window.__savedGlyph; });
  await reset();
  await dragPdf();
  await page.evaluate(() => { document.querySelector('#A-pdf [data-textpreview-body]').append(Object.assign(document.createElement('div'), { role: 'alert', textContent: 'Failed' })); });
  await settle(page);
  await waitNoPopup(page);
  assert.equal(await page.locator('.dic-selection').count(), 0, 'PDF failure status invalidates pending Add');
  console.log('I012_INVALIDATION', JSON.stringify({ clear: true, change: true, file: true, mode: true, hidden: true, detach: true, loading: true, staleClick: true, pdfMode: true, pdfZoom: true, pdfContent: true, pdfFailure: true }));
});

test('UC-041 plugin-side preservation: unscrolled geometry, editor/Save/Edit/codec/restore, exclusions, listener cleanup', async (t) => {
  const h = await openFixture(t, {
    label: 'preservation',
    assistant: longPassage('chat-passage', 60),
    sidebarHtml: sidebar([
      markdownPane({ id: 'A-md', body: longPassage('md-passage', 60) }),
      pane({ id: 'A-code', kind: 'code', marker: PREVIEW + 'code', url: 'dsh-resource://file/session/A/src/steps.ts', label: 'steps.ts', title: 'src/steps.ts', content: codeBody }),
    ]),
    extraMain: '<section data-chat-flow-kind="tool-call" data-chat-node-key="A-tool"><p id="tool-passage">Tool call passage.</p></section>',
  });
  const { page } = h;
  // Unscrolled exact geometry and editor/Save/Edit/codec/restore.
  await resetSelection(page);
  const selected = await dragText(page, { selector: '#md-passage', text: 'passage words passage words passage words passage words' });
  assert.equal(await waitAdd(page, 1), 1, 'unscrolled md one Add');
  const exact = await assertPopupAtExpected(page, 'unscrolled geometry', 1.5);
  const opened = await openEditor(page, 'unscrolled');
  assert.equal(opened.editor.quote, selected.trim(), 'unscrolled exact quote');
  assert.equal(opened.editor.source, 'Source: notes.md', 'unscrolled filename source');
  assert.equal(opened.before.count, 0, 'zero writes before Save');
  const saved = await saveNote(page, 'Preservation note.');
  assert.equal(saved.beforeClick.count, 0, 'zero writes before Save click');
  assert.equal(saved.after.count, 1, 'Save adds one reference write');
  assert.equal(saved.after.occurrences.length, 1, 'one plugin occurrence');
  assert.ok(saved.after.draft.includes('<dsh-sidebar-comment version="2"'), 'draft carries plugin v2 codec envelope');
  assert.ok(saved.after.draft.includes('Preservation note.'), 'draft carries the saved note');
  assert.equal(saved.after.sends, 0, 'no Send');
  assert.equal(saved.after.chips.length, 1, 'one chip rendered');
  // Reopen via the plugin's native reference activation (codec parse/restore path).
  await page.locator('[data-fixture-chip]').first().click();
  await page.getByRole('dialog').waitFor({ state: 'visible' });
  const reopened = await page.evaluate(() => window.__i006.editorState());
  assert.equal(reopened.quote, selected.trim(), 'restored editor exact quote');
  assert.equal(reopened.source, 'Source: notes.md', 'restored editor exact source');
  assert.equal(reopened.note, 'Preservation note.', 'restored editor note');
  await page.locator('#dic-comment-text').fill('Edited preservation note.');
  const beforeEdit = await fixtureState(page);
  await page.locator('[role=dialog] .dic-primary').click();
  await page.getByRole('dialog').waitFor({ state: 'detached' }).catch(() => {});
  await settle(page);
  const afterEdit = await fixtureState(page);
  assert.equal(afterEdit.count, beforeEdit.count + 1, 'Edit performs one targeted write');
  assert.equal(afterEdit.occurrences.length, 1, 'Edit replaces the same occurrence');
  assert.ok(afterEdit.draft.includes('Edited preservation note.'), 'edited note stored in chip');
  assert.ok(!afterEdit.draft.includes('Preservation note.'), 'old note replaced');
  assert.equal(afterEdit.sends, 0, 'Edit does not send');
  await page.evaluate(() => window.__i006.clear());
  await settle(page);
  await waitNoPopup(page);
  // Exclusions remain: tool row, code banner Copy button, whitespace-only.
  const excluded = [
    ['#tool-passage', 0, 10, 'tool-call row'],
    ['#A-code [data-code-block-banner] button', 0, 4, 'code toolbar control'],
  ];
  for (const [selector, from, to, label] of excluded) {
    await page.evaluate(({ selector, from, to }) => window.__i006.selectElementText(selector, from, to), { selector, from, to });
    await settle(page);
    await page.waitForTimeout(80);
    const counts = await page.evaluate(() => window.__i006.counts());
    assert.equal(counts.adds, 0, label + ': no Add');
    assert.equal(counts.dialogs, 0, label + ': no editor');
    assert.equal(counts.writes, afterEdit.count, label + ': no write');
    assert.equal(counts.sends, 0, label + ': no Send');
  }
  // Unrelated scroll leaves the unscrolled geometry and selection untouched.
  await page.evaluate(() => window.__i006.clear());
  await settle(page);
  await waitNoPopup(page);
  const beforeListeners = await page.evaluate(() => window.fixture.listeners);
  const scrollSelected = await dragText(page, { selector: '#md-passage', text: 'passage words passage words' });
  assert.equal(await waitAdd(page, 1), 1, 'one Add before cleanup case');
  const withPopup = await assertPopup(page, 'cleanup baseline');
  await page.evaluate(() => { document.querySelector('#A-code [data-textpreview-body]').scrollTop = 40; });
  await settle(page);
  const afterOtherScroll = await assertPopup(page, 'other pane scroll');
  assert.equal(afterOtherScroll.text, scrollSelected, 'other pane scroll leaves selection');
  assert.ok(near(afterOtherScroll.popup.rect.left, withPopup.popup.rect.left, 1) && near(afterOtherScroll.popup.rect.top, withPopup.popup.rect.top, 1), 'other pane scroll leaves Add position');
  // Teardown removes pending popup and all scroll listeners.
  const disposed = await page.evaluate(() => window.fixture.dispose());
  await settle(page);
  const afterDispose = await page.evaluate(() => window.__i006.counts());
  assert.equal(afterDispose.adds, 0, 'dispose removes pending Add popup');
  assert.equal(afterDispose.dialogs, 0, 'dispose leaves no editor');
  assert.equal(disposed.source, null, 'dispose removes reference source');
  assert.equal(disposed.slots, 0, 'dispose removes slot contributions');
  assert.equal(disposed.roots, 0, 'dispose unmounts all roots');
  assert.ok(disposed.listeners.docAdd + disposed.listeners.winAdd > 0, 'scroll listeners were installed');
  assert.equal(disposed.listeners.docAdd, disposed.listeners.docRemove, 'all document scroll listeners removed');
  assert.equal(disposed.listeners.winAdd, disposed.listeners.winRemove, 'all window scroll listeners removed');
  await page.evaluate(() => {
    document.querySelector('#chat-scroll').scrollTop = 200;
    document.querySelector('#chat-scroll').dispatchEvent(new Event('scroll'));
    document.dispatchEvent(new Event('selectionchange'));
  });
  await settle(page);
  assert.equal(await page.locator('.dic-selection, [role=dialog]').count(), 0, 'no popup survives owner/session teardown');
  assert.equal(await page.locator('.dic-selection').count(), 0, 'no stale action after unmount');
  console.log('I012_PRESERVATION', JSON.stringify({ unscrolledAnchor: exact.visible, quote: opened.editor.quote, source: opened.editor.source, writes: saved.after.count, editedWrites: afterEdit.count, listeners: disposed.listeners, excluded: excluded.map(x => x[3]) }));
});

test('UC-041 SD-030: plugin Add and fixture native Quote coexist at top/middle/bottom and after scroll', async (t) => {
  const h = await openFixture(t, {
    label: 'sd030-coexist',
    assistant: '<div style="height:1200px"></div><p id="place-target" style="width:240px;margin:0;line-height:20px">native quote coexistence target words</p><div style="height:1400px"></div>',
  });
  const { page } = h;
  await page.evaluate(() => { document.querySelector('#chat-scroll').style.height = '800px'; });
  await settle(page);
  const rows = [];
  for (const y of [150, 400, 740]) {
    await page.evaluate(() => window.__i006.clear());
    await settle(page);
    await waitNoPopup(page);
    await positionChat(page, '#place-target', y);
    const selected = await dragText(page, { selector: '#place-target', text: 'native quote coexistence' });
    assert.equal(selected, 'native quote coexistence', 'y=' + y + ': real pointer drag quote');
    assert.equal(await waitAdd(page, 1), 1, 'y=' + y + ': one Add after drag');
    const placedNative = await page.evaluate(() => window.__i006.placeNativeBar());
    await settle(page);
    const info = await page.evaluate(() => ({
      popup: window.__i006.popupInfo(), model: window.__i006.sd030Model(), native: window.__i006.nativeInfo(),
      counts: window.__i006.counts(), selection: getSelection().toString(),
    }));
    assert.ok(placedNative.placed, 'y=' + y + ': fixture native bar placed');
    assert.ok(near(placedNative.height, 30, 1), 'y=' + y + ': native bar measured height ~30, got ' + placedNative.height);
    assert.ok(info.model && info.model.placement, 'y=' + y + ': SD-030 safe placement exists');
    assert.ok(['primary', 'side'].includes(info.model.placement.kind), 'y=' + y + ': known SD-030 placement branch');
    assert.ok(info.popup.popup, 'y=' + y + ': plugin Add present');
    assert.equal(info.popup.popup.count, 1, 'y=' + y + ': one plugin Add');
    assert.equal(info.popup.popup.buttonCount, 1, 'y=' + y + ': one Add button');
    assert.equal(info.popup.popup.hittable, true, 'y=' + y + ': plugin Add hittable');
    assert.ok(info.popup.popup.expected, 'y=' + y + ': independent SD-030 expected rect');
    assert.ok(near(info.popup.popup.styleLeft, info.popup.popup.expected.left, 1.5), 'y=' + y + ': Add left matches SD-030');
    assert.ok(near(info.popup.popup.styleTop, info.popup.popup.expected.top, 1.5), 'y=' + y + ': Add top matches SD-030');
    assert.ok(insideBounds(info.popup.popup.rect, info.model.bounds), 'y=' + y + ': Add full rect inside B');
    assert.equal(overlaps(info.popup.popup.rect, info.native.bar), false, 'y=' + y + ': Add and native Quote non-overlapping');
    const nativeBand = { left: info.model.bounds.left, top: info.model.nativeTop, right: info.model.bounds.right, bottom: info.model.nativeBottom };
    assert.equal(overlaps(info.popup.popup.rect, nativeBand), false, 'y=' + y + ': Add disjoint from expected native band');
    assert.equal(info.native.present, true, 'y=' + y + ': native fixture bar present');
    assert.equal(info.native.hidden, false, 'y=' + y + ': native fixture bar visible');
    assert.notEqual(info.native.display, 'none', 'y=' + y + ': native fixture bar displayed');
    assert.ok(near(info.native.bar.height, 30, 1), 'y=' + y + ': native fixture bar 30px');
    assert.equal(info.native.hittable, true, 'y=' + y + ': native Quote button hittable');
    assert.equal(info.native.buttonText.trim(), 'Quote text', 'y=' + y + ': native Quote label');
    assert.equal(info.native.buttonType, 'button', 'y=' + y + ': native Quote button type');
    assert.equal(info.native.ariaLabel, 'Quote text', 'y=' + y + ': native Quote aria-label');
    assert.ok(info.native.inViewport, 'y=' + y + ': native bar in viewport');
    assert.equal(info.native.handlers.barHasOnClick, false, 'y=' + y + ': native bar has no fixture click handler');
    assert.equal(info.native.handlers.buttonHasOnClick, false, 'y=' + y + ': native button has no fixture click handler');
    assert.equal(info.counts.adds, 1, 'y=' + y + ': counts show one Add');
    assert.equal(info.counts.dialogs, 0, 'y=' + y + ': no editor');
    assert.equal(info.counts.writes, 0, 'y=' + y + ': no write');
    assert.equal(info.counts.sends, 0, 'y=' + y + ': no Send');
    assert.equal(info.selection, selected, 'y=' + y + ': selection retained');
    rows.push({ y, selected, anchor: info.model.anchor, whole: info.model.whole, bounds: info.model.bounds, nativeBand,
      native: placedNative, plugin: info.popup.popup.rect, expectedKind: info.popup.popup.expectedKind,
      nativeHit: info.native.hittable, addHit: info.popup.popup.hittable });
  }
  await page.evaluate(() => window.__i006.clear());
  await settle(page);
  await waitNoPopup(page);
  await positionChat(page, '#place-target', 400);
  const scrolledSelection = await dragText(page, { selector: '#place-target', text: 'native quote coexistence' });
  assert.equal(scrolledSelection, 'native quote coexistence', 'scroll case: real pointer drag quote');
  assert.equal(await waitAdd(page, 1), 1, 'scroll case: one Add before scroll');
  await page.evaluate(() => window.__i006.placeNativeBar());
  const before = await page.evaluate(() => ({ popup: window.__i006.popupInfo(), model: window.__i006.sd030Model() }));
  await wheel(page, '#chat-scroll', 40);
  await page.evaluate(() => window.__i006.placeNativeBar());
  await settle(page);
  const after = await page.evaluate(() => ({
    popup: window.__i006.popupInfo(), model: window.__i006.sd030Model(), native: window.__i006.nativeInfo(),
    selection: getSelection().toString(),
  }));
  assert.equal(after.selection, scrolledSelection, 'scroll case: selection retained');
  assert.ok(after.popup.popup && after.popup.popup.hittable, 'scroll case: Add visible and hittable');
  assert.ok(after.model.placement, 'scroll case: SD-030 safe placement');
  assert.ok(near(after.popup.popup.styleLeft, after.popup.popup.expected.left, 1.5)
    && near(after.popup.popup.styleTop, after.popup.popup.expected.top, 1.5), 'scroll case: Add matches SD-030');
  assert.equal(overlaps(after.popup.popup.rect, after.native.bar), false, 'scroll case: Add and native Quote non-overlapping');
  assert.ok(near(after.popup.popup.rect.top - before.popup.popup.rect.top, -40, 2), 'scroll case: Add top tracks real wheel delta');
  assert.ok(near(after.popup.popup.rect.top - before.popup.popup.rect.top, after.model.anchor.top - before.model.anchor.top, 2),
    'scroll case: Add follows live anchor delta');
  console.log('I012_SD030_COEXIST', JSON.stringify({
    positions: rows,
    scrolled: { selection: scrolledSelection, before: before.popup.popup.rect, after: after.popup.popup.rect,
      anchorDelta: after.model.anchor.top - before.model.anchor.top, native: after.native.bar },
  }));
});

test('UC-041 SD-030: first-visible-line anchor uses full-rect band fallback and restores pending Add', async (t) => {
  const h = await openFixture(t, {
    label: 'sd030-firstline',
    assistant: '<div style="height:120px"></div><p id="narrow" style="width:120px;margin:0;font:16px/20px sans-serif;word-break:break-word">alpha beta gamma delta epsilon zeta eta theta iota kappa</p><div style="height:1400px"></div>',
  });
  const { page } = h;
  await page.evaluate(() => { document.querySelector('#chat-scroll').style.height = '300px'; });
  await settle(page);
  const selected = await dragText(page, { selector: '#narrow', text: 'alpha beta gamma delta epsilon zeta eta theta iota kappa' });
  assert.equal(selected, 'alpha beta gamma delta epsilon zeta eta theta iota kappa', 'narrow multi-line real drag');
  assert.equal(await waitAdd(page, 1), 1, 'narrow multi-line offers one Add');
  const initialPopup = await page.evaluate(() => window.__i006.popupInfo());
  assert.ok(initialPopup.popup && initialPopup.popup.expected, 'narrow multi-line initial Add placed');
  const initial = await page.evaluate(() => {
    const range = getSelection().getRangeAt(0);
    const whole = range.getBoundingClientRect();
    return { whole: { top: whole.top, bottom: whole.bottom, left: whole.left, right: whole.right },
      lines: [...range.getClientRects()].map((rect) => ({ top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right })) };
  });
  assert.ok(initial.lines.length >= 3, 'narrow paragraph wraps to multiple lines, got ' + initial.lines.length);
  await page.evaluate(() => {
    const scroll = document.querySelector('#chat-scroll');
    const rects = [...getSelection().getRangeAt(0).getClientRects()];
    const target = rects[2] ?? rects[rects.length - 1];
    scroll.scrollTop += target.top - (scroll.getBoundingClientRect().top - 1);
  });
  await settle(page);
  await page.waitForTimeout(80);
  await page.evaluate(() => window.__i006.placeNativeBar());
  await settle(page);
  const clipped = await page.evaluate(() => ({
    model: window.__i006.sd030Model(), popup: window.__i006.popupInfo(), counts: window.__i006.counts(),
    native: window.__i006.nativeInfo(), text: getSelection().toString(),
  }));
  assert.ok(clipped.model, 'clipped model');
  assert.ok(clipped.model.anchor, 'clipped first visible line anchor');
  assert.ok(clipped.model.whole.top < clipped.model.anchor.top - 1, 'whole-selection bbox differs from first-visible-line anchor');
  assert.ok(clipped.model.anchor.top <= clipped.model.bounds.top + 1, 'first visible line sits at clipped top');
  assert.equal(clipped.model.placement.kind, 'below-gap', 'full-rect below-band fallback near clipped top');
  assert.ok(clipped.popup.popup && clipped.popup.popup.count === 1, 'plugin Add shown via band fallback');
  assert.equal(clipped.popup.popup.hittable, true, 'clipped: Add hittable');
  assert.equal(clipped.counts.adds, 1, 'clipped: Add painted');
  assert.equal(clipped.counts.buttons, 1, 'clipped: Add clickable');
  assert.equal(clipped.counts.dialogs, 0, 'clipped: no editor');
  assert.equal(clipped.counts.writes, 0, 'clipped: no write');
  assert.equal(clipped.counts.sends, 0, 'clipped: no Send');
  assert.equal(clipped.text, selected, 'clipped: pending selection retained');
  assert.ok(clipped.native.present && !clipped.native.hidden && clipped.native.hittable, 'clipped: native Quote visible/hittable');
  assert.ok(near(clipped.native.bar.height, 30, 1), 'clipped: native bar height');
  assert.ok(clipped.native.bar.top >= clipped.model.bounds.top - 0.5 && clipped.native.bar.bottom <= clipped.model.bounds.bottom + 0.5,
    'clipped: native bar inside visible bounds');
  assert.ok(insideBounds(clipped.popup.popup.rect, clipped.model.bounds), 'clipped: Add inside B');
  assert.equal(overlaps(clipped.popup.popup.rect, clipped.native.bar), false, 'clipped: Add disjoint from native Quote');
  assert.ok(near(clipped.popup.popup.styleLeft, clipped.popup.popup.expected.left, 1.5)
    && near(clipped.popup.popup.styleTop, clipped.popup.popup.expected.top, 1.5), 'clipped: Add matches SD-030');
  await page.evaluate(() => { document.querySelector('#chat-scroll').scrollTop = 0; });
  await settle(page);
  await page.waitForTimeout(80);
  assert.equal(await waitAdd(page, 1), 1, 'scroll-back restores one Add without reselecting');
  const restored = await page.evaluate(() => ({
    popup: window.__i006.popupInfo(), model: window.__i006.sd030Model(), native: window.__i006.nativeInfo(),
    text: getSelection().toString(),
  }));
  assert.equal(restored.text, selected, 'restored: same selection');
  assert.ok(restored.model.placement, 'restored: safe placement');
  assert.ok(restored.popup.popup && restored.popup.popup.hittable, 'restored: Add hittable');
  assert.ok(near(restored.popup.popup.styleLeft, restored.popup.popup.expected.left, 1.5)
    && near(restored.popup.popup.styleTop, restored.popup.popup.expected.top, 1.5), 'restored: Add matches SD-030');
  assert.equal(overlaps(restored.popup.popup.rect, restored.native.bar), false, 'restored: Add disjoint from native Quote');
  console.log('I012_SD030_FIRSTLINE', JSON.stringify({
    selection: selected, initialWhole: initial.whole, initialLines: initial.lines.length,
    clippedAnchor: clipped.model.anchor, clippedWhole: clipped.model.whole, clippedPlacement: clipped.model.placement,
  }));
});

test('UC-041 SD-030 v9: reproduced 800x200 multi-line selection uses below-band full-rect fallback', async (t) => {
  const h = await openFixture(t, {
    label: 'sd030-fullrect',
    assistant: '<p id="fallback-target" style="width:32px;margin:0;font:16px/20px sans-serif;word-break:break-word">alpha beta gamma delta epsilon</p>',
  });
  const { page } = h;
  await page.evaluate(() => {
    const scroll = document.querySelector('#chat-scroll');
    scroll.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:200px;overflow:hidden;display:block;margin:0;padding:0;border:0';
    document.querySelector('#chat-flow').style.cssText = 'margin:0;padding:0;border:0;width:auto';
    document.querySelector('[data-chat-flow-kind="assistant-step"]').style.cssText = 'margin:0;padding:10px 0 0 0;border:0;width:auto';
  });
  await settle(page);
  const selected = await dragText(page, { selector: '#fallback-target', text: 'alpha beta gamma delta epsilon' });
  assert.equal(selected, 'alpha beta gamma delta epsilon', 'fullrect: real drag quote');
  assert.equal(await waitAdd(page, 1), 1, 'fullrect: one Add via band fallback');
  await page.evaluate(() => window.__i006.placeNativeBar());
  await settle(page);
  const info = await page.evaluate(() => ({
    popup: window.__i006.popupInfo(), model: window.__i006.sd030Model(), native: window.__i006.nativeInfo(),
    counts: window.__i006.counts(), text: getSelection().toString(),
  }));
  assert.ok(info.model && info.model.placement, 'fullrect: placement exists');
  assert.deepEqual(info.model.anchor, { left: 0, top: 11, right: 30.25, bottom: 28 }, 'fullrect: anchor [0,11,30.25,28]');
  assert.deepEqual(info.model.bounds, { left: 0, right: 800, top: 0, bottom: 200 }, 'fullrect: B {0,0,800,200}');
  assert.ok(near(info.model.nativeTop, 36, 1) && near(info.model.nativeBottom, 66, 1), 'fullrect: native band [36,66]');
  assert.equal(info.model.placement.kind, 'below-gap', 'fullrect: below-band gap fallback');
  assert.ok(near(info.model.placement.left, 0, 1) && near(info.model.placement.top, 74, 1), 'fullrect: fallback left 0 top 74');
  assert.equal(info.popup.popup.count, 1, 'fullrect: one Add popup');
  assert.equal(info.popup.popup.hittable, true, 'fullrect: Add hittable');
  assert.ok(near(info.popup.popup.styleLeft, info.popup.popup.expected.left, 1.5)
    && near(info.popup.popup.styleTop, info.popup.popup.expected.top, 1.5), 'fullrect: Add matches SD-030');
  assert.ok(insideBounds(info.popup.popup.rect, info.model.bounds), 'fullrect: full Add rect inside B');
  assert.equal(overlaps(info.popup.popup.rect, info.native.bar), false, 'fullrect: Add disjoint from native Quote');
  assert.ok(info.native.present && !info.native.hidden && info.native.hittable, 'fullrect: native Quote hittable');
  assert.equal(info.counts.dialogs, 0, 'fullrect: no editor');
  assert.equal(info.counts.writes, 0, 'fullrect: no write');
  assert.equal(info.counts.sends, 0, 'fullrect: no Send');
  assert.equal(info.text, selected, 'fullrect: selection retained');
  console.log('I012_SD030_FULLRECT', JSON.stringify({
    selected, anchor: info.model.anchor, bounds: info.model.bounds,
    nativeTop: info.model.nativeTop, nativeBottom: info.model.nativeBottom, placement: info.model.placement,
    plugin: info.popup.popup.rect, native: info.native.bar,
  }));
});

test('UC-041 SD-030: tight clamped native band hides Add without dismissal and restores on scroll', async (t) => {
  const h = await openFixture(t, {
    label: 'sd030-tight',
    assistant: '<div style="height:600px"></div><p id="tight-target" style="width:240px;margin:0;line-height:20px">tight clamp target words</p><div style="height:1400px"></div>',
  });
  const { page } = h;
  await page.evaluate(() => { document.querySelector('#chat-scroll').style.height = '80px'; });
  await settle(page);
  await positionChat(page, '#tight-target', 31);
  const selected = await dragText(page, { selector: '#tight-target', text: 'tight clamp target' });
  assert.equal(selected, 'tight clamp target', 'tight: real drag quote');
  assert.equal(await waitAdd(page, 1), 1, 'tight y=31: Add appears where placement fits');
  await page.evaluate(() => window.__i006.placeNativeBar());
  await settle(page);
  const first = await page.evaluate(() => ({
    model: window.__i006.sd030Model(), popup: window.__i006.popupInfo(), native: window.__i006.nativeInfo(),
    text: getSelection().toString(),
  }));
  assert.equal(first.text, selected, 'tight y=31: selection retained');
  assert.ok(first.model && first.model.placement, 'tight y=31: safe placement exists');
  assert.equal(first.model.placement.kind, 'side', 'tight y=31: side placement');
  assert.ok(near(first.model.nativeTop, first.model.bounds.bottom - 30, 1), 'tight y=31: native band clamped to clip bottom');
  assert.ok(first.native.bar && near(first.native.bar.top, first.model.bounds.bottom - 30, 1), 'tight y=31: fixture native bar clamped');
  assert.ok(near(first.native.bar.height, 30, 1), 'tight y=31: native bar height');
  assert.equal(first.native.hittable, true, 'tight y=31: native Quote hittable');
  assert.ok(first.popup.popup && first.popup.popup.hittable, 'tight y=31: Add hittable');
  assert.ok(near(first.popup.popup.styleLeft, first.popup.popup.expected.left, 1.5)
    && near(first.popup.popup.styleTop, first.popup.popup.expected.top, 1.5), 'tight y=31: Add matches SD-030');
  assert.equal(overlaps(first.popup.popup.rect, first.native.bar), false, 'tight y=31: Add disjoint from native Quote');
  await positionChat(page, '#tight-target', 8);
  await page.evaluate(() => window.__i006.placeNativeBar());
  await settle(page);
  const topClip = await page.evaluate(() => ({
    model: window.__i006.sd030Model(), popup: window.__i006.popupInfo(), counts: window.__i006.counts(),
    native: window.__i006.nativeInfo(), text: getSelection().toString(),
  }));
  assert.ok(topClip.model && topClip.model.anchor && topClip.model.anchorValid, 'tight y=8: selection visible');
  assert.ok(near(topClip.model.bounds.bottom - topClip.model.bounds.top, 80, 1), 'tight: visible bounds height 80');
  assert.equal(topClip.model.placement, null, 'tight y=8: no safe placement');
  assert.equal(topClip.popup.popup, null, 'tight y=8: Add hidden');
  assert.equal(topClip.counts.adds, 0, 'tight y=8: Add not painted');
  assert.equal(topClip.counts.buttons, 0, 'tight y=8: Add not clickable');
  assert.equal(topClip.counts.dialogs, 0, 'tight y=8: no editor');
  assert.equal(topClip.counts.writes, 0, 'tight y=8: no write');
  assert.equal(topClip.counts.sends, 0, 'tight y=8: no Send');
  assert.equal(topClip.text, selected, 'tight y=8: selection retained');
  assert.ok(topClip.native.present && !topClip.native.hidden && topClip.native.hittable, 'tight y=8: native Quote hittable');
  assert.ok(near(topClip.native.bar.height, 30, 1), 'tight y=8: native bar height');
  await positionChat(page, '#tight-target', 31);
  await page.evaluate(() => window.__i006.placeNativeBar());
  await settle(page);
  assert.equal(await waitAdd(page, 1), 1, 'tight y=31: Add restores when placement fits');
  const restored = await page.evaluate(() => ({
    model: window.__i006.sd030Model(), popup: window.__i006.popupInfo(), native: window.__i006.nativeInfo(),
    text: getSelection().toString(),
  }));
  assert.equal(restored.text, selected, 'tight restored: same selection');
  assert.ok(restored.model.placement, 'tight restored: safe placement exists');
  assert.equal(restored.model.placement.kind, 'side', 'tight restored: side placement');
  assert.ok(near(restored.model.nativeTop, restored.model.bounds.bottom - 30, 1), 'tight restored: native band clamped to clip bottom');
  assert.ok(restored.native.bar && near(restored.native.bar.top, restored.model.bounds.bottom - 30, 1), 'tight restored: fixture native bar clamped');
  assert.ok(near(restored.native.bar.height, 30, 1), 'tight restored: native bar height');
  assert.equal(restored.native.hittable, true, 'tight restored: native Quote hittable');
  assert.ok(restored.popup.popup && restored.popup.popup.hittable, 'tight restored: Add hittable');
  assert.ok(near(restored.popup.popup.styleLeft, restored.popup.popup.expected.left, 1.5)
    && near(restored.popup.popup.styleTop, restored.popup.popup.expected.top, 1.5), 'tight restored: Add matches SD-030');
  assert.equal(overlaps(restored.popup.popup.rect, restored.native.bar), false, 'tight restored: Add disjoint from native Quote');
  console.log('I012_SD030_TIGHT', JSON.stringify({
    selection: selected, firstBounds: first.model.bounds, firstNativeTop: first.model.nativeTop, firstNative: first.native.bar,
    firstAdd: first.popup.popup.rect, topBounds: topClip.model.bounds, topPlacement: topClip.model.placement,
    topNative: topClip.native.bar, restoredBounds: restored.model.bounds, restoredNativeTop: restored.model.nativeTop,
    restoredNative: restored.native.bar, restoredAdd: restored.popup.popup.rect,
  }));
});

test('UC-041 SD-030: composer seat clips visible bounds and composer resize reflows Add without dismissal', async (t) => {
  const h = await openFixture(t, {
    label: 'sd030-composer',
    assistant: '<div style="height:300px"></div><p id="composer-target" style="width:240px;margin:0 0 0 120px;line-height:20px">composer target words here</p><div style="height:1400px"></div>',
  });
  const { page } = h;
  await page.evaluate(() => { document.querySelector('#chat-scroll').style.height = '300px'; });
  await settle(page);
  await positionChat(page, '#composer-target', 150);
  const composer = await page.evaluate(() => {
    const scroll = document.querySelector('#chat-scroll'), rect = scroll.getBoundingClientRect();
    const seat = document.createElement('div');
    seat.setAttribute('data-composer-seat', '');
    seat.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.bottom - 100}px;width:${rect.width}px;height:100px;background:#ddd;z-index:200`;
    scroll.append(seat);
    const box = seat.getBoundingClientRect();
    return { top: box.top, bottom: box.bottom, height: box.height };
  });
  await settle(page);
  const selected = await dragText(page, { selector: '#composer-target', text: 'composer target words' });
  assert.equal(selected, 'composer target words', 'composer: real drag quote');
  assert.equal(await waitAdd(page, 1), 1, 'composer: one Add');
  await page.evaluate(() => window.__i006.placeNativeBar());
  await settle(page);
  const clamped = await page.evaluate(() => ({
    popup: window.__i006.popupInfo(), model: window.__i006.sd030Model(), native: window.__i006.nativeInfo(),
    counts: window.__i006.counts(), composerTop: document.querySelector('[data-composer-seat]').getBoundingClientRect().top,
  }));
  assert.ok(clamped.model && clamped.model.placement, 'composer: safe placement exists');
  assert.ok(near(clamped.model.bounds.bottom, clamped.composerTop, 1), 'composer clamps visible bounds bottom');
  assert.equal(clamped.model.placement.kind, 'side', 'composer forces side fallback');
  assert.ok(clamped.popup.popup && clamped.popup.popup.hittable, 'composer: Add hittable');
  assert.ok(near(clamped.popup.popup.styleLeft, clamped.popup.popup.expected.left, 1.5)
    && near(clamped.popup.popup.styleTop, clamped.popup.popup.expected.top, 1.5), 'composer: Add matches SD-030');
  assert.ok(insideBounds(clamped.popup.popup.rect, clamped.model.bounds), 'composer: Add inside B');
  assert.equal(overlaps(clamped.popup.popup.rect, clamped.native.bar), false, 'composer: Add disjoint from native Quote');
  assert.ok(clamped.native.present && !clamped.native.hidden && clamped.native.hittable, 'composer: native Quote visible/hittable');
  await page.evaluate(() => {
    const seat = document.querySelector('[data-composer-seat]'), rect = document.querySelector('#chat-scroll').getBoundingClientRect();
    seat.style.top = `${rect.bottom - 140}px`;
    seat.style.height = '140px';
  });
  await settle(page);
  await page.waitForTimeout(100);
  const grown = await page.evaluate(() => ({
    popup: window.__i006.popupInfo(), model: window.__i006.sd030Model(), counts: window.__i006.counts(),
    native: window.__i006.nativeInfo(), text: getSelection().toString(),
  }));
  assert.ok(grown.model, 'grown composer: model');
  assert.ok(grown.model.placement, 'grown composer: complete band fallback finds placement');
  assert.equal(grown.model.placement.kind, 'above-gap', 'grown composer: above-band fallback');
  assert.ok(grown.popup.popup && grown.popup.popup.count === 1, 'grown composer: Add shown');
  assert.equal(grown.popup.popup.hittable, true, 'grown composer: Add hittable');
  assert.equal(grown.counts.adds, 1, 'grown composer: Add painted');
  assert.equal(grown.counts.dialogs, 0, 'grown composer: no editor');
  assert.equal(grown.counts.writes, 0, 'grown composer: no write');
  assert.equal(grown.counts.sends, 0, 'grown composer: no Send');
  assert.equal(grown.text, selected, 'grown composer: pending selection retained');
  assert.ok(grown.native.present && !grown.native.hidden && grown.native.hittable, 'grown composer: native Quote hittable');
  assert.ok(insideBounds(grown.popup.popup.rect, grown.model.bounds), 'grown composer: Add inside B');
  assert.equal(overlaps(grown.popup.popup.rect, grown.native.bar), false, 'grown composer: Add disjoint from native Quote');
  await page.evaluate(() => {
    const seat = document.querySelector('[data-composer-seat]'), rect = document.querySelector('#chat-scroll').getBoundingClientRect();
    seat.style.top = `${rect.bottom - 40}px`;
    seat.style.height = '40px';
  });
  await settle(page);
  await page.waitForTimeout(100);
  assert.equal(await waitAdd(page, 1), 1, 'shrunken composer: Add restores when placement fits');
  const restored = await page.evaluate(() => ({
    popup: window.__i006.popupInfo(), model: window.__i006.sd030Model(), native: window.__i006.nativeInfo(),
    text: getSelection().toString(),
  }));
  assert.equal(restored.text, selected, 'restored composer: same selection');
  assert.ok(restored.model.placement && restored.model.placement.kind === 'primary',
    'restored composer: primary placement ' + JSON.stringify({ placement: restored.model.placement, bounds: restored.model.bounds,
      anchor: restored.model.anchor, nativeTop: restored.model.nativeTop, nativeBottom: restored.model.nativeBottom,
      size: restored.popup.popup?.rect, expectedKind: restored.popup.popup?.expectedKind }));
  assert.ok(restored.popup.popup && restored.popup.popup.hittable, 'restored composer: Add hittable');
  assert.ok(near(restored.popup.popup.styleLeft, restored.popup.popup.expected.left, 1.5)
    && near(restored.popup.popup.styleTop, restored.popup.popup.expected.top, 1.5), 'restored composer: Add matches SD-030');
  assert.equal(overlaps(restored.popup.popup.rect, restored.native.bar), false, 'restored composer: Add disjoint from native Quote');
  console.log('I012_SD030_COMPOSER', JSON.stringify({
    selection: selected, composer, clamped: { bounds: clamped.model.bounds, placement: clamped.model.placement,
      native: clamped.native.bar, plugin: clamped.popup.popup.rect },
    grown: { placement: grown.model.placement, popup: grown.popup.popup, native: grown.native.bar },
    restored: { bounds: restored.model.bounds, placement: restored.model.placement, popup: restored.popup.popup.rect },
  }));
});

test('UC-041 SD-030 v8: left-edge whole math and chip selections keep source-root bounds without a 12px inset', async (t) => {
  const h = await openFixture(t, {
    label: 'sd030-left-edge',
    assistant: '<div style="height:120px"></div><p id="edge-math" style="margin:0">' + katexX2 + '</p>'
      + '<p id="edge-chip" style="margin:0"><code><button type="button" class="_fileMention_1ypvv_85" title="src/app.ts" aria-label="src/app.ts">' + iconX3 + 'src/app.ts</button></code></p>'
      + '<div style="height:1400px"></div>',
  });
  const { page } = h;
  await page.evaluate(() => { document.querySelector('#chat-scroll').style.height = '500px'; });
  await settle(page);
  const cases = [];
  for (const entry of [
    { name: 'whole-math', quote: 'x2', select: () => {
      const katex = document.querySelector('#edge-math .katex');
      getSelection().setBaseAndExtent(katex, 0, katex, 2);
    } },
    { name: 'whole-chip', quote: 'src/app.ts', select: () => window.__i006.selectText({ selector: '#edge-chip', text: 'src/app.ts' }) },
  ]) {
    await resetSelection(page);
    await page.evaluate(entry.select);
    await settle(page);
    assert.equal(await waitAdd(page, 1), 1, entry.name + ': Add offered at B.left');
    const placedNative = await page.evaluate(() => window.__i006.placeNativeBar());
    await settle(page);
    const info = await page.evaluate(() => ({
      popup: window.__i006.popupInfo(), model: window.__i006.sd030Model(), native: window.__i006.nativeInfo(),
      counts: window.__i006.counts(), selection: getSelection().toString(),
      chipBox: (() => { const chip = document.querySelector('#edge-chip button'); const r = chip.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; })(),
    }));
    assert.ok(info.selection.length > 0, entry.name + ': nonempty native selection');
    assert.ok(placedNative.placed, entry.name + ': fixture native bar placed');
    assert.ok(info.model && info.model.placement, entry.name + ': SD-030 v8 safe placement exists');
    assert.ok(['primary', 'side'].includes(info.model.placement.kind), entry.name + ': known SD-030 branch');
    assert.ok(info.model.bounds.right - info.model.bounds.left > 200,
      entry.name + ': source-root bounds must not collapse: ' + JSON.stringify(info.model.bounds));
    if (entry.name === 'whole-chip') {
      assert.ok(near(info.chipBox.left, info.model.bounds.left, 2),
        entry.name + ': whole chip sits at B.left: ' + JSON.stringify({ chipBox: info.chipBox, bounds: info.model.bounds }));
      assert.ok(info.model.anchor.left <= info.chipBox.left + 24,
        entry.name + ': whole-chip first line starts at the chip/icon edge: ' + JSON.stringify({ anchor: info.model.anchor, chipBox: info.chipBox }));
    } else {
      assert.ok(info.model.anchor.left <= info.model.bounds.left + 2,
        entry.name + ': first visible line starts at B.left/root edge: ' + JSON.stringify({ anchor: info.model.anchor, bounds: info.model.bounds }));
    }
    assert.ok(info.popup.popup && info.popup.popup.hittable, entry.name + ': Add present and hittable');
    assert.ok(info.popup.popup.rect.left < info.model.bounds.left + 12,
      entry.name + ': Add may touch B.left (no 12px inset): ' + JSON.stringify({ rect: info.popup.popup.rect, bounds: info.model.bounds }));
    assert.ok(insideBounds(info.popup.popup.rect, info.model.bounds),
      entry.name + ': full Add rect inside B: ' + JSON.stringify({ rect: info.popup.popup.rect, bounds: info.model.bounds }));
    const nativeBand = { left: info.model.bounds.left, top: info.model.nativeTop, right: info.model.bounds.right, bottom: info.model.nativeBottom };
    assert.equal(overlaps(info.popup.popup.rect, nativeBand), false, entry.name + ': Add disjoint from expected native band');
    assert.equal(overlaps(info.popup.popup.rect, info.native.bar), false, entry.name + ': Add disjoint from native Quote');
    assert.ok(near(info.popup.popup.styleLeft, info.popup.popup.expected.left, 1.5)
      && near(info.popup.popup.styleTop, info.popup.popup.expected.top, 1.5),
      entry.name + ': Add matches SD-030 v8 expected placement');
    assert.equal(info.counts.adds, 1, entry.name + ': one Add');
    assert.equal(info.counts.writes, 0, entry.name + ': no write');
    assert.equal(info.counts.sends, 0, entry.name + ': no Send');
    const opened = await openEditor(page, entry.name);
    assert.equal(opened.editor.quote, entry.quote, entry.name + ': editor exact quote');
    await cancelEditor(page);
    cases.push({ name: entry.name, selection: info.selection, quote: opened.editor.quote, anchor: info.model.anchor,
      bounds: info.model.bounds, placement: info.model.placement, add: info.popup.popup.rect, native: info.native.bar });
  }
  console.log('I012_SD030_LEFT_EDGE', JSON.stringify({ cases }));
});

test('UC-041 SD-030 v8: glyph-start and descendant-overflow selections keep source-root bounds', async (t) => {
  const h = await openFixture(t, {
    label: 'sd030-glyph-start',
    assistant: '<div style="height:120px"></div>'
      + '<p id="glyph-p" style="margin:0">Lead <a id="glyph-a" href="https://example.invalid/glyph" target="_blank" rel="noopener noreferrer">' + iconX3 + 'Docs link</a> tail</p>'
      + '<p id="clip-p" style="margin:0">Lead <span id="clip-span" style="display:inline-block;overflow:hidden;width:80px;height:20px">clipped words</span> tail</p>'
      + '<div style="height:1400px"></div>',
  });
  const { page } = h;
  await page.evaluate(() => { document.querySelector('#chat-scroll').style.height = '500px'; });
  await settle(page);
  const cases = [];
  for (const entry of [
    { name: 'glyph-start', quote: 'Docs link', select: () => {
      const anchor = document.querySelector('#glyph-a');
      getSelection().setBaseAndExtent(anchor.querySelector('path'), 0, anchor.lastChild, anchor.lastChild.length);
    } },
    { name: 'descendant-overflow', quote: 'clipped words', select: () => window.__i006.selectText({ selector: '#clip-span', text: 'clipped words' }) },
  ]) {
    await resetSelection(page);
    await page.evaluate(entry.select);
    await settle(page);
    assert.equal(await waitAdd(page, 1), 1, entry.name + ': Add offered for selection starting inside descendant overflow');
    await page.evaluate(() => window.__i006.placeNativeBar());
    await settle(page);
    const info = await page.evaluate(() => ({
      popup: window.__i006.popupInfo(), model: window.__i006.sd030Model(), native: window.__i006.nativeInfo(),
      counts: window.__i006.counts(), selection: getSelection().toString(),
      glyphBox: (() => { const svg = document.querySelector('#glyph-a svg'); const r = svg.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; })(),
    }));
    assert.equal(info.selection, entry.quote, entry.name + ': selection text');
    assert.ok(info.model && info.model.placement, entry.name + ': SD-030 v8 safe placement exists');
    assert.ok(info.model.bounds.right - info.model.bounds.left > 200,
      entry.name + ': source-root bounds must not collapse to descendant overflow: ' + JSON.stringify(info.model.bounds));
    assert.ok(info.model.bounds.left <= info.glyphBox.left && info.model.bounds.right > info.glyphBox.right + 100,
      entry.name + ': source-root bounds contain the rendered glyph and surrounding line: ' + JSON.stringify({ bounds: info.model.bounds, glyphBox: info.glyphBox }));
    assert.ok(info.popup.popup && info.popup.popup.hittable, entry.name + ': Add present and hittable');
    assert.ok(insideBounds(info.popup.popup.rect, info.model.bounds),
      entry.name + ': full Add rect inside B: ' + JSON.stringify({ rect: info.popup.popup.rect, bounds: info.model.bounds }));
    const nativeBand = { left: info.model.bounds.left, top: info.model.nativeTop, right: info.model.bounds.right, bottom: info.model.nativeBottom };
    assert.equal(overlaps(info.popup.popup.rect, nativeBand), false, entry.name + ': Add disjoint from expected native band');
    assert.equal(overlaps(info.popup.popup.rect, info.native.bar), false, entry.name + ': Add disjoint from native Quote');
    assert.ok(near(info.popup.popup.styleLeft, info.popup.popup.expected.left, 1.5)
      && near(info.popup.popup.styleTop, info.popup.popup.expected.top, 1.5),
      entry.name + ': Add matches SD-030 v8 expected placement');
    assert.equal(info.counts.adds, 1, entry.name + ': one Add');
    assert.equal(info.counts.writes, 0, entry.name + ': no write');
    assert.equal(info.counts.sends, 0, entry.name + ': no Send');
    const opened = await openEditor(page, entry.name);
    assert.equal(opened.editor.quote, entry.quote, entry.name + ': editor exact quote');
    await cancelEditor(page);
    cases.push({ name: entry.name, selection: info.selection, quote: opened.editor.quote, anchor: info.model.anchor,
      bounds: info.model.bounds, placement: info.model.placement, add: info.popup.popup.rect, glyphBox: info.glyphBox });
  }
  console.log('I012_SD030_SOURCE_ROOT', JSON.stringify({ cases }));
});

test('UC-041 SD-030: plugin placement does not read, depend on or hook the native Quote DOM', async (t) => {
  const h = await openFixture(t, {
    label: 'sd030-independence',
    assistant: '<div style="height:300px"></div><p id="independent-target" style="width:240px;margin:0;line-height:20px">independent geometry target</p><div style="height:1400px"></div>',
  });
  const { page } = h;
  await page.evaluate(() => { document.querySelector('#chat-scroll').style.height = '500px'; });
  await settle(page);
  await positionChat(page, '#independent-target', 200);
  const selected = await dragText(page, { selector: '#independent-target', text: 'independent geometry target' });
  assert.equal(selected, 'independent geometry target', 'independent: real drag quote');
  assert.equal(await waitAdd(page, 1), 1, 'independent: one Add');
  const baseline = await page.evaluate(() => ({
    popup: window.__i006.popupInfo(), model: window.__i006.sd030Model(),
    native: window.__i006.nativeInfo(), counts: window.__i006.counts(),
  }));
  assert.equal(baseline.native.present, true, 'independent: native fixture bar present');
  assert.equal(baseline.native.hidden, true, 'independent: native fixture bar initially hidden');
  assert.ok(baseline.model.placement, 'independent: safe placement');
  await page.evaluate(() => window.__i006.placeNativeBar());
  await settle(page);
  const withBar = await page.evaluate(() => ({ popup: window.__i006.popupInfo(), native: window.__i006.nativeInfo() }));
  assert.equal(withBar.native.hidden, false, 'independent: native bar shown');
  assert.ok(withBar.native.hittable, 'independent: native bar hittable');
  assert.ok(near(withBar.popup.popup.rect.left, baseline.popup.popup.rect.left, 0.5)
    && near(withBar.popup.popup.rect.top, baseline.popup.popup.rect.top, 0.5), 'independent: Add unchanged when native bar appears');
  assert.equal(overlaps(withBar.popup.popup.rect, withBar.native.bar), false, 'independent: non-overlap with native bar');
  await page.evaluate(() => {
    const bar = document.querySelector('[data-selection-action-bar]');
    bar.style.left = '0px';
    bar.style.top = '0px';
    bar.style.width = '200px';
    bar.style.height = '60px';
  });
  await settle(page);
  const mutated = await page.evaluate(() => ({ popup: window.__i006.popupInfo() }));
  assert.ok(near(mutated.popup.popup.rect.left, baseline.popup.popup.rect.left, 0.5)
    && near(mutated.popup.popup.rect.top, baseline.popup.popup.rect.top, 0.5), 'independent: Add unchanged by mutated native bar');
  await page.evaluate(() => {
    const bar = document.querySelector('[data-selection-action-bar]');
    window.__nativeBar = bar;
    bar.remove();
  });
  await settle(page);
  await wheel(page, '#chat-scroll', 25);
  const absent = await page.evaluate(() => ({
    popup: window.__i006.popupInfo(), model: window.__i006.sd030Model(),
    native: window.__i006.nativeInfo(), selection: getSelection().toString(),
  }));
  assert.equal(absent.native.present, false, 'independent: native bar absent');
  assert.equal(absent.selection, selected, 'independent: selection retained with native bar absent');
  assert.ok(absent.popup.popup && absent.model.placement, 'independent: Add present without native bar');
  assert.ok(near(absent.popup.popup.styleLeft, absent.popup.popup.expected.left, 1.5)
    && near(absent.popup.popup.styleTop, absent.popup.popup.expected.top, 1.5), 'independent: Add follows SD-030 geometry without native bar');
  await page.evaluate(() => {
    document.querySelector('#chat-flow').append(window.__nativeBar);
    delete window.__nativeBar;
  });
  await page.evaluate(() => window.__i006.placeNativeBar());
  await settle(page);
  const restoredBar = await page.evaluate(() => ({ popup: window.__i006.popupInfo(), native: window.__i006.nativeInfo() }));
  assert.equal(restoredBar.native.hidden, false, 'independent: native bar restored');
  assert.ok(restoredBar.native.hittable, 'independent: restored native bar hittable');
  assert.ok(near(restoredBar.popup.popup.rect.left, absent.popup.popup.rect.left, 0.5)
    && near(restoredBar.popup.popup.rect.top, absent.popup.popup.rect.top, 0.5), 'independent: Add unchanged when native bar returns');
  assert.equal(overlaps(restoredBar.popup.popup.rect, restoredBar.native.bar), false, 'independent: non-overlap after native bar restore');
  await page.evaluate(() => {
    const bar = document.querySelector('[data-selection-action-bar]'), button = bar.querySelector('button');
    window.__patchedNative = { bar, button, barRect: bar.getBoundingClientRect, buttonRect: button.getBoundingClientRect };
    bar.getBoundingClientRect = () => { throw new Error('plugin read native Quote bar'); };
    button.getBoundingClientRect = () => { throw new Error('plugin read native Quote button'); };
  });
  await wheel(page, '#chat-scroll', 15);
  await settle(page);
  await page.waitForTimeout(100);
  const guarded = await page.evaluate(() => {
    const popup = window.__i006.popupInfo(), model = window.__i006.sd030Model();
    const patched = window.__patchedNative;
    patched.bar.getBoundingClientRect = patched.barRect;
    patched.button.getBoundingClientRect = patched.buttonRect;
    delete window.__patchedNative;
    return { popup, model, selection: getSelection().toString() };
  });
  assert.equal(guarded.selection, selected, 'independent: selection retained while native rect reads throw');
  assert.ok(guarded.popup.popup, 'independent: Add present while native rect reads throw');
  assert.ok(guarded.model.placement, 'independent: placement exists while native rect reads throw');
  assert.ok(near(guarded.popup.popup.styleLeft, guarded.popup.popup.expected.left, 1.5)
    && near(guarded.popup.popup.styleTop, guarded.popup.popup.expected.top, 1.5), 'independent: Add updates without native DOM reads');
  assert.deepEqual(h.audit.errors, [], 'independent: no page errors while native rect reads throw');
  const cdp = await page.context().newCDPSession(page);
  const barObject = await cdp.send('Runtime.evaluate', { expression: 'document.querySelector("[data-selection-action-bar]")' });
  const barListeners = await cdp.send('DOMDebugger.getEventListeners', { objectId: barObject.result.objectId });
  const buttonObject = await cdp.send('Runtime.evaluate', { expression: 'document.querySelector("[data-selection-action-bar] button")' });
  const buttonListeners = await cdp.send('DOMDebugger.getEventListeners', { objectId: buttonObject.result.objectId });
  await cdp.detach();
  assert.equal(barListeners.listeners.length, 0, 'independent: no listeners added to native bar');
  assert.equal(buttonListeners.listeners.length, 0, 'independent: no listeners added to native Quote button');
  const counts = await page.evaluate(() => window.__i006.counts());
  assert.equal(counts.writes, 0, 'independent: no writes');
  assert.equal(counts.sends, 0, 'independent: no Send');
  assert.equal(counts.dialogs, 0, 'independent: no editor');
  console.log('I012_SD030_INDEPENDENT', JSON.stringify({
    selection: selected, baseline: baseline.popup.popup.rect, withBar: withBar.popup.popup.rect, mutated: mutated.popup.popup.rect,
    absentExpected: absent.popup.popup.expected, absent: absent.popup.popup.rect, restoredBar: restoredBar.popup.popup.rect,
    guardedExpected: guarded.popup.popup.expected, guarded: guarded.popup.popup.rect,
    barListeners: barListeners.listeners.length, buttonListeners: buttonListeners.listeners.length,
  }));
});

async function resetSelection(page) {
  await page.evaluate(() => window.__i006.clear());
  await settle(page);
  await waitNoPopup(page);
}
