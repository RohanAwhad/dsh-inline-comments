import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {build} from '../../node_modules/esbuild/lib/main.js';
import {chromium} from '../../.hai/node_modules/playwright/index.mjs';
import {pinnedBrowserSource, PIN_SHA256} from './INT-003/fixture-primitives/pinned-components.mjs';
import {textPdf, imageOnlyPdf} from './INT-003/fixture-primitives/pdf-bytes.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const loop = fileURLToPath(new URL('.', import.meta.url));
const dep = resolve(loop, 'M1-r1/fixture-deps/node_modules');
const origin = 'https://int003-preview.invalid';
const pin = process.env.INT003_RENDERER_PIN;
assert.ok(pin === 'rc2' || pin === 'rc5', 'INT003_RENDERER_PIN must be rc2 or rc5');
const expectedSha = process.env.INT003_CLIENT_SHA256;
assert.ok(expectedSha, 'INT003_CLIENT_SHA256 is required');
assert.equal(process.env.HAI_LEGACY_CLIENT, undefined, 'HAI_LEGACY_CLIENT must be unset');
assert.equal(process.version, 'v24.21.0', 'Node version must be v24.21.0');
const plugin = readFileSync(resolve(root, 'client.js'));
const pluginSha = createHash('sha256').update(plugin).digest('hex');
assert.equal(pluginSha, expectedSha, 'built client.js SHA must equal INT003_CLIENT_SHA256');
const pinnedSource = pinnedBrowserSource(pin);
const reactVersion = JSON.parse(readFileSync(resolve(dep, 'react/package.json'), 'utf8')).version;
const reactDomVersion = JSON.parse(readFileSync(resolve(dep, 'react-dom/package.json'), 'utf8')).version;
const playwrightVersion = JSON.parse(readFileSync(resolve(root, '.hai/node_modules/playwright/package.json'), 'utf8')).version;
assert.equal(reactVersion, '19.2.8', 'React version must be 19.2.8');
assert.equal(reactDomVersion, '19.2.8', 'ReactDOM version must be 19.2.8');
const head = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim();

const PDF_ONE = Array.from(textPdf());
const PDF_SCAN = Array.from(imageOnlyPdf());
const PDF_TWO = Array.from(textPdf([['Page one alpha.'], ['Page two beta.']]));
const PDF_CORRUPT = [1, 2, 3, 4, 5, 6, 7, 8];

const hostEntry = `import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import {createRoot} from 'react-dom/client';
import './INT-002-M2-reviewer/browser-host.js';
window.__review = {React, jsxRuntime, createRoot};`;
const hostBundle = (await build({
  stdin: {contents: hostEntry, resolveDir: loop, loader: 'js'},
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'chrome120',
  nodePaths: [dep], define: {'process.env.NODE_ENV': '"production"'},
})).outputFiles[0].contents;

const BROWSER_HELPERS = String.raw`
window.__i006 = {
  roots: [], bodies: null, signal: new AbortController().signal,
  office: {calls: [], pending: []}, officeReadFn: null,
  ensureBodies() {
    if (!this.bodies) this.bodies = window.createPinnedPreviewBodies({React: window.__review.React, jsxRuntime: window.__review.jsxRuntime});
    return this.bodies;
  },
  mountPdf({bytes, url, tabId = 't1', selector = '[data-textpreview-body]'}) {
    const b = this.ensureBodies(), signal = this.signal;
    const tabInfo = {tab: {id: tabId, contentId: url, signal}};
    const el = document.querySelector(selector);
    if (!el) throw Error('mountPdf: missing ' + selector);
    const root = window.__review.createRoot(el);
    root.render(window.__review.React.createElement(b.PdfFixture, {content: {kind: 'bytes', data: new Uint8Array(bytes)}, useTabInfo: () => tabInfo}));
    this.roots.push(root); return true;
  },
  officeRead(args, signal) {
    const entry = {args: {sessionId: args.sessionId, path: args.path}, signal};
    entry.promise = new Promise((resolve) => { entry.resolve = resolve; });
    this.office.calls.push({sessionId: args.sessionId, path: args.path});
    this.office.pending.push(entry);
    return entry.promise;
  },
  mountOffice({path, sessionId = 'A', url, tabId = 't1', selector = '[data-textpreview-body]'}) {
    const b = this.ensureBodies(), signal = this.signal;
    const resourceAddress = b.sessionFileAddress(sessionId, path);
    const tabInfo = {tab: {id: tabId, contentId: url ?? resourceAddress, signal}};
    this.officeReadFn ||= (args, sig) => this.officeRead(args, sig);
    const el = document.querySelector(selector);
    if (!el) throw Error('mountOffice: missing ' + selector);
    const root = window.__review.createRoot(el);
    root.render(window.__review.React.createElement(b.OfficeFixture, {resourceAddress, useTabInfo: () => tabInfo, read: this.officeReadFn}));
    this.roots.push(root); return {resourceAddress};
  },
  resolveOffice(result) {
    const entry = this.office.pending.pop();
    if (!entry) throw Error('resolveOffice: no pending read');
    entry.resolve(result); return true;
  },
  settle() { return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))); },
  points({selector, text, occurrence = 0}) {
    const root = document.querySelector(selector);
    if (!root) throw Error('points: missing ' + selector);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = []; let full = '', node;
    while ((node = walker.nextNode())) { nodes.push({node, start: full.length}); full += node.data; }
    let idx = -1;
    for (let i = 0; i <= occurrence; i++) {
      idx = full.indexOf(text, idx + 1);
      if (idx < 0) throw Error('points: missing text ' + JSON.stringify(text) + ' in ' + JSON.stringify(full.slice(0, 240)));
    }
    const at = (off, side) => {
      for (const {node, start} of nodes) {
        const end = start + node.data.length;
        if (off >= start && off < end) {
          const range = document.createRange();
          range.setStart(node, off - start); range.setEnd(node, off - start + 1);
          const b = range.getClientRects()[0] || range.getBoundingClientRect();
          if (!b || !(b.width || b.height)) throw Error('points: zero rect at ' + off);
          return {x: side === 'start' ? b.left + b.width * 0.25 : b.left + b.width * 0.75, y: b.top + b.height / 2, left: b.left, right: b.right};
        }
      }
      throw Error('points: offset out of range ' + off);
    };
    return {start: at(idx, 'start'), end: at(idx + text.length - 1, 'end')};
  },
  caret({selector, text, which}) {
    const p = this.points({selector, text});
    if (which === 'after') return {x: p.end.right + 2, y: p.end.y};
    if (which === 'before') return {x: p.start.left - 2, y: p.start.y};
    if (which === 'end') return {x: p.end.right - 1, y: p.end.y};
    return {x: p.start.left + 1, y: p.start.y};
  },
  selectionText() { return getSelection().toString(); },
  clearSelection() { getSelection().removeAllRanges(); }
};`;

const CSS = `*{box-sizing:border-box}html,body{margin:0;height:100%;font:14px/1.4 system-ui;background:#fff}#shell{display:grid;grid-template-columns:minmax(0,1fr) 480px;height:100vh;position:relative;overflow:hidden}main{padding:60px 20px;overflow:auto;min-width:0}aside[data-rightbar-col]{grid-column:2;grid-row:1;min-width:0;height:100vh;overflow:hidden;border-left:1px solid #ccc;background:#fff;position:relative}aside [data-sidebar-right-session]{height:100%}aside [data-sidebar-right-panel]{height:100%}section[data-dockkit-pane],section[data-dockkit-float]{height:100%;display:flex;flex-direction:column;min-height:0;margin:0}header[role=tab]{flex:0 0 auto;height:32px;line-height:32px;padding:0 8px;border-bottom:1px solid #ddd}div[data-sidebar-right-tab][data-sidebar-right-occurrence]{flex:1;min-height:0;display:flex;flex-direction:column}div[data-sidebar-right-tab][data-sidebar-right-occurrence]>[data-textpreview-url]{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}div[data-textpreview-url]>div:first-child{flex:0 0 auto}[data-textpreview-body]{flex:1;min-height:0;position:relative;overflow:auto}[data-shell-overlay]{position:absolute;inset:0;pointer-events:none;z-index:10}[data-shell-overlay]>*{pointer-events:auto}#dock-A{min-height:90px;border-top:1px solid #ddd;padding:8px}pre{white-space:pre-wrap;margin:0;padding:8px}[data-dockkit-float-title]{flex:0 0 auto;padding:4px 8px;border-bottom:1px solid #ddd}`;

function ownerChain({url, marker, label, title, body = '', panelOpen = true, paneTag = '<section data-dockkit-pane="pane" data-dockkit-content="preview">', paneClose = '</section>', floatTitle = '', extra = ''}) {
  const open = panelOpen ? ' data-sidebar-right-open' : '';
  return `<aside data-rightbar-col><div data-sidebar-right-session="A"><div data-sidebar-right-session="A" data-sidebar-right-panel="push"${open}>${paneTag}${floatTitle}<header role="tab" aria-selected="true" data-dockkit-tab="preview"><span data-sidebar-right-tab="preview" data-sidebar-right-occurrence="one">${label}</span></header><div data-sidebar-right-tab="preview" data-sidebar-right-occurrence="one"><div data-textpreview-url="${url}" data-document-preview="${marker}"><div><span data-textpreview-path data-path-label title="${title}">${label}</span></div><div data-textpreview-body>${body}</div></div></div>${paneClose}${extra}</div></div></aside>`;
}

function baseHtml({sidebar = '', seed = 'Draft before. ', extraMain = ''} = {}) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><link rel="icon" href="data:,"><title>I-006 fixture</title><style>${CSS}</style><div id="shell"><main data-conversation-content data-conversation-session="A"><section data-chat-flow-kind="assistant-step" data-chat-node-key="A-done"><p id="done-A">Finished assistant passage.</p></section><section data-chat-flow-kind="assistant-step" data-chat-node-key="A-running"><p id="running-A">Streaming assistant passage.</p></section>${extraMain}<div id="dock-A"></div></main><div hidden data-conversation-content data-conversation-session="B"><div id="dock-B"></div></div>${sidebar}<div data-shell-overlay></div></div><script src="/fixture-host.js"></script><script src="/inline-comments.js"></script><script>fixture.mount({A:[${JSON.stringify(seed)}],B:['B general feedback']})</script></html>`;
}

const ALL_AUDIT = {pages: 0, requests: [], unexpected: [], failed: [], sockets: [], errors: [], allowedErrors: [], console: [], allowedConsole: []};
let browser;
before(async () => {
  browser = await chromium.launch({executablePath: process.env.CHROME_BIN ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-automation', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-default-apps', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--no-first-run', '--host-resolver-rules=MAP * ~NOTFOUND']});
  console.log('I006_ENV', JSON.stringify({pin, head, node: process.version, chrome: await browser.version(), react: reactVersion, reactDom: reactDomVersion, playwright: playwrightVersion, clientSha: pluginSha, pinnedHashes: PIN_SHA256[pin], origin, offline: true, serviceWorkers: 'block', fixtureCatalog: 'sessions.list.getSnapshot().byId populated with A/B cwd=/work for workspace-relative/filename source resolution'}));
});
after(async () => {
  if (browser) { await browser.close(); assert.equal(browser.isConnected(), false, 'browser must be closed'); }
  console.log('I006_CLEANUP', JSON.stringify({browserClosed: browser ? !browser.isConnected() : true, pagesClosed: ALL_AUDIT.pages}));
  console.log('I006_AUDIT', JSON.stringify(ALL_AUDIT));
});

function openPage(t, {label = 'page', html, allowConsole = [], allowErrors = []}) {
  assert.ok(browser, 'browser must be started before opening pages');
  let closed = false;
  const audit = {requests: [], unexpected: [], failed: [], sockets: [], errors: [], console: []};
  const contextPromise = (async () => {
    const context = await browser.newContext({viewport: {width: 1440, height: 1200}, reducedMotion: 'reduce', serviceWorkers: 'block', offline: true});
    const routes = new Map([
      ['/', ['text/html; charset=utf-8', html]],
      ['/fixture-host.js', ['application/javascript; charset=utf-8', Buffer.from(hostBundle)]],
      ['/inline-comments.js', ['application/javascript; charset=utf-8', plugin]],
    ]);
    await context.route('**/*', (route) => {
      const req = route.request(), u = new URL(req.url());
      if (u.protocol === 'blob:') return route.continue();
      const a = req.method() === 'GET' && u.origin === origin && !u.search && routes.get(u.pathname);
      if (!a) { audit.unexpected.push([req.method(), u.origin, u.pathname]); return route.abort('blockedbyclient'); }
      audit.requests.push(u.pathname);
      return route.fulfill({status: 200, contentType: a[0], body: a[1]});
    });
    await context.routeWebSocket('**/*', (ws) => { audit.sockets.push(new URL(ws.url()).origin); ws.close(); });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.on('pageerror', (e) => { audit.errors.push(e.stack ?? e.message); });
    page.on('console', (m) => { if (['warning', 'error'].includes(m.type())) audit.console.push({type: m.type(), msg: m.text()}); });
    page.on('requestfailed', (r) => { const u = new URL(r.url()); audit.failed.push([u.pathname, r.failure()?.errorText]); });
    await page.goto(origin + '/', {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => !!window.fixture?.plugin);
    await page.evaluate(() => {
      const session = (id) => ({id, sessionId: id, cwd: '/work', cwdPath: '/work', workingDirectory: '/work', directory: '/work', root: '/work', worktreeRoot: '/work'});
      window.fixture.catalog = {byId: {A: session('A'), B: session('B')}, activeId: 'A'};
    });
    await page.addScriptTag({content: pinnedSource});
    await page.addScriptTag({content: BROWSER_HELPERS});
    return {page, audit, context};
  })();
  const handle = {
    page: null, audit, context: null,
    async ready() { const r = await contextPromise; handle.page = r.page; handle.context = r.context; return handle; },
    async close() {
      if (closed) return;
      closed = true;
      const r = await contextPromise;
      await r.context.close();
      const allowed = audit.console.filter((c) => allowConsole.some((re) => re.test(c.msg)));
      const unallowed = audit.console.filter((c) => !allowConsole.some((re) => re.test(c.msg)));
      const allowedErrors = audit.errors.filter((e) => allowErrors.some((re) => re.test(e)));
      const unallowedErrors = audit.errors.filter((e) => !allowErrors.some((re) => re.test(e)));
      ALL_AUDIT.pages++;
      ALL_AUDIT.requests.push(...audit.requests); ALL_AUDIT.unexpected.push(...audit.unexpected); ALL_AUDIT.failed.push(...audit.failed);
      ALL_AUDIT.sockets.push(...audit.sockets); ALL_AUDIT.errors.push(...unallowedErrors); ALL_AUDIT.allowedErrors.push(...allowedErrors); ALL_AUDIT.console.push(...unallowed); ALL_AUDIT.allowedConsole.push(...allowed.map((c) => c.msg));
      console.log('I006_PAGE', JSON.stringify({pin, label, requests: audit.requests, unexpected: audit.unexpected, failed: audit.failed, sockets: audit.sockets, errors: unallowedErrors, console: audit.console, allowedConsole: allowed.map((c) => c.msg), allowedErrors: allowedErrors.map((e) => e.split('\n')[0])}));
      assert.deepEqual(audit.unexpected, [], label + ': unexpected requests');
      assert.deepEqual(audit.failed, [], label + ': failed requests');
      assert.deepEqual(audit.sockets, [], label + ': unexpected websockets');
      assert.deepEqual(unallowedErrors, [], label + ': page errors');
      assert.deepEqual(unallowed, [], label + ': unexpected console warnings/errors');
      for (const path of ['/', '/fixture-host.js', '/inline-comments.js']) assert.ok(audit.requests.includes(path), label + ': missing fixture request ' + path);
    },
  };
  t.after(() => handle.close());
  return handle.ready();
}

async function settle(page) { await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))); }
async function drag(page, from, to) {
  await page.mouse.move(from.x, from.y); await page.mouse.down();
  for (let i = 1; i <= 4; i++) await page.mouse.move(from.x + (to.x - from.x) * i / 4, from.y + (to.y - from.y) * i / 4);
  await page.mouse.up(); await settle(page);
}
async function dragSelection(page, {selector, text, occurrence = 0, reverse = false}) {
  const pts = await page.evaluate(({selector, text, occurrence}) => window.__i006.points({selector, text, occurrence}), {selector, text, occurrence});
  await drag(page, reverse ? pts.end : pts.start, reverse ? pts.start : pts.end);
  return page.evaluate(() => getSelection().toString());
}
async function dragBetween(page, start, end) { await drag(page, start, end); return page.evaluate(() => getSelection().toString()); }
async function waitForLayoutStable(page, {quietMs = 120, timeout = 6000} = {}) {
  const start = Date.now();
  let last = null, lastChange = Date.now();
  while (Date.now() - start < timeout) {
    const g = await page.evaluate(() => {
      const tl = document.querySelector('[data-pdf-text] .textLayer');
      const frame = document.querySelector('[data-document-zoom-frame]');
      const c = document.querySelector('[data-pdf-text]')?.previousElementSibling;
      const r = tl?.getBoundingClientRect();
      const port = document.querySelector('[data-document-zoom-scrollport]');
      return JSON.stringify({z: frame?.style.getPropertyValue('--document-zoom') ?? null, m: frame?.dataset.documentZoomMode ?? null, r: r ? [r.x, r.y, r.width, r.height] : null, c: c ? [c.width, c.height] : null, sw: port?.clientWidth ?? null, sh: port?.clientHeight ?? null});
    });
    if (g !== last) { last = g; lastChange = Date.now(); }
    else if (Date.now() - lastChange >= quietMs) return;
    await page.waitForTimeout(25);
  }
}
async function waitAdd(page, count = 1) {
  await page.waitForFunction((n) => document.querySelectorAll('.dic-selection button').length === n, count, {timeout: 2500}).catch(() => {});
  return page.locator('.dic-selection button').count();
}
async function editorState(page) {
  return page.evaluate(() => {
    const d = document.querySelector('[role=dialog]');
    if (!d) return null;
    return {title: d.querySelector('.dic-title')?.textContent ?? '', quote: d.querySelector('blockquote')?.textContent ?? null, source: d.querySelector('.dic-source')?.textContent ?? null, note: d.querySelector('#dic-comment-text')?.value ?? '', primary: d.querySelector('.dic-primary')?.textContent ?? null};
  });
}
async function openEditor(page) {
  await page.locator('.dic-selection button').first().click();
  await page.getByRole('dialog').waitFor({state: 'visible'});
  await settle(page);
  return editorState(page);
}
async function saveEditor(page, note) {
  if (note !== undefined) await page.locator('#dic-comment-text').fill(note);
  await page.locator('[role=dialog] .dic-primary').click();
  await page.getByRole('dialog').waitFor({state: 'detached'}).catch(() => {});
  await settle(page);
}
async function cancelEditor(page) {
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({state: 'detached'}).catch(() => {});
  await settle(page);
}
async function mountPdf(page, bytes, url, selector) {
  return page.evaluate(({bytes, url, selector}) => window.__i006.mountPdf({bytes, url, selector}), {bytes, url, selector});
}
async function mountOffice(page, path, url) {
  return page.evaluate(({path, url}) => window.__i006.mountOffice({path, url}), {path, url});
}
async function waitPdfReady(page, {pages = 1, requireText = true} = {}) {
  await page.waitForFunction(({pages, requireText}) => {
    if (document.querySelectorAll('[data-pdf-page]').length < pages) return false;
    if (document.querySelectorAll('[data-pdf-page] [data-document-zoom-surface]:not([hidden])').length < pages) return false;
    if (requireText) {
      const tl = document.querySelector('[data-pdf-text] .textLayer');
      if (!tl || !document.querySelectorAll('[data-pdf-text] .textLayer span').length) return false;
      const r = tl.getBoundingClientRect(); return r.width > 0 && r.height > 0;
    }
    const canvas = document.querySelector('[data-pdf-page] canvas'); if (!canvas) return false;
    const r = canvas.getBoundingClientRect(); return r.width > 0 && r.height > 0;
  }, {pages, requireText}, {timeout: 15000});
}
async function pdfGeometry(page) {
  return page.evaluate(() => { const tl = document.querySelector('[data-pdf-text] .textLayer'); const frame = document.querySelector('[data-document-zoom-frame]'); const r = tl?.getBoundingClientRect(); return {zoom: frame?.style.getPropertyValue('--document-zoom') ?? frame?.getAttribute('data-document-zoom-mode') ?? '', rect: r ? [r.x, r.y, r.width, r.height] : null}; });
}


test('case 1 (UC-015 rendered PDF ready): forward/reverse selection, editor, chip save, chip round-trip note edit, codec bytes', async (t) => {
  const sidebar = ownerChain({url: 'dsh-resource://file/session/A/docs/report.pdf', marker: '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/pdf', label: 'report.pdf', title: 'docs/report.pdf'});
  const {page} = await openPage(t, {label: 'case1-pdf-ready', html: baseHtml({sidebar})});
  await mountPdf(page, PDF_ONE, 'dsh-resource://file/session/A/docs/report.pdf');
  await waitPdfReady(page);
  const pdf = '[data-pdf-text] .textLayer';
  const clear = async () => { await page.evaluate(() => window.__i006.clearSelection()); await settle(page); await page.waitForFunction(() => document.querySelectorAll('.dic-selection button').length === 0, {timeout: 1500}).catch(() => {}); };

  const forwardNative = await dragSelection(page, {selector: pdf, text: 'second phrase'});
  assert.equal(forwardNative, 'second phrase', 'forward native selection');
  assert.equal(await waitAdd(page, 1), 1, 'forward selection offers Add');
  const forwardEditor = await openEditor(page);
  assert.equal(forwardEditor.quote, forwardNative, 'forward editor quote equals native Selection.toString()');
  assert.equal(forwardEditor.source, 'Source: report.pdf', 'forward source');
  await cancelEditor(page);
  await clear();

  const reverseNative = await dragSelection(page, {selector: pdf, text: 'second phrase', reverse: true});
  assert.equal(reverseNative, 'second phrase', 'reverse native selection');
  assert.equal(await waitAdd(page, 1), 1, 'reverse selection offers Add');
  const reverseEditor = await openEditor(page);
  assert.equal(reverseEditor.quote, reverseNative, 'reverse editor quote equals native Selection.toString()');
  assert.equal(reverseEditor.source, 'Source: report.pdf', 'reverse source');
  await cancelEditor(page);
  await clear();

  const mainNative = await dragSelection(page, {selector: pdf, text: 'second phrase'});
  assert.equal(await waitAdd(page, 1), 1, 'save selection offers Add');
  const before = await page.evaluate(() => ({writes: fixture.sessions.A.writes.length, draft: fixture.sessions.A.read().draft, sends: fixture.sends.length}));
  const editor = await openEditor(page);
  assert.equal(editor.quote, mainNative, 'save editor quote equals native selection');
  assert.equal(editor.source, 'Source: report.pdf');
  await saveEditor(page, 'First note.');
  const saved = await page.evaluate(() => ({writes: fixture.sessions.A.writes.length, write: fixture.sessions.A.writes.at(-1), draft: fixture.sessions.A.read().draft, occurrences: fixture.sessions.A.read().occurrences, chips: [...document.querySelectorAll('[data-fixture-chip]')].map((e) => ({label: e.textContent, occurrence: e.getAttribute('data-fixture-occurrence')})), sends: fixture.sends.length, codecKeys: Object.keys(fixture.source.codec)}));
  assert.equal(saved.writes, before.writes + 1, 'save writes exactly once');
  assert.equal(saved.write.accepted, true, 'saved write accepted');
  assert.equal(saved.write.kind, 'reference', 'saved write kind');
  assert.equal(saved.sends, 0, 'never sends');
  assert.ok(saved.draft.startsWith(before.draft), 'surrounding draft text intact');
  assert.equal(saved.occurrences.length, 1, 'exactly one chip occurrence');
  assert.equal(saved.chips.length, 1, 'exactly one fixture chip');
  assert.deepEqual(saved.codecKeys, ['clipboardText', 'serialize'], 'registered codec API');
  const ref = saved.occurrences[0].ref;
  assert.equal(saved.write.value.ref, ref, 'write ref matches occurrence ref');
  assert.equal(saved.write.value.clipboardText, ref, 'write clipboardText equals ref bytes');
  const codecBefore = await page.evaluate(async (ref) => { const c = fixture.source.codec, sig = window.__i006.signal; const a = await c.serialize(ref, sig), b = await c.serialize(ref, sig); return {a, b, same: a === b, clip: c.clipboardText(ref)}; }, ref);
  assert.equal(codecBefore.clip, ref, 'codec.clipboardText(ref) stable/equal ref bytes');
  assert.equal(codecBefore.same, true, 'codec.serialize(ref, signal) stable across calls');
  assert.ok(codecBefore.a.includes('Source: report.pdf') && codecBefore.a.includes('> second phrase') && codecBefore.a.includes('First note.'), 'codec serialization contains source/quote/note');

  await page.locator('[data-fixture-chip]').first().click();
  await page.getByRole('dialog').waitFor({state: 'visible'});
  await settle(page);
  const reopened = await editorState(page);
  assert.equal(reopened.title, 'Edit comment', 'reopened chip opens edit dialog');
  assert.equal(reopened.quote, mainNative, 'reopened quote same');
  assert.equal(reopened.source, 'Source: report.pdf', 'reopened source same');
  assert.equal(reopened.note, 'First note.', 'reopened note prefilled');
  const activation = await page.evaluate(() => fixture.chipActivation);
  assert.equal(activation.ok, true, 'chip activation routed to source');
  assert.equal(activation.sessionId, 'A', 'chip activation session');
  const afterReopen = await page.evaluate(() => ({writes: fixture.sessions.A.writes.length, occurrences: fixture.sessions.A.read().occurrences}));
  assert.equal(afterReopen.writes, saved.writes, 'reopening chip does not write');
  assert.equal(afterReopen.occurrences[0].ref, ref, 'ref bytes stable on reopen');
  await saveEditor(page, 'Edited note.');
  const edited = await page.evaluate(() => ({writes: fixture.sessions.A.writes.length, write: fixture.sessions.A.writes.at(-1), draft: fixture.sessions.A.read().draft, occurrences: fixture.sessions.A.read().occurrences, sends: fixture.sends.length}));
  assert.equal(edited.writes, saved.writes + 1, 'note edit writes once');
  assert.equal(edited.write.kind, 'reference');
  assert.equal(edited.write.accepted, true, 'note edit accepted');
  assert.equal(edited.sends, 0, 'never sends');
  assert.ok(edited.draft.startsWith('Draft before. '), 'surrounding draft intact after edit');
  assert.equal(edited.occurrences.length, 1, 'still exactly one chip');
  assert.deepEqual(edited.write.targets, [saved.occurrences[0].occurrenceId], 'edit replaces only old chip');
  const norm = (s) => s.replace(/<comment>[\s\S]*?<\/comment>/, '<comment></comment>');
  assert.equal(norm(edited.occurrences[0].ref), norm(ref), 'only the note changes in ref bytes');
  assert.ok(edited.occurrences[0].ref.includes('<comment>Edited note.</comment>'), 'edited note stored');
  const codecAfter = await page.evaluate(async (ref) => { const c = fixture.source.codec, sig = window.__i006.signal; const a = await c.serialize(ref, sig), b = await c.serialize(ref, sig); return {a, b, same: a === b, clip: c.clipboardText(ref)}; }, edited.occurrences[0].ref);
  assert.equal(codecAfter.same, true, 'codec serialize stable after edit');
  assert.equal(codecAfter.clip, edited.occurrences[0].ref, 'codec clipboardText stable after edit');
  assert.ok(codecAfter.a.includes('Edited note.'), 'codec serialization has edited note');
  console.log('CASE1', JSON.stringify({expected: 'forward/reverse Add + exact quote + source report.pdf; one accepted chip write; round-trip edits only note; codec bytes stable', actual: {forward: {native: forwardNative, quote: forwardEditor.quote, source: forwardEditor.source}, reverse: {native: reverseNative, quote: reverseEditor.quote, source: reverseEditor.source}, saved: {writes: saved.writes, accepted: saved.write.accepted, occurrences: saved.occurrences.length, surroundingDraft: saved.draft.startsWith(before.draft), sends: saved.sends}, codec: {clipEqualsRef: codecBefore.clip === ref, serializeStable: codecBefore.same && codecAfter.same}, edit: {writes: edited.writes, onlyNoteChanged: norm(edited.occurrences[0].ref) === norm(ref), targets: edited.write.targets, occurrences: edited.occurrences.length}}}));
});


test('case 2 (UC-016 cross-page selection): native quote equality, zero-char page-2 endpoint, markedContent, endOfContent sentinel vs geometry shift', async (t) => {
  const base = (marker = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/pdf') => ownerChain({url: 'dsh-resource://file/session/A/docs/report.pdf', marker, label: 'report.pdf', title: 'docs/report.pdf'});
  const two = await openPage(t, {label: 'case2-crosspage', html: baseHtml({sidebar: base()})});
  await mountPdf(two.page, PDF_TWO, 'dsh-resource://file/session/A/docs/report.pdf');
  await waitPdfReady(two.page, {pages: 2});
  const p1 = await two.page.evaluate(() => window.__i006.points({selector: '[data-pdf-page="1"] .textLayer', text: 'Page one alpha.'}));
  const p2 = await two.page.evaluate(() => window.__i006.points({selector: '[data-pdf-page="2"] .textLayer', text: 'Page two beta.'}));
  const crossNative = await dragBetween(two.page, p1.start, p2.end);
  assert.ok(crossNative.includes('Page one alpha.') && crossNative.includes('Page two beta.'), 'cross-page native selection spans both pages: ' + JSON.stringify(crossNative));
  assert.equal(await waitAdd(two.page, 1), 1, 'cross-page selection offers one Add');
  const crossEditor = await openEditor(two.page);
  assert.equal(crossEditor.quote, crossNative, 'cross-page quote equals actual native Selection.toString()');
  await cancelEditor(two.page);
  await two.page.evaluate(() => window.__i006.clearSelection()); await settle(two.page);
  await two.page.waitForFunction(() => document.querySelectorAll('.dic-selection button').length === 0, {timeout: 1500}).catch(() => {});
  const zeroStart = await two.page.evaluate(() => window.__i006.caret({selector: '[data-pdf-page="1"] .textLayer', text: 'Page one alpha.', which: 'after'}));
  const zeroEnd = await two.page.evaluate(() => window.__i006.caret({selector: '[data-pdf-page="2"] .textLayer', text: 'Page two beta.', which: 'before'}));
  const zeroNative = await dragBetween(two.page, zeroStart, zeroEnd);
  const zeroAdds = await waitAdd(two.page, 0);
  assert.equal(zeroNative.trim(), '', 'zero-character next-page endpoint has no selected text: ' + JSON.stringify(zeroNative));
  assert.equal(zeroAdds, 0, 'zero-character next-page endpoint must not Add without text');

  const marked = await openPage(t, {label: 'case2-markedContent', html: baseHtml({sidebar: base()})});
  await mountPdf(marked.page, PDF_ONE, 'dsh-resource://file/session/A/docs/report.pdf');
  await waitPdfReady(marked.page);
  await marked.page.evaluate(() => {
    const glyph = [...document.querySelectorAll('[data-pdf-text] .textLayer span')].find((el) => el.textContent === 'second');
    const wrap = document.createElement('span'); wrap.className = 'markedContent';
    glyph.parentNode.insertBefore(wrap, glyph); wrap.appendChild(glyph);
  });
  const markedNative = await dragSelection(marked.page, {selector: '[data-pdf-text] .textLayer', text: 'second phrase'});
  assert.equal(await waitAdd(marked.page, 1), 1, 'selection inside span.markedContent still offers Add');
  const markedEditor = await openEditor(marked.page);
  assert.equal(markedEditor.quote, markedNative, 'markedContent quote equals native selection');
  assert.equal(markedEditor.source, 'Source: report.pdf');
  await cancelEditor(marked.page);

  const sentinel = await openPage(t, {label: 'case2-sentinel-geometry', html: baseHtml({sidebar: base()})});
  await mountPdf(sentinel.page, PDF_ONE, 'dsh-resource://file/session/A/docs/report.pdf');
  await waitPdfReady(sentinel.page);
  const heldNative = await dragSelection(sentinel.page, {selector: '[data-pdf-text] .textLayer', text: 'second phrase'});
  assert.equal(await waitAdd(sentinel.page, 1), 1, 'held selection offers Add');
  assert.equal(heldNative, 'second phrase');
  await sentinel.page.evaluate(() => {
    for (const el of document.querySelectorAll('.endOfContent')) { el.style.top = '0px'; el.style.left = '0px'; el.style.transform = 'translate(40px, 40px)'; }
  });
  await settle(sentinel.page);
  assert.equal(await waitAdd(sentinel.page, 1), 1, 'moving endOfContent sentinel alone keeps held selection pending');
  const beforeShift = await pdfGeometry(sentinel.page);
  await sentinel.page.evaluate(() => { const aside = document.querySelector('aside[data-rightbar-col]'); aside.style.width = '360px'; window.dispatchEvent(new Event('resize')); });
  await sentinel.page.setViewportSize({width: 1200, height: 1200});
  await settle(sentinel.page);
  const afterShift = await waitAdd(sentinel.page, 0);
  const afterGeo = await pdfGeometry(sentinel.page);
  assert.notDeepEqual(afterGeo.rect, beforeShift.rect, 'real pane/geometry shift moved glyph geometry');
  assert.equal(afterShift, 0, 'real pane/geometry shift invalidates held selection');
  console.log('CASE2', JSON.stringify({expected: 'cross-page Add once with quote===native; zero-char page-2 offset 0 no Add; markedContent selectable; sentinel move keeps, geometry shift dismisses', actual: {cross:{native: crossNative, quote: crossEditor.quote, adds: 1}, zero:{native: zeroNative, adds: zeroAdds}, marked:{native: markedNative, quote: markedEditor.quote, source: markedEditor.source}, sentinel:{before: 1, after: 0, geometryMoved: JSON.stringify(afterGeo.rect) !== JSON.stringify(beforeShift.rect)}}}));
});


test('case 3 (UC-017 zoom invalidation): Control+wheel and zoomIn-button dismiss pending Add, stale click inert, fresh drag exact quote', async (t) => {
  const sidebar = ownerChain({url: 'dsh-resource://file/session/A/docs/report.pdf', marker: '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/pdf', label: 'report.pdf', title: 'docs/report.pdf'});
  const geometryChanged = async (page, before) => {
    await page.waitForFunction((prev) => {
      const frame = document.querySelector('[data-document-zoom-frame]');
      const layer = document.querySelector('[data-pdf-text] .textLayer');
      const r = layer?.getBoundingClientRect();
      const zoom = frame?.style.getPropertyValue('--document-zoom') ?? '';
      return zoom !== prev.zoom || !!(r && prev.rect && Math.abs(r.width - prev.rect[2]) > 0.5);
    }, before, {timeout: 6000});
    return pdfGeometry(page);
  };
  const scenarios = [
    ['wheel', async (page) => {
      const box = await page.locator('[data-document-zoom-scrollport]').boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.keyboard.down('Control');
      await page.mouse.wheel(0, -40);
      await page.keyboard.up('Control');
    }],
    ['zoomIn-button', async (page) => {
      const box = await page.locator('[data-document-zoom-frame]').boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height - 20);
      await page.waitForTimeout(100);
      await page.locator('button[aria-label="zoomIn"]').click();
    }],
  ];
  for (const [label, zoom] of scenarios) {
    const {page} = await openPage(t, {label: 'case3-zoom-' + label, html: baseHtml({sidebar})});
    await mountPdf(page, PDF_ONE, 'dsh-resource://file/session/A/docs/report.pdf');
    await waitPdfReady(page);
    const native = await dragSelection(page, {selector: '[data-pdf-text] .textLayer', text: 'second phrase'});
    assert.equal(native, 'second phrase');
    assert.equal(await waitAdd(page, 1), 1, label + ': pending Add before zoom');
    const oldButton = await page.locator('.dic-selection button').boundingBox();
    assert.ok(oldButton, label + ': old Add button box');
    const before = await pdfGeometry(page);
    await zoom(page);
    const after = await geometryChanged(page, before);
    assert.notDeepEqual(after.rect, before.rect, label + ': native glyph geometry changed');
    // PDF.js re-renders the zoomed page asynchronously; let its canvas resize and reflow settle before the fresh selection.
    await waitForLayoutStable(page);
    const afterZoomAdds = await waitAdd(page, 0);
    assert.equal(afterZoomAdds, 0, label + ': pending Add dismissed after zoom');
    await page.mouse.click(oldButton.x + oldButton.width / 2, oldButton.y + oldButton.height / 2);
    await settle(page);
    const stale = await page.evaluate(() => ({dialog: !!document.querySelector('[role=dialog]'), writes: fixture.sessions.A.writes.length}));
    assert.equal(stale.dialog, false, label + ': stale click creates no editor');
    assert.equal(stale.writes, 0, label + ': stale click writes nothing');
    const freshNative = await dragSelection(page, {selector: '[data-pdf-text] .textLayer', text: 'second phrase'});
    assert.equal(await waitAdd(page, 1), 1, label + ': fresh drag after zoom offers Add');
    const editor = await openEditor(page);
    assert.equal(editor.quote, freshNative, label + ': fresh quote equals native after zoom');
    assert.equal(editor.source, 'Source: report.pdf', label + ': fresh source after zoom');
    await cancelEditor(page);
    console.log('CASE3', JSON.stringify({label, expected: 'zoom dismisses pending Add; stale click inert; fresh drag exact quote', actual: {before, after, afterZoomAdds, stale, freshNative, editorQuote: editor.quote, source: editor.source}}));
  }
});


test('case 4 (UC-018 Office converted PDF): pending/failure/retry/ready original source, unsafe leaf generic attribution', async (t) => {
  const url = 'dsh-resource://file/session/A/docs/report.docx';
  const sidebar = ownerChain({url, marker: '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/office', label: 'report.docx', title: 'docs/report.docx'});
  const {page} = await openPage(t, {label: 'case4-office', html: baseHtml({sidebar})});
  const mounted = await mountOffice(page, 'docs/report.docx', url);
  assert.equal(mounted.resourceAddress, url, 'Office original resourceAddress');
  await page.locator('[data-document-loading]').waitFor({state: 'visible'});
  const pendingNative = await dragSelection(page, {selector: '[data-textpreview-body]', text: 'loading'});
  const pendingAdds = await waitAdd(page, 0);
  assert.equal(pendingAdds, 0, 'pending Office read offers no Add');
  assert.equal(await page.evaluate(() => fixture.sessions.A.writes.length), 0, 'pending writes nothing');
  await page.evaluate(() => window.__i006.resolveOffice({ok: false, error: {code: 'x', message: 'x'}}));
  await page.locator('[data-textpreview-failed]').waitFor({state: 'visible'});
  const retryVisible = await page.getByRole('button', {name: /retry/i}).count();
  assert.equal(retryVisible, 1, 'failed Office read shows Retry');
  const failedNative = await dragSelection(page, {selector: '[data-textpreview-body]', text: 'x'});
  const failedAdds = await waitAdd(page, 0);
  assert.equal(failedAdds, 0, 'failed Office read offers no Add');
  await page.getByRole('button', {name: /retry/i}).click();
  await page.waitForFunction(() => window.__i006.office.calls.length === 2);
  await page.evaluate((bytes) => window.__i006.resolveOffice({ok: true, value: {version: 1, data: new Uint8Array(bytes), missingFonts: []}}), PDF_ONE);
  await waitPdfReady(page);
  const calls = await page.evaluate(() => window.__i006.office.calls);
  assert.deepEqual(calls, [{sessionId: 'A', path: 'docs/report.docx'}, {sessionId: 'A', path: 'docs/report.docx'}], 'Retry re-invokes mocked read with stable args');
  const native = await dragSelection(page, {selector: '[data-pdf-text] .textLayer', text: 'second phrase'});
  assert.equal(native, 'second phrase');
  assert.equal(await waitAdd(page, 1), 1, 'ready Office PDF offers Add');
  const editor = await openEditor(page);
  assert.equal(editor.quote, native, 'Office editor quote equals native');
  assert.equal(editor.source, 'Source: report.docx', 'Office source uses original basename, not conversion/cache name');
  await cancelEditor(page);
  console.log('CASE4', JSON.stringify({expected: 'pending no Add; failure no Add + Retry; Retry read call #2 -> ready; source report.docx; unsafe leaf generic', actual: {pending: {native: pendingNative, adds: pendingAdds}, failed: {native: failedNative, adds: failedAdds, retryVisible}, calls, ready: {native, quote: editor.quote, source: editor.source}}}));

  const unsafeUrl = 'dsh-resource://file/session/A/docs/bad%2Fname.docx';
  const unsafeSidebar = ownerChain({url: unsafeUrl, marker: '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/pdf', label: 'bad%2Fname.docx', title: 'docs/bad%2Fname.docx'});
  const unsafe = await openPage(t, {label: 'case4-unsafe-leaf', html: baseHtml({sidebar: unsafeSidebar})});
  await mountPdf(unsafe.page, PDF_ONE, unsafeUrl);
  await waitPdfReady(unsafe.page);
  const unsafeNative = await dragSelection(unsafe.page, {selector: '[data-pdf-text] .textLayer', text: 'second phrase'});
  assert.equal(unsafeNative, 'second phrase');
  assert.equal(await waitAdd(unsafe.page, 1), 1, 'unsafe leaf selection still offers Add');
  const unsafeEditor = await openEditor(unsafe.page);
  assert.equal(unsafeEditor.quote, unsafeNative, 'unsafe leaf quote equals native');
  assert.equal(unsafeEditor.source, null, 'unsafe leaf has no Source line (generic attribution)');
  await cancelEditor(unsafe.page);
  assert.equal(await unsafe.page.evaluate(() => fixture.sessions.A.writes.length), 0, 'unsafe leaf writes nothing');
  console.log('CASE4_UNSAFE', JSON.stringify({expected: 'selection works; no Source line; 0 writes', actual: {native: unsafeNative, quote: unsafeEditor.quote, source: unsafeEditor.source, writes: 0}}));
});


test('case 5 (UC-018 negatives): scan PDF, hidden text layer, alert with retained text, mixed chrome, imitation owner, other pane', async (t) => {
  const base = () => ownerChain({url: 'dsh-resource://file/session/A/docs/report.pdf', marker: '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/pdf', label: 'report.pdf', title: 'docs/report.pdf'});
  const assertZero = async (page, label) => {
    assert.equal(await waitAdd(page, 0), 0, label + ': no Add');
    assert.equal(await page.evaluate(() => fixture.sessions.A.writes.length), 0, label + ': zero writes');
  };

  const scan = await openPage(t, {label: 'case5-scan', html: baseHtml({sidebar: base()})});
  await mountPdf(scan.page, PDF_SCAN, 'dsh-resource://file/session/A/docs/report.pdf');
  await waitPdfReady(scan.page, {requireText: false});
  assert.equal(await scan.page.locator('[data-pdf-text] .textLayer span').count(), 0, 'scan PDF has zero text spans');
  const scanBox = await scan.page.locator('[data-pdf-page] canvas').boundingBox();
  assert.ok(scanBox, 'scan canvas box');
  const scanNative = await dragBetween(scan.page, {x: scanBox.x + scanBox.width * 0.25, y: scanBox.y + scanBox.height * 0.5}, {x: scanBox.x + scanBox.width * 0.75, y: scanBox.y + scanBox.height * 0.5});
  assert.equal(scanNative, '', 'scan drag selects no text');
  await assertZero(scan.page, 'scan');

  const hidden = await openPage(t, {label: 'case5-hidden-text', html: baseHtml({sidebar: base()})});
  await mountPdf(hidden.page, PDF_ONE, 'dsh-resource://file/session/A/docs/report.pdf');
  await waitPdfReady(hidden.page);
  const hiddenPts = await hidden.page.evaluate(() => window.__i006.points({selector: '[data-pdf-text] .textLayer', text: 'second phrase'}));
  await hidden.page.evaluate(() => { document.querySelector('[data-pdf-text] .textLayer').style.visibility = 'hidden'; });
  const hiddenNative = await dragBetween(hidden.page, hiddenPts.start, hiddenPts.end);
  assert.equal(hiddenNative, '', 'hidden text layer yields no native selection');
  await assertZero(hidden.page, 'hidden text layer');

  const alert = await openPage(t, {label: 'case5-alert-retained-text', html: baseHtml({sidebar: base()}), allowConsole: [/Indexing all PDF objects/]});
  await alert.page.evaluate(() => { const body = document.querySelector('[data-textpreview-body]'); for (const id of ['good-doc', 'bad-doc']) { const div = document.createElement('div'); div.id = id; body.appendChild(div); } });
  await mountPdf(alert.page, PDF_ONE, 'dsh-resource://file/session/A/docs/report.pdf', '#good-doc');
  await mountPdf(alert.page, PDF_CORRUPT, 'dsh-resource://file/session/A/docs/report.pdf', '#bad-doc');
  await waitPdfReady(alert.page);
  await alert.page.locator('#bad-doc [role=alert]').waitFor({state: 'visible'});
  const alertNative = await dragSelection(alert.page, {selector: '#good-doc [data-pdf-text] .textLayer', text: 'second phrase'});
  assert.equal(alertNative, 'second phrase', 'retained good text still selectable while alert present');
  await assertZero(alert.page, 'alert with retained text');

  const mixed = await openPage(t, {label: 'case5-mixed-chrome', html: baseHtml({sidebar: base()})});
  await mountPdf(mixed.page, PDF_ONE, 'dsh-resource://file/session/A/docs/report.pdf');
  await waitPdfReady(mixed.page);
  const mixedStart = await mixed.page.evaluate(() => window.__i006.points({selector: '[data-pdf-text] .textLayer', text: 'second phrase'}).start);
  const mixedEnd = await mixed.page.evaluate(() => window.__i006.points({selector: 'header[role=tab]', text: 'report.pdf'}).end);
  const mixedNative = await dragBetween(mixed.page, mixedStart, mixedEnd);
  assert.ok(mixedNative.includes('report.pdf') && /Choose|second|phrase/.test(mixedNative), 'mixed selection includes PDF text and tab chrome: ' + JSON.stringify(mixedNative));
  await assertZero(mixed.page, 'mixed PDF + chrome');

  const imitation = await openPage(t, {label: 'case5-imitation-owner', html: baseHtml({sidebar: '', extraMain: '<div id="imitation" data-document-preview="@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown"><div data-textpreview-body><div data-document-markdown><p id="imitation-p">Choose second phrase now.</p></div></div></div>'})});
  const imitationNative = await dragSelection(imitation.page, {selector: '#imitation', text: 'second phrase'});
  assert.equal(imitationNative, 'second phrase');
  await assertZero(imitation.page, 'nested imitation owner');

  const otherSidebar = ownerChain({url: 'dsh-resource://file/session/A/docs/report.pdf', marker: '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/pdf', label: 'report.pdf', title: 'docs/report.pdf', extra: '<section data-dockkit-pane="pane" data-dockkit-content="other"><p id="other-pane">Other pane selection.</p></section>'});
  const other = await openPage(t, {label: 'case5-other-pane', html: baseHtml({sidebar: otherSidebar})});
  const otherNative = await dragSelection(other.page, {selector: '#other-pane', text: 'Other pane selection.'});
  assert.equal(otherNative, 'Other pane selection.');
  await assertZero(other.page, 'selection in another pane');
  console.log('CASE5', JSON.stringify({expected: 'all negatives no Add and zero writes', actual: {scan: {native: scanNative, writes: 0}, hidden: {native: hiddenNative, writes: 0}, alert: {native: alertNative, writes: 0}, mixed: {native: mixedNative, writes: 0}, imitation: {native: imitationNative, writes: 0}, otherPane: {native: otherNative, writes: 0}}}));
});


test('case 6 (UC-018 ownership): active dock, visible float, hidden dock, pending invalidation on URL and tab-id change', async (t) => {
  const url = 'dsh-resource://file/session/A/docs/report.pdf';
  const marker = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/pdf';
  const base = () => ownerChain({url, marker, label: 'report.pdf', title: 'docs/report.pdf'});
  const floatTitle = '<div data-dockkit-float-title="report.pdf"><span data-sidebar-right-tab="preview" data-sidebar-right-occurrence="one">report.pdf</span></div>';
  const floatSidebar = ownerChain({url, marker, label: 'report.pdf', title: 'docs/report.pdf', panelOpen: false, paneTag: '<section data-dockkit-float="f" data-dockkit-content="preview">', floatTitle});
  const hiddenSidebar = ownerChain({url, marker, label: 'report.pdf', title: 'docs/report.pdf', panelOpen: false});

  const active = await openPage(t, {label: 'case6-active-url-invalidation', html: baseHtml({sidebar: base()})});
  await mountPdf(active.page, PDF_ONE, url);
  await waitPdfReady(active.page);
  const activeNative = await dragSelection(active.page, {selector: '[data-pdf-text] .textLayer', text: 'second phrase'});
  assert.equal(await waitAdd(active.page, 1), 1, 'active dock offers Add');
  assert.equal(activeNative, 'second phrase');
  await active.page.evaluate(() => document.querySelector('[data-textpreview-url]').setAttribute('data-textpreview-url', 'dsh-resource://file/session/A/docs/other.pdf'));
  await settle(active.page);
  const afterUrl = await waitAdd(active.page, 0);
  assert.equal(afterUrl, 0, 'pending Add invalidated by data-textpreview-url change');
  assert.equal(await active.page.evaluate(() => fixture.sessions.A.writes.length), 0, 'URL invalidation writes nothing');

  const floating = await openPage(t, {label: 'case6-visible-float', html: baseHtml({sidebar: floatSidebar})});
  await mountPdf(floating.page, PDF_ONE, url);
  await waitPdfReady(floating.page);
  const floatNative = await dragSelection(floating.page, {selector: '[data-pdf-text] .textLayer', text: 'second phrase'});
  assert.equal(floatNative, 'second phrase');
  assert.equal(await waitAdd(floating.page, 1), 1, 'visible float offers Add');
  const floatEditor = await openEditor(floating.page);
  assert.equal(floatEditor.quote, floatNative, 'float quote equals native');
  assert.equal(floatEditor.source, 'Source: report.pdf', 'float source');
  await cancelEditor(floating.page);

  const hidden = await openPage(t, {label: 'case6-hidden-dock', html: baseHtml({sidebar: hiddenSidebar})});
  await mountPdf(hidden.page, PDF_ONE, url);
  await waitPdfReady(hidden.page);
  const hiddenNative = await dragSelection(hidden.page, {selector: '[data-pdf-text] .textLayer', text: 'second phrase'});
  assert.equal(hiddenNative, 'second phrase', 'hidden dock text is still natively selectable');
  assert.equal(await waitAdd(hidden.page, 0), 0, 'hidden dock (collapsed panel, no float) refuses Add');
  assert.equal(await hidden.page.evaluate(() => fixture.sessions.A.writes.length), 0, 'hidden dock writes nothing');

  const tab = await openPage(t, {label: 'case6-tab-id-invalidation', html: baseHtml({sidebar: base()})});
  await mountPdf(tab.page, PDF_ONE, url);
  await waitPdfReady(tab.page);
  const tabNative = await dragSelection(tab.page, {selector: '[data-pdf-text] .textLayer', text: 'second phrase'});
  assert.equal(await waitAdd(tab.page, 1), 1, 'active dock before tab id change');
  await tab.page.evaluate(() => { for (const el of document.querySelectorAll('[data-sidebar-right-tab="preview"]')) el.setAttribute('data-sidebar-right-tab', 'other'); for (const el of document.querySelectorAll('[data-dockkit-tab="preview"]')) el.setAttribute('data-dockkit-tab', 'other'); });
  await settle(tab.page);
  const afterTab = await waitAdd(tab.page, 0);
  assert.equal(afterTab, 0, 'pending Add invalidated by tab id change');
  assert.equal(await tab.page.evaluate(() => fixture.sessions.A.writes.length), 0, 'tab invalidation writes nothing');
  console.log('CASE6', JSON.stringify({expected: 'active works; visible float works; hidden refuses; URL/tab change dismisses pending Add', actual: {active: {native: activeNative, before: 1, afterUrl, writes: 0}, float: {native: floatNative, quote: floatEditor.quote, source: floatEditor.source}, hidden: {native: hiddenNative, adds: 0, writes: 0}, tab: {native: tabNative, before: 1, afterTab, writes: 0}}}));
});


test('case 7 (UC-019 HTML isolation, not a skip): sandboxed srcdoc and blob iframe child selections stay out of parent and never Add', async (t) => {
  const srcdoc = `<!doctype html><html><body><p id="sandbox-text">Covered HTML preview text.</p></body></html>`;
  const blobScript = `<script>(() => { const html = '<!doctype html><html><body><p id="blob-text">Blob HTML preview text.</p></body></html>'; const blob = new Blob([html], {type: 'text/html'}); document.querySelector('iframe.blob').src = URL.createObjectURL(blob); })();</script>`;
  const sidebar = `<aside data-rightbar-col><div data-sidebar-right-session="A"><div data-sidebar-right-session="A" data-sidebar-right-panel="push" data-sidebar-right-open><section data-dockkit-pane="pane" data-dockkit-content="preview"><header role="tab" aria-selected="true" data-dockkit-tab="preview"><span data-sidebar-right-tab="preview" data-sidebar-right-occurrence="one">page.html</span></header><div data-sidebar-right-tab="preview" data-sidebar-right-occurrence="one"><iframe class="sandboxed" data-html-preview sandbox="" srcdoc='${srcdoc}' style="width:100%;height:220px;border:0"></iframe><iframe class="blob" data-html-preview sandbox="allow-scripts" style="width:100%;height:220px;border:0"></iframe>${blobScript}</div></section></div></div></aside>`;
  const {page} = await openPage(t, {
    label: 'case7-html-isolation', html: baseHtml({sidebar}),
    // Playwright injects its service-worker-blocking utility into opaque-origin iframes; this identical
    // SecurityError reproduces on a plugin-free control page (see evidence). No product script runs there.
    allowErrors: [/Service worker is disabled because the context is sandboxed and lacks the 'allow-same-origin' flag/],
  });
  const sandboxFrame = page.frameLocator('iframe.sandboxed');
  await sandboxFrame.locator('#sandbox-text').waitFor({state: 'visible'});
  await sandboxFrame.locator('#sandbox-text').dblclick({position: {x: 10, y: 8}});
  await settle(page);
  const sandboxChild = await sandboxFrame.locator('body').evaluate(() => window.getSelection().toString());
  const sandboxParent = await page.evaluate(() => window.getSelection().toString());
  assert.ok(sandboxChild.length > 0, 'sandboxed srcdoc child has its own selection: ' + JSON.stringify(sandboxChild));
  assert.equal(sandboxParent, '', 'sandboxed srcdoc parent Selection is empty');
  assert.equal(await waitAdd(page, 0), 0, 'sandboxed srcdoc child selection never Adds');
  assert.equal(await page.evaluate(() => fixture.sessions.A.writes.length), 0, 'sandboxed srcdoc child writes nothing');

  const blobFrame = page.frameLocator('iframe.blob');
  await blobFrame.locator('#blob-text').waitFor({state: 'visible'});
  await blobFrame.locator('#blob-text').dblclick({position: {x: 10, y: 8}});
  await settle(page);
  const blobChild = await blobFrame.locator('body').evaluate(() => window.getSelection().toString());
  const blobParent = await page.evaluate(() => window.getSelection().toString());
  assert.ok(blobChild.length > 0, 'blob allow-scripts child has its own selection: ' + JSON.stringify(blobChild));
  assert.equal(blobParent, '', 'blob iframe parent Selection is empty');
  assert.equal(await waitAdd(page, 0), 0, 'blob iframe child selection never Adds');
  assert.equal(await page.evaluate(() => fixture.sessions.A.writes.length), 0, 'blob iframe child writes nothing');
  assert.equal(await page.locator('iframe[data-html-preview][sandbox=""]').count(), 1, 'sandboxed iframe selector present');
  assert.equal(await page.locator('iframe[data-html-preview][sandbox="allow-scripts"]').count(), 1, 'blob iframe selector present');
  console.log('CASE7', JSON.stringify({expected: 'child selection exists; parent Selection empty; no Add; 0 writes for both iframes', actual: {sandbox: {child: sandboxChild, parent: sandboxParent, adds: 0, writes: 0}, blob: {child: blobChild, parent: blobParent, adds: 0, writes: 0}, allowedPlaywrightSandboxErrors: 3}}));
});

test('case 8 (UC-019 preservation quick controls): sidebar Code, Plain, Markdown previews offer Add with expected source forms; plain assistant-row selection offers Add', async (t) => {
  const base = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview';
  const codeBody = '<div data-code-preview data-line-numbers="true"><div data-code-block-content><pre data-textpreview-page data-line-numbers="true"><code><span data-textpreview-line="1">const one = 1;</span>\n<span data-textpreview-line="2">const two = 2;</span></code></pre></div></div>';
  const code = await openPage(t, {label: 'case8-code-preview', html: baseHtml({sidebar: ownerChain({url: 'dsh-resource://file/session/A/src/app.ts', marker: base + '/code', label: 'app.ts', title: 'src/app.ts', body: codeBody})})});
  const codeNative = await dragSelection(code.page, {selector: '[data-code-preview]', text: 'one = 1;\nconst two'});
  assert.ok(codeNative.length > 0, 'code selection native text');
  assert.equal(await waitAdd(code.page, 1), 1, 'Code preview offers Add');
  const codeEditor = await openEditor(code.page);
  assert.equal(codeEditor.quote, codeNative, 'code quote equals native');
  assert.equal(codeEditor.source, 'Source: src/app.ts', 'code source form is workspace-relative path across line elements');
  await cancelEditor(code.page);

  const plainBody = '<div data-textpreview-plain><pre data-textpreview-page="1"><div data-textpreview-line="1">Plain line one</div><div data-textpreview-line="2">Plain line two</div></pre></div>';
  const plain = await openPage(t, {label: 'case8-plain-preview', html: baseHtml({sidebar: ownerChain({url: 'dsh-resource://file/session/A/docs/notes.txt', marker: base + '/text', label: 'notes.txt', title: 'docs/notes.txt', body: plainBody})})});
  const plainNative = await dragSelection(plain.page, {selector: '[data-textpreview-plain]', text: 'Plain line onePlain line two'});
  assert.ok(plainNative.length > 0, 'plain selection native text');
  assert.equal(await waitAdd(plain.page, 1), 1, 'Plain preview offers Add');
  const plainEditor = await openEditor(plain.page);
  assert.equal(plainEditor.quote, 'Plain line onePlain line two', 'plain quote spans both line elements');
  assert.equal(plainEditor.source, 'Source: docs/notes.txt', 'plain source form is workspace-relative path across line elements');
  await cancelEditor(plain.page);

  const markdownBody = '<div data-document-markdown><p>Markdown first paragraph.</p></div>';
  const markdown = await openPage(t, {label: 'case8-markdown-preview', html: baseHtml({sidebar: ownerChain({url: 'dsh-resource://file/session/A/docs/guide.md', marker: base + '/markdown', label: 'guide.md', title: 'docs/guide.md', body: markdownBody})})});
  const markdownNative = await dragSelection(markdown.page, {selector: '[data-document-markdown]', text: 'Markdown first paragraph.'});
  assert.equal(await waitAdd(markdown.page, 1), 1, 'Markdown preview offers Add');
  const markdownEditor = await openEditor(markdown.page);
  assert.equal(markdownEditor.quote, markdownNative, 'markdown quote equals native');
  assert.equal(markdownEditor.source, 'Source: guide.md', 'markdown source form is filename');
  await cancelEditor(markdown.page);

  const assistant = await openPage(t, {label: 'case8-assistant-row', html: baseHtml({sidebar: ''})});
  const assistantNative = await dragSelection(assistant.page, {selector: '[data-chat-node-key="A-done"]', text: 'Finished assistant passage.'});
  assert.equal(assistantNative, 'Finished assistant passage.');
  assert.equal(await waitAdd(assistant.page, 1), 1, 'plain assistant-row selection offers Add');
  const assistantEditor = await openEditor(assistant.page);
  assert.equal(assistantEditor.quote, assistantNative, 'assistant quote equals native');
  assert.equal(assistantEditor.source, null, 'assistant row has generic attribution');
  await cancelEditor(assistant.page);
  console.log('CASE8', JSON.stringify({expected: 'Code/Plain workspace-relative path source (line-element selection) and Markdown filename source all offer Add; assistant row offers Add', actual: {code: {native: codeNative, quote: codeEditor.quote, source: codeEditor.source}, plain: {native: plainNative, quote: plainEditor.quote, source: plainEditor.source}, markdown: {native: markdownNative, quote: markdownEditor.quote, source: markdownEditor.source}, assistant: {native: assistantNative, quote: assistantEditor.quote, source: assistantEditor.source}}}));
});

// __APPEND__
