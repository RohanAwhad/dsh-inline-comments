// Synthetic visual evidence for INT-004 (rendered link selections).
// Offline only: route-fulfilled https://int004-visual.invalid assets, no live DSH, no network.
// Fixture host structure and selection helpers are adapted read-only from
// logs/hai-build-loop/INT-004-links.test.mjs in the INT-004 worktree.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OUT = fileURLToPath(new URL('.', import.meta.url));
const ROOT = process.env.INT004_WORKTREE ? resolve(process.env.INT004_WORKTREE) : process.cwd();
const ORIGIN = 'https://int004-visual.invalid';
const SESSION_ID = 'session-766a1f34-7972-46ab-9776-5bafe428d564';
const SEALED_CLIENT_SHA256 = '9e2ac115065b78f194a68c01984741ef728a1789d249baca97d6326f8d0fbc27';
const VIEWPORT = { width: 1280, height: 800 };
const ARTIFACTS = [
  'assistant-add.png', 'assistant-editor.png', 'assistant-saved.png', 'assistant-reopened.png',
  'markdown-add.png', 'markdown-editor.png', 'markdown-saved.png',
  'walkthrough.webm', 'walkthrough.mp4', 'manifest.json',
];
const sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms));

for (const name of ARTIFACTS) {
  if (name === 'manifest.json') continue;
  try { unlinkSync(join(OUT, name)); } catch {}
}

assert.ok(existsSync(join(ROOT, 'client.js')), 'run from the INT-004 worktree (client.js must exist): ' + ROOT);
const clientBytes = readFileSync(join(ROOT, 'client.js'));
const clientSha = createHash('sha256').update(clientBytes).digest('hex');
assert.equal(clientSha, SEALED_CLIENT_SHA256, 'client.js must be the sealed INT-004 artifact');

const { chromium } = await import(pathToFileURL(join(ROOT, '.hai/node_modules/playwright/index.mjs')).href);
const { build } = await import(pathToFileURL(join(ROOT, 'node_modules/esbuild/lib/main.js')).href);
const playwrightVersion = JSON.parse(readFileSync(join(ROOT, '.hai/node_modules/playwright/package.json'), 'utf8')).version;
const git = (args) => {
  const result = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : null;
};

// --- Real rendered-link glyph from the pinned DSH shell (X3 fallback inside an anchor) -----------------
const iconX3 = '<svg width="14" height="14" class="_linkIcon_1ypvv_94" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.5"><path d="M7.99986 14.0887C11.3626 14.0887 14.0886 11.3627 14.0886 7.99998C14.0886 4.63727 11.3626 1.91125 7.99986 1.91125C4.63715 1.91125 1.91113 4.63727 1.91113 7.99998C1.91113 11.3627 4.63715 14.0887 7.99986 14.0887Z" stroke="currentColor"></path><path d="M2.34619 8H13.6538" stroke="currentColor" stroke-linecap="square"></path><path d="M7.99976 14.0889C9.23509 14.0889 10.1743 11.3629 10.1743 8.00006C10.1743 4.63739 9.23509 1.91138 7.99976 1.91138" stroke="currentColor"></path><path d="M7.99973 14.0889C6.76445 14.0889 5.8252 11.3629 5.8252 8.00006C5.8252 4.63739 6.76445 1.91138 7.99973 1.91138" stroke="currentColor"></path></svg>';
const link = (text, href) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${iconX3}${text}</a>`;

// --- Presentation shell (structural data attributes remain faithful to the reviewer fixture) -------------
const CSS = `:root{
 --dsw-font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
 --dsw-alias-bg-base:#f4f7fa;--dsw-alias-bg-overlay:#ffffff;--dsw-alias-label-primary:#132039;
 --dsw-alias-brand-primary:#14556e;--dsw-alias-label-secondary:#5a6b80;--dsw-alias-border-l2:#d6dee8;
 --dsw-alias-bg-layer-1:#f7f9fb;--dsw-alias-bg-layer-2:#eef3f8;--dsw-alias-state-error-primary:#c0392b;
}
*{box-sizing:border-box}
html,body{margin:0;height:100%;overflow:hidden;font:14px/1.5 var(--dsw-font-family);background:#e9eef4;color:#132039;-webkit-font-smoothing:antialiased}
#shell{display:grid;grid-template-columns:minmax(0,1fr) 460px;height:100vh;position:relative;overflow:hidden;background:#f4f7fa}
#app{min-width:0;min-height:0;height:100vh;display:flex;flex-direction:column}
main[data-conversation-content]{flex:1;min-height:0;min-width:0;display:flex;flex-direction:column;overflow:hidden;position:relative}
.conv-header{flex:0 0 auto;height:56px;display:flex;align-items:center;justify-content:space-between;padding:0 28px;background:#fff;border-bottom:1px solid #e1e7ee}
.conv-title{display:flex;align-items:center;gap:9px;font-size:14px;font-weight:650;letter-spacing:-.01em}
.conv-mark{width:22px;height:22px;border-radius:7px;background:#14556e;color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700}
.fixture-badge{font-size:11px;letter-spacing:.02em;color:#7b8a9c;border:1px solid #dfe6ee;background:#f8fafc;border-radius:999px;padding:3px 9px}
.chat{flex:1;min-height:0;overflow:auto;padding:30px 32px 18px}
.user-row{display:flex;justify-content:flex-end;margin:0 0 26px}
.user-bubble{max-width:72%;background:#e9f0f7;border:1px solid #dbe5ee;color:#1b2d45;border-radius:14px 14px 4px 14px;padding:10px 14px;font-size:14px;line-height:1.5}
.assistant-row{display:flex;gap:12px;align-items:flex-start;max-width:100%}
.avatar{flex:0 0 auto;width:30px;height:30px;border-radius:9px;background:#e7eef5;border:1px solid #d7e1eb;color:#14556e;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700}
.assistant-body{min-width:0;flex:1}
.assistant-meta{display:flex;align-items:baseline;gap:8px;margin:5px 0 6px}
.assistant-name{font-size:13px;font-weight:650}
.assistant-time{font-size:11px;color:#8a98aa}
.assistant-md{font-size:15px;line-height:1.68;color:#1b2b42}
.assistant-md p{margin:0 0 10px}
a{color:#12566f;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;font-weight:550}
._linkIcon_1ypvv_94{width:14px;height:14px;vertical-align:-2px;margin-right:3px;color:#12566f;flex:0 0 auto}
.composer-wrap{flex:0 0 auto;padding:10px 28px 18px}
.composer{background:#fff;border:1px solid #d7e0e9;border-radius:16px;box-shadow:0 8px 22px rgba(22,42,68,.06);padding:10px 12px}
.composer-line{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-height:28px;padding:2px 2px 4px}
#dock-A{display:contents}
.fixture-draft-text{font-size:14px;color:#42536a;white-space:pre-wrap}
[data-fixture-chip]{display:inline-flex;align-items:center;gap:7px;max-width:100%;border:1px solid #c8d7e5;border-radius:999px;background:#f2f7fb;color:#16445f;font:inherit;font-size:12.5px;font-weight:600;line-height:1.3;padding:5px 11px;cursor:pointer}
[data-fixture-chip]::before{content:"";width:7px;height:7px;border-radius:50%;background:#2b7ea2;flex:0 0 auto}
.composer-bottom{display:flex;align-items:center;justify-content:space-between;margin-top:8px}
.composer-hint{font-size:11.5px;color:#8a98aa}
.send-pill{display:inline-flex;align-items:center;justify-content:center;height:30px;padding:0 16px;border-radius:9px;background:#14556e;color:#fff;font-size:12.5px;font-weight:600}
aside[data-rightbar-col]{grid-column:2;grid-row:1;min-width:0;height:100vh;overflow:hidden;border-left:1px solid #dfe6ee;background:#fff;position:relative}
aside [data-sidebar-right-session]{height:100%}
aside [data-sidebar-right-panel]{height:100%}
aside [data-dockkit-host]{height:100%}
section[data-dockkit-pane]{height:100%;display:flex;flex-direction:column;min-height:0;margin:0}
.doc-tab{flex:0 0 auto;height:42px;display:flex;align-items:center;gap:8px;padding:0 16px;border-bottom:1px solid #e5ebf1;background:#fff;font-size:13px;color:#132039}
.doc-tab [data-sidebar-right-tab]{font-weight:600}
.doc-glyph{width:16px;height:16px;color:#728196;flex:0 0 auto}
.doc-close{margin-left:auto;color:#9aa8b8;font-size:16px;line-height:1}
.doc-scroll{flex:1;min-height:0;display:flex;flex-direction:column}
.doc-scroll>[data-textpreview-url]{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.doc-path{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 16px;border-bottom:1px solid #eef2f6;font-size:11.5px;color:#7d8b9c;background:#fbfcfd}
.doc-mode{font-size:10.5px;border:1px solid #e3e9f0;border-radius:999px;padding:2px 8px;color:#7d8b9c;white-space:nowrap}
[data-textpreview-body]{flex:1;min-height:0;position:relative;overflow:auto;padding:24px 26px 28px}
.note-md{font-size:15px;line-height:1.72;color:#1c2c43}
.note-md h2{font-size:20px;line-height:1.3;letter-spacing:-.015em;margin:0 0 14px;color:#132039}
.note-md p{margin:0 0 14px}
.note-md ul{margin:0 0 16px;padding-left:20px;color:#2a3a50}
.note-md li{margin:0 0 7px}
.note-md code{font:12.5px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;background:#f1f5f9;border:1px solid #e4eaf1;border-radius:5px;padding:1px 5px;color:#24445e}
[data-shell-overlay]{position:absolute;inset:0;pointer-events:none;z-index:10}
[data-shell-overlay]>*{pointer-events:auto}
`;
const docGlyph = '<svg class="doc-glyph" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M4 1.75h5.1L12.5 5.1v9.15H4z"></path><path d="M9 1.75v3.5h3.5M6 8.2h4.5M6 10.7h3.2"></path></svg>';

const fixtureHtml = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="color-scheme" content="light">
<link rel="icon" href="data:,">
<title>INT-004 synthetic link-selection fixture</title>
<style>${CSS}</style>
</head><body>
<div id="shell">
  <div id="app">
    <main data-conversation-content data-conversation-session="A">
      <header class="conv-header">
        <div class="conv-title"><span class="conv-mark" aria-hidden="true">D</span><span>Release notes review</span></div>
        <span class="fixture-badge">Synthetic fixture</span>
      </header>
      <div class="chat">
        <div class="user-row"><div class="user-bubble">Can you confirm the release notes are ready to publish?</div></div>
        <section id="assistant-row" class="assistant-row" data-chat-flow-kind="assistant-step" data-chat-node-key="A-done">
          <div class="avatar" aria-hidden="true">D</div>
          <div class="assistant-body">
            <div class="assistant-meta"><span class="assistant-name">Assistant</span><span class="assistant-time">now</span></div>
            <div class="_markdown_1ypvv_5 assistant-md" id="assistant-markdown">
              <p id="assistant-p">The release notes are ready for a final read. See ${link('DeepSeek docs', 'https://example.invalid/deepseek-docs')} for details.</p>
            </div>
          </div>
        </section>
      </div>
      <div class="composer-wrap">
        <div class="composer">
          <div id="composer-line" class="composer-line"><div id="dock-A"></div></div>
          <div class="composer-bottom">
            <span class="composer-hint">Comments are sent together with your next message.</span>
            <span class="send-pill">Send</span>
          </div>
        </div>
      </div>
    </main>
  </div>
  <aside data-rightbar-col>
    <div data-sidebar-right-session="A">
      <div data-sidebar-right-session="A" data-sidebar-right-panel="push" data-sidebar-right-open>
        <div data-dockkit-host="dock">
          <section id="md-notes" data-dockkit-pane="md-notes" data-dockkit-content="tab-md-notes">
            <div class="doc-tab" role="tab" aria-selected="true" data-dockkit-tab="tab-md-notes">
              ${docGlyph}
              <span data-sidebar-right-tab="tab-md-notes" data-sidebar-right-occurrence="occ-md-notes">notes.md</span>
              <span class="doc-close" aria-hidden="true">&times;</span>
            </div>
            <div class="doc-scroll" data-sidebar-right-tab="tab-md-notes" data-sidebar-right-occurrence="occ-md-notes">
              <div data-document-preview="@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown" data-textpreview-url="dsh-resource://file/session/A/docs/notes.md">
                <div class="doc-path"><span data-textpreview-path data-path-label title="docs/notes.md">docs/notes.md</span><span class="doc-mode">Markdown</span></div>
                <div data-textpreview-body>
                  <div data-document-markdown>
                    <div class="_markdown_1ypvv_5 note-md">
                      <h2>Release notes</h2>
                      <p id="notes-p">Open the release checklist before merging.</p>
                      <ul>
                        <li>Confirm the docs link resolves.</li>
                        <li>Keep the changelog entry short.</li>
                      </ul>
                      <p>After the docs update, re-run <code>pnpm test</code> and confirm the link preview.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  </aside>
  <div data-shell-overlay></div>
  <div hidden data-conversation-content data-conversation-session="B"><div id="dock-B"></div></div>
</div>
<script src="/fixture-host.js"></script>
<script src="/inline-comments.js"></script>
<script>fixture.mount({A:['Can you update the docs page? '],B:['B general feedback']});</script>
</body></html>`;

// --- Fixture host, copied from the reviewer harness, with a draft-text stand-in for the composer ------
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
  function ComposerDraft({ useInput }) {
    const state = useInput((value) => value);
    let readable = '';
    let cursor = 0;
    for (const item of [...state.occurrences].sort((a, b) => a.offset - b.offset)) {
      if (item.offset > cursor) readable += state.draft.slice(cursor, item.offset);
      cursor = Math.max(cursor, item.offset + item.length);
    }
    if (cursor < state.draft.length) readable += state.draft.slice(cursor);
    return React.createElement('span', { className: 'fixture-draft-text' }, readable.trim() || '\u00a0');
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
        ? React.createElement(React.Fragment, null, view, createPortal(
          React.createElement(React.Fragment, null,
            React.createElement(ComposerDraft, props),
            React.createElement(FixtureChips, props)),
          el.parentElement))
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

// --- Browser-side selection helpers (reused patterns from the reviewer harness) -------------------------
function installHelpers() {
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
  const points = ({ selector, text, occurrence = 0 }) => {
    const root = document.querySelector(selector);
    if (!root) throw Error('points: missing ' + selector);
    const { nodes, full } = nodesOf(root);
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
          return { x: side === 'start' ? box.left + box.width * 0.25 : box.left + box.width * 0.75, y: box.top + box.height / 2 };
        }
      }
      throw Error('points: offset out of range ' + offset);
    };
    return { start: at(index, 'start'), end: at(index + text.length - 1, 'end') };
  };
  window.__vis = {
    settle() { return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))); },
    clear() { getSelection().removeAllRanges(); },
    points,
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
        rect: (() => { const r = dialog.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; })(),
      };
    },
    popupState() {
      const popup = document.querySelector('.dic-selection');
      if (!popup) return null;
      const rect = popup.getBoundingClientRect();
      const button = popup.querySelector('button');
      return {
        count: document.querySelectorAll('.dic-selection').length,
        buttonCount: popup.querySelectorAll('button').length,
        buttonText: button ? button.textContent : null,
        rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
        inViewport: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,
        visible: rect.width > 0 && rect.height > 0,
      };
    },
  };
}

// --- Build the browser fixture host ----------------------------------------------------------------
const depsDir = mkdtempSync(join(tmpdir(), 'int004-visual-deps-'));
const npm = spawnSync('npm', ['--prefix', depsDir, 'install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', 'react@19.2.8', 'react-dom@19.2.8'], {
  encoding: 'utf8',
  env: { ...process.env, npm_config_offline: 'true', npm_config_audit: 'false', npm_config_fund: 'false' },
});
assert.equal(npm.status, 0, 'offline React fixture install must succeed:\n' + npm.stdout + npm.stderr);
const reactVersion = JSON.parse(readFileSync(join(depsDir, 'node_modules/react/package.json'), 'utf8')).version;
assert.equal(reactVersion, '19.2.8');
const hostEntry = [
  "import * as React from 'react';",
  "import { createPortal } from 'react-dom';",
  "import { createRoot } from 'react-dom/client';",
  `(${fixtureHostBody.toString()})(React, createPortal, createRoot);`,
].join('\n');
const hostBundle = (await build({
  stdin: { contents: hostEntry, resolveDir: ROOT, loader: 'js' },
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'chrome120',
  nodePaths: [join(depsDir, 'node_modules')], define: { 'process.env.NODE_ENV': '"production"' },
})).outputFiles[0].contents;

// --- Browser + offline fixture opener ---------------------------------------------------------------
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: [
    '--enable-automation', '--disable-background-networking', '--disable-component-update', '--disable-sync',
    '--disable-default-apps', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--no-first-run',
    '--host-resolver-rules=MAP * ~NOTFOUND',
  ],
});
const chromeVersion = await browser.version();
const auditChunks = [];
let videoPath = null;
let videoWorkDir = null;

async function openFixture(label, { record = false } = {}) {
  const audit = { label, requests: [], unexpected: [], failed: [], sockets: [], errors: [], console: [] };
  const options = {
    viewport: VIEWPORT, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block', offline: true,
  };
  if (record) {
    videoWorkDir = mkdtempSync(join(tmpdir(), 'int004-visual-video-'));
    options.recordVideo = { dir: videoWorkDir, size: VIEWPORT };
  }
  const context = await browser.newContext(options);
  const routes = new Map([
    ['/', ['text/html; charset=utf-8', fixtureHtml]],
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
  return { page, context, audit, label };
}

const closeFixture = async (fixture) => {
  const before = await fixture.page.evaluate(() => ({
    sends: window.fixture.sends.length,
    registration: window.fixture.registration(),
    selection: getSelection().toString(),
  })).catch(() => null);
  await fixture.context.close();
  fixture.audit.sends = before?.sends ?? 0;
  fixture.audit.registration = before?.registration ?? null;
  auditChunks.push(fixture.audit);
  assert.deepEqual(fixture.audit.unexpected, [], fixture.label + ': unexpected requests');
  assert.deepEqual(fixture.audit.failed, [], fixture.label + ': failed requests');
  assert.deepEqual(fixture.audit.sockets, [], fixture.label + ': unexpected websockets');
  assert.deepEqual(fixture.audit.errors, [], fixture.label + ': page errors');
  assert.deepEqual(fixture.audit.console, [], fixture.label + ': console warnings/errors');
  assert.equal(fixture.audit.sends, 0, fixture.label + ': no Send may occur');
  for (const path of ['/', '/fixture-host.js', '/inline-comments.js']) {
    assert.ok(fixture.audit.requests.includes(path), fixture.label + ': missing fixture request ' + path);
  }
  return before;
};

const settle = (page) => page.evaluate(() => window.__vis.settle());
const hold = (page, ms) => page.waitForTimeout(ms);

async function dragText(page, { selector, text, occurrence = 0 }) {
  const points = await page.evaluate(({ selector, text, occurrence }) => window.__vis.points({ selector, text, occurrence }), { selector, text, occurrence });
  await page.mouse.move(points.start.x, points.start.y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) {
    await page.mouse.move(points.start.x + (points.end.x - points.start.x) * i / 6, points.start.y + (points.end.y - points.start.y) * i / 6);
  }
  await page.mouse.up();
  await settle(page);
  return page.evaluate(() => getSelection().toString());
}

async function waitForAdd(page, expected = 1) {
  await page.waitForFunction((count) => document.querySelectorAll('.dic-selection button').length === count, expected, { timeout: 4000 }).catch(() => {});
  const count = await page.locator('.dic-selection button').count();
  assert.equal(count, expected, 'Add button count');
}

async function fixtureState(page) {
  return page.evaluate(() => ({
    writes: window.fixture.sessions.A.writes.map((write) => ({ kind: write.kind, accepted: write.accepted, target: write.target, value: write.value, span: write.span })),
    count: window.fixture.sessions.A.writes.length,
    draft: window.fixture.sessions.A.read().draft,
    occurrences: window.fixture.sessions.A.read().occurrences.map((item) => ({ source: item.source, ref: item.ref, offset: item.offset, length: item.length, occurrenceId: item.occurrenceId })),
    sends: window.fixture.sends.length,
    chips: [...document.querySelectorAll('[data-fixture-chip]')].map((el) => ({ label: el.textContent, occurrence: el.getAttribute('data-fixture-occurrence'), source: el.getAttribute('data-fixture-chip') })),
  }));
}

async function openEditor(page) {
  const baseline = await fixtureState(page);
  await page.locator('.dic-selection button').click();
  await page.getByRole('dialog').waitFor({ state: 'visible' });
  await settle(page);
  await hold(page, 220);
  const editor = await page.evaluate(() => window.__vis.editorState());
  assert.ok(editor, 'editor must be present');
  assert.equal(editor.ui, true, 'real plugin UI');
  assert.equal(editor.scrim, true, 'real plugin scrim');
  assert.ok(editor.rect.left >= 0 && editor.rect.top >= 0 && editor.rect.right <= VIEWPORT.width && editor.rect.bottom <= VIEWPORT.height, 'editor must be in viewport: ' + JSON.stringify(editor.rect));
  const after = await fixtureState(page);
  assert.equal(after.count, baseline.count, 'opening the editor writes nothing');
  assert.equal(after.draft, baseline.draft, 'opening the editor leaves the draft unchanged');
  assert.equal(after.sends, 0, 'opening the editor sends nothing');
  return { editor, baseline, after };
}

async function typeNoteAndSave(page, note) {
  await page.locator('#dic-comment-text').pressSequentially(note, { delay: 28 });
  assert.equal(await page.locator('#dic-comment-text').inputValue(), note, 'typed note');
  const beforeClick = await fixtureState(page);
  assert.equal(beforeClick.count, 0, 'zero writes before Save click');
  assert.equal(beforeClick.sends, 0, 'zero sends before Save click');
  await page.locator('[role=dialog] .dic-primary').click();
  await page.getByRole('dialog').waitFor({ state: 'detached' }).catch(() => {});
  await settle(page);
  await hold(page, 220);
  const after = await fixtureState(page);
  assert.equal(after.sends, 0, 'Save never sends');
  return { beforeClick, after };
}

async function shot(page, name) {
  await settle(page);
  await hold(page, 260);
  await page.screenshot({ path: join(OUT, name), fullPage: false, animations: 'disabled' });
  assert.ok(existsSync(join(OUT, name)), 'screenshot must exist: ' + name);
}

const checks = {};

// === 1. Assistant rendered-link flow (also the walkthrough video) ====================================
{
  const fixture = await openFixture('assistant', { record: true });
  const { page } = fixture;
  try {
    await hold(page, 900);
    assert.equal(await page.locator('[data-fixture-chip]').count(), 0, 'fresh composer has no chip');
    const selected = await dragText(page, { selector: '#assistant-p', text: 'See DeepSeek docs' });
    assert.equal(selected, 'See DeepSeek docs', 'real pointer drag selects across the rendered link');
    await waitForAdd(page);
    const popup = await page.evaluate(() => window.__vis.popupState());
    assert.ok(popup && popup.visible && popup.inViewport, 'Add tooltip visible in viewport');
    assert.equal(popup.count, 1);
    assert.equal(popup.buttonText, 'Add comment');
    assert.equal(await page.locator('[role=dialog]').count(), 0, 'no editor before Add');
    await shot(page, 'assistant-add.png');
    checks.assistantSelection = selected;

    const opened = await openEditor(page);
    assert.equal(opened.editor.title, 'Comment on selection');
    assert.equal(opened.editor.quote, 'See DeepSeek docs', 'editor shows exact quote');
    assert.equal(opened.editor.source, null, 'assistant selection has no sidebar source');
    assert.equal(opened.editor.primary, 'Add comment');
    await shot(page, 'assistant-editor.png');
    checks.assistantEditor = { quote: opened.editor.quote, title: opened.editor.title, source: opened.editor.source };

    const saved = await typeNoteAndSave(page, 'Fix the stale link.');
    assert.equal(saved.after.count, 1, 'Save writes exactly once');
    assert.equal(saved.after.writes[0].kind, 'reference');
    assert.equal(saved.after.writes[0].accepted, true);
    assert.equal(saved.after.occurrences.length, 1);
    assert.equal(saved.after.chips.length, 1, 'native draft chip inserted');
    assert.equal(saved.after.chips[0].label, 'Comment: Fix the stale link.');
    assert.equal(saved.after.chips[0].source, 'dsh-inline-comments');
    assert.ok(saved.after.draft.startsWith('Can you update the docs page? '), 'composer draft preserved');
    const ref = saved.after.writes[0].value.ref;
    assert.ok(ref.includes('<quote>See DeepSeek docs</quote>'), 'saved quote');
    assert.ok(ref.includes('<comment>Fix the stale link.</comment>'), 'saved note');
    checks.assistantSaved = { chip: saved.after.chips[0].label, chips: saved.after.chips.length, writes: saved.after.count, sends: saved.after.sends };
    await shot(page, 'assistant-saved.png');

    await page.locator('[data-fixture-chip]').first().click();
    await page.getByRole('dialog').waitFor({ state: 'visible' });
    await settle(page);
    await hold(page, 240);
    const reopened = await page.evaluate(() => window.__vis.editorState());
    assert.equal(reopened.title, 'Edit comment');
    assert.equal(reopened.quote, 'See DeepSeek docs');
    assert.equal(reopened.note, 'Fix the stale link.');
    assert.equal(reopened.primary, 'Save comment');
    await shot(page, 'assistant-reopened.png');
    checks.assistantReopened = { title: reopened.title, quote: reopened.quote, note: reopened.note };
    await hold(page, 700);
    const beforeClose = await page.evaluate(() => ({
      sends: window.fixture.sends.length,
      registration: window.fixture.registration(),
    }));
    const video = page.video();
    await fixture.context.close();
    videoPath = video ? await video.path() : null;
    fixture.audit.sends = beforeClose.sends;
    fixture.audit.registration = beforeClose.registration;
    auditChunks.push(fixture.audit);
    assert.deepEqual(fixture.audit.unexpected, [], 'assistant: unexpected requests');
    assert.deepEqual(fixture.audit.failed, [], 'assistant: failed requests');
    assert.deepEqual(fixture.audit.sockets, [], 'assistant: websockets');
    assert.deepEqual(fixture.audit.errors, [], 'assistant: page errors');
    assert.deepEqual(fixture.audit.console, [], 'assistant: console warnings/errors');
    assert.equal(fixture.audit.sends, 0, 'assistant: no Send');
    assert.ok(fixture.audit.requests.includes('/'), 'assistant: root request');
    assert.ok(fixture.audit.requests.includes('/fixture-host.js'), 'assistant: host request');
    assert.ok(fixture.audit.requests.includes('/inline-comments.js'), 'assistant: client request');
    assert.ok(videoPath && existsSync(videoPath), 'walkthrough video recorded');
  } catch (error) {
    await fixture.context.close().catch(() => {});
    throw error;
  }
}

// === 2. Sidebar rendered Markdown flow (isolated fresh fixture) ======================================
{
  const fixture = await openFixture('markdown');
  const { page } = fixture;
  try {
    await hold(page, 500);
    const selected = await dragText(page, { selector: '#notes-p', text: 'the release checklist' });
    assert.equal(selected, 'the release checklist', 'real pointer drag selects text + rendered Markdown link');
    await waitForAdd(page);
    const popup = await page.evaluate(() => window.__vis.popupState());
    assert.ok(popup && popup.visible && popup.inViewport, 'Add tooltip visible in viewport');
    assert.equal(popup.count, 1);
    assert.equal(popup.buttonText, 'Add comment');
    assert.equal(await page.locator('[role=dialog]').count(), 0, 'no editor before Add');
    await shot(page, 'markdown-add.png');
    checks.markdownSelection = selected;

    const opened = await openEditor(page);
    assert.equal(opened.editor.title, 'Comment on selection');
    assert.equal(opened.editor.quote, 'the release checklist', 'editor shows exact quote');
    assert.equal(opened.editor.source, 'Source: notes.md', 'filename-only Source line');
    assert.equal(opened.editor.primary, 'Add comment');
    await shot(page, 'markdown-editor.png');
    checks.markdownEditor = { quote: opened.editor.quote, source: opened.editor.source, title: opened.editor.title };

    const saved = await typeNoteAndSave(page, 'Update before publishing.');
    assert.equal(saved.after.count, 1, 'Save writes exactly once');
    assert.equal(saved.after.writes[0].accepted, true);
    assert.equal(saved.after.occurrences.length, 1);
    assert.equal(saved.after.chips.length, 1);
    assert.equal(saved.after.chips[0].label, 'Comment: Update before publishing.');
    const ref = saved.after.writes[0].value.ref;
    assert.ok(ref.includes('<quote>the release checklist</quote>'));
    assert.ok(ref.includes('<comment>Update before publishing.</comment>'));
    assert.ok(ref.includes('<source renderer="markdown" file-kind="filename">notes.md</source>'));
    checks.markdownSaved = { chip: saved.after.chips[0].label, chips: saved.after.chips.length, writes: saved.after.count, sends: saved.after.sends };
    await shot(page, 'markdown-saved.png');

    const beforeClose = await fixture.page.evaluate(() => ({
      sends: window.fixture.sends.length,
      registration: window.fixture.registration(),
    }));
    await fixture.context.close();
    fixture.audit.sends = beforeClose.sends;
    fixture.audit.registration = beforeClose.registration;
    auditChunks.push(fixture.audit);
    assert.deepEqual(fixture.audit.unexpected, [], 'markdown: unexpected requests');
    assert.deepEqual(fixture.audit.failed, [], 'markdown: failed requests');
    assert.deepEqual(fixture.audit.sockets, [], 'markdown: websockets');
    assert.deepEqual(fixture.audit.errors, [], 'markdown: page errors');
    assert.deepEqual(fixture.audit.console, [], 'markdown: console warnings/errors');
    assert.equal(fixture.audit.sends, 0, 'markdown: no Send');
    for (const path of ['/', '/fixture-host.js', '/inline-comments.js']) assert.ok(fixture.audit.requests.includes(path), 'markdown: missing request ' + path);
  } catch (error) {
    await fixture.context.close().catch(() => {});
    throw error;
  }
}

// === 3. Finalize browser + video =====================================================================
await browser.close();
rmSync(depsDir, { recursive: true, force: true });

assert.ok(videoPath && existsSync(videoPath), 'recorded video path must exist after close');
const webmOut = join(OUT, 'walkthrough.webm');
copyFileSync(videoPath, webmOut);
if (videoWorkDir) rmSync(videoWorkDir, { recursive: true, force: true });

let videoArtifact = 'walkthrough.webm';
let videoEncoding = 'webm';
const ffmpegAvailable = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' }).status === 0;
if (ffmpegAvailable) {
  const mp4Out = join(OUT, 'walkthrough.mp4');
  const convert = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webmOut, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-preset', 'medium', '-movflags', '+faststart', mp4Out], { encoding: 'utf8' });
  if (convert.status === 0 && existsSync(mp4Out)) {
    videoArtifact = 'walkthrough.mp4';
    videoEncoding = 'h264/mp4 (converted from Playwright webm with ffmpeg)';
    unlinkSync(webmOut);
  } else {
    console.error('ffmpeg conversion failed; keeping walkthrough.webm\n' + convert.stdout + convert.stderr);
  }
} else {
  console.log('ffmpeg not available; keeping walkthrough.webm');
}

// === 4. Manifest ====================================================================================
const artifactNames = [
  'assistant-add.png', 'assistant-editor.png', 'assistant-saved.png', 'assistant-reopened.png',
  'markdown-add.png', 'markdown-editor.png', 'markdown-saved.png', videoArtifact, 'visual.mjs',
];
const artifacts = artifactNames.map((name) => {
  const bytes = readFileSync(join(OUT, name));
  return { name, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
});
const manifest = {
  title: 'INT-004 rendered link selections — synthetic visual evidence',
  intent: 'INT-004',
  sessionId: SESSION_ID,
  synthetic: true,
  generatedAt: new Date().toISOString(),
  offline: true,
  network: 'No live server/network; pages loaded from route-fulfilled ' + ORIGIN + '; context offline + serviceWorkers blocked',
  worktree: ROOT,
  plugin: { file: 'client.js', sha256: clientSha, branch: git(['rev-parse', '--abbrev-ref', 'HEAD']), head: git(['rev-parse', 'HEAD']) },
  environment: {
    node: process.version, chrome: chromeVersion, playwright: playwrightVersion, react: reactVersion,
    viewport: VIEWPORT, deviceScaleFactor: 1, chromeArgs: 'headless, background networking/sync/component update disabled, host resolver MAP * ~NOTFOUND',
  },
  fixture: {
    origin: ORIGIN,
    harness: 'logs/hai-build-loop/INT-004-links.test.mjs (read-only): assistant-step row/owner, sidebar Markdown owner chain, real plugin overlay/dock, selection points drag helper',
    content: 'Synthetic prose only: "DeepSeek docs" link in an assistant reply; "release checklist" link in a rendered Markdown preview (notes.md)',
    composerChip: 'Host fixture renders the native reference chip inserted by the plugin and the readable draft text; it is a fixture stand-in, not the full DSH app',
    video: 'Assistant flow only; recorded with Playwright context recordVideo',
  },
  checks: {
    ...checks,
    addTooltip: { assistant: 'Add comment', markdown: 'Add comment' },
    pluginState: 'real built plugin (client.js) mounted via window.__ModuleLoader__; plugin UI rendered by its own overlay/dock slots',
    sends: 0, unexpectedRequests: 0, failedRequests: 0, websockets: 0, pageErrors: 0, consoleWarningsErrors: 0,
  },
  video: { file: videoArtifact, encoding: videoEncoding },
  artifacts,
};
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

const manifestBytes = readFileSync(join(OUT, 'manifest.json'));
console.log('VISUAL_EVIDENCE_OK');
console.log(JSON.stringify({
  out: OUT,
  script: join(OUT, 'visual.mjs'),
  clientSha,
  video: videoArtifact,
  viewport: VIEWPORT,
  chrome: chromeVersion,
  node: process.version,
  playwright: playwrightVersion,
  manifestSha256: createHash('sha256').update(manifestBytes).digest('hex'),
  artifacts: [
    ...artifacts,
    { name: 'manifest.json', bytes: manifestBytes.length, sha256: createHash('sha256').update(manifestBytes).digest('hex') },
  ],
  checks,
  audits: auditChunks.map((chunk) => ({ label: chunk.label, requests: chunk.requests, unexpected: chunk.unexpected, failed: chunk.failed, sockets: chunk.sockets, errors: chunk.errors, console: chunk.console, sends: chunk.sends })),
}, null, 2));
