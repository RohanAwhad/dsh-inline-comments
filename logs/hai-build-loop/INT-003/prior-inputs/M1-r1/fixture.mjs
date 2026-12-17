import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { build } from '../../../node_modules/esbuild/lib/main.js';
import { chromium } from '../../../.hai/node_modules/playwright/index.mjs';

export const origin = 'https://int001-review.invalid'; // intercepted; no HTTP listener
const root = fileURLToPath(new URL('../../../', import.meta.url));
const here = fileURLToPath(new URL('.', import.meta.url));
const renderer = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/';
const content = {
  markdown: '<div data-document-markdown><p>Choose <strong>second</strong> phrase now.</p><p>Another paragraph.</p></div>',
  code: '<div data-code-preview><button>Copy code</button><div data-code-block-content><pre><code><span class="line"><span>const</span> <span>alpha</span> = 1;</span>\n<span class="line">  <span>return</span> <span>alpha</span> + 2;</span></code></pre></div></div>',
  text: '<div data-textpreview-plain><pre data-textpreview-page="0"><div data-textpreview-line="0">prefix middle\n</div><div data-textpreview-line="1">  second tail\n</div></pre></div>',
};
export function pane(session, kind, host = 'dock') {
  const id = `${session}-${host}-${kind}`, tab = `doc-${id}`, occurrence = `occ-${id}`;
  const marker = `data-sidebar-right-tab="${tab}" data-sidebar-right-occurrence="${occurrence}"`;
  return `<div data-dockkit-host="${host}" data-dockkit-${host==='dock'?'pane':'float'}="${id}">
    <div ${host==='float'?'data-dockkit-float-title':''} role="tab" aria-selected="true" data-dockkit-tab="${tab}"><span ${marker}>${kind} preview</span></div>
    <div ${marker}><div data-document-preview="${renderer + kind}" data-textpreview-state="text" data-textpreview-url="fixture:${id}">
    <div data-textpreview-body>${content[kind]}<p data-textpreview-failed="fixture-status"><button data-textpreview-retry>Retry</button></p></div></div></div></div>`;
}
const sessionMain = id => `<div data-fixture-session="${id}" data-conversation-content data-conversation-session="${id}" data-conversation-region="chat" ${id==='B'?'hidden':''}>
  <div data-conversation-scroll><div data-chat-flow-kind="assistant-step" data-chat-node-key="${id}-done"><p id="done-${id}">Finished assistant passage.</p></div>
  <div data-chat-flow-kind="assistant-step" data-chat-node-key="${id}-running">Streaming assistant passage.</div><div data-composer-seat data-conversation-region="composer"><div id="dock-${id}"></div><textarea aria-label="Composer ${id}"></textarea></div></div></div>`;
const sessionRight = id => `<div data-fixture-session="${id}" data-sidebar-right-session="${id}" ${id==='B'?'hidden':''}><div data-sidebar-right-session="${id}" data-sidebar-right-panel="push" data-sidebar-right-open><button data-fixture-file>Open file</button>${pane(id,'markdown')}</div></div>`;
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><link rel="icon" href="data:,"><title>INT-001 disposable fixture</title>
<style>*{box-sizing:border-box}body{font:16px/1.4 system-ui;margin:20px}#frame{display:grid;grid-template-columns:135px minmax(320px,1fr) 420px;gap:18px}[hidden]{display:none!important}[data-rightbar-col]{position:relative}[data-sidebar-right-panel]:not([data-sidebar-right-open]) [data-dockkit-host=dock]{visibility:hidden;transform:translateX(100vw)}[data-dockkit-float]{position:fixed;right:30px;top:110px;background:white;padding:15px}[data-code-block-content] pre{counter-reset:linenumber}[data-code-block-content] .line::before{counter-increment:linenumber;content:counter(linenumber);user-select:none;margin-right:1em}[data-textpreview-line]{white-space:pre}#frame{--dsw-alias-bg-overlay:white;--dsw-alias-bg-base:white;--dsw-alias-label-primary:#222;--dsw-alias-brand-primary:#025;font-family:system-ui}</style>
<div id="frame"><aside><span id="left-label">second phrase</span></aside><main>${sessionMain('A')}${sessionMain('B')}</main><div data-rightbar-col>${sessionRight('A')}${sessionRight('B')}</div><div data-shell-overlay></div></div>
<script src="/host.js"></script><script src="/client.js"></script></html>`;

export const fixtureChips = (page, id = 'A') => page.locator(`[data-conversation-session="${id}"] [data-fixture-chip="dsh-inline-comments"]`);
export async function activateFixtureChip(page, {ref, occurrenceId}, sessionId = 'A') {
  await fixtureChips(page, sessionId).and(page.locator(`[data-fixture-occurrence="${occurrenceId}"]`)).click();
  assert.deepEqual(await page.evaluate(() => fixture.chipActivation), {sessionId, ref, occurrenceId, ok:true});
}
export async function noCommentPanel(page) {
  const docks = page.locator('[data-inline-comments-dock]');
  await docks.nth(1).waitFor({state:'attached'});
  assert.deepEqual(await docks.evaluateAll(els => els.map(el => [el.hidden, el.childElementCount, el.checkVisibility()])), [[true,0,false],[true,0,false]]);
  assert.equal(await page.locator('[data-inline-comment-id], [data-conversation-region="composer"] article').count(), 0);
}

export async function startFixture(t) {
  assert.equal(resolve(process.cwd()), resolve(root), 'run only in the execution worktree');
  const script = (await build({ entryPoints: [resolve(here, 'browser-host.js')], bundle: true, platform: 'browser', write: false,
    nodePaths: [resolve(here, 'fixture-deps/node_modules')], define: {'process.env.NODE_ENV':'"production"'} })).outputFiles[0].contents;
  const plugin = readFileSync(process.env.HAI_LEGACY_CLIENT ?? resolve(root, 'client.js'));
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: false,
    args: ['--enable-automation','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND'] });
  let pid, profile;
  const audit = { requests: [], unexpected: [], failed: [], sockets: [], pageErrors: [], console: [] };
  t.after(async () => {
    await browser.close();
    const alive = pid && spawnSync('/bin/ps', ['-p', String(pid), '-o', 'pid=']).status === 0;
    console.log('cleanup', JSON.stringify({pid, alive, temporaryProfileExists: !!profile && existsSync(profile), ...audit}));
    assert.equal(alive, false); if (profile) assert.equal(existsSync(profile), false);
    for (const key of ['unexpected','failed','sockets','pageErrors','console']) assert.deepEqual(audit[key], [], key);
  });
  const cdp = await browser.newBrowserCDPSession();
  pid = (await cdp.send('SystemInfo.getProcessInfo')).processInfo.find(p=>p.type==='browser').id;
  profile = (await cdp.send('Browser.getBrowserCommandLine')).arguments.find(a=>a.startsWith('--user-data-dir=')).slice('--user-data-dir='.length);
  assert.ok(profile.includes('playwright_chromiumdev_profile'), 'temporary Chrome profile required');
  const context = await browser.newContext({ viewport: {width:1280,height:900},serviceWorkers:'block',offline:true });
  const routes = new Map([['/', ['text/html; charset=utf-8',html]],['/host.js',['application/javascript; charset=utf-8',Buffer.from(script)]],['/client.js',['application/javascript; charset=utf-8',plugin]]]);
  await context.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    const asset = req.method()==='GET' && url.origin===origin && !url.search && routes.get(url.pathname);
    if (!asset) { audit.unexpected.push([req.method(),url.origin,url.pathname]); return route.abort('blockedbyclient'); }
    audit.requests.push(url.pathname); return route.fulfill({status:200,contentType:asset[0],body:asset[1]});
  });
  await context.routeWebSocket('**/*', socket => { audit.sockets.push(new URL(socket.url()).origin); socket.close(); });
  const page = await context.newPage(); page.setDefaultTimeout(4500);
  page.on('pageerror', e => audit.pageErrors.push(e.message));
  page.on('console', m => { if (['error','warning'].includes(m.type())) audit.console.push(m.text()); });
  page.on('requestfailed', r=>audit.failed.push([new URL(r.url()).pathname,r.failure()?.errorText]));
  await page.goto(origin + '/'); await page.waitForFunction(() => !!window.fixture?.plugin);
  console.log('environment', JSON.stringify({node:process.version,chrome:browser.version(),pid,isolatedTemporaryProfile:true,playwright:JSON.parse(readFileSync(resolve(root,'.hai/node_modules/playwright/package.json'))).version,reactDOM:JSON.parse(readFileSync(resolve(here,'fixture-deps/node_modules/react-dom/package.json'))).version,clientSha256:createHash('sha256').update(plugin).digest('hex'),offline:true,serverCount:0}));
  return {page,context,audit};
}
