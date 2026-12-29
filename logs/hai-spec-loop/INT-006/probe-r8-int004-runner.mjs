// Reviewer-owned offline integration runner for INT-004 I-006 (UC-020..UC-023).
// Runs headless Chromium against the sealed client.js with route-fulfilled HTTPS .invalid assets.
// No HTTP listener, no live DSH, no model call, no Send, no external requests.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { build } from '../../node_modules/esbuild/lib/main.js';
import { chromium } from '../../.hai/node_modules/playwright/index.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const LOOP = fileURLToPath(new URL('./', import.meta.url));
const ORIGIN = 'https://int004-links.invalid';
const PREVIEW = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/';
const SEALED_CLIENT_SHA256 = '9e2ac115065b78f194a68c01984741ef728a1789d249baca97d6326f8d0fbc27';
const PIN_FILE = 'logs/hai-spec-loop/INT-004/pins.sha256';

assert.equal(process.version, 'v24.21.0', 'I-006 requires the bundled Node v24.21.0');
assert.equal(process.env.HAI_LEGACY_CLIENT, undefined, 'HAI_LEGACY_CLIENT must be unset');

// Verify pins first; a missing or mismatched pin is a blocked gate, never invented evidence.
const pinCheck = spawnSync('shasum', ['-a', '256', '-c', PIN_FILE], { cwd: ROOT, encoding: 'utf8' });
assert.equal(pinCheck.status, 0, 'renderer pins must verify:\n' + pinCheck.stdout + pinCheck.stderr);
const pinOk = pinCheck.stdout.split('\n').filter(line => /: OK$/.test(line));
assert.equal(pinOk.length, 3, 'all three pinned extracts must verify:\n' + pinCheck.stdout);
for (const expected of ['pins/rc2-documentpreview.js: OK', 'pins/rc5-documentpreview.js: OK', 'pins/rc5-web-shell.js: OK']) {
  assert.ok(pinOk.some(line => line.includes(expected)), 'missing verified pin ' + expected);
}
const shellPin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-004/pins/rc5-web-shell.js'), 'utf8');
const previewPin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-004/pins/rc5-documentpreview.js'), 'utf8');
assert.ok(shellPin.includes('function lU('), 'pinned shell must contain the lU anchor');
assert.ok(shellPin.includes('function cU('), 'pinned shell must contain the cU file chip');
assert.ok(shellPin.includes('function fU('), 'pinned shell must contain the fU image');
assert.ok(shellPin.includes('function VA(') || shellPin.includes('St.linkIcon'), 'pinned shell must contain the link icon mapping');
assert.ok(previewPin.includes('"data-document-markdown": true'), 'pinned preview must contain the Markdown owner');
const ghStart = shellPin.indexOf('x0={title:"GitHub"');
assert.ok(ghStart >= 0, 'pinned shell must contain the GitHub favicon source');
const ghPathStart = shellPin.indexOf('path:"', ghStart);
const ghPathEnd = shellPin.indexOf('",source:', ghPathStart);
assert.ok(ghPathStart >= 0 && ghPathEnd > ghPathStart, 'pinned GitHub favicon path must be extractable');
const GITHUB_ICON_PATH = shellPin.slice(ghPathStart + 6, ghPathEnd);
assert.ok(GITHUB_ICON_PATH.startsWith('M12 .297c-6.63'), 'pinned GitHub favicon path shape');
for (const d of [
  'M7.99986 14.0887C11.3626 14.0887',
  'M2.34619 8H13.6538',
  'M7.99976 14.0889C9.23509 14.0889',
  'M7.99973 14.0889C6.76445 14.0889',
]) assert.ok(shellPin.includes(d), 'pinned X3 fallback path missing: ' + d);

const clientBytes = readFileSync(resolve(ROOT, 'client.js'));
const clientSha = createHash('sha256').update(clientBytes).digest('hex');
assert.equal(clientSha, SEALED_CLIENT_SHA256, 'loaded client.js must be the sealed T-009 artifact');
if (process.env.INT004_CLIENT_SHA256) assert.equal(process.env.INT004_CLIENT_SHA256, SEALED_CLIENT_SHA256, 'INT004_CLIENT_SHA256 must match the sealed digest');

const iconGA = `<svg width="14" height="14" class="_linkIcon_1ypvv_94" viewBox="-2 -2 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="${GITHUB_ICON_PATH}" fill="currentColor"></path></svg>`;
const iconX3 = '<svg width="14" height="14" class="_linkIcon_1ypvv_94" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.5"><path d="M7.99986 14.0887C11.3626 14.0887 14.0886 11.3627 14.0886 7.99998C14.0886 4.63727 11.3626 1.91125 7.99986 1.91125C4.63715 1.91125 1.91113 4.63727 1.91113 7.99998C1.91113 11.3627 4.63715 14.0887 7.99986 14.0887Z" stroke="currentColor"></path><path d="M2.34619 8H13.6538" stroke="currentColor" stroke-linecap="square"></path><path d="M7.99976 14.0889C9.23509 14.0889 10.1743 11.3629 10.1743 8.00006C10.1743 4.63739 9.23509 1.91138 7.99976 1.91138" stroke="currentColor"></path><path d="M7.99973 14.0889C6.76445 14.0889 5.8252 11.3629 5.8252 8.00006C5.8252 4.63739 6.76445 1.91138 7.99973 1.91138" stroke="currentColor"></path></svg>';
const imgTag = '<img class="_image_1ypvv_287" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="preview" loading="lazy" decoding="async" referrerpolicy="no-referrer">';
const anchor = (href, children) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${children}</a>`;
const linkX3 = (text, href = 'https://example.invalid/links') => anchor(href, iconX3 + text);
const linkGA = (text, href = 'https://github.com/RohanAwhad/dsh-inline-comments/issues/7') => anchor(href, iconGA + text);
const rawSvg = (attrs, children) => `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"${attrs ? ' ' + attrs : ''}>${children}</svg>`;
const shape = '<path d="M0 0H4" fill="currentColor"></path>';

const CSS = `:root{--dsw-font-family:system-ui;--dsw-alias-bg-base:#fff;--dsw-alias-bg-overlay:#fff;--dsw-alias-label-primary:#132039;--dsw-alias-brand-primary:#14556e;--dsw-alias-label-secondary:#30455d;--dsw-alias-border-l2:#ccd3dd;--dsw-alias-bg-layer-1:#f7f8fa;--dsw-alias-bg-layer-2:#eef2f6;--dsw-alias-state-error-primary:#c00}
*{box-sizing:border-box}html,body{margin:0;height:100%;font:14px/1.4 system-ui;background:#fff}#shell{display:grid;grid-template-columns:minmax(0,1fr) 480px;height:100vh;position:relative;overflow:hidden}
main{padding:40px 20px;overflow:auto;min-width:0}aside[data-rightbar-col]{grid-column:2;grid-row:1;min-width:0;height:100vh;overflow:hidden;border-left:1px solid #ccc;background:#fff;position:relative}
aside [data-sidebar-right-session]{height:100%}aside [data-sidebar-right-panel]{height:100%}section[data-dockkit-pane],section[data-dockkit-float]{height:100%;display:flex;flex-direction:column;min-height:0;margin:0}
[role=tab]{flex:0 0 auto;height:32px;line-height:32px;padding:0 8px;border-bottom:1px solid #ddd}div[data-dockkit-float-title]{flex:0 0 auto;padding:4px 8px;border-bottom:1px solid #ddd}
div[data-sidebar-right-tab][data-sidebar-right-occurrence]{flex:1;min-height:0;display:flex;flex-direction:column}div[data-sidebar-right-tab][data-sidebar-right-occurrence]>[data-textpreview-url]{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}div[data-textpreview-url]>div:first-child{flex:0 0 auto}
[data-textpreview-body]{flex:1;min-height:0;position:relative;overflow:auto}[data-shell-overlay]{position:absolute;inset:0;pointer-events:none;z-index:10}[data-shell-overlay]>*{pointer-events:auto}
#dock-A{min-height:90px;border-top:1px solid #ddd;padding:8px}pre{white-space:pre-wrap;margin:0;padding:8px}button{font:inherit}
[data-code-block-content] code{display:block;counter-reset:line;white-space:normal}.line{display:block;position:relative;padding-left:3ch;white-space:pre-wrap;counter-increment:line}.line::before{position:absolute;left:0;content:counter(line);user-select:none}
[data-document-zoom-scrollport]{width:280px;height:180px;overflow:auto}[data-pdf-preview]{display:flex;flex-direction:column;gap:8px}[data-document-zoom-surface]{position:relative;height:58px}
[data-document-zoom-surface] > canvas,[data-pdf-text]{position:absolute;inset:0;width:100%;height:100%}[data-pdf-text],.textLayer{overflow:clip}.textLayer{height:100%;white-space:pre}.textLayer [role=presentation]{user-select:text}.textLayer .markedContent{display:contents}.endOfContent{position:absolute;user-select:none}`;

// Browser-side harness helper. This is serialized into the fixture page.
function installHelpers() {
  const $ = (selector) => {
    const el = document.querySelector(selector);
    if (!el) throw Error('missing ' + selector);
    return el;
  };
  const nodesOf = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let full = '';
    let node;
    while ((node = walker.nextNode())) {
      nodes.push({ node, start: full.length });
      full += node.data;
    }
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
  const anchorInfo = ({ glyphSelector = null } = {}) => {
    const selection = getSelection();
    if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) {
      return { text: selection ? selection.toString() : '', empty: true, glyphIntersects: false, visible: null, textAnchor: null, range: null };
    }
    const range = selection.getRangeAt(0);
    const common = range.commonAncestorContainer;
    const startEl = common.nodeType === 1 ? common : common.parentElement;
    if (!startEl) return { text: selection.toString(), empty: true, glyphIntersects: false, visible: null, textAnchor: null, range: null };
    const clip = clipBounds(startEl);
    const rangeRect = range.getBoundingClientRect();
    const rect = { left: rangeRect.left, top: rangeRect.top, right: rangeRect.right, bottom: rangeRect.bottom, width: rangeRect.width, height: rangeRect.height };
    const intersects = (r) => r.width > 0 && r.height > 0 && r.right > clip.left && r.bottom > clip.top && r.left < clip.right && r.top < clip.bottom;
    let visible = null;
    if (clip.right > clip.left && clip.bottom > clip.top && [...range.getClientRects()].some(intersects)) {
      const candidate = { left: Math.max(clip.left, rect.left), top: Math.max(clip.top, rect.top), right: Math.min(clip.right, rect.right), bottom: Math.min(clip.bottom, rect.bottom) };
      if (area(candidate)) visible = candidate;
    }
    let union = null;
    let hit = false;
    const slice = document.createRange();
    const walker = document.createTreeWalker(startEl, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
    });
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node;
      if (text.parentElement && text.parentElement.closest('svg')) continue;
      const from = text === range.startContainer ? range.startOffset : 0;
      const to = text === range.endContainer ? range.endOffset : text.length;
      if (from >= to) continue;
      slice.setStart(text, from);
      slice.setEnd(text, to);
      for (const r of slice.getClientRects()) {
        union = union
          ? { left: Math.min(union.left, r.left), top: Math.min(union.top, r.top), right: Math.max(union.right, r.right), bottom: Math.max(union.bottom, r.bottom) }
          : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
        if (area(r) && r.right > clip.left && r.bottom > clip.top && r.left < clip.right && r.top < clip.bottom) hit = true;
      }
    }
    let textAnchor = null;
    if (union && hit) {
      const candidate = { left: Math.max(clip.left, union.left), top: Math.max(clip.top, union.top), right: Math.min(clip.right, union.right), bottom: Math.min(clip.bottom, union.bottom) };
      if (area(candidate)) textAnchor = candidate;
    }
    const glyphEl = glyphSelector ? document.querySelector(glyphSelector) : null;
    return {
      text: selection.toString(),
      range: rect,
      rangeRects: [...range.getClientRects()].map(r => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height })),
      visible,
      textAnchor,
      clip,
      glyphIntersects: !!glyphEl && range.intersectsNode(glyphEl),
      glyphRect: glyphEl ? (() => { const r = glyphEl.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; })() : null,
    };
  };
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
            return { x: side === 'start' ? box.left + box.width * 0.25 : box.left + box.width * 0.75, y: box.top + box.height / 2, left: box.left, right: box.right };
          }
        }
        throw Error('points: offset out of range ' + offset);
      };
      return { start: at(index, 'start'), end: at(index + text.length - 1, 'end') };
    },
    selectText({ selector, text, occurrence = 0, from = 0, to = undefined, reverse = false }) {
      const { nodes, full } = nodesOf($(selector));
      let index = -1;
      for (let i = 0; i <= occurrence; i++) {
        index = full.indexOf(text, index + 1);
        if (index < 0) throw Error('selectText: missing text ' + JSON.stringify(text) + ' in ' + JSON.stringify(full.slice(0, 240)));
      }
      const start = index + from;
      const end = index + (to === undefined ? text.length : to);
      const a = locate(nodes, start, false);
      const b = locate(nodes, end, true);
      getSelection().setBaseAndExtent(reverse ? b.node : a.node, reverse ? b.offset : a.offset, reverse ? a.node : b.node, reverse ? a.offset : b.offset);
    },
    selectContents(selector) {
      const el = $(selector);
      getSelection().setBaseAndExtent(el, 0, el, el.childNodes.length);
    },
    selectElements({ startSelector, startOffset, endSelector, endOffset }) {
      getSelection().setBaseAndExtent($(startSelector), startOffset, $(endSelector), endOffset);
    },
    selectCollapsed(selector, offset) {
      const { nodes } = nodesOf($(selector));
      const at = locate(nodes, offset, false);
      getSelection().setBaseAndExtent(at.node, at.offset, at.node, at.offset);
    },
    anchorInfo,
    popupInfo({ glyphSelector = null } = {}) {
      const info = anchorInfo({ glyphSelector });
      const popup = document.querySelector('.dic-selection');
      if (!popup) return { ...info, popup: null };
      const rect = popup.getBoundingClientRect();
      const button = popup.querySelector('button');
      const size = { width: rect.width, height: rect.height };
      const viewport = { width: innerWidth, height: innerHeight };
      const expectedFor = (anchor) => anchor ? popupPosition(anchor, size, viewport) : null;
      return {
        ...info,
        popup: {
          count: document.querySelectorAll('.dic-selection').length,
          buttonCount: popup.querySelectorAll('button').length,
          buttonText: button ? button.textContent : null,
          styleLeft: parseFloat(popup.style.left),
          styleTop: parseFloat(popup.style.top),
          rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
          expectedText: expectedFor(info.textAnchor),
          expectedVisible: expectedFor(info.visible),
          inViewport: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,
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
  };
}

function fixtureHostBody(React, createPortal, createRoot) {
  const host = window.fixture = { sessions: {}, slots: new Map(), effects: [], roots: [], imports: [], sends: [] };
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
        else {
          occurrences.push({ ...unit, offset, length: unit.clipboardText.length });
          offset += unit.clipboardText.length;
        }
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
      requireThat(id === '@local/dsh-inline-comments', 'wrong client id ' + id);
      host.pluginId = id;
      host.plugin = factory((name) => {
        requireThat(name === 'react', 'unexpected client import ' + name);
        host.imports.push(name);
        return React;
      });
    },
  };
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
    return { A: host.sessions.A.parts(), B: host.sessions.B.parts(), source: host.source?.name ?? null, slots: host.slots.size, roots: host.roots.length, sends: host.sends.length };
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
const markdownPane = ({ id, body, file = 'docs/review.md', label = 'review.md', kind = 'markdown', float = false, marker }) => pane({
  id, kind, float, marker: marker ?? PREVIEW + kind, url: `dsh-resource://file/session/A/${file}`, label, title: file,
  content: `<div data-document-markdown><div class="_markdown_1ypvv_5">${body}</div></div>`,
});
const codeBody = '<div data-code-preview><div data-line-numbers="true"><div data-code-block-banner>TypeScript <button type="button">Copy</button></div><div data-code-block-content><pre><code><span class="line">const <i>alpha</i> = 1;</span>\n<span class="line">  return <i>alpha</i> + 2;</span></code></pre></div></div></div>';
const plainBody = '<div data-textpreview-plain><pre data-textpreview-page="1"><div data-textpreview-line="1">prefix middle\n</div><div data-textpreview-line="2">  second tail\n</div></pre></div>';
const pdfFrame = (text) => `<section data-document-zoom-frame data-document-zoom-mode="fit-width" style="--document-zoom:1"><div data-document-zoom-scrollport><section data-pdf-preview><div data-pdf-page="1"><div data-document-zoom-surface><canvas role="img"></canvas><div data-pdf-text><div class="textLayer">${text}<div class="endOfContent"></div></div></div></div></div></section></div><button type="button">Zoom</button></section>`;
const pdfPane = ({ id, text, file = 'docs/report.pdf', kind = 'pdf', float = false }) => pane({
  id, kind, float, url: `dsh-resource://file/session/A/${file}`, label: file.split('/').pop(), title: file,
  marker: PREVIEW + kind,
  content: kind === 'office' ? `<div>${pdfFrame(text)}</div>` : pdfFrame(text),
});
// Shipped host wrappers seen in the live app: PDF body > div[data-slot="sidebar.right.tab.document"] > frame;
// Office body > same outer slot > OfficeBody container div > div[data-slot="sidebar.right.tab.document.office.pdf"] > frame.
const docSlot = (name, inner) => `<div data-slot="${name}" style="display: contents">${inner}</div>`;
const officeBody = (inner) => `<div class="QRQHxG_body">${inner}</div>`;
const livePdfPane = ({ id, text, file = 'docs/report.pdf', kind = 'pdf', float = false }) => pane({
  id, kind, float, url: `dsh-resource://file/session/A/${file}`, label: file.split('/').pop(), title: file,
  marker: PREVIEW + kind,
  content: kind === 'pdf'
    ? docSlot('sidebar.right.tab.document', pdfFrame(text))
    : docSlot('sidebar.right.tab.document', officeBody(docSlot('sidebar.right.tab.document.office.pdf', pdfFrame(text)))),
});
const fixtureHtml = ({ assistant = '<p>Finished assistant passage.</p>', sidebarHtml = '', extraMain = '' }) => `<!doctype html><html lang="en"><meta charset="utf-8"><link rel="icon" href="data:,"><title>INT-004 I-006 fixture</title><style>${CSS}</style><div id="shell"><main data-conversation-content data-conversation-session="A"><section id="assistant-row" data-chat-flow-kind="assistant-step" data-chat-node-key="A-done"><div class="_markdown_1ypvv_5" id="assistant-markdown">${assistant}</div></section><section id="running-row" data-chat-flow-kind="assistant-step" data-chat-node-key="A-running"><div class="_markdown_1ypvv_5"><p>Streaming assistant passage.</p></div></section><section id="tool-row" data-chat-flow-kind="tool-call" data-chat-node-key="A-tool"><div class="_markdown_1ypvv_5"><p>Tool call passage.</p></div></section><div id="unowned"></div>${extraMain}<div id="dock-A"></div></main><div hidden data-conversation-content data-conversation-session="B"><div id="dock-B"></div></div>${sidebarHtml}<div data-shell-overlay></div></div><script src="/fixture-host.js"></script><script src="/inline-comments.js"></script><script>fixture.mount({A:["Draft before. "]})</script></html>`;

const ALL_AUDIT = { pages: 0, requests: [], unexpected: [], failed: [], sockets: [], errors: [], console: [], sends: 0 };
let fixtureDeps;
let fixtureDepsSource;
let hostBundle;
let browser;
let browserPid;
let browserProfile;
let chromeVersion;
let reactVersion;
let reactDomVersion;
let playwrightVersion;

function installFixtureDeps() {
  const dir = mkdtempSync(join(tmpdir(), 'int004-i006-deps-'));
  const npm = spawnSync('npm', ['--prefix', dir, 'install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', 'react@19.2.8', 'react-dom@19.2.8'], {
    encoding: 'utf8',
    env: { ...process.env, npm_config_offline: 'true', npm_config_audit: 'false', npm_config_fund: 'false' },
  });
  assert.equal(npm.status, 0, 'offline fixture React install must succeed (isolated temp dir):\n' + npm.stdout + npm.stderr);
  const nodeModules = join(dir, 'node_modules');
  assert.equal(JSON.parse(readFileSync(join(nodeModules, 'react/package.json'), 'utf8')).version, '19.2.8');
  assert.equal(JSON.parse(readFileSync(join(nodeModules, 'react-dom/package.json'), 'utf8')).version, '19.2.8');
  return { dir, nodeModules, source: 'npm --offline --ignore-scripts into isolated mkdtemp' };
}

before(async () => {
  assert.equal(resolve(ROOT), process.cwd(), 'runner must be executed from the INT-004 worktree root');
  fixtureDeps = installFixtureDeps();
  const hostEntry = [
    "import * as React from 'react';",
    "import { createPortal } from 'react-dom';",
    "import { createRoot } from 'react-dom/client';",
    `(${fixtureHostBody.toString()})(React, createPortal, createRoot);`,
  ].join('\n');
  hostBundle = (await build({
    stdin: { contents: hostEntry, resolveDir: ROOT, loader: 'js' },
    bundle: true, write: false, format: 'iife', platform: 'browser', target: 'chrome120',
    nodePaths: [fixtureDeps.nodeModules], define: { 'process.env.NODE_ENV': '"production"' },
  })).outputFiles[0].contents;
  reactVersion = JSON.parse(readFileSync(join(fixtureDeps.nodeModules, 'react/package.json'), 'utf8')).version;
  reactDomVersion = JSON.parse(readFileSync(join(fixtureDeps.nodeModules, 'react-dom/package.json'), 'utf8')).version;
  playwrightVersion = JSON.parse(readFileSync(resolve(ROOT, '.hai/node_modules/playwright/package.json'), 'utf8')).version;
  assert.equal(reactVersion, '19.2.8');
  assert.equal(reactDomVersion, '19.2.8');

  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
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
  const headlessArg = commandLine.arguments.find((arg) => arg === '--headless' || arg === '--headless=new');
  await cdp.detach();
  assert.ok(browserPid > 0, 'browser pid must be observable');
  assert.ok(browserProfile && existsSync(browserProfile), 'browser profile must exist while running');
  assert.ok(headlessArg, 'Chrome must attest headless mode');
  console.log('I006_ENV', JSON.stringify({
    node: process.version, chrome: chromeVersion, headlessArg, playwright: playwrightVersion, react: reactVersion, reactDom: reactDomVersion,
    clientSha, sealedClientSha: SEALED_CLIENT_SHA256, pins: pinOk, origin: ORIGIN, offline: true, serviceWorkers: 'block',
    servers: 0, fixtureDeps: fixtureDeps.source, envNames: Object.keys(process.env).filter((name) => /^(INT004_|CHROME_BIN$|npm_config_)/.test(name)).sort(),
    worktree: ROOT, browserPid, profileCaptured: !!browserProfile,
  }));
});

after(async () => {
  if (browser) {
    await browser.close();
    assert.equal(browser.isConnected(), false, 'browser must be closed');
  }
  const alive = browserPid ? spawnSync('/bin/ps', ['-p', String(browserPid), '-o', 'pid=']).status === 0 : false;
  const profileExists = browserProfile ? existsSync(browserProfile) : false;
  if (fixtureDeps?.dir) rmSync(fixtureDeps.dir, { recursive: true, force: true });
  const depsRemoved = !!fixtureDeps?.dir && !existsSync(fixtureDeps.dir);
  console.log('I006_CLEANUP', JSON.stringify({
    browserClosed: browser ? !browser.isConnected() : true, browserPid, pidAlive: alive, profileCaptured: !!browserProfile,
    profileRemoved: !profileExists, depsRemoved, pages: ALL_AUDIT.pages, sends: ALL_AUDIT.sends,
    unexpectedRequests: ALL_AUDIT.unexpected.length, failedRequests: ALL_AUDIT.failed.length, sockets: ALL_AUDIT.sockets.length,
    pageErrors: ALL_AUDIT.errors.length, consoleWarningsErrors: ALL_AUDIT.console.length,
  }));
  assert.equal(alive, false, 'browser process must be gone after close');
  assert.equal(profileExists, false, 'browser profile must be removed after close');
  assert.equal(depsRemoved, true, 'isolated fixture dependency directory must be removed');
  assert.deepEqual(ALL_AUDIT.unexpected, [], 'no unexpected requests across all pages');
  assert.deepEqual(ALL_AUDIT.failed, [], 'no failed requests across all pages');
  assert.deepEqual(ALL_AUDIT.sockets, [], 'no WebSockets across all pages');
  assert.deepEqual(ALL_AUDIT.errors, [], 'no page errors across all pages');
  assert.deepEqual(ALL_AUDIT.console, [], 'no console warnings/errors across all pages');
  assert.equal(ALL_AUDIT.sends, 0, 'no Send may occur in this offline gate');
});

async function openFixture(t, { label, assistant, sidebarHtml = '', extraMain = '' }) {
  assert.ok(browser, 'browser must be started');
  const html = fixtureHtml({ assistant, sidebarHtml, extraMain });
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
        serviceWorkers: document.querySelectorAll('iframe').length,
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
      console.log('I006_PAGE', JSON.stringify({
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
async function dragText(page, { selector, text, occurrence = 0, reverse = false }) {
  const points = await page.evaluate(({ selector, text, occurrence }) => window.__i006.points({ selector, text, occurrence }), { selector, text, occurrence });
  await dragBetween(page, reverse ? points.end : points.start, reverse ? points.start : points.end);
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
async function clearSelection(page) {
  await page.evaluate(() => window.__i006.clear());
  await settle(page);
  await waitNoPopup(page).catch(() => {});
}
async function fixtureState(page) {
  return page.evaluate(() => ({
    writes: window.fixture.sessions.A.writes.map((write) => ({ kind: write.kind, accepted: write.accepted, target: write.target, targets: write.targets, value: write.value, span: write.span })),
    count: window.fixture.sessions.A.writes.length,
    draft: window.fixture.sessions.A.read().draft,
    occurrences: window.fixture.sessions.A.read().occurrences.map((item) => ({ source: item.source, ref: item.ref, offset: item.offset, length: item.length, occurrenceId: item.occurrenceId })),
    sends: window.fixture.sends.length,
    chips: [...document.querySelectorAll('[data-fixture-chip]')].map((el) => ({ label: el.textContent, occurrence: el.getAttribute('data-fixture-occurrence'), source: el.getAttribute('data-fixture-chip') })),
  }));
}
async function openEditor(page) {
  const baseline = await fixtureState(page);
  assert.equal(await page.locator('.dic-selection button').count(), 1, 'exactly one Add before clicking it');
  await page.locator('.dic-selection button').click();
  await page.getByRole('dialog').waitFor({ state: 'visible' });
  await settle(page);
  const editor = await page.evaluate(() => window.__i006.editorState());
  const after = await fixtureState(page);
  assert.equal(after.count, baseline.count, 'opening the editor writes nothing');
  assert.equal(after.draft, baseline.draft, 'opening the editor leaves the draft unchanged');
  assert.equal(after.sends, 0, 'opening the editor sends nothing');
  return { editor, baseline, after };
}
async function cancelEditor(page) {
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'detached' }).catch(() => {});
  await settle(page);
  await clearSelection(page);
}
async function assertPopup(page, { glyphSelector = null, expectGlyph = null } = {}) {
  const info = await page.evaluate(({ glyphSelector }) => window.__i006.popupInfo({ glyphSelector }), { glyphSelector });
  assert.ok(info.popup, 'Add popup must be present');
  assert.equal(info.popup.count, 1, 'exactly one Add popup');
  assert.equal(info.popup.buttonCount, 1, 'exactly one Add button');
  assert.equal(info.popup.buttonText, 'Add comment', 'Add button label');
  assert.ok(info.popup.inViewport, 'Add popup must be visible in the viewport');
  if (expectGlyph !== null) assert.equal(info.glyphIntersects, expectGlyph, 'selection/glyph intersection');
  const expected = info.glyphIntersects ? info.popup.expectedText : info.popup.expectedVisible;
  assert.ok(expected, 'expected popup position from ' + (info.glyphIntersects ? 'SD-015 text-slice anchor' : 'visibleAnchor'));
  assert.ok(Math.abs(info.popup.styleLeft - expected.left) <= 1, 'Add left ' + info.popup.styleLeft + ' must equal expected ' + expected.left);
  assert.ok(Math.abs(info.popup.styleTop - expected.top) <= 1, 'Add top ' + info.popup.styleTop + ' must equal expected ' + expected.top);
  return info;
}
async function expectNoAdd(page, label, { writes = 0, requireSelection = true } = {}) {
  await settle(page);
  await page.waitForTimeout(80);
  const state = await page.evaluate(() => ({
    adds: document.querySelectorAll('.dic-selection').length,
    buttons: document.querySelectorAll('.dic-selection button').length,
    dialogs: document.querySelectorAll('[role=dialog]').length,
    writes: window.fixture.sessions.A.writes.length,
    sends: window.fixture.sends.length,
    selection: getSelection().toString(),
    ranges: getSelection() ? getSelection().rangeCount : 0,
    collapsed: getSelection() ? getSelection().isCollapsed : true,
  }));
  assert.equal(state.adds, 0, label + ': no Add popup');
  assert.equal(state.buttons, 0, label + ': no Add button');
  assert.equal(state.dialogs, 0, label + ': no editor');
  assert.equal(state.writes, writes, label + ': no draft write');
  assert.equal(state.sends, 0, label + ': no Send');
  if (requireSelection) assert.ok(state.ranges === 1 && !state.collapsed, label + ': a non-collapsed native selection existed');
  return state;
}
const fillNoteAndSave = async (page, note) => {
  await page.locator('#dic-comment-text').fill(note);
  const beforeClick = await fixtureState(page);
  await page.locator('[role=dialog] .dic-primary').click();
  await page.getByRole('dialog').waitFor({ state: 'detached' }).catch(() => {});
  await settle(page);
  const after = await fixtureState(page);
  assert.equal(after.sends, 0, 'Save never sends');
  return { beforeClick, after };
};
const codecText = (page, ref) => page.evaluate(async (value) => {
  const codec = window.fixture.source.codec;
  return { clipboard: codec.clipboardText(value), serialized: await codec.serialize(value, new AbortController().signal) };
}, ref);

test('I-006 environment: pins verified and sealed client.js digest recorded', () => {
  assert.equal(pinOk.length, 3);
  assert.equal(clientSha, SEALED_CLIENT_SHA256);
  assert.ok(shellPin.includes(GITHUB_ICON_PATH));
  console.log('I006_SEALS', JSON.stringify({
    pins: pinOk, clientSha, expectedClientSha: SEALED_CLIENT_SHA256,
    shellPin: 'logs/hai-spec-loop/INT-004/pins/rc5-web-shell.js', previewPin: 'logs/hai-spec-loop/INT-004/pins/rc5-documentpreview.js',
    fixtureShapes: 'lU anchor + leading aria-hidden svg (GA favicon + X3 fallback), cU file button, fU img/anchor image, MarkdownText markdown owner',
  }));
});

test('UC-020 assistant rendered links: GA and X3 glyphs, real drags forward/reverse, exact quote, source/editor, zero writes before Save', async (t) => {
  const assistant = `<p id="ga-link">Lead ${linkGA('GitHub link')} tail</p><p id="x3-link">Lead ${linkX3('Docs link')} tail</p>`;
  const h = await openFixture(t, { label: 'assistant-variants', assistant });
  const { page } = h;

  const gaNative = await dragText(page, { selector: '#ga-link', text: 'Lead GitHub link' });
  assert.equal(gaNative, 'Lead GitHub link', 'GA real drag quote');
  assert.equal(await waitAdd(page, 1), 1, 'GA drag offers one Add');
  const gaInfo = await assertPopup(page, { glyphSelector: '#ga-link a svg', expectGlyph: true });
  assert.ok(gaInfo.textAnchor, 'GA glyph-spanning selection has SD-015 text anchor');
  const gaOpened = await openEditor(page);
  assert.equal(gaOpened.editor.title, 'Comment on selection');
  assert.equal(gaOpened.editor.quote, gaNative.trim());
  assert.equal(gaOpened.editor.source, null, 'assistant editor has no sidebar source line');
  assert.equal(gaOpened.editor.primary, 'Add comment');
  assert.equal(gaOpened.editor.ui, true);
  assert.equal(gaOpened.editor.scrim, true);
  assert.equal(gaOpened.baseline.count, 0, 'zero writes before Save (GA)');
  assert.equal(gaOpened.baseline.sends, 0, 'zero sends before Save (GA)');
  await cancelEditor(page);

  const x3Reverse = await dragText(page, { selector: '#x3-link', text: 'Lead Docs link tail', reverse: true });
  assert.equal(x3Reverse, 'Lead Docs link tail', 'X3 reverse real drag quote');
  assert.equal(await waitAdd(page, 1), 1, 'X3 reverse drag offers one Add');
  await assertPopup(page, { glyphSelector: '#x3-link a svg', expectGlyph: true });
  const x3Opened = await openEditor(page);
  assert.equal(x3Opened.editor.quote, x3Reverse.trim());
  assert.equal(x3Opened.baseline.count, 0, 'zero writes before Save (X3 reverse)');
  await cancelEditor(page);

  const x3Forward = await dragText(page, { selector: '#x3-link', text: 'Lead Docs link' });
  assert.equal(x3Forward, 'Lead Docs link');
  assert.equal(await waitAdd(page, 1), 1, 'X3 forward drag offers one Add');
  await assertPopup(page, { glyphSelector: '#x3-link a svg', expectGlyph: true });
  const opened = await openEditor(page);
  assert.equal(opened.editor.quote, x3Forward.trim());
  const saved = await fillNoteAndSave(page, 'Assistant note.');
  assert.equal(saved.beforeClick.count, 0, 'zero draft writes before Save click');
  assert.equal(saved.beforeClick.sends, 0, 'zero sends before Save click');
  assert.equal(saved.after.count, 1, 'Save writes exactly once');
  assert.equal(saved.after.writes[0].kind, 'reference');
  assert.equal(saved.after.writes[0].accepted, true);
  assert.equal(saved.after.sends, 0);
  assert.equal(saved.after.occurrences.length, 1);
  assert.equal(saved.after.chips.length, 1);
  const ref = saved.after.writes[0].value.ref;
  assert.match(ref, /^<dsh-response-comment version="1" [^>]*message-id="A-message" seq="12\.125"/);
  assert.ok(ref.includes('<quote>Lead Docs link</quote>'));
  assert.ok(ref.includes('<comment>Assistant note.</comment>'));
  const codec = await codecText(page, ref);
  assert.ok(codec.serialized.includes('Source: message A-message, sequence 12.125'), 'assistant source is message/sequence');
  assert.ok(codec.serialized.includes('> Lead Docs link'));
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-020-assistant', expected: 'one Add near text; exact quote; assistant message/sequence source in saved ref; zero writes/sends before Save; one chip after Save',
    actual: { ga: { native: gaNative, quote: gaOpened.editor.quote, anchorText: gaInfo.textAnchor }, x3: { reverse: x3Reverse, forward: x3Forward, quote: opened.editor.quote },
      saved: { writes: saved.after.count, ref, sends: saved.after.sends, occurrence: saved.after.occurrences.length, chip: saved.after.chips.length },
      codecSource: codec.serialized.includes('Source: message A-message, sequence 12.125') },
  }));
  await h.close();
});

test('UC-020 assistant links: markdown link, autolink, list, table, blockquote and heading real drags offer one Add with exact quotes', async (t) => {
  const assistant = `<p data-ctx="p">Intro ${linkX3('Docs link')} tail</p><p data-ctx="auto">See ${linkX3('https://example.invalid/auto')}</p><ul><li data-ctx="li">Item ${linkX3('List link')} end</li></ul><table><tbody><tr><td data-ctx="td">Cell ${linkX3('Table link')} end</td></tr></tbody></table><blockquote><p data-ctx="bq">Quote ${linkX3('Quote link')} end</p></blockquote><h4 data-ctx="heading">Head ${linkX3('Heading link')} end</h4>`;
  const h = await openFixture(t, { label: 'assistant-contexts', assistant });
  const { page } = h;
  const cases = [
    { selector: '[data-ctx="p"]', text: 'Intro Docs link', name: 'markdown-link' },
    { selector: '[data-ctx="auto"]', text: 'See https://example.invalid/auto', name: 'autolink' },
    { selector: '[data-ctx="li"]', text: 'Item List link', name: 'list' },
    { selector: '[data-ctx="td"]', text: 'Cell Table link', name: 'table' },
    { selector: '[data-ctx="bq"]', text: 'Quote Quote link', name: 'blockquote' },
    { selector: '[data-ctx="heading"]', text: 'Head Heading link', name: 'heading' },
  ];
  const actual = [];
  for (const entry of cases) {
    const native = await dragText(page, { selector: entry.selector, text: entry.text });
    assert.equal(native, entry.text, entry.name + ': real drag selection');
    assert.equal(await waitAdd(page, 1), 1, entry.name + ': one Add');
    const info = await assertPopup(page, { glyphSelector: entry.selector + ' a svg', expectGlyph: true });
    const opened = await openEditor(page);
    assert.equal(opened.editor.quote, native.trim(), entry.name + ': exact quote');
    assert.equal(opened.editor.source, null, entry.name + ': assistant source is not a sidebar location');
    assert.equal(opened.baseline.count, 0, entry.name + ': zero writes before Save');
    assert.equal(opened.baseline.sends, 0, entry.name + ': zero sends');
    await cancelEditor(page);
    actual.push({ name: entry.name, native, quote: opened.editor.quote, anchor: info.textAnchor ? 'text' : 'visible' });
  }
  const state = await fixtureState(page);
  assert.equal(state.count, 0, 'no draft writes across contexts');
  assert.equal(state.sends, 0);
  console.log('I006_CASE', JSON.stringify({ case: 'UC-020-assistant-contexts', expected: 'all link contexts offer Add with exact quote; zero writes', actual }));
  await h.close();
});

test('UC-020 edge endpoints (scripted probes): anchor/icon element offsets, inside glyph, inline formatting, element boundaries', async (t) => {
  const assistant = `<p id="edge-p">Lead <a id="edge-a" href="https://example.invalid/edge" target="_blank" rel="noopener noreferrer">${iconX3}Docs link</a> tail</p><p id="fmt-p"><a id="fmt-a" href="https://example.invalid/fmt" target="_blank" rel="noopener noreferrer">${iconX3}<strong>Bold</strong> and <em>italic</em></a></p>`;
  const h = await openFixture(t, { label: 'assistant-edge-endpoints', assistant });
  const { page } = h;
  const run = async (name, glyphSelector, expectedQuote, setRange) => {
    await clearSelection(page);
    await page.evaluate(setRange);
    await settle(page);
    assert.equal(await waitAdd(page, 1), 1, name + ': one Add');
    const info = await assertPopup(page, { glyphSelector, expectGlyph: null });
    const opened = await openEditor(page);
    assert.equal(opened.editor.quote, expectedQuote, name + ': exact quote');
    assert.equal(opened.baseline.count, 0, name + ': zero writes');
    assert.equal(opened.baseline.sends, 0, name + ': zero sends');
    await cancelEditor(page);
    return { name, quote: opened.editor.quote, glyphIntersects: info.glyphIntersects, textAnchor: !!info.textAnchor };
  };
  const results = [];
  results.push(await run('anchor-element-offsets', '#edge-a svg', 'Docs link', () => {
    const a = document.querySelector('#edge-a');
    getSelection().setBaseAndExtent(a, 0, a, a.childNodes.length);
  }));
  results.push(await run('after-icon-boundary', '#edge-a svg', 'Docs link', () => {
    const a = document.querySelector('#edge-a');
    getSelection().setBaseAndExtent(a, 1, a, a.childNodes.length);
  }));
  results.push(await run('before-icon-boundary', '#edge-a svg', 'Lead', () => {
    const p = document.querySelector('#edge-p');
    getSelection().setBaseAndExtent(p.firstChild, 0, document.querySelector('#edge-a'), 1);
  }));
  results.push(await run('start-inside-glyph', '#edge-a svg', 'Docs link', () => {
    const a = document.querySelector('#edge-a');
    getSelection().setBaseAndExtent(a.querySelector('path'), 0, a.lastChild, a.lastChild.length);
  }));
  results.push(await run('inline-formatting', '#fmt-a svg', 'Bold and ital', () => {
    const a = document.querySelector('#fmt-a');
    getSelection().setBaseAndExtent(a.querySelector('strong').firstChild, 0, a.querySelector('em').firstChild, 4);
  }));
  results.push(await run('end-at-anchor-boundary', '#edge-a svg', 'Lead Docs link', () => {
    const p = document.querySelector('#edge-p');
    const a = document.querySelector('#edge-a');
    getSelection().setBaseAndExtent(p.firstChild, 0, a, a.childNodes.length);
  }));
  const state = await fixtureState(page);
  assert.equal(state.count, 0);
  assert.equal(state.sends, 0);
  console.log('I006_CASE', JSON.stringify({ case: 'UC-020-assistant-edge-endpoints', expected: 'scripted edge ranges produce Add with exact quotes and no writes', actual: results }));
  await h.close();
});

test('UC-021 rendered Markdown preview: active dock and visible float, X3+GA glyphs, real drags, filename-only source, zero writes, Save chip + reopen/edit', async (t) => {
  const dock = markdownPane({ id: 'md-dock', file: 'docs/review.md', label: 'review.md', body: `<p id="dock-p">Intro ${linkX3('Preview link')} tail</p>` });
  const h = await openFixture(t, { label: 'markdown-dock', sidebarHtml: sidebar([dock]) });
  const { page } = h;
  const native = await dragText(page, { selector: '#dock-p', text: 'Intro Preview link' });
  assert.equal(native, 'Intro Preview link');
  assert.equal(await waitAdd(page, 1), 1, 'dock drag offers one Add');
  const info = await assertPopup(page, { glyphSelector: '#md-dock a svg', expectGlyph: true });
  assert.ok(info.textAnchor, 'dock glyph-spanning selection uses text anchor');
  const opened = await openEditor(page);
  assert.equal(opened.editor.title, 'Comment on selection');
  assert.equal(opened.editor.quote, native);
  assert.equal(opened.editor.source, 'Source: review.md', 'filename-only markdown source');
  assert.equal(opened.editor.primary, 'Add comment');
  assert.equal(opened.editor.ui, true);
  assert.equal(opened.baseline.count, 0, 'zero writes before Save (dock)');
  assert.equal(opened.baseline.sends, 0, 'zero sends before Save (dock)');
  const saved = await fillNoteAndSave(page, 'Preview note.');
  assert.equal(saved.beforeClick.count, 0, 'zero writes before Save click (dock)');
  assert.equal(saved.beforeClick.sends, 0);
  assert.equal(saved.after.count, 1);
  assert.equal(saved.after.writes[0].kind, 'reference');
  assert.equal(saved.after.writes[0].accepted, true);
  assert.equal(saved.after.sends, 0);
  assert.equal(saved.after.occurrences.length, 1);
  assert.equal(saved.after.chips.length, 1);
  const ref = saved.after.writes[0].value.ref;
  assert.match(ref, /^<dsh-sidebar-comment version="2" /);
  assert.ok(ref.includes('<source renderer="markdown" file-kind="filename">review.md</source>'), 'filename-only markdown location in ref');
  assert.ok(!ref.includes('first-line='), 'markdown must not invent line numbers');
  assert.ok(ref.includes('<quote>Intro Preview link</quote>'));
  assert.ok(ref.includes('<comment>Preview note.</comment>'));
  const codec = await codecText(page, ref);
  assert.ok(codec.serialized.includes('Source: review.md'));
  assert.ok(!codec.serialized.includes('review.md:'));
  await page.locator('[data-fixture-chip]').first().click();
  await page.getByRole('dialog').waitFor({ state: 'visible' });
  await settle(page);
  const edit = await page.evaluate(() => window.__i006.editorState());
  assert.equal(edit.title, 'Edit comment');
  assert.equal(edit.quote, native);
  assert.equal(edit.source, 'Source: review.md');
  assert.equal(edit.note, 'Preview note.');
  assert.equal(edit.primary, 'Save comment');
  const beforeEdit = await fixtureState(page);
  assert.equal(beforeEdit.count, 1, 'reopening a chip does not write');
  const edited = await fillNoteAndSave(page, 'Edited note.');
  assert.equal(edited.beforeClick.count, 1, 'editing chip does not write before Save');
  assert.equal(edited.after.count, 2, 'note edit writes once');
  assert.equal(edited.after.writes[1].accepted, true);
  assert.ok(edited.after.writes[1].targets.includes(saved.after.occurrences[0].occurrenceId), 'edit replaces only the old chip');
  assert.equal(edited.after.occurrences.length, 1);
  assert.equal(edited.after.chips.length, 1);
  assert.ok(edited.after.occurrences[0].ref.includes('<comment>Edited note.</comment>'));
  assert.equal(edited.after.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-021-markdown-dock', expected: 'one Add; exact quote; Source: review.md only; zero writes before Save; Save adds one chip; reopen/edit replaces one chip',
    actual: { native, quote: opened.editor.quote, source: opened.editor.source, anchor: info.textAnchor ? 'text' : 'visible',
      saved: { writes: saved.after.count, ref, codecSourceLine: codec.serialized.includes('Source: review.md'), chips: saved.after.chips.length },
      edit: { title: edit.title, source: edit.source, writes: edited.after.count, targets: edited.after.writes[1].targets, occurrences: edited.after.occurrences.length } },
  }));
  await h.close();

  const floatPane = markdownPane({ id: 'md-float', file: 'docs/float.md', label: 'float.md', float: true, body: `<p id="float-p">See ${linkGA('Float link')} twice</p>` });
  const f = await openFixture(t, { label: 'markdown-float', sidebarHtml: sidebar([floatPane]) });
  const floatNative = await dragText(f.page, { selector: '#float-p', text: 'See Float link' });
  assert.equal(floatNative, 'See Float link');
  assert.equal(await waitAdd(f.page, 1), 1, 'visible float drag offers one Add');
  const floatInfo = await assertPopup(f.page, { glyphSelector: '#md-float a svg', expectGlyph: true });
  assert.ok(floatInfo.textAnchor);
  const floatOpened = await openEditor(f.page);
  assert.equal(floatOpened.editor.quote, floatNative);
  assert.equal(floatOpened.editor.source, 'Source: float.md');
  assert.equal(floatOpened.baseline.count, 0, 'zero writes before Save (float)');
  assert.equal(floatOpened.baseline.sends, 0);
  await cancelEditor(f.page);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-021-markdown-float', expected: 'visible float offers one Add with filename-only source and zero writes before Save',
    actual: { native: floatNative, quote: floatOpened.editor.quote, source: floatOpened.editor.source, anchor: floatInfo.textAnchor ? 'text' : 'visible', writes: 0, sends: 0 },
  }));
  await f.close();
});

test('UC-021 invalidation: pending Markdown preview Add dismissed by file/mode/tab/session/content/visibility changes; fresh selection and Save work', async (t) => {
  const paneMarkup = markdownPane({ id: 'md-live', file: 'docs/live.md', label: 'live.md', body: `<p id="live-p">Intro ${linkX3('Preview link')} tail</p>` });
  const h = await openFixture(t, { label: 'markdown-invalidation', sidebarHtml: sidebar([paneMarkup]) });
  const { page } = h;
  const fresh = async () => {
    await clearSelection(page);
    const native = await dragText(page, { selector: '#live-p', text: 'Intro Preview link' });
    assert.equal(native, 'Intro Preview link');
    assert.equal(await waitAdd(page, 1), 1, 'fresh drag offers Add');
    return native;
  };
  const dismissed = async (label) => {
    await settle(page);
    await page.waitForFunction(() => document.querySelectorAll('.dic-selection').length === 0, null, { timeout: 1500 }).catch(() => {});
    assert.equal(await page.locator('.dic-selection').count(), 0, label + ': pending Add dismissed');
    assert.equal(await page.locator('[role=dialog]').count(), 0, label + ': no editor');
    const state = await fixtureState(page);
    assert.equal(state.count, 0, label + ': no draft write');
    assert.equal(state.sends, 0, label + ': no Send');
  };
  const results = [];
  const originalContent = await page.evaluate(() => document.querySelector('#md-live [data-document-markdown]').innerHTML);
  await fresh();
  await page.evaluate(() => { document.querySelector('#md-live [data-document-markdown]').innerHTML = '<div class="_markdown_1ypvv_5"><p>Replaced content</p></div>'; });
  await dismissed('content');
  results.push('content');
  await page.evaluate((html) => { document.querySelector('#md-live [data-document-markdown]').innerHTML = html; }, originalContent);
  await fresh();
  await page.evaluate(() => { document.querySelector('#md-live [data-document-preview]').dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/html'; });
  await dismissed('mode');
  results.push('mode');
  await page.evaluate(() => { document.querySelector('#md-live [data-document-preview]').dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown'; });
  await fresh();
  await page.evaluate(() => { document.querySelector('#md-live [data-document-preview]').dataset.textpreviewUrl = 'dsh-resource://file/session/A/docs/other.md'; });
  await dismissed('file');
  results.push('file');
  await page.evaluate(() => { document.querySelector('#md-live [data-document-preview]').dataset.textpreviewUrl = 'dsh-resource://file/session/A/docs/live.md'; });
  await fresh();
  await page.evaluate(() => { document.querySelector('#md-live [data-sidebar-right-tab][data-sidebar-right-occurrence]').dataset.sidebarRightOccurrence = 'occ-md-changed'; });
  await dismissed('tab');
  results.push('tab');
  await page.evaluate(() => { document.querySelector('#md-live [data-sidebar-right-tab][data-sidebar-right-occurrence]').dataset.sidebarRightOccurrence = 'occ-md-live'; });
  await fresh();
  await page.evaluate(() => { document.querySelector('#md-live').closest('[data-sidebar-right-panel]').dataset.sidebarRightSession = 'B'; });
  await dismissed('session');
  results.push('session');
  await page.evaluate(() => { document.querySelector('#md-live').closest('[data-sidebar-right-panel]').dataset.sidebarRightSession = 'A'; });
  await fresh();
  await page.evaluate(() => { document.querySelector('#md-live').hidden = true; });
  await dismissed('visibility');
  results.push('visibility');
  await page.evaluate(() => { document.querySelector('#md-live').hidden = false; });
  const freshNative = await fresh();
  const opened = await openEditor(page);
  assert.equal(opened.editor.quote, freshNative);
  assert.equal(opened.editor.source, 'Source: live.md');
  const saved = await fillNoteAndSave(page, 'Fresh note.');
  assert.equal(saved.after.count, 1, 'fresh Save writes once');
  assert.equal(saved.after.occurrences.length, 1);
  assert.equal(saved.after.chips.length, 1);
  assert.equal(saved.after.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-021-invalidation', expected: 'file/mode/tab/session/content/visibility dismiss pending Add; fresh drag works; Save adds one chip',
    actual: { dismissed: results, fresh: { native: freshNative, quote: opened.editor.quote, source: opened.editor.source, writes: saved.after.count, chips: saved.after.chips.length, sends: saved.after.sends } },
  }));
  await h.close();
});

test('R-014/SD-015: glyph-spanning assistant and Markdown selections use the clipped text-fragment anchor, never the glyph rect', async (t) => {
  const assistant = `<p id="tall-p" style="margin-top:0">Lead ${linkX3('Link')} tail</p>`;
  const paneMarkup = markdownPane({ id: 'md-tall', file: 'docs/tall.md', label: 'tall.md', body: `<p id="tall-mp" style="margin-top:0">See ${linkX3('Read')} end</p>` });
  const h = await openFixture(t, { label: 'sd015-anchor', assistant, sidebarHtml: sidebar([paneMarkup]) });
  const { page } = h;
  await page.addStyleTag({ content: '#tall-p a svg,#tall-mp a svg{width:72px;height:72px;vertical-align:top}' });
  const aNative = await dragText(page, { selector: '#tall-p', text: 'Lead Link' });
  assert.equal(aNative, 'Lead Link');
  assert.equal(await waitAdd(page, 1), 1, 'tall glyph assistant drag offers Add');
  const aInfo = await assertPopup(page, { glyphSelector: '#tall-p a svg', expectGlyph: true });
  assert.ok(aInfo.textAnchor && aInfo.visible, 'both anchors computed');
  assert.ok(Math.abs(aInfo.popup.expectedText.top - aInfo.popup.expectedVisible.top) > 1, 'text anchor differs from range-visible anchor (popup placed below)');
  assert.ok((aInfo.range.bottom - aInfo.range.top) > (aInfo.textAnchor.bottom - aInfo.textAnchor.top) + 10, 'glyph height inflates the range rect but not the text anchor');
  assert.ok(Math.abs(aInfo.popup.styleTop - aInfo.popup.expectedVisible.top) > 1, 'Add is not positioned from the glyph-inclusive range rect');
  const aOpened = await openEditor(page);
  assert.equal(aOpened.editor.quote, 'Lead Link');
  assert.equal(aOpened.baseline.count, 0);
  await cancelEditor(page);
  const mNative = await dragText(page, { selector: '#tall-mp', text: 'See Read' });
  assert.equal(mNative, 'See Read');
  assert.equal(await waitAdd(page, 1), 1, 'tall glyph Markdown drag offers Add');
  const mInfo = await assertPopup(page, { glyphSelector: '#tall-mp a svg', expectGlyph: true });
  assert.ok(mInfo.textAnchor && mInfo.visible);
  assert.ok((mInfo.range.bottom - mInfo.range.top) > (mInfo.textAnchor.bottom - mInfo.textAnchor.top) + 10);
  assert.ok(Math.abs(mInfo.popup.styleTop - mInfo.popup.expectedVisible.top) > 1, 'Markdown Add is not positioned from the glyph-inclusive range rect');
  const mOpened = await openEditor(page);
  assert.equal(mOpened.editor.quote, 'See Read');
  assert.equal(mOpened.editor.source, 'Source: tall.md');
  assert.equal(mOpened.baseline.count, 0);
  await cancelEditor(page);
  const state = await fixtureState(page);
  assert.equal(state.count, 0);
  assert.equal(state.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'SD-015-anchor', expected: 'Add is anchored on clipped text slices only, never the tall glyph rect; assistant and Markdown',
    actual: {
      assistant: { native: aNative, textAnchor: aInfo.textAnchor, visible: aInfo.visible, rangeHeight: aInfo.range.height, textHeight: aInfo.textAnchor.bottom - aInfo.textAnchor.top, popup: [aInfo.popup.styleLeft, aInfo.popup.styleTop], expectedText: aInfo.popup.expectedText, expectedVisible: aInfo.popup.expectedVisible },
      markdown: { native: mNative, textAnchor: mInfo.textAnchor, visible: mInfo.visible, popup: [mInfo.popup.styleLeft, mInfo.popup.styleTop], expectedText: mInfo.popup.expectedText, expectedVisible: mInfo.popup.expectedVisible },
    },
  }));
  await h.close();
});

test('UC-022 negative controls: file chip/button, img/anchor image, non-link svg, aria-hidden nodes, form fields, code toolbar, mixed/icon-only/blank/empty', async (t) => {
  const paneMarkup = markdownPane({ id: 'md-neg', file: 'docs/neg.md', label: 'neg.md', body: `<p id="neg-md">Markdown ${linkX3('Markdown link')} tail</p>` });
  const h = await openFixture(t, { label: 'negative-controls', sidebarHtml: sidebar([paneMarkup]) });
  const { page } = h;
  const runCase = async (name, html, { select = 'contents', requireSelection = true, selector = '[data-case="negative"]' } = {}) => {
    await clearSelection(page);
    await page.evaluate((markup) => {
      document.querySelector('#assistant-row').innerHTML = `<div class="_markdown_1ypvv_5"><div data-case="negative">${markup}</div></div>`;
    }, html);
    await settle(page);
    if (select === 'contents') await page.evaluate((sel) => window.__i006.selectContents(sel), selector);
    else if (select === 'collapsed') await page.evaluate((sel) => window.__i006.selectCollapsed(sel, 0), selector);
    else if (select === 'empty') await page.evaluate(() => window.__i006.clear());
    const state = await expectNoAdd(page, name, { requireSelection });
    await clearSelection(page);
    return { name, selection: state.selection, ranges: state.ranges };
  };
  const results = [];
  results.push(await runCase('file-chip-button', `<p>Before <button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="src/app.ts">${iconX3}src/app.ts</button> after</p>`));
  results.push(await runCase('standalone-image', `<p>Before ${imgTag} after</p>`));
  results.push(await runCase('anchor-image', `<p>Before ${anchor('https://example.invalid/img', imgTag)} after</p>`));
  results.push(await runCase('anchor-image-mixed', `<p>${anchor('https://example.invalid/img', iconX3 + imgTag + 'After')}</p>`));
  results.push(await runCase('non-link-svg', `<p>Before ${iconX3} after</p>`));
  results.push(await runCase('other-aria-hidden', `<p>Before <span aria-hidden="true">hidden</span> after</p>`));
  results.push(await runCase('glyph-without-aria-hidden', `<p>${anchor('https://example.invalid/a', rawSvg('', shape) + 'Link')}</p>`));
  results.push(await runCase('glyph-aria-hidden-false', `<p>${anchor('https://example.invalid/a', rawSvg('aria-hidden="false"', shape) + 'Link')}</p>`));
  results.push(await runCase('glyph-aria-hidden-wrapper', `<p><span aria-hidden="true">${linkX3('Link')}</span></p>`));
  results.push(await runCase('glyph-hidden-wrapper', `<p><span hidden>${linkX3('Link')}</span></p>`));
  results.push(await runCase('form-input', `<p>Before <input type="text" value="field"> after</p>`));
  results.push(await runCase('form-textarea', `<div>Before <textarea>field text</textarea> after</div>`));
  results.push(await runCase('form-select', `<div>Before <select><option>Pick</option></select> after</div>`));
  results.push(await runCase('form-contenteditable', `<div>Before <span contenteditable="true">editable</span> after</div>`));
  results.push(await runCase('code-toolbar', `<div><div data-code-block-banner>TypeScript <button type="button">Copy</button></div><pre><code>const alpha = 1;</code></pre></div>`));
  results.push(await runCase('mixed-valid-link-button', `<div>${linkX3('Link')} <button type="button">Copy</button></div>`));
  results.push(await runCase('mixed-valid-link-img', `<div>${anchor('https://example.invalid/a', iconX3 + 'Link ' + imgTag)}</div>`));
  results.push(await runCase('mixed-valid-link-hidden', `<div>${linkX3('Link')} <span hidden>hidden</span></div>`));
  results.push(await runCase('mixed-valid-link-aria-hidden', `<div>${linkX3('Link')} <span aria-hidden="true">hidden</span></div>`));
  results.push(await runCase('icon-only', `<p>${linkX3('')}</p>`));
  results.push(await runCase('blank-link-text', `<p>${linkX3('   ')}</p>`));
  results.push(await runCase('empty-selection', '', { select: 'empty', requireSelection: false }));
  results.push(await runCase('collapsed-selection', `<p>some text</p>`, { select: 'collapsed', requireSelection: false }));
  // mixed panes: assistant link to markdown preview link
  await clearSelection(page);
  await page.evaluate((markup) => {
    document.querySelector('#assistant-row').innerHTML = `<div class="_markdown_1ypvv_5"><p id="mixed-row">Assistant ${markup} tail</p></div>`;
  }, linkX3('row link'));
  await settle(page);
  await page.evaluate(() => {
    const start = document.querySelector('#mixed-row a');
    const end = document.querySelector('#neg-md a');
    getSelection().setBaseAndExtent(start, 0, end, end.childNodes.length);
  });
  await expectNoAdd(page, 'mixed-panes');
  await clearSelection(page);
  // hidden / running owners
  await page.evaluate((markup) => {
    document.querySelector('#assistant-row').innerHTML = `<div class="_markdown_1ypvv_5"><p id="owner-row">Owner ${markup} tail</p></div>`;
  }, linkX3('link'));
  await settle(page);
  await page.evaluate(() => { document.querySelector('#assistant-row').hidden = true; window.__i006.selectContents('#owner-row'); });
  await expectNoAdd(page, 'hidden-owner');
  await clearSelection(page);
  await page.evaluate(() => { document.querySelector('#assistant-row').hidden = false; document.querySelector('#assistant-row').dataset.chatNodeKey = 'A-running'; window.__i006.selectContents('#owner-row'); });
  await expectNoAdd(page, 'running-owner');
  await clearSelection(page);
  await page.evaluate(() => { document.querySelector('#assistant-row').dataset.chatNodeKey = 'A-done'; });
  const state = await fixtureState(page);
  assert.equal(state.count, 0);
  assert.equal(state.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-022-negative-controls', expected: 'controls/media/forms/toolbars/mixed/icon-only/blank/empty/mixed-panes/hidden-running owners never Add, open editor or write',
    actual: { cases: results, mixedPanes: 'no Add', hiddenOwner: 'no Add', runningOwner: 'no Add', writes: state.count, sends: state.sends },
  }));
  await h.close();
});

test('UC-022 glyph allowlist violations fail closed: placement, disallowed children, attributes, aria-hidden wrapper', async (t) => {
  const h = await openFixture(t, { label: 'glyph-allowlist-negative' });
  const { page } = h;
  const allowed = rawSvg('aria-hidden="true"', shape);
  const link = (inner) => anchor('https://example.invalid/x', inner);
  const cases = [
    ['not-leading-text', `<p>${link('Text' + allowed + 'More')}</p>`],
    ['not-leading-whitespace', `<p>${link('\n' + allowed + 'Link')}</p>`],
    ['not-leading-element', `<p>${link('<b>Before</b>' + allowed + 'Link')}</p>`],
    ['not-direct-child', `<p>${link('<span>' + allowed + '</span>Link')}</p>`],
    ['missing-href', `<p><a>${allowed}Link</a></p>`],
    ['use', `<p>${link(rawSvg('aria-hidden="true"', '<use href="#x"></use>') + 'Link')}</p>`],
    ['title', `<p>${link(rawSvg('aria-hidden="true"', '<title>icon</title>' + shape) + 'Link')}</p>`],
    ['image', `<p>${link(rawSvg('aria-hidden="true"', '<image href="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"></image>') + 'Link')}</p>`],
    ['foreignObject', `<p>${link(rawSvg('aria-hidden="true"', '<foreignObject><span>foreign</span></foreignObject>') + 'Link')}</p>`],
    ['text', `<p>${link(rawSvg('aria-hidden="true"', '<text>icon</text>') + 'Link')}</p>`],
    ['script', `<p>${link(rawSvg('aria-hidden="true"', '<script>void 0</script>') + 'Link')}</p>`],
    ['style-child', `<p>${link(rawSvg('aria-hidden="true"', '<style>path{fill:red}</style>') + 'Link')}</p>`],
    ['nested-svg', `<p>${link(rawSvg('aria-hidden="true"', '<svg><path d="M0 0H4"></path></svg>') + 'Link')}</p>`],
    ['nested-g', `<p>${link(rawSvg('aria-hidden="true"', '<g><g>' + shape + '</g></g>') + 'Link')}</p>`],
    ['defs', `<p>${link(rawSvg('aria-hidden="true"', '<defs><path d="M0 0"></path></defs>') + 'Link')}</p>`],
    ['nonempty-text-child', `<p>${link(rawSvg('aria-hidden="true"', 'icon' + shape) + 'Link')}</p>`],
    ['shape-text-child', `<p>${link(rawSvg('aria-hidden="true"', '<path d="M0 0H4">icon</path>') + 'Link')}</p>`],
    ['group-text', `<p>${link(rawSvg('aria-hidden="true"', '<g><text>x</text></g>') + 'Link')}</p>`],
    ['root-role', `<p>${link(rawSvg('aria-hidden="true" role="img"', shape) + 'Link')}</p>`],
    ['root-tabindex', `<p>${link(rawSvg('aria-hidden="true" tabindex="0"', shape) + 'Link')}</p>`],
    ['root-event-handler', `<p>${link(rawSvg('aria-hidden="true" onclick="void 0"', shape) + 'Link')}</p>`],
    ['root-style', `<p>${link(rawSvg('aria-hidden="true" style="color:red"', shape) + 'Link')}</p>`],
    ['root-unlisted-attr', `<p>${link(rawSvg('aria-hidden="true" focusable="false"', shape) + 'Link')}</p>`],
    ['shape-role', `<p>${link(rawSvg('aria-hidden="true"', '<path d="M0 0H4" role="img"></path>') + 'Link')}</p>`],
    ['shape-tabindex', `<p>${link(rawSvg('aria-hidden="true"', '<path d="M0 0H4" tabindex="0"></path>') + 'Link')}</p>`],
    ['shape-event-handler', `<p>${link(rawSvg('aria-hidden="true"', '<path d="M0 0H4" onclick="void 0"></path>') + 'Link')}</p>`],
    ['shape-style', `<p>${link(rawSvg('aria-hidden="true"', '<path d="M0 0H4" style="color:red"></path>') + 'Link')}</p>`],
    ['shape-class-unlisted', `<p>${link(rawSvg('aria-hidden="true"', '<path d="M0 0H4" class="x"></path>') + 'Link')}</p>`],
    ['group-unlisted-attr', `<p>${link(rawSvg('aria-hidden="true"', '<g opacity="0.5">' + shape + '</g>') + 'Link')}</p>`],
    ['aria-hidden-wrapper', `<p><span aria-hidden="true">${link(allowed + 'Link')}</span></p>`],
  ];
  const results = [];
  for (const [name, html] of cases) {
    await clearSelection(page);
    await page.evaluate((markup) => {
      document.querySelector('#assistant-row').innerHTML = `<div class="_markdown_1ypvv_5"><div data-case="negative">${markup}</div></div>`;
    }, html);
    await settle(page);
    await page.evaluate(() => window.__i006.selectContents('[data-case="negative"]'));
    const state = await expectNoAdd(page, 'glyph-' + name);
    results.push({ name, selection: state.selection });
    await clearSelection(page);
  }
  const state = await fixtureState(page);
  assert.equal(state.count, 0);
  assert.equal(state.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-022-glyph-allowlist', expected: 'every disallowed glyph placement/child/attribute/wrapper rejects with no Add/editor/write',
    actual: { count: results.length, results, writes: state.count, sends: state.sends },
  }));
  await h.close();
});

test('I-006 surface scope: same anchor+glyph shape in PDF, Office, plain, code and rendered HTML never gains Add/editor/write', async (t) => {
  const scopedLink = (id, text) => `<a id="${id}" href="https://example.invalid/scope" target="_blank" rel="noopener noreferrer">${iconX3}${text}</a>`;
  const cases = [
    {
      name: 'pdf',
      make: () => pdfPane({ id: 'scope-pdf', kind: 'pdf', text: `<span role="presentation">${scopedLink('scope-anchor', 'PDF link')}</span>` }),
    },
    {
      name: 'office',
      make: () => pdfPane({ id: 'scope-office', kind: 'office', file: 'docs/report.docx', text: `<span role="presentation">${scopedLink('scope-anchor', 'Office link')}</span>` }),
    },
    {
      name: 'plain',
      make: () => pane({
        id: 'scope-plain', kind: 'text', marker: PREVIEW + 'text', url: 'dsh-resource://file/session/A/data/scope.txt', label: 'scope.txt', title: 'data/scope.txt',
        content: `<div data-textpreview-plain><pre data-textpreview-page="1"><div data-textpreview-line="1">${scopedLink('scope-anchor', 'Plain link')}\n</div></pre></div>`,
      }),
    },
    {
      name: 'code',
      make: () => pane({
        id: 'scope-code', kind: 'code', marker: PREVIEW + 'code', url: 'dsh-resource://file/session/A/src/scope.ts', label: 'scope.ts', title: 'src/scope.ts',
        content: `<div data-code-preview><div data-line-numbers="true"><div data-code-block-banner>TypeScript <button type="button">Copy</button></div><div data-code-block-content><pre><code><span class="line">${scopedLink('scope-anchor', 'Code link')}</span>\n</code></pre></div></div></div>`,
      }),
    },
    {
      name: 'rendered-html',
      make: () => markdownPane({ id: 'scope-html', file: 'docs/scope.html', label: 'scope.html', kind: 'html', marker: PREVIEW + 'html', body: `<p>${scopedLink('scope-anchor', 'HTML link')}</p>` }),
    },
  ];
  const results = [];
  for (const entry of cases) {
    const h = await openFixture(t, { label: 'scope-' + entry.name, sidebarHtml: sidebar([entry.make()]) });
    await h.page.evaluate(() => window.__i006.selectContents('#scope-anchor'));
    const state = await expectNoAdd(h.page, 'scope ' + entry.name);
    const fixture = await fixtureState(h.page);
    assert.equal(fixture.count, 0, entry.name + ': no write');
    assert.equal(fixture.sends, 0, entry.name + ': no sends');
    results.push({ name: entry.name, selection: state.selection });
    await h.close();
  }
  console.log('I006_CASE', JSON.stringify({
    case: 'I-006-surface-scope-sidebar', expected: 'glyph tolerance does not reach PDF/Office/plain/code/rendered HTML; no Add/editor/write',
    actual: { cases: results },
  }));
});

test('I-006 surface scope: plugin UI, tool-call row, reasoning, user-message and unowned content never gain Add/editor/write', async (t) => {
  const paneMarkup = markdownPane({ id: 'md-scope', file: 'docs/scope.md', label: 'scope.md', body: `<div data-inline-comments-ui><p>Plugin ${linkX3('plugin link')} text</p></div>` });
  const h = await openFixture(t, { label: 'scope-other-surfaces', sidebarHtml: sidebar([paneMarkup]) });
  const { page } = h;
  const results = [];
  // plugin UI inside Markdown preview
  await page.evaluate(() => window.__i006.selectContents('#md-scope [data-inline-comments-ui] a'));
  results.push({ name: 'plugin-ui-markdown', ...(await expectNoAdd(page, 'plugin-ui-markdown')) });
  await clearSelection(page);
  // plugin UI inside assistant row
  await page.evaluate((markup) => {
    document.querySelector('#assistant-row').innerHTML = `<div class="_markdown_1ypvv_5"><div data-inline-comments-ui><p>Plugin ${markup} text</p></div></div>`;
  }, linkX3('plugin link'));
  await settle(page);
  await page.evaluate(() => window.__i006.selectContents('#assistant-row [data-inline-comments-ui] a'));
  results.push({ name: 'plugin-ui-assistant', ...(await expectNoAdd(page, 'plugin-ui-assistant')) });
  await clearSelection(page);
  // tool-call row
  await page.evaluate((markup) => {
    document.querySelector('#tool-row').innerHTML = `<div class="_markdown_1ypvv_5"><p>Tool ${markup} text</p></div>`;
  }, linkX3('tool link'));
  await settle(page);
  await page.evaluate(() => window.__i006.selectContents('#tool-row a'));
  results.push({ name: 'tool-call-row', ...(await expectNoAdd(page, 'tool-call-row')) });
  await clearSelection(page);
  // reasoning part
  await page.evaluate((markup) => {
    document.querySelector('#assistant-row').innerHTML = `<div data-chat-group-part="reasoning"><p>Reasoning ${markup} text</p></div>`;
  }, linkX3('reasoning link'));
  await settle(page);
  await page.evaluate(() => window.__i006.selectContents('#assistant-row a'));
  results.push({ name: 'reasoning', ...(await expectNoAdd(page, 'reasoning')) });
  await clearSelection(page);
  // user-message row
  await page.evaluate((markup) => {
    const section = document.createElement('section');
    section.id = 'user-row';
    section.dataset.chatFlowKind = 'user-message';
    section.innerHTML = `<div class="_markdown_1ypvv_5"><p>User ${markup} text</p></div>`;
    document.querySelector('main').append(section);
  }, linkX3('user link'));
  await settle(page);
  await page.evaluate(() => window.__i006.selectContents('#user-row a'));
  results.push({ name: 'user-message-row', ...(await expectNoAdd(page, 'user-message-row')) });
  await clearSelection(page);
  // unowned main content
  await page.evaluate((markup) => {
    document.querySelector('#unowned').innerHTML = `<p>Unowned ${markup} text</p>`;
  }, linkX3('unowned link'));
  await settle(page);
  await page.evaluate(() => window.__i006.selectContents('#unowned a'));
  results.push({ name: 'unowned', ...(await expectNoAdd(page, 'unowned')) });
  await clearSelection(page);
  const state = await fixtureState(page);
  assert.equal(state.count, 0);
  assert.equal(state.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'I-006-surface-scope-other', expected: 'plugin UI and other surfaces never gain Add/editor/write',
    actual: { cases: results.map(({ name, selection, ranges }) => ({ name, selection, ranges })), writes: state.count, sends: state.sends },
  }));
  await h.close();
});

test('UC-023 preservation: plain assistant and Markdown non-glyph selections keep visibleAnchor geometry, editor and Save behavior', async (t) => {
  const paneMarkup = markdownPane({ id: 'md-preserve', file: 'docs/preserve.md', label: 'preserve.md', body: `<p id="md-preserve-p">Choose <strong>second</strong> phrase now.</p>` });
  const h = await openFixture(t, { label: 'preserve-assistant-markdown', assistant: '<p id="plain-assistant-p">Finished assistant passage here.</p>', sidebarHtml: sidebar([paneMarkup]) });
  const { page } = h;
  const aNative = await dragText(page, { selector: '#plain-assistant-p', text: 'assistant passage' });
  assert.equal(aNative, 'assistant passage');
  assert.equal(await waitAdd(page, 1), 1, 'plain assistant selection offers Add');
  const aInfo = await assertPopup(page, { glyphSelector: null, expectGlyph: false });
  assert.ok(aInfo.visible, 'non-glyph selection has visible anchor');
  const aOpened = await openEditor(page);
  assert.equal(aOpened.editor.quote, 'assistant passage');
  assert.equal(aOpened.editor.source, null);
  assert.equal(aOpened.baseline.count, 0);
  await cancelEditor(page);
  const mNative = await dragText(page, { selector: '#md-preserve-p', text: 'second phrase' });
  assert.equal(mNative, 'second phrase');
  assert.equal(await waitAdd(page, 1), 1, 'non-glyph Markdown selection offers Add');
  const mInfo = await assertPopup(page, { glyphSelector: '#md-preserve a svg', expectGlyph: false });
  assert.ok(mInfo.visible);
  const mOpened = await openEditor(page);
  assert.equal(mOpened.editor.quote, 'second phrase');
  assert.equal(mOpened.editor.source, 'Source: preserve.md');
  assert.equal(mOpened.baseline.count, 0);
  await cancelEditor(page);
  const plainAgain = await dragText(page, { selector: '#plain-assistant-p', text: 'Finished assistant' });
  assert.equal(plainAgain, 'Finished assistant');
  assert.equal(await waitAdd(page, 1), 1);
  await assertPopup(page, { glyphSelector: null, expectGlyph: false });
  const opened = await openEditor(page);
  const saved = await fillNoteAndSave(page, 'Plain note.');
  assert.equal(opened.editor.quote, 'Finished assistant');
  assert.equal(saved.beforeClick.count, 0);
  assert.equal(saved.after.count, 1);
  assert.equal(saved.after.writes[0].accepted, true);
  assert.match(saved.after.writes[0].value.ref, /^<dsh-response-comment version="1" [^>]*message-id="A-message" seq="12\.125"/);
  assert.equal(saved.after.chips.length, 1);
  assert.equal(saved.after.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-023-preserve-assistant-markdown',
    expected: 'plain assistant and Markdown non-glyph selections keep prior Add/geometry/editor/Save behavior',
    actual: { assistant: { native: aNative, quote: aOpened.editor.quote, anchor: aInfo.visible }, markdown: { native: mNative, quote: mOpened.editor.quote, anchor: mInfo.visible, source: mOpened.editor.source }, saved: { writes: saved.after.count, chips: saved.after.chips.length, sends: saved.after.sends } },
  }));
  await h.close();
});

test('UC-023 preservation: sidebar Code and Plain non-glyph selections keep file/line attribution and Save source', async (t) => {
  const codeMarkup = pane({ id: 'code-pane', kind: 'code', marker: PREVIEW + 'code', url: 'dsh-resource://file/session/A/src/demo.ts', label: 'demo.ts', title: 'src/demo.ts', content: codeBody });
  const code = await openFixture(t, { label: 'preserve-code', sidebarHtml: sidebar([codeMarkup]) });
  const codeNative = await dragText(code.page, { selector: '#code-pane [data-code-block-content] code', text: 'alpha' });
  assert.equal(codeNative, 'alpha');
  assert.equal(await waitAdd(code.page, 1), 1, 'Code selection offers Add');
  await assertPopup(code.page, { glyphSelector: null, expectGlyph: false });
  const codeOpened = await openEditor(code.page);
  assert.equal(codeOpened.editor.quote, 'alpha');
  assert.equal(codeOpened.editor.source, 'Source: src/demo.ts:1');
  assert.equal(codeOpened.baseline.count, 0);
  const codeSaved = await fillNoteAndSave(code.page, 'Code note.');
  assert.equal(codeSaved.beforeClick.count, 0);
  assert.equal(codeSaved.after.count, 1);
  const codeRef = codeSaved.after.writes[0].value.ref;
  assert.match(codeRef, /^<dsh-sidebar-comment version="2" /);
  assert.ok(codeRef.includes('<source renderer="code" file-kind="workspace-relative" first-line="1" last-line="1">src/demo.ts</source>'), 'code source and lines in ref');
  assert.equal(codeSaved.after.chips.length, 1);
  assert.equal(codeSaved.after.sends, 0);
  await code.close();

  const plainMarkup = pane({ id: 'plain-pane', kind: 'text', marker: PREVIEW + 'text', url: 'dsh-resource://file/session/A/data/notes.txt', label: 'notes.txt', title: 'data/notes.txt', content: plainBody });
  const plain = await openFixture(t, { label: 'preserve-plain', sidebarHtml: sidebar([plainMarkup]) });
  const plainNative = await dragText(plain.page, { selector: '#plain-pane [data-textpreview-line="2"]', text: 'second' });
  assert.equal(plainNative, 'second');
  assert.equal(await waitAdd(plain.page, 1), 1, 'Plain selection offers Add');
  await assertPopup(plain.page, { glyphSelector: null, expectGlyph: false });
  const plainOpened = await openEditor(plain.page);
  assert.equal(plainOpened.editor.quote, 'second');
  assert.equal(plainOpened.editor.source, 'Source: data/notes.txt:2');
  assert.equal(plainOpened.baseline.count, 0);
  await cancelEditor(plain.page);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-023-preserve-code-plain', expected: 'Code/Plain selections keep workspace-relative source with lines; Save writes one chip',
    actual: { code: { native: codeNative, quote: codeOpened.editor.quote, source: codeOpened.editor.source, writes: codeSaved.after.count, ref: codeRef, chips: codeSaved.after.chips.length }, plain: { native: plainNative, quote: plainOpened.editor.quote, source: plainOpened.editor.source, writes: 0 } },
  }));
  await plain.close();
});

test('UC-023 preservation: PDF and Office non-glyph selections keep filename-only source and Add/editor behavior', async (t) => {
  const pdfMarkup = pdfPane({ id: 'pdf-preserve', kind: 'pdf', text: '<span role="presentation">Page one alpha.</span>' });
  const pdf = await openFixture(t, { label: 'preserve-pdf', sidebarHtml: sidebar([pdfMarkup]) });
  const pdfNative = await dragText(pdf.page, { selector: '#pdf-preserve .textLayer', text: 'Page one alpha.' });
  assert.equal(pdfNative, 'Page one alpha.');
  assert.equal(await waitAdd(pdf.page, 1), 1, 'PDF text selection offers Add');
  await assertPopup(pdf.page, { glyphSelector: null, expectGlyph: false });
  const pdfOpened = await openEditor(pdf.page);
  assert.equal(pdfOpened.editor.quote, 'Page one alpha.');
  assert.equal(pdfOpened.editor.source, 'Source: report.pdf');
  assert.equal(pdfOpened.baseline.count, 0);
  await cancelEditor(pdf.page);
  await pdf.close();

  const officeMarkup = pdfPane({ id: 'office-preserve', kind: 'office', file: 'docs/report.docx', text: '<span role="presentation">Office line beta.</span>' });
  const office = await openFixture(t, { label: 'preserve-office', sidebarHtml: sidebar([officeMarkup]) });
  const officeNative = await dragText(office.page, { selector: '#office-preserve .textLayer', text: 'Office line beta.' });
  assert.equal(officeNative, 'Office line beta.');
  assert.equal(await waitAdd(office.page, 1), 1, 'Office text selection offers Add');
  await assertPopup(office.page, { glyphSelector: null, expectGlyph: false });
  const officeOpened = await openEditor(office.page);
  assert.equal(officeOpened.editor.quote, 'Office line beta.');
  assert.equal(officeOpened.editor.source, 'Source: report.docx');
  assert.equal(officeOpened.baseline.count, 0);
  await cancelEditor(office.page);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-023-preserve-pdf-office', expected: 'PDF/Office non-glyph selections keep filename-only source and Add/editor behavior',
    actual: { pdf: { native: pdfNative, quote: pdfOpened.editor.quote, source: pdfOpened.editor.source, writes: 0 }, office: { native: officeNative, quote: officeOpened.editor.quote, source: officeOpened.editor.source, writes: 0 } },
  }));
  await office.close();
});

test('I-008 wrapper fix: live PDF host-slot and Office host-slot + OfficeBody + office.pdf slot fixtures offer Add with exact native quote and filename-only source', async (t) => {
  const pdfMarkup = livePdfPane({ id: 'wrap-pdf', kind: 'pdf', text: '<span role="presentation">Page one alpha and second phrase now.</span>' });
  const pdf = await openFixture(t, { label: 'live-wrapper-pdf', sidebarHtml: sidebar([pdfMarkup]) });
  const pdfNative = await dragText(pdf.page, { selector: '#wrap-pdf .textLayer', text: 'second phrase' });
  assert.equal(pdfNative, 'second phrase', 'PDF live wrapper real drag quote');
  assert.equal(await waitAdd(pdf.page, 1), 1, 'PDF live wrapper offers one Add');
  await assertPopup(pdf.page, { glyphSelector: null, expectGlyph: false });
  const pdfOpened = await openEditor(pdf.page);
  assert.equal(pdfOpened.editor.quote, pdfNative, 'PDF live wrapper exact native quote');
  assert.equal(pdfOpened.editor.source, 'Source: report.pdf', 'PDF live wrapper filename-only source');
  assert.equal(pdfOpened.baseline.count, 0, 'PDF live wrapper: zero draft writes before Save');
  assert.equal(pdfOpened.baseline.sends, 0, 'PDF live wrapper: zero sends before Save');
  const pdfSaved = await fillNoteAndSave(pdf.page, 'Wrapper PDF note.');
  assert.equal(pdfSaved.beforeClick.count, 0, 'PDF live wrapper: no write before Save click');
  assert.equal(pdfSaved.after.count, 1, 'PDF live wrapper: Save writes once');
  assert.equal(pdfSaved.after.writes[0].kind, 'reference');
  assert.equal(pdfSaved.after.writes[0].accepted, true);
  assert.equal(pdfSaved.after.chips.length, 1, 'PDF live wrapper: one ordinary chip');
  assert.equal(pdfSaved.after.sends, 0);
  const pdfRef = pdfSaved.after.writes[0].value.ref;
  assert.match(pdfRef, /^<dsh-sidebar-comment version="2" /);
  assert.ok(pdfRef.includes('<source renderer="pdf" file-kind="filename">report.pdf</source>'), 'PDF live wrapper filename-only ref source');
  assert.ok(pdfRef.includes('<quote>second phrase</quote>'));
  await pdf.close();

  const officeMarkup = livePdfPane({ id: 'wrap-office', kind: 'office', file: 'docs/report.docx', text: '<span role="presentation">Office converted passage for checks.</span>' });
  const office = await openFixture(t, { label: 'live-wrapper-office', sidebarHtml: sidebar([officeMarkup]) });
  const officeNative = await dragText(office.page, { selector: '#wrap-office .textLayer', text: 'converted passage' });
  assert.equal(officeNative, 'converted passage', 'Office live wrapper real drag quote');
  assert.equal(await waitAdd(office.page, 1), 1, 'Office live wrapper offers one Add');
  await assertPopup(office.page, { glyphSelector: null, expectGlyph: false });
  const officeOpened = await openEditor(office.page);
  assert.equal(officeOpened.editor.quote, officeNative, 'Office live wrapper exact native quote');
  assert.equal(officeOpened.editor.source, 'Source: report.docx', 'Office live wrapper filename-only source');
  assert.equal(officeOpened.baseline.count, 0, 'Office live wrapper: zero draft writes before Save');
  assert.equal(officeOpened.baseline.sends, 0, 'Office live wrapper: zero sends before Save');
  const officeSaved = await fillNoteAndSave(office.page, 'Wrapper Office note.');
  assert.equal(officeSaved.beforeClick.count, 0, 'Office live wrapper: no write before Save click');
  assert.equal(officeSaved.after.count, 1, 'Office live wrapper: Save writes once');
  assert.equal(officeSaved.after.writes[0].kind, 'reference');
  assert.equal(officeSaved.after.writes[0].accepted, true);
  assert.equal(officeSaved.after.chips.length, 1, 'Office live wrapper: one ordinary chip');
  assert.equal(officeSaved.after.sends, 0);
  const officeRef = officeSaved.after.writes[0].value.ref;
  assert.match(officeRef, /^<dsh-sidebar-comment version="2" /);
  assert.ok(officeRef.includes('<source renderer="office" file-kind="filename">report.docx</source>'), 'Office live wrapper filename-only ref source');
  assert.ok(officeRef.includes('<quote>converted passage</quote>'));
  console.log('I006_CASE', JSON.stringify({
    case: 'I-008-live-pdf-office-wrappers',
    expected: 'live PDF slot and Office slot+OfficeBody+slot wrapper shapes offer Add, exact native quote, filename-only source, no writes before Save, one chip after Save',
    actual: {
      pdf: { native: pdfNative, quote: pdfOpened.editor.quote, source: pdfOpened.editor.source, ref: pdfRef, writesBeforeSave: pdfOpened.baseline.count, writesAfterSave: pdfSaved.after.count, chips: pdfSaved.after.chips.length, sends: pdfSaved.after.sends },
      office: { native: officeNative, quote: officeOpened.editor.quote, source: officeOpened.editor.source, ref: officeRef, writesBeforeSave: officeOpened.baseline.count, writesAfterSave: officeSaved.after.count, chips: officeSaved.after.chips.length, sends: officeSaved.after.sends },
    },
  }));
  await office.close();
});

test('I-008 wrapper fix negatives: wrong slot, extra container, missing OfficeBody, non-div slot, owner/control wrapper and nested slot reject with no Add', async (t) => {
  const wrapText = (label) => `<span role="presentation">${label} passage now.</span>`;
  const pdfMarkup = livePdfPane({ id: 'neg-pdf', kind: 'pdf', text: wrapText('PDF') });
  const officeMarkup = livePdfPane({ id: 'neg-office', kind: 'office', file: 'docs/neg.docx', text: wrapText('Office') });
  const h = await openFixture(t, { label: 'wrapper-fix-negatives', sidebarHtml: sidebar([pdfMarkup, officeMarkup]) });
  const { page } = h;
  const cases = [
    { name: 'pdf-wrong-slot-name', pane: 'neg-pdf', content: docSlot('sidebar.right.tab.document.other', pdfFrame(wrapText('PDF'))) },
    { name: 'pdf-extra-container', pane: 'neg-pdf', content: `<div>${pdfFrame(wrapText('PDF'))}</div>` },
    { name: 'pdf-extra-container-in-slot', pane: 'neg-pdf', content: docSlot('sidebar.right.tab.document', `<div>${pdfFrame(wrapText('PDF'))}</div>`) },
    { name: 'pdf-non-div-slot', pane: 'neg-pdf', content: `<span data-slot="sidebar.right.tab.document" style="display: contents">${pdfFrame(wrapText('PDF'))}</span>` },
    { name: 'pdf-owner-slot', pane: 'neg-pdf', content: `<div data-slot="sidebar.right.tab.document" data-document-preview="x" style="display: contents">${pdfFrame(wrapText('PDF'))}</div>` },
    { name: 'pdf-control-wrapper', pane: 'neg-pdf', content: docSlot('sidebar.right.tab.document', `<div data-inline-comments-ui>${pdfFrame(wrapText('PDF'))}</div>`) },
    { name: 'pdf-nested-slot', pane: 'neg-pdf', content: docSlot('sidebar.right.tab.document', docSlot('sidebar.right.tab.document', pdfFrame(wrapText('PDF')))) },
    { name: 'office-wrong-inner-slot', pane: 'neg-office', content: docSlot('sidebar.right.tab.document', officeBody(docSlot('sidebar.right.tab.document.office.other', pdfFrame(wrapText('Office'))))) },
    { name: 'office-extra-container', pane: 'neg-office', content: docSlot('sidebar.right.tab.document', officeBody(`<div>${docSlot('sidebar.right.tab.document.office.pdf', pdfFrame(wrapText('Office')))}</div>`)) },
    { name: 'office-missing-container', pane: 'neg-office', content: docSlot('sidebar.right.tab.document', docSlot('sidebar.right.tab.document.office.pdf', pdfFrame(wrapText('Office')))) },
    { name: 'office-missing-container-outer-only', pane: 'neg-office', content: docSlot('sidebar.right.tab.document', pdfFrame(wrapText('Office'))) },
    { name: 'office-missing-container-inner-only', pane: 'neg-office', content: docSlot('sidebar.right.tab.document.office.pdf', pdfFrame(wrapText('Office'))) },
    { name: 'office-non-div-inner-slot', pane: 'neg-office', content: docSlot('sidebar.right.tab.document', officeBody(`<span data-slot="sidebar.right.tab.document.office.pdf" style="display: contents">${pdfFrame(wrapText('Office'))}</span>`)) },
    { name: 'office-control-container', pane: 'neg-office', content: docSlot('sidebar.right.tab.document', `<div data-inline-comments-ui>${docSlot('sidebar.right.tab.document.office.pdf', pdfFrame(wrapText('Office')))}</div>`) },
    { name: 'office-owner-slot', pane: 'neg-office', content: `<div data-slot="sidebar.right.tab.document" data-document-preview="x" style="display: contents">${officeBody(docSlot('sidebar.right.tab.document.office.pdf', pdfFrame(wrapText('Office'))))}</div>` },
    { name: 'office-nested-outer-slot', pane: 'neg-office', content: docSlot('sidebar.right.tab.document', docSlot('sidebar.right.tab.document', officeBody(docSlot('sidebar.right.tab.document.office.pdf', pdfFrame(wrapText('Office')))))) },
  ];
  const results = [];
  for (const entry of cases) {
    await clearSelection(page);
    await page.evaluate(({ pane, content }) => {
      document.querySelector(`#${pane} [data-textpreview-body]`).innerHTML = content;
    }, { pane: entry.pane, content: entry.content });
    await settle(page);
    await page.evaluate((pane) => window.__i006.selectContents(`#${pane} .textLayer [role="presentation"]`), entry.pane);
    const state = await expectNoAdd(page, 'wrapper-' + entry.name);
    results.push({ name: entry.name, selection: state.selection });
    await clearSelection(page);
  }
  const fixture = await fixtureState(page);
  assert.equal(fixture.count, 0, 'no draft writes for wrapper negatives');
  assert.equal(fixture.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'I-008-wrapper-fix-negatives',
    expected: 'wrong/extra/missing/non-div/owner/control/nested wrappers reject with a real selection, no Add/editor/write',
    actual: { count: results.length, cases: results, writes: fixture.count, sends: fixture.sends },
  }));
  await h.close();
});
