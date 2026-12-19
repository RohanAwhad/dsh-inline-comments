// INT-005 M1 I-008 (UC-031) live acceptance runner. Env-gated: never part of npm test.
// Usage:
//   INT005_LIVE=1 CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
//     /usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))(allow network-outbound (remote ip "localhost:*"))' \
//     node logs/hai-build-loop/INT-005-live.mjs
// Optional: INT005_LIVE_SESSION_ID (reuse an already-prompted disposable session, no second model call),
//           INT005_LIVE_KEEP_SESSION=1, INT005_LIVE_KEEP_FIXTURE=1, INT005_LIVE_FIXTURE_DIR, INT005_LIVE_LOG,
//           INT005_LIVE_RESULTS, INT005_LIVE_SHOTS, INT005_LIVE_COOKIE, INT005_LIVE_HOST, INT005_LIVE_WORKSPACE.
import { chromium } from '/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments/.hai/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

if (process.env.INT005_LIVE !== '1') {
  console.log('INT005_LIVE is not set to 1; skipping I-008 live acceptance. No browser, host request, or model call was made.');
  process.exit(0);
}

const WORKTREE = process.cwd();
const HOST = process.env.INT005_LIVE_HOST || 'http://127.0.0.1:52233';
const WORKSPACE = process.env.INT005_LIVE_WORKSPACE || 'dsh_plugins';
const COOKIE_PATH = process.env.INT005_LIVE_COOKIE || '/tmp/opencode/dsh-int004-live/cookie.txt';
const FIXTURE_DIR = process.env.INT005_LIVE_FIXTURE_DIR || '/Users/rawhad/1_Projects/dsh_plugins/dsh-int005-live-fixtures-reviewerL-20261219';
const FIXTURE_BASE = path.basename(FIXTURE_DIR);
const LOG_PATH = path.resolve(process.env.INT005_LIVE_LOG || 'logs/hai-build-loop/INT-005/reviewerL-live.log');
const RESULTS_PATH = path.resolve(process.env.INT005_LIVE_RESULTS || 'logs/hai-build-loop/INT-005/reviewerL-live.json');
const SHOT_DIR = path.resolve(process.env.INT005_LIVE_SHOTS || 'logs/hai-build-loop/INT-005');
const REUSE_SESSION_ID = process.env.INT005_LIVE_SESSION_ID || '';
const KEEP_SESSION = process.env.INT005_LIVE_KEEP_SESSION === '1';
const KEEP_FIXTURE = process.env.INT005_LIVE_KEEP_FIXTURE === '1';
const PROMPT = `Reply with exactly this Markdown and nothing else: Math $x^2$ in \`${FIXTURE_BASE}/README.md\`, [README](${FIXTURE_BASE}/README.md), and [DeepSeek](https://www.deepseek.com/).`;
const TARGET_LINK = 'https://www.deepseek.com/';
const EXPECTED = {
  client: '53b3684bc2094dce80d1161f6e58706f41805d0b3c6a11da3d65b0132aeb6d9f',
  combo: 'bb1aa6988d9d675239c100ed9e849899bd08d7c877628aa5787f719ea6d87a45',
  rev: '3b772ac32eea',
  state: '3790ee31be272d67220aea287d982d467f131b798909e2bd4a2e98a2b22cd103',
  spec: '29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed',
};
const OLD_CLIENT_PATH = '/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-004-rendered-links/client.js';
const OLD_CLIENT_SHA = '9e2ac115065b78f194a68c01984741ef728a1789d249baca97d6326f8d0fbc27';
const ASSISTANT_ROW = '[data-chat-flow-kind="assistant-step"]:has(.katex):has(code button)';

mkdirSync(path.dirname(LOG_PATH), { recursive: true });
mkdirSync(SHOT_DIR, { recursive: true });
writeFileSync(LOG_PATH, '');
const log = (message) => {
  const line = `[${new Date().toISOString()}] ${message}`;
  appendFileSync(LOG_PATH, line + '\n');
  console.log(line);
};
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const json = (value) => JSON.stringify(value);
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
const results = [];
const record = (id, expected, actual, ok, details) => {
  results.push({ id, expected, ok, actual, details });
  log(`RESULT ${ok ? 'PASS' : 'FAIL'} ${id} | expected=${json(expected)} | actual=${json(actual)}`);
  if (details !== undefined) log(`DETAIL ${id} ${json(details)}`);
};
const envNames = ['INT005_LIVE', 'INT005_LIVE_SESSION_ID', 'INT005_LIVE_KEEP_SESSION', 'INT005_LIVE_KEEP_FIXTURE', 'INT005_LIVE_FIXTURE_DIR', 'INT005_LIVE_LOG', 'INT005_LIVE_RESULTS', 'INT005_LIVE_SHOTS', 'INT005_LIVE_COOKIE', 'INT005_LIVE_HOST', 'INT005_LIVE_WORKSPACE', 'INT005_CLIENT_SHA256', 'CHROME_BIN', 'npm_config_offline', 'npm_config_audit', 'npm_config_fund'];
const presentEnvNames = envNames.filter(name => process.env[name] !== undefined);

const cookieFile = readFileSync(COOKIE_PATH, 'utf8').trim();
const eq = cookieFile.indexOf('=');
if (eq < 1) throw new Error('cookie file has no name=value pair');
const cookieName = cookieFile.slice(0, eq);
const cookieValue = cookieFile.slice(eq + 1);
const cookieHeader = `${cookieName}=${cookieValue}`;
const hostUrl = new URL(HOST);
const hostOrigin = hostUrl.origin;

async function httpFetch(url, options = {}) {
  return await fetch(url, { ...options, headers: { ...(options.headers || {}), Cookie: cookieHeader } });
}
async function rpc(method, args, label = method) {
  const res = await httpFetch(`${HOST}/api/${method}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'client-request', rpcId: randomUUID(), method, payload: { args } }),
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = undefined; }
  log(`RUNNER_RPC ${label} ${method} status=${res.status} ok=${body?.result?.ok === true} bytes=${text.length}`);
  return body;
}
async function sessionListAll(label = 'session-list') {
  const body = await rpc('session/list', { _request: {} }, label);
  return body?.result?.value?.items || [];
}
async function sessionListItem(sessionId, label = 'session-list') {
  const items = await sessionListAll(label);
  return { items, item: items.find(item => item.sessionId === sessionId) };
}
async function sessionProjection(sessionId) {
  const body = await rpc('session/projections', { request: { sessionId } }, 'session-projection');
  return body?.result?.value?.values;
}
async function sessionPageRecords(sessionId) {
  const projection = await rpc('session/projections', { request: { sessionId } }, 'session-projection-for-page');
  const throughSeq = projection?.result?.value?.asOfSeq;
  if (typeof throughSeq !== 'number') return [];
  const page = await rpc('session/page', { request: { address: { kind: 'session', sessionId }, throughSeq, maxMessages: 200 } }, 'session-page');
  return page?.result?.value?.records || [];
}

function safeFixturePath() {
  const resolved = path.resolve(FIXTURE_DIR);
  if (path.dirname(resolved) !== '/Users/rawhad/1_Projects/dsh_plugins' || !path.basename(resolved).startsWith('dsh-int005-live-fixtures-')) {
    throw new Error(`Refusing to manage unsafe fixture path: ${resolved}`);
  }
  return resolved;
}

const README_MD = [
  '# INT-005 live fixture',
  '',
  'Inline math $x^2$ with surrounding words.',
  '',
  'Display math follows:',
  '',
  String.raw`$$\frac{a}{b}$$`,
  '',
  'After display math words.',
  '',
  String.raw`Phantom $\phantom{x}$ and pmb $\pmb{z}$ and colorbox $\fcolorbox{red}{blue}{w}$ and sqrt $\sqrt{x}$.`,
  '',
  'A [DeepSeek link](https://www.deepseek.com/) sits between words.',
  '',
  String.raw`## Heading with $x^2$ math`,
  '',
  String.raw`- List item with $x^2$ math`,
  '- Second list item',
  '',
  String.raw`> Blockquote with $x^2$ math`,
  '',
  '| Cell A | Math cell |',
  '| --- | --- |',
  String.raw`| plain | $x^2$ |`,
  '',
  'Math fence:',
  '',
  '```math',
  String.raw`\frac{c}{d}`,
  '```',
  '',
  'Line one $x^2$  ',
  'Line two $x^2$ after break.',
  '',
  'Image lead words before ![Pixel](pixel.png) words after image.',
  '',
  '```ts',
  'const answer = 42;',
  '```',
  '',
].join('\n');

async function ensureFixture() {
  const dir = safeFixturePath();
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'README.md'), README_MD);
  writeFileSync(path.join(dir, 'code.ts'), 'export const alpha = 1;\nexport const beta = 2;\n');
  writeFileSync(path.join(dir, 'plain.txt'), 'Plain first line.\nPlain second line with words.\n');
  writeFileSync(path.join(dir, 'pixel.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAIAAABvFaqvAAAALElEQVR4nGOUm/CfgRqAiSqmMIwaRAwYDWzCYDSMCIPRMCIMRsOIMBh8YQQAH4kB3c0+gcYAAAAASUVORK5CYII=', 'base64'));
  const { textPdf } = await import(pathToFileURL(path.join(WORKTREE, 'logs/hai-build-loop/INT-003/fixture-primitives/pdf-bytes.mjs')).href);
  writeFileSync(path.join(dir, 'report.pdf'), textPdf([['Choose ', 'second ', 'phrase now.']]));
  const docxPath = path.join(dir, 'report.docx');
  if (!existsSync(docxPath)) {
    const python = '/Users/rawhad/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/python/bin/python3';
    const code = `from docx import Document\ndoc = Document()\ndoc.add_heading('Live fixture document', level=1)\ndoc.add_paragraph('Office converted passage for inline comment checks.')\ndoc.add_paragraph('Second office paragraph with selectable words.')\ndoc.save(${JSON.stringify(docxPath)})`;
    execFileSync(python, ['-c', code]);
  }
  const files = ['README.md', 'code.ts', 'plain.txt', 'pixel.png', 'report.pdf', 'report.docx'];
  const hashes = {};
  for (const file of files) hashes[file] = sha256(readFileSync(path.join(dir, file)));
  log(`FIXTURE dir=${dir} files=${json(hashes)}`);
  return hashes;
}
function removeFixture() {
  const dir = safeFixturePath();
  rmSync(dir, { recursive: true, force: true });
  return !existsSync(dir);
}

// ---------- preflight ----------
log(`START runner=${path.resolve(process.argv[1] || 'INT-005-live.mjs')} runnerSha256=${sha256(readFileSync(process.argv[1] || 'logs/hai-build-loop/INT-005-live.mjs'))}`);
log(`ENV names-present=${json(presentEnvNames)}`);
log(`ENV cwd=${WORKTREE} host=${HOST} workspace=${WORKSPACE} fixture=${FIXTURE_DIR} reuseSession=${REUSE_SESSION_ID || '(none)'} keepSession=${KEEP_SESSION} keepFixture=${KEEP_FIXTURE}`);

const stateSha = sha256(readFileSync(path.join(WORKTREE, '.hai/state.yaml')));
const specSha = sha256(readFileSync(path.join(WORKTREE, 'spec.md')));
const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: WORKTREE, encoding: 'utf8' }).trim();
const status = execFileSync('git', ['status', '--short', '--branch'], { cwd: WORKTREE, encoding: 'utf8' }).trim();
const diffStat = execFileSync('git', ['diff', '--stat'], { cwd: WORKTREE, encoding: 'utf8' }).trim();
let pins = '';
try { pins = execFileSync('shasum', ['-a', '256', '-c', 'logs/hai-spec-loop/INT-005/pins.sha256'], { cwd: WORKTREE, encoding: 'utf8' }).trim(); } catch (error) { pins = `FAILED: ${error.message}`; }
log(`SEAL head=${head} state=${stateSha} stateExpected=${stateSha === EXPECTED.state} spec=${specSha} specExpected=${specSha === EXPECTED.spec}`);
log(`SEAL status=${json(status.split('\n'))} diffstat=${json(diffStat.split('\n'))}`);
log(`SEAL pins=${json(pins.split('\n'))}`);

const rootRes = await httpFetch(`${HOST}/`);
const html = await rootRes.text();
log(`SERVED root status=${rootRes.status} sha256=${sha256(html)} bytes=${Buffer.byteLength(html)}`);
const versionMatch = /"version"\s*:\s*"([^"]+)"/.exec(html);
const comboMatch = /(?:href|src)="([^"]*dsh-inline-comments\/client\.js[^"]*)"/.exec(html);
const shellMatch = /src="(\.?\/?assets\/[^"]+\.js)"/.exec(html);
if (!comboMatch) throw new Error('served root HTML has no combined plugin URL with dsh-inline-comments');
const comboUrl = comboMatch[1].replaceAll('&amp;', '&');
const rev = (/rev=([0-9a-f]+)/.exec(comboUrl) || [])[1] || '';
log(`SERVED comboUrl=${comboUrl} rev=${rev}`);
const comboRes = await httpFetch(`${HOST}/${comboUrl.replace(/^\//, '')}`);
const comboBuf = Buffer.from(await comboRes.arrayBuffer());
const comboHash = sha256(comboBuf);
const worktreeClient = readFileSync(path.join(WORKTREE, 'client.js'));
const worktreeClientSha = sha256(worktreeClient);
const oldClientBuf = existsSync(OLD_CLIENT_PATH) ? readFileSync(OLD_CLIENT_PATH) : Buffer.alloc(0);
const oldClientSha = oldClientBuf.length ? sha256(oldClientBuf) : '(missing)';
const worktreeClientPresent = comboBuf.includes(worktreeClient);
const oldClientPresent = oldClientBuf.length > 0 && comboBuf.includes(oldClientBuf);
log(`SERVED combo status=${comboRes.status} sha256=${comboHash} expected=${comboHash === EXPECTED.combo} worktreeClientPresent=${worktreeClientPresent} oldClientPresent=${oldClientPresent} worktreeClientSha=${worktreeClientSha} oldClientPath=${OLD_CLIENT_PATH} oldClientSha=${oldClientSha} oldClientShaExpected=${oldClientSha === OLD_CLIENT_SHA}`);
if (versionMatch) log(`SERVED appVersion=${versionMatch[1]}`);
let shellInfo = null;
if (shellMatch) {
  const shellPath = shellMatch[1].replace(/^\.\//, '');
  const shellRes = await httpFetch(`${HOST}/${shellPath}`);
  const shellBuf = Buffer.from(await shellRes.arrayBuffer());
  shellInfo = { path: shellPath, status: shellRes.status, sha256: sha256(shellBuf), bytes: shellBuf.length };
  log(`SERVED shellPath=${shellPath} status=${shellRes.status} sha256=${sha256(shellBuf)} bytes=${shellBuf.length}`);
}
if (comboHash !== EXPECTED.combo || rev !== EXPECTED.rev || worktreeClientSha !== EXPECTED.client || !worktreeClientPresent || oldClientPresent) throw new Error('served plugin is not the sealed worktree client with old 9e2ac115 absent; refusing live checks');
if (stateSha !== EXPECTED.state || specSha !== EXPECTED.spec) throw new Error('state/spec hashes do not match this review request');
log('PREFLIGHT served-plugin/state/spec verified');

const fixtureHashes = await ensureFixture();

// ---------- browser ----------
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--disable-dev-shm-usage'] });
const browserVersion = browser.version();
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
await context.addCookies([{ name: cookieName, value: cookieValue, domain: hostUrl.hostname, path: '/', httpOnly: true, sameSite: 'Strict' }]);
const page = await context.newPage();
const pageErrors = [];
const consoleErrors = [];
const failedRequests = [];
const externalRequests = [];
const rpcRequests = [];
const rpcMethods = new Map();
const promptRequests = [];
const referencedSessionIds = new Set();
const sessionIdMethods = new Map();
const webSockets = [];
const sessionCreateRequests = [];
const browserCombo = { seen: false, hash: '', containsWorktree: false, containsOld: true, url: '' };
const comboPromise = page.waitForResponse(response => response.url().includes('dsh-inline-comments/client.js') && response.url().includes('plugins/??'), { timeout: 60000 }).catch(() => undefined);

page.on('pageerror', error => { pageErrors.push(String(error)); log(`PAGEERROR ${String(error).slice(0, 500)}`); });
page.on('console', message => { if (message.type() === 'error' || message.type() === 'warning') { const text = `${message.type()}: ${message.text().slice(0, 400)}`; consoleErrors.push(text); log(`CONSOLE ${text}`); } });
page.on('requestfailed', request => { const info = `${request.method()} ${request.url().slice(0, 300)} ${request.failure()?.errorText || ''}`; failedRequests.push(info); log(`REQUESTFAILED ${info}`); });
page.on('request', request => {
  const url = request.url();
  if (!url.startsWith(hostOrigin) && !url.startsWith('data:') && !url.startsWith('blob:') && !url.startsWith('dsh-resource:')) externalRequests.push(url.slice(0, 300));
  if (url.startsWith(`${HOST}/api/`)) {
    const method = url.slice(`${HOST}/api/`.length).split('?')[0];
    rpcMethods.set(method, (rpcMethods.get(method) || 0) + 1);
    let body = undefined;
    try { body = request.postData() ? JSON.parse(request.postData()) : undefined; } catch {}
    const entry = { method: request.method(), rpcMethod: body?.method || method, rpcId: body?.rpcId };
    rpcRequests.push(entry);
    if (body?.method === 'session/create') {
      const requestArgs = body.payload?.args?.request || {};
      sessionCreateRequests.push({ at: Date.now(), rpcId: body.rpcId, workspaceId: requestArgs.workspaceId, sessionId: requestArgs.sessionId });
    }
    if (body?.method === 'session/prompt') {
      const requestArgs = body.payload?.args?.request || {};
      promptRequests.push({ at: Date.now(), method: body.method, rpcId: body.rpcId, sessionId: requestArgs.sessionId, requestId: requestArgs.requestId, content: requestArgs.content });
      log(`PROMPT_REQUEST sessionPromptCount=${promptRequests.length} sessionId=${requestArgs.sessionId} requestId=${requestArgs.requestId} rpcId=${body.rpcId}`);
      log(`PROMPT_BODY ${json({ method: body.method, args: body.payload?.args })}`);
    }
    if (body) {
      const text = JSON.stringify(body);
      for (const match of text.matchAll(/session-[0-9a-f-]{36}/g)) {
        const id = match[0];
        referencedSessionIds.add(id);
        if (!sessionIdMethods.has(id)) sessionIdMethods.set(id, new Set());
        sessionIdMethods.get(id).add(body.method);
      }
    }
  }
});
page.on('websocket', ws => { webSockets.push(ws.url()); log(`WEBSOCKET ${ws.url()}`); });

async function dismissNotice() {
  const notice = page.getByRole('button', { name: /^Continue$/ });
  if (await notice.count()) { await notice.first().click(); await page.waitForTimeout(300); log('APP preview-notice dismissed'); }
}
async function openApp() {
  await page.goto(`${HOST}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(3000);
  await dismissNotice();
  await page.locator('button[aria-label="Choose workspace"]').first().waitFor({ state: 'visible', timeout: 30000 });
  const comboResponse = await comboPromise;
  if (comboResponse) {
    try {
      const body = Buffer.from(await comboResponse.body());
      browserCombo.seen = true;
      browserCombo.url = comboResponse.url();
      browserCombo.hash = sha256(body);
      browserCombo.containsWorktree = body.includes(worktreeClient);
      browserCombo.containsOld = oldClientBuf.length > 0 && body.includes(oldClientBuf);
      log(`BROWSER_COMBO status=${comboResponse.status()} sha256=${browserCombo.hash} containsWorktree=${browserCombo.containsWorktree} containsOld=${browserCombo.containsOld}`);
    } catch (error) { log(`BROWSER_COMBO_READ_ERROR ${String(error).slice(0, 300)}`); }
  } else log('BROWSER_COMBO not observed');
  const diagnostics = { pageErrors: [...pageErrors], consoleErrors: [...consoleErrors], failedRequests: [...failedRequests], externalRequests: [...externalRequests], webSockets: [...webSockets], rpcMethods: Object.fromEntries(rpcMethods) };
  log(`APP loaded url=${page.url()} title=${await page.title()} diagnostics=${json(diagnostics)}`);
}
async function chooseWorkspace() {
  const chooser = page.locator('button[aria-label="Choose workspace"]').first();
  const before = (await chooser.innerText().catch(() => '')).trim();
  if (before !== WORKSPACE) {
    await chooser.click();
    await page.waitForTimeout(350);
    await page.getByRole('menuitem', { name: WORKSPACE, exact: true }).first().click();
    await page.waitForTimeout(1200);
  }
  log(`APP workspace before=${before} after=${(await chooser.innerText().catch(() => '')).trim()}`);
}
async function selectedSession() {
  return await page.evaluate(() => {
    const row = document.querySelector('[role="treeitem"][aria-selected="true"][data-row-key^="session:"]');
    if (!row) return null;
    return { rowKey: row.getAttribute('data-row-key'), id: row.getAttribute('data-row-key').slice('session:'.length), title: row.querySelector('.JoiKIa_title')?.textContent || row.innerText };
  });
}
async function composerState() {
  return await page.evaluate(() => {
    const composer = document.querySelector('[contenteditable="true"]');
    return {
      present: !!composer,
      html: composer ? composer.innerHTML.slice(0, 2000) : null,
      text: composer ? composer.innerText : null,
      chips: composer ? composer.querySelectorAll('[data-composer-chip]').length : -1,
      dialogs: document.querySelectorAll('[data-inline-comments-ui] [role="dialog"]').length,
      popups: [...document.querySelectorAll('[data-inline-comments-ui][popover]')].filter(e => e.matches(':popover-open')).map(e => e.innerText.slice(0, 60)),
    };
  });
}
async function composerSnapshot(label) {
  const state = await composerState();
  log(`COMPOSER ${label} ${json(state)}`);
  return state;
}
async function focusComposerAtEnd() {
  const composer = page.locator('[contenteditable="true"]').first();
  const box = await composer.boundingBox();
  if (!box) throw new Error('composer has no box');
  await page.mouse.click(box.x + box.width - 25, box.y + box.height / 2);
  await page.waitForTimeout(200);
  const state = await composerState();
  if (state.dialogs) throw new Error('clicking the composer opened a dialog; refusing to clear');
  return state;
}
async function readClipboard() {
  return await page.evaluate(async () => { try { return { ok: true, text: await navigator.clipboard.readText() }; } catch (error) { return { ok: false, error: String(error) }; } });
}
async function writeClipboard(text) {
  await page.evaluate(async value => { try { await navigator.clipboard.writeText(value); } catch {} }, text);
}
let clipboardRestore = '';
let clipboardInitialKind = 'unreadable';
async function clipboardInit() {
  const initial = await readClipboard();
  if (!initial.ok) { clipboardInitialKind = 'unreadable'; log('CLIPBOARD initial unreadable; will not restore'); return; }
  const text = initial.text;
  clipboardInitialKind = text.length === 0 ? 'empty' : (/<dsh-(?:sidebar|response)-comment/.test(text) ? 'dsh-comment-ref' : 'other');
  clipboardRestore = clipboardInitialKind === 'dsh-comment-ref' ? '' : text;
  log(`CLIPBOARD initial kind=${clipboardInitialKind} length=${text.length} sha256=${sha256(text)}`);
}
async function copyDraft(label) {
  await page.keyboard.press('Escape').catch(() => undefined);
  if ((await composerState()).dialogs) throw new Error('cannot copy draft while editor is open');
  await focusComposerAtEnd();
  await page.keyboard.press('Meta+a');
  await page.waitForTimeout(150);
  await page.keyboard.press('Meta+c');
  await page.waitForTimeout(350);
  const current = await readClipboard();
  if (!current.ok) { log(`DRAFT_COPY ${label} failed=clipboard-read-error`); return { ok: false, error: current.error }; }
  const text = current.text;
  const isRef = /<dsh-(?:sidebar|response)-comment/.test(text);
  log(`DRAFT_COPY ${label} ref=${isRef} length=${text.length} sha256=${sha256(text)}`);
  if (clipboardInitialKind !== 'unreadable' && text !== clipboardRestore) {
    await writeClipboard(clipboardRestore);
    await page.waitForTimeout(120);
    log(`CLIPBOARD restored=${(await readClipboard()).text === clipboardRestore}`);
  }
  await page.keyboard.press('ArrowRight').catch(() => undefined);
  await page.waitForTimeout(120);
  return { ok: true, text, ref: isRef };
}
async function clearComposer() {
  if ((await composerState()).dialogs) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
  const state = await composerState();
  if (state.chips === 0 && (state.text || '').trim() === '') return state;
  await focusComposerAtEnd();
  await page.keyboard.press('Meta+a');
  await page.waitForTimeout(150);
  await page.keyboard.press('Backspace');
  await page.waitForTimeout(350);
  const after = await composerState();
  log(`COMPOSER cleared ${json(after)}`);
  return after;
}

async function closeRightSidebarTabs() {
  for (let guard = 0; guard < 12; guard++) {
    const tab = await page.evaluate(() => {
      const tabs = [...document.querySelectorAll('[data-dockkit-strip-tabs] [role="tab"]')];
      const target = tabs.find(t => !/^(Files|Start)$/.test((t.innerText || '').trim()));
      if (!target) return null;
      const close = target.querySelector('button[aria-label="Close"]');
      return { text: (target.innerText || '').trim(), hasClose: !!close };
    });
    if (!tab || !tab.hasClose) break;
    const target = page.locator('[data-dockkit-strip-tabs] [role="tab"]').filter({ hasText: tab.text }).first();
    await target.hover();
    await page.waitForTimeout(150);
    const close = target.locator('button[aria-label="Close"]');
    try { await close.click({ timeout: 3000, force: true }); }
    catch { await close.evaluate(el => el.click()).catch(() => undefined); }
    await page.waitForTimeout(300);
  }
}
// The right sidebar's workspace-files tool is a dock strip tab; the conversation view also has a
// "Files" tab in the main tab strip, so only the dock-strip tabs may be used here. The right
// sidebar's empty page offers Start -> Workspace files.
async function ensureFilesSidebar() {
  const fixtureDirShown = async () => (await page.getByText(FIXTURE_BASE, { exact: true }).count()) > 0 || (await page.locator(`li[data-files-entry="directory"][data-files-path="${FIXTURE_DIR}"]`).count()) > 0;
  const openRight = page.locator('button[aria-label="Open right sidebar"]');
  if (await openRight.count() && await openRight.first().isVisible().catch(() => false)) { await openRight.first().click(); await page.waitForTimeout(600); log('SIDEBAR right sidebar opened'); }
  if (await fixtureDirShown()) { log('SIDEBAR workspace-files already active'); return; }
  const rightFilesTabs = page.locator('[data-dockkit-strip-tabs] [role="tab"]').filter({ hasText: /^Files$/ });
  const rightFilesCount = await rightFilesTabs.count();
  for (let index = 0; index < rightFilesCount; index++) {
    await rightFilesTabs.nth(index).click();
    await page.waitForTimeout(700);
    if (await fixtureDirShown()) { log(`SIDEBAR workspace-files right-tab=${index + 1}/${rightFilesCount}`); return; }
  }
  const tryStart = async () => {
    const startTab = page.locator('[data-dockkit-strip-tabs] [role="tab"]').filter({ hasText: /^Start$/ }).first();
    if (await startTab.count()) {
      await startTab.click();
      await page.waitForTimeout(400);
      const entry = page.locator('button, [role="button"]').filter({ hasText: /Workspace files/ }).first();
      if (await entry.count()) {
        await entry.click();
        await page.waitForTimeout(1000);
        if (await fixtureDirShown()) return true;
      }
    }
    return false;
  };
  if (await tryStart()) { log('SIDEBAR workspace-files opened from Start'); return; }
  await closeRightSidebarTabs();
  const collapse = page.locator('button[aria-label="Collapse right sidebar"]');
  if (await collapse.count() && await collapse.first().isVisible().catch(() => false)) { await collapse.first().click(); await page.waitForTimeout(400); }
  const openAgain = page.locator('button[aria-label="Open right sidebar"]');
  if (await openAgain.count() && await openAgain.first().isVisible().catch(() => false)) { await openAgain.first().click(); await page.waitForTimeout(600); }
  if (await tryStart()) { log('SIDEBAR workspace-files opened from Start after right-sidebar reset'); return; }
  log(`SIDEBAR workspace-files not found rightFiles=${rightFilesCount} startTab=${await page.locator('[data-dockkit-strip-tabs] [role="tab"]').filter({ hasText: /^Start$/ }).count()}`);
}
async function openFixtureFile(file, kind) {
  await ensureFilesSidebar();
  const dirButton = page.locator(`li[data-files-entry="directory"][data-files-path="${FIXTURE_DIR}"] button[aria-expanded]`).first();
  if (await dirButton.count()) {
    const expanded = await dirButton.getAttribute('aria-expanded');
    if (expanded !== 'true') {
      await dirButton.click();
      await page.waitForTimeout(500);
    }
    log(`SIDEBAR fixture-dir expanded=${await dirButton.getAttribute('aria-expanded')}`);
  } else {
    log('SIDEBAR fixture-dir button not found');
  }
  await page.getByText(file, { exact: true }).first().waitFor({ state: 'visible', timeout: 15000 });
  await page.getByText(file, { exact: true }).first().click();
  await page.waitForTimeout(500);
  const timeout = kind === 'office' ? 120000 : 20000;
  const started = Date.now();
  for (;;) {
    const state = await page.evaluate(() => {
      const preview = document.querySelector('[data-document-preview]');
      return preview ? {
        kind: preview.getAttribute('data-document-preview') || '',
        text: (preview.innerText || '').slice(0, 400),
        state: preview.getAttribute('data-textpreview-state') || '',
        textLayer: !!preview.querySelector('.textLayer'),
        sentinel: !!preview.querySelector('.endOfContent'),
        failed: !!preview.querySelector('[data-textpreview-failed]'),
        activeTab: document.querySelector('[role="tab"][aria-selected="true"]')?.innerText || '',
      } : null;
    });
    if (state && state.kind.endsWith(`/${kind}`) && state.text.includes(file)) {
      if (kind === 'pdf' || kind === 'office') {
        if (state.textLayer && state.sentinel && !state.failed && !/Rendering document/.test(state.text)) { log(`PREVIEW open file=${file} kind=${kind} state=${json(state)} waitMs=${Date.now() - started}`); return state; }
      } else if (state.state === 'text' || kind === 'markdown') {
        log(`PREVIEW open file=${file} kind=${kind} state=${json(state)} waitMs=${Date.now() - started}`);
        return state;
      }
    }
    if (Date.now() - started > timeout) { log(`PREVIEW timeout file=${file} kind=${kind} last=${json(state)}`); return state; }
    await page.waitForTimeout(250);
  }
}

async function resetSelection() {
  await page.keyboard.press('Escape').catch(() => undefined);
  await page.evaluate(() => { try { window.getSelection()?.removeAllRanges(); } catch {} });
  await page.waitForTimeout(250);
}
async function dragSelect(points, settle = 650) {
  const { start, end } = points;
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.waitForTimeout(100);
  for (let step = 1; step <= 30; step++) {
    await page.mouse.move(start.x + (end.x - start.x) * step / 30, start.y + (end.y - start.y) * step / 30);
    await page.waitForTimeout(9);
  }
  await page.waitForTimeout(80);
  await page.mouse.up();
  await page.waitForTimeout(settle);
}
async function pointsFor({ container, containerText, startText, startOffset = 0, endText, endOffset }) {
  return await page.evaluate(({ container, containerText, startText, startOffset, endText, endOffset }) => {
    let roots = [...document.querySelectorAll(container)];
    if (containerText) roots = roots.filter(root => (root.innerText || '').includes(containerText));
    const root = roots[0];
    if (!root) return { error: `missing container ${container} text=${containerText} count=${document.querySelectorAll(container).length}` };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const texts = nodes.map(node => node.data);
    let startIndex = -1, startAt = -1;
    for (let i = 0; i < nodes.length; i++) {
      const index = nodes[i].data.indexOf(startText);
      if (index >= 0) { startIndex = i; startAt = index + startOffset; break; }
    }
    if (startIndex < 0) return { error: `start text not found: ${startText}`, texts: texts.slice(0, 50) };
    let endIndex = -1, endAt = -1;
    for (let i = startIndex; i < nodes.length; i++) {
      const index = nodes[i].data.indexOf(endText, i === startIndex ? Math.max(0, startAt) : 0);
      if (index >= 0) { endIndex = i; endAt = index + (endOffset === undefined ? endText.length : endOffset); break; }
    }
    if (endIndex < 0) return { error: `end text not found: ${endText}`, texts: texts.slice(0, 50) };
    if (startIndex === endIndex && endAt <= startAt) return { error: 'end before start' };
    const startNode = nodes[startIndex], endNode = nodes[endIndex];
    startNode.parentElement?.scrollIntoView({ block: 'center', inline: 'nearest' });
    const charRect = (node, index) => { const r = document.createRange(); r.setStart(node, index); r.setEnd(node, index + 1); return r.getBoundingClientRect(); };
    let s = charRect(startNode, startAt), e = charRect(endNode, endAt - 1);
    if (s.top < 0 || s.bottom > window.innerHeight || e.top < 0 || e.bottom > window.innerHeight) {
      endNode.parentElement?.scrollIntoView({ block: 'center', inline: 'nearest' });
      s = charRect(startNode, startAt); e = charRect(endNode, endAt - 1);
    }
    const inAnchor = node => !!node.parentElement?.closest('a');
    const inMath = node => !!node.parentElement?.closest('.katex');
    return {
      start: { x: s.left + Math.min(2, s.width / 2), y: s.top + s.height / 2, left: s.left, top: s.top, right: s.right, bottom: s.bottom, width: s.width, height: s.height },
      end: { x: e.right - Math.min(2, e.width / 2), y: e.top + e.height / 2, left: e.left, top: e.top, right: e.right, bottom: e.bottom, width: e.width, height: e.height },
      startNode: startNode.data.slice(0, 120), endNode: endNode.data.slice(0, 120),
      startInAnchor: inAnchor(startNode), endInAnchor: inAnchor(endNode),
      startInMath: inMath(startNode), endInMath: inMath(endNode),
      startParent: startNode.parentElement?.tagName, endParent: endNode.parentElement?.tagName,
    };
  }, { container, containerText, startText, startOffset, endText, endOffset });
}

async function pointsForChip({ container, containerText, kind }) {
  return await page.evaluate(({ container, containerText, kind }) => {
    let roots = [...document.querySelectorAll(container)];
    if (containerText) roots = roots.filter(root => (root.innerText || '').includes(containerText));
    const root = roots[0];
    if (!root) return { error: `missing container ${container}` };
    const tokens = el => (el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean);
    let chip;
    if (kind === 'inline') {
      chip = [...root.querySelectorAll('code > button')].find(b => { const t = tokens(b); return t.length === 1 && t[0] === '_fileMention_1ypvv_85' && !t.includes('_fileLink_1ypvv_59'); });
    } else {
      chip = [...root.querySelectorAll('button')].find(b => { const t = tokens(b); return !b.closest('code') && t.includes('_fileMention_1ypvv_85') && t.includes('_fileLink_1ypvv_59'); });
    }
    if (!chip) return { error: `chip not found kind=${kind}`, buttons: [...root.querySelectorAll('button')].map(b => ({ cls: b.getAttribute('class'), inCode: !!b.closest('code'), text: b.innerText.slice(0, 80) })) };
    const chipWalker = document.createTreeWalker(chip, NodeFilter.SHOW_TEXT);
    const labelNodes = [];
    let labelNode;
    while (chipWalker.nextNode()) { const n = chipWalker.currentNode; if (!n.parentElement?.closest('svg')) { labelNodes.push(n); if (n.data.trim()) labelNode = n; } }
    const label = labelNodes.map(n => n.data).join('');
    if (!label.trim()) return { error: 'empty chip label' };
    const lastLabelNode = [...labelNodes].reverse().find(n => n.data.length > 0);
    chip.scrollIntoView({ block: 'center', inline: 'nearest' });
    let endOffset = lastLabelNode.data.length;
    while (endOffset > 0 && /\s/.test(lastLabelNode.data[endOffset - 1])) endOffset--;
    const endRange = document.createRange(); endRange.setStart(lastLabelNode, endOffset - 1); endRange.setEnd(lastLabelNode, endOffset);
    const er = endRange.getBoundingClientRect();
    const rootWalker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let prev = null, n;
    while (rootWalker.nextNode()) {
      n = rootWalker.currentNode;
      if (chip.contains(n)) break;
      if (n.data.length) prev = n;
    }
    if (!prev) return { error: 'previous text node not found', label };
    let startNode = prev, startIndex, startKind;
    const trailing = /(\s+)$/.exec(prev.data);
    if (trailing) { startIndex = trailing.index; startKind = 'trailing-whitespace'; }
    else { startIndex = prev.data.length - 1; startKind = 'previous-char'; }
    const charRect = (node, index) => { const r = document.createRange(); r.setStart(node, index); r.setEnd(node, index + 1); return r.getBoundingClientRect(); };
    let sr = charRect(startNode, startIndex);
    if (!(sr.width > 0 && sr.height > 0)) {
      let idx = prev.data.length - 1;
      while (idx >= 0 && /\s/.test(prev.data[idx])) idx--;
      if (idx >= 0) { startNode = prev; startIndex = idx; startKind = 'previous-nonspace-fallback'; sr = charRect(startNode, startIndex); }
    }
    if (!(sr.width > 0 && sr.height > 0)) return { error: 'previous char has no rect', label, prevText: prev.data, startKind };
    return {
      start: { x: sr.left + Math.min(2, sr.width / 2), y: sr.top + sr.height / 2, left: sr.left, top: sr.top, right: sr.right, bottom: sr.bottom, width: sr.width, height: sr.height },
      end: { x: er.right - Math.min(2, er.width / 2), y: er.top + er.height / 2, left: er.left, top: er.top, right: er.right, bottom: er.bottom, width: er.width, height: er.height },
      label, startKind, startNode: prev.data.slice(0, 120), startIndex, endOffset,
      chipTag: chip.tagName, chipClass: chip.getAttribute('class'), inCode: !!chip.closest('code'), chipTitle: chip.getAttribute('title'), chipAriaLabel: chip.getAttribute('aria-label'),
      chipInner: chip.innerHTML.slice(0, 800),
    };
  }, { container, containerText, kind });
}

async function pointsForKatex({ container, selector, containerText, hasKatex = false, index = 0 }) {
  return await page.evaluate(({ container, selector, containerText, hasKatex, index }) => {
    let roots = [...document.querySelectorAll(container)];
    if (containerText) roots = roots.filter(root => (root.innerText || '').includes(containerText));
    const root = roots[0];
    if (!root) return { error: `missing container ${container}` };
    let targets = [...root.querySelectorAll(selector)];
    if (hasKatex) targets = targets.filter(el => el.querySelector('.katex-html'));
    const target = targets[index];
    if (!target) return { error: `missing target ${selector}[${index}] count=${targets.length}` };
    target.scrollIntoView({ block: 'center', inline: 'nearest' });
    const htmlRoot = target.querySelector('.katex-html') || target;
    const walker = document.createTreeWalker(htmlRoot, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) { const n = walker.currentNode; if (n.parentElement?.closest('.katex-mathml')) continue; if (n.data.replace(/[\u200b\s]/g, '')) nodes.push(n); }
    if (!nodes.length) return { error: 'no visible katex text', html: htmlRoot.innerHTML.slice(0, 500) };
    const first = nodes[0], last = nodes[nodes.length - 1];
    let firstOffset = 0;
    while (firstOffset < first.data.length && /[\u200b\s]/.test(first.data[firstOffset])) firstOffset++;
    let lastEnd = last.data.length;
    while (lastEnd > 0 && /[\u200b\s]/.test(last.data[lastEnd - 1])) lastEnd--;
    const startRange = document.createRange(); startRange.setStart(first, firstOffset); startRange.setEnd(first, firstOffset + 1);
    const endRange = document.createRange(); endRange.setStart(last, lastEnd - 1); endRange.setEnd(last, lastEnd);
    const s = startRange.getBoundingClientRect(), e = endRange.getBoundingClientRect();
    return {
      start: { x: s.left + Math.min(2, s.width / 2), y: s.top + s.height / 2, left: s.left, top: s.top, right: s.right, bottom: s.bottom, width: s.width, height: s.height },
      end: { x: e.right - Math.min(2, e.width / 2), y: e.top + e.height / 2, left: e.left, top: e.top, right: e.right, bottom: e.bottom, width: e.width, height: e.height },
      target: { tag: target.tagName, className: target.getAttribute('class') }, targetCount: targets.length,
      firstText: first.data.slice(0, 120), lastText: last.data.slice(0, 120),
      htmlSnippet: htmlRoot.innerHTML.slice(0, 600),
    };
  }, { container, selector, containerText, hasKatex, index });
}

async function selectionInfo(selectors) {
  return await page.evaluate(selectors => {
    const selection = window.getSelection();
    const range = selection && selection.rangeCount === 1 ? selection.getRangeAt(0) : null;
    const intersects = {};
    for (const [name, selector] of Object.entries(selectors)) {
      const elements = [...document.querySelectorAll(selector)];
      intersects[name] = range ? elements.some(el => range.intersectsNode(el)) : false;
    }
    const rects = range ? [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0).map(r => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom })) : [];
    let visibleText = null;
    let projectedText = null;
    let hasVisibleMathText = false;
    if (range) {
      const root = range.commonAncestorContainer.nodeType === 3 ? range.commonAncestorContainer.parentElement : range.commonAncestorContainer;
      const rootEl = root.nodeType === 1 ? root : root.parentElement;
      const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
      const slices = [];
      let simple = '';
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!range.intersectsNode(node)) continue;
        if (node.parentElement?.closest('.katex-mathml')) continue;
        if (node.parentElement?.closest('script,style,noscript')) continue;
        const start = node === range.startContainer ? range.startOffset : 0;
        const end = node === range.endContainer ? range.endOffset : node.data.length;
        if (end <= start) continue;
        let slice = node.data.slice(start, end);
        const inKatexHtml = !!node.parentElement?.closest('.katex-html');
        if (inKatexHtml) slice = slice.replace(/\u200b/g, '');
        simple += slice;
        if (inKatexHtml && /[^\s\u200b]/.test(slice)) hasVisibleMathText = true;
        const parent = node.parentElement;
        const rootClassTokens = parent ? (parent.getAttribute('class') || '').split(/\s+/) : [];
        const isRootNewline = node.data === '\n' && parent && (parent.tagName === 'BLOCKQUOTE' || parent.tagName === 'LI' || rootClassTokens.includes('_markdown_1ypvv_5'));
        if (isRootNewline) continue;
        const prevSibling = node.previousSibling;
        const afterBr = !!(prevSibling && prevSibling.nodeType === 1 && prevSibling.tagName === 'BR');
        if (afterBr) {
          if (slice === '\n' || slice === '\r\n') continue;
          if (slice.startsWith('\n')) slice = slice.slice(1);
          else if (slice.startsWith('\r\n')) slice = slice.slice(2);
        }
        if (slice.length === 0) continue;
        let blockEl = node.parentElement;
        while (blockEl) {
          if (blockEl.matches && blockEl.matches('p, li, h1, h2, h3, h4, h5, h6, blockquote, td, th, pre, .katex-display')) break;
          blockEl = blockEl.parentElement;
        }
        slices.push({ node, slice, block: blockEl });
      }
      visibleText = simple;
      if (slices.length > 0) {
        const brs = [...rootEl.querySelectorAll('br')].filter(br => range.intersectsNode(br));
        const isBefore = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
        let out = slices[0].slice;
        for (let i = 1; i < slices.length; i++) {
          const prev = slices[i - 1], cur = slices[i];
          let separator = '';
          if (prev.block !== cur.block) {
            const prevCell = prev.block?.matches?.('td, th') ? prev.block : null;
            const curCell = cur.block?.matches?.('td, th') ? cur.block : null;
            const sameRow = !!(prevCell && curCell && prevCell.closest('tr') && prevCell.closest('tr') === curCell.closest('tr'));
            if (sameRow) separator = '\t';
            else if (prev.block?.matches?.('p, blockquote')) separator = '\n\n';
            else separator = '\n';
          } else {
            const count = brs.filter(br => isBefore(prev.node, br) && isBefore(br, cur.node)).length;
            separator = '\n'.repeat(count);
          }
          out += separator + cur.slice;
        }
        projectedText = out;
      }
    }
    return {
      text: selection ? selection.toString() : '',
      visibleText,
      projectedText,
      hasVisibleMathText,
      rangeCount: selection ? selection.rangeCount : 0,
      collapsed: selection ? selection.isCollapsed : null,
      rects,
      startContainer: range ? (range.startContainer.textContent || '').slice(0, 80) : null,
      endContainer: range ? (range.endContainer.textContent || '').slice(0, 80) : null,
      startParent: range?.startContainer?.parentElement?.tagName || null,
      endParent: range?.endContainer?.parentElement?.tagName || null,
      intersects,
    };
  }, selectors);
}
async function popupInfo() {
  return await page.evaluate(() => [...document.querySelectorAll('[data-inline-comments-ui][popover]')].map(e => ({
    open: e.matches(':popover-open'), text: (e.innerText || '').trim().slice(0, 80), rect: e.getBoundingClientRect().toJSON(),
  })));
}
function popupNearSelection(popup, selection) {
  if (!popup?.rect || !selection?.rects?.length) return false;
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const rect of selection.rects) { left = Math.min(left, rect.left); top = Math.min(top, rect.top); right = Math.max(right, rect.right); bottom = Math.max(bottom, rect.bottom); }
  const horizontalGap = Math.max(0, popup.rect.left - right, left - popup.rect.right);
  const verticalGap = Math.max(0, popup.rect.top - bottom, top - popup.rect.bottom);
  return horizontalGap <= 150 && verticalGap <= 150;
}
async function waitForAdd(timeout = 2500) {
  const started = Date.now();
  for (;;) {
    const pops = await popupInfo();
    const add = pops.find(pop => pop.open && pop.text === 'Add comment');
    if (add) return add;
    if (Date.now() - started > timeout) return undefined;
    await page.waitForTimeout(150);
  }
}
async function clickAddAndReadEditor() {
  await page.locator('[data-inline-comments-ui] button').first().click();
  await page.waitForTimeout(500);
  return await page.evaluate(() => ({
    dialogs: [...document.querySelectorAll('[data-inline-comments-ui] [role="dialog"]')].map(dialog => ({
      aria: dialog.getAttribute('aria-label'),
      quote: dialog.querySelector('.dic-quote')?.innerText,
      source: dialog.querySelector('.dic-source')?.innerText,
      textarea: dialog.querySelector('textarea')?.value,
      text: dialog.innerText.slice(0, 400),
    })),
    composer: {
      chips: document.querySelectorAll('[contenteditable="true"] [data-composer-chip]').length,
      text: document.querySelector('[contenteditable="true"]')?.innerText,
    },
  }));
}
async function readEditor() {
  return await page.evaluate(() => ({
    dialogs: [...document.querySelectorAll('[data-inline-comments-ui] [role="dialog"]')].map(dialog => ({
      aria: dialog.getAttribute('aria-label'),
      quote: dialog.querySelector('.dic-quote')?.innerText,
      source: dialog.querySelector('.dic-source')?.innerText,
      textarea: dialog.querySelector('textarea')?.value,
      text: dialog.innerText.slice(0, 400),
    })),
    composer: {
      chips: document.querySelectorAll('[contenteditable="true"] [data-composer-chip]').length,
      text: document.querySelector('[contenteditable="true"]')?.innerText,
    },
  }));
}
async function saveEditor(note) {
  await page.locator('#dic-comment-text').fill(note);
  await page.waitForTimeout(150);
  const before = await composerState();
  log(`COMPOSER before-save ${json(before)}`);
  await page.locator('.dic-primary').click();
  await page.waitForTimeout(700);
  const after = await composerState();
  log(`COMPOSER after-save ${json(after)}`);
  return { before, after };
}
function parseRef(text) {
  const match = /<dsh-(response|sidebar)-comment\b[^>]*>[\s\S]*?<\/dsh-\1-comment>/.exec(text || '');
  return match ? { ref: match[0], kind: match[1] } : undefined;
}
function attrs(ref) {
  const open = /^<dsh-(?:response|sidebar)-comment\b([^>]*)>/.exec(ref);
  const result = {};
  if (!open) return result;
  for (const match of open[1].matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) result[match[1]] = match[2];
  return result;
}
function decodeEnvelopeText(value) {
  if (value === undefined) return undefined;
  return value
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}
function tagText(ref, tag) { const match = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`).exec(ref); return decodeEnvelopeText(match?.[1]); }
function sourceOf(ref) { const match = /<source\b([^>]*)>([^<]*)<\/source>/.exec(ref); return match ? { attrs: match[1], value: match[2] } : undefined; }

async function screenshot(name) {
  try { await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: false }); log(`SHOT ${name}`); }
  catch (error) { log(`SHOT_WARN ${name} ${String(error).slice(0, 200)}`); }
}

// ---------- assistant tests ----------
let assistantEventInfo;
let assistantRowsInfo;
async function computeAssistantEventInfo() {
  if (assistantEventInfo) return assistantEventInfo;
  const records = await sessionPageRecords(activeSessionId);
  const assistantEvents = records.filter(record => record.event?.type === 'assistant/message');
  const eventSummaries = assistantEvents.map(record => {
    const m = record.event?.data?.message;
    return {
      seq: record.event?.seq,
      messageId: m?.id,
      role: m?.role,
      model: m?.source?.model,
      provider: m?.source?.provider,
      responseId: m?.source?.replayState?.response?.responseId,
      contentTypes: Array.isArray(m?.content) ? m.content.map(c => c?.type) : undefined,
    };
  });
  const toolEvents = records.filter(record => /^(tool\/|deliverables\/|workspace\/)/.test(record.event?.type || '')).map(record => ({
    seq: record.event.seq,
    type: record.event.type,
    dataSummary: json(record.event.data).slice(0, 1600),
  }));
  const event = assistantEvents[assistantEvents.length - 1];
  const message = event?.event?.data?.message;
  assistantEventInfo = {
    records: records.length,
    assistantEvents: assistantEvents.length,
    messageId: message?.id,
    seq: event?.event?.seq,
    role: message?.role,
    model: message?.source?.model,
    provider: message?.source?.provider,
    responseId: message?.source?.replayState?.response?.responseId,
    eventKeys: message ? Object.keys(message) : null,
    allAssistantEventSeqs: eventSummaries.map(item => item.seq),
    toolEventCount: toolEvents.length,
  };
  log(`ASSISTANT_EVENTS ${json(eventSummaries)}`);
  for (const toolEvent of toolEvents) log(`TOOL_EVENT ${json(toolEvent)}`);
  log(`ASSISTANT_EVENT_INFO ${json(assistantEventInfo)}`);
  return assistantEventInfo;
}

async function assistantTests() {
  await computeAssistantEventInfo();
  assistantRowsInfo = await page.evaluate(() => [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"]')].map(row => ({
    key: row.getAttribute('data-chat-node-key'),
    text: (row.innerText || '').slice(0, 500),
    katex: row.querySelectorAll('.katex').length,
    displays: row.querySelectorAll('.katex-display').length,
    codeChips: [...row.querySelectorAll('code > button')].map(b => ({ cls: b.getAttribute('class'), text: b.innerText, title: b.getAttribute('title'), aria: b.getAttribute('aria-label'), html: b.innerHTML.slice(0, 500) })),
    linkChips: [...row.querySelectorAll('button[class*="_fileLink_"]')].map(b => ({ cls: b.getAttribute('class'), text: b.innerText, title: b.getAttribute('title'), inCode: !!b.closest('code') })),
    links: [...row.querySelectorAll('a[href]')].map(a => ({ href: a.getAttribute('href'), text: a.innerText, hasSvg: !!a.querySelector('svg') })),
  })));
  log(`ASSISTANT rows=${json(assistantRowsInfo)}`);
  const rowCount = await page.locator(ASSISTANT_ROW).count();
  log(`ASSISTANT targetRowCount=${rowCount} selector=${ASSISTANT_ROW}`);
  if (rowCount === 0) {
    record('assistant-target-row', 'assistant-step row with rendered math and inline-code file chip', { rows: assistantRowsInfo }, false, assistantRowsInfo);
    return;
  }
  await screenshot('reviewerL-assistant.png');

  // ---- assistant rendered math positive (inline $x^2$) ----
  await resetSelection();
  const mathPoints = await pointsFor({ container: ASSISTANT_ROW, startText: 'Math', endText: ' in ', endOffset: 3 });
  log(`ASSISTANT math points=${json(mathPoints)}`);
  if (mathPoints.error) {
    record('assistant-math-add', 'one Add near selected math text after real drag', mathPoints, false, mathPoints);
  } else {
    await dragSelect(mathPoints);
    const selection = await selectionInfo({ math: '[data-chat-flow-kind="assistant-step"] .katex', chip: '[data-chat-flow-kind="assistant-step"] button[class*="_fileMention_"]' });
    const popup = await waitForAdd(3000);
    const expectedVisible = selection.projectedText?.trim();
    const near = popupNearSelection(popup, selection);
    log(`ASSISTANT math selection=${json(selection)} popup=${json(popup)}`);
    record('assistant-math-add', 'one Add near visible selected math text after real pointer drag', { selection: selection.text, visibleText: selection.visibleText, projectedText: selection.projectedText, popup: popup || null, near, intersectsMath: selection.intersects?.math }, !!selection.text.trim() && selection.intersects?.math === true && !!popup && near, { mathPoints, selection, popup });
    if (!popup) {
      record('assistant-math-editor', 'editor quote is simplified visible text', { popup: null, expectedVisible }, false, { selection });
      await clearComposer();
    } else {
      await screenshot('reviewerL-assistant-math-add.png');
      const before = await composerSnapshot('assistant-math-before-add');
      const editor = await clickAddAndReadEditor();
      const dialog = editor.dialogs[0];
      const quote = dialog?.quote;
      log(`ASSISTANT math editor=${json(editor)} expectedVisible=${json(expectedVisible)} native=${json(selection.text)}`);
      record('assistant-math-editor', 'editor opens with simplified visible quote (hidden MathML/U+200B excluded), assistant has no sidebar source line, zero pre-Save chips', { quote, expectedVisible, nativeSelection: selection.text, source: dialog?.source, beforeChips: before.chips, editorChips: editor.composer.chips }, dialog?.aria === 'Comment on selection' && quote === expectedVisible && !quote.includes('\u200b') && !/x\^2/.test(quote) && dialog?.source === undefined && before.chips === 0 && editor.composer.chips === 0, { editor, selection, mathPoints });
      await screenshot('reviewerL-assistant-math-editor.png');
      const saved = await saveEditor('Assistant math note.');
      record('assistant-math-save', 'exactly one native draft chip after Save; zero chips before Save', { beforeChips: before.chips, editorChips: editor.composer.chips, afterChips: saved.after.chips }, before.chips === 0 && editor.composer.chips === 0 && saved.after.chips === 1, { before, saved });
      const copied = await copyDraft('assistant-math');
      const parsed = copied.ok && copied.ref ? parseRef(copied.text) : undefined;
      const ref = parsed?.ref;
      const refAttrs = ref ? attrs(ref) : {};
      const refQuote = ref ? tagText(ref, 'quote') : undefined;
      const refComment = ref ? tagText(ref, 'comment') : undefined;
      log(`ASSISTANT math savedRef=${json(ref)} attrs=${json(refAttrs)}`);
      record('assistant-math-ref', 'saved draft envelope has assistant response attribution, exact quote and note in this disposable session', { kind: parsed?.kind, messageId: refAttrs['message-id'], seq: refAttrs.seq, sessionId: refAttrs['session-id'], quote: refQuote, comment: refComment, expectedVisible }, parsed?.kind === 'response' && !!refAttrs['message-id'] && !!refAttrs.seq && refAttrs['session-id'] === activeSessionId && refQuote === expectedVisible && refComment === 'Assistant math note.', { refAttrs, refQuote, refComment });
      record('assistant-math-attribution', 'saved response message-id and seq match the persisted assistant/message event', { messageId: refAttrs['message-id'], seq: refAttrs.seq, eventMessageId: assistantEventInfo?.messageId, eventSeq: assistantEventInfo?.seq }, !!assistantEventInfo?.messageId && refAttrs['message-id'] === assistantEventInfo.messageId && String(refAttrs.seq) === String(assistantEventInfo.seq), { assistantEventInfo, refAttrs });
      await page.locator('[data-composer-chip="dsh-inline-comments"]').first().click();
      await page.waitForTimeout(400);
      const reopened = await readEditor();
      log(`ASSISTANT math reopen=${json(reopened)}`);
      await saveEditor('Assistant math note edited.');
      const edited = await copyDraft('assistant-math-edited');
      const editedParsed = edited.ok && edited.ref ? parseRef(edited.text) : undefined;
      const editedRef = editedParsed?.ref;
      const editedAttrs = editedRef ? attrs(editedRef) : {};
      record('assistant-math-reopen-edit', 'chip reopens Edit comment with quote/note and Save replaces one chip/ref', { reopen: reopened.dialogs[0], chips: reopened.composer.chips, editedComment: editedRef ? tagText(editedRef, 'comment') : undefined, editedMessageId: editedAttrs['message-id'], editedSeq: editedAttrs.seq, editedChips: (await composerState()).chips }, reopened.dialogs[0]?.aria === 'Edit comment' && reopened.dialogs[0]?.quote === expectedVisible && reopened.dialogs[0]?.textarea === 'Assistant math note.' && reopened.composer.chips === 1 && editedParsed?.kind === 'response' && tagText(editedRef, 'comment') === 'Assistant math note edited.' && editedAttrs['message-id'] === refAttrs['message-id'] && editedAttrs.seq === refAttrs.seq && (await composerState()).chips === 1, { reopened, editedAttrs });
      const cleared = await clearComposer();
      record('assistant-math-clear', 'draft cleared after assistant math check, no comment sent', { chips: cleared.chips, text: cleared.text, promptRequests: promptRequests.length }, cleared.chips === 0 && (cleared.text || '').trim() === '', { cleared });
    }
  }

  // ---- assistant file chips positive ----
  await assistantChipPositive('inline', 'Assistant math note.');
  await assistantChipPositive('relative', 'Assistant relative chip note.');

  // ---- assistant plain text (prior intent) ----
  await resetSelection();
  const plainPoints = await pointsFor({ container: ASSISTANT_ROW, startText: 'Math', endText: 'Math', endOffset: 4 });
  log(`ASSISTANT plain points=${json(plainPoints)}`);
  if (plainPoints.error) record('assistant-plain-add', 'Add for plain assistant text', plainPoints, false, plainPoints);
  else {
    await dragSelect(plainPoints);
    const plainSelection = await selectionInfo({ math: '[data-chat-flow-kind="assistant-step"] .katex' });
    const plainPopup = await waitForAdd(3000);
    log(`ASSISTANT plain selection=${json(plainSelection)} popup=${json(plainPopup)}`);
    const expectedPlain = plainSelection.text.trim();
    record('assistant-plain-add', 'one Add for plain assistant text not intersecting math', { selection: plainSelection.text, expectedPlain, popup: plainPopup || null, intersectsMath: plainSelection.intersects?.math }, !!expectedPlain && plainSelection.intersects?.math === false && !!plainPopup, { plainPoints, plainSelection, plainPopup });
    if (plainPopup) {
      const plainEditor = await clickAddAndReadEditor();
      const dialog = plainEditor.dialogs[0];
      record('assistant-plain-editor', 'plain assistant editor quote unchanged native text, no source line', { quote: dialog?.quote, source: dialog?.source, expectedPlain }, dialog?.aria === 'Comment on selection' && dialog?.quote === expectedPlain && dialog?.source === undefined, plainEditor);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
    }
  }

  // ---- assistant rendered link (INT-004 prior behavior) ----
  await resetSelection();
  const linkPoints = await pointsFor({ container: ASSISTANT_ROW, startText: 'and', endText: 'DeepSeek', endOffset: 8 });
  log(`ASSISTANT link points=${json(linkPoints)}`);
  if (linkPoints.error) record('assistant-link-add', 'Add for assistant rendered link', linkPoints, false, linkPoints);
  else {
    await dragSelect(linkPoints);
    const linkSelection = await selectionInfo({ anchor: `[data-chat-flow-kind="assistant-step"] a[href="${TARGET_LINK}"]`, glyph: `[data-chat-flow-kind="assistant-step"] a[href="${TARGET_LINK}"] > svg` });
    const linkPopup = await waitForAdd(3000);
    log(`ASSISTANT link selection=${json(linkSelection)} popup=${json(linkPopup)}`);
    const expectedLink = linkSelection.text.trim();
    record('assistant-link-add', 'one Add near visible text for assistant rendered link selection (INT-004 regression)', { selection: linkSelection.text, expectedLink, popup: linkPopup || null, intersectsAnchor: linkSelection.intersects?.anchor, intersectsGlyph: linkSelection.intersects?.glyph }, !!expectedLink && linkSelection.intersects?.anchor === true && linkSelection.intersects?.glyph === true && !!linkPopup, { linkPoints, linkSelection, linkPopup });
    if (linkPopup) {
      const linkEditor = await clickAddAndReadEditor();
      const dialog = linkEditor.dialogs[0];
      record('assistant-link-editor', 'rendered link editor quote native, no source line', { quote: dialog?.quote, source: dialog?.source, expectedLink }, dialog?.aria === 'Comment on selection' && dialog?.quote === expectedLink && dialog?.source === undefined, linkEditor);
      const saved = await saveEditor('Assistant link note.');
      const copied = await copyDraft('assistant-link');
      const parsed = copied.ok && copied.ref ? parseRef(copied.text) : undefined;
      const ref = parsed?.ref;
      const refAttrs = ref ? attrs(ref) : {};
      record('assistant-link-save-ref', 'rendered link draft saves one response ref with exact quote and same assistant message-id/seq', { kind: parsed?.kind, messageId: refAttrs['message-id'], seq: refAttrs.seq, quote: ref ? tagText(ref, 'quote') : undefined, comment: ref ? tagText(ref, 'comment') : undefined, chips: (await composerState()).chips, beforeChips: saved.before.chips }, parsed?.kind === 'response' && tagText(ref, 'quote') === expectedLink && tagText(ref, 'comment') === 'Assistant link note.' && refAttrs['message-id'] === assistantEventInfo?.messageId && String(refAttrs.seq) === String(assistantEventInfo?.seq) && (await composerState()).chips === 1 && saved.before.chips === 0, { refAttrs, parsed });
      await page.locator('[data-composer-chip="dsh-inline-comments"]').first().click();
      await page.waitForTimeout(400);
      const reopened = await readEditor();
      await saveEditor('Assistant link note edited.');
      const edited = await copyDraft('assistant-link-edited');
      const editedParsed = edited.ok && edited.ref ? parseRef(edited.text) : undefined;
      const editedRef = editedParsed?.ref;
      record('assistant-link-reopen-edit', 'chip reopens Edit comment and Save replaces one chip/ref', { reopen: reopened.dialogs[0], chips: reopened.composer.chips, editedComment: editedRef ? tagText(editedRef, 'comment') : undefined, editedChips: (await composerState()).chips }, reopened.dialogs[0]?.aria === 'Edit comment' && reopened.dialogs[0]?.quote === expectedLink && reopened.dialogs[0]?.textarea === 'Assistant link note.' && reopened.composer.chips === 1 && editedParsed?.kind === 'response' && tagText(editedRef, 'comment') === 'Assistant link note edited.' && (await composerState()).chips === 1, { reopened });
      const cleared = await clearComposer();
      record('assistant-link-clear', 'composer cleared after assistant link check', { chips: cleared.chips, text: cleared.text }, cleared.chips === 0 && (cleared.text || '').trim() === '', { cleared });
    }
  }
}

async function assistantChipPositive(kind, note) {
  await resetSelection();
  const prefix = `assistant-chip-${kind}`;
  const points = await pointsForChip({ container: ASSISTANT_ROW, kind });
  log(`ASSISTANT chip-${kind} points=${json(points)}`);
  if (points.error) {
    record(`${prefix}-add`, `one Add near visible text for assistant ${kind} file chip`, points, false, points);
    return;
  }
  let dragPoints = points;
  let combinedSelection = false;
  if (kind === 'relative') {
    // Start in the text before the inline-code chip so the mouse-down is outside every chip button
    // (a drag whose down/up both land on the file-link button is treated as a click and collapses).
    const combined = await pointsFor({ container: ASSISTANT_ROW, startText: ' in ', startOffset: 1, endText: points.label, endOffset: points.label.length });
    log(`ASSISTANT chip-relative combinedPoints=${json(combined)}`);
    if (!combined.error) { dragPoints = combined; combinedSelection = true; }
  }
  await dragSelect(dragPoints);
  const chipSelector = kind === 'inline' ? '[data-chat-flow-kind="assistant-step"] code > button' : '[data-chat-flow-kind="assistant-step"] button[class*="_fileLink_"]';
  const selection = await selectionInfo({ chip: chipSelector, math: '[data-chat-flow-kind="assistant-step"] .katex' });
  const popup = await waitForAdd(3000);
  const near = popupNearSelection(popup, selection);
  const expectedQuote = combinedSelection ? (selection.intersects?.math ? (selection.projectedText ?? selection.visibleText ?? selection.text).trim() : selection.text.trim()) : points.label;
  log(`ASSISTANT chip-${kind} selection=${json(selection)} popup=${json(popup)} label=${json(points.label)} expectedQuote=${json(expectedQuote)}`);
  record(`${prefix}-add`, `one Add near visible text after real drag across ${kind} file chip; selection includes the chip`, { selection: selection.text, visibleText: selection.visibleText, projectedText: selection.projectedText, label: points.label, expectedQuote, chipTag: points.chipTag, chipClass: points.chipClass, inCode: points.inCode, title: points.chipTitle, ariaLabel: points.chipAriaLabel, startKind: points.startKind, combinedSelection, popup: popup || null, near, intersectsChip: selection.intersects?.chip }, !!selection.text.trim() && selection.intersects?.chip === true && !!popup && near && (kind !== 'inline' || points.inCode === true) && (kind !== 'relative' || points.inCode === false) && (!combinedSelection || selection.projectedText?.trim().includes(points.label)), { points, dragPoints, selection, popup });
  if (!popup) return;
  const before = await composerSnapshot(`${prefix}-before-add`);
  const editor = await clickAddAndReadEditor();
  const dialog = editor.dialogs[0];
  log(`ASSISTANT chip-${kind} editor=${json(editor)} expectedQuote=${json(expectedQuote)}`);
  record(`${prefix}-editor`, `${kind} file-chip editor quote equals expected visible text and includes the exact chip label, assistant has no source line, zero pre-Save chips`, { quote: dialog?.quote, expectedQuote, label: points.label, combinedSelection, source: dialog?.source, beforeChips: before.chips, editorChips: editor.composer.chips }, dialog?.aria === 'Comment on selection' && dialog?.quote === expectedQuote && dialog?.source === undefined && before.chips === 0 && editor.composer.chips === 0 && (kind !== 'relative' || dialog?.quote?.includes(points.label)), { editor, selection, points });
  if (kind === 'inline') await screenshot('reviewerL-assistant-chip-editor.png');
  const saved = await saveEditor(note);
  record(`${prefix}-save`, `exactly one native draft chip after Save for ${kind} chip; zero before Save`, { beforeChips: before.chips, editorChips: editor.composer.chips, afterChips: saved.after.chips }, before.chips === 0 && editor.composer.chips === 0 && saved.after.chips === 1, { before, saved });
  const copied = await copyDraft(prefix);
  const parsed = copied.ok && copied.ref ? parseRef(copied.text) : undefined;
  const ref = parsed?.ref;
  const refAttrs = ref ? attrs(ref) : {};
  const refQuote = ref ? tagText(ref, 'quote') : undefined;
  const refComment = ref ? tagText(ref, 'comment') : undefined;
  log(`ASSISTANT chip-${kind} savedRef=${json(ref)} attrs=${json(refAttrs)}`);
  record(`${prefix}-ref`, `${kind} file-chip draft envelope has assistant response attribution, expected visible quote including the chip label and note`, { kind: parsed?.kind, messageId: refAttrs['message-id'], seq: refAttrs.seq, sessionId: refAttrs['session-id'], quote: refQuote, comment: refComment, expectedQuote, label: points.label, eventMessageId: assistantEventInfo?.messageId, eventSeq: assistantEventInfo?.seq }, parsed?.kind === 'response' && !!refAttrs['message-id'] && !!refAttrs.seq && refAttrs['session-id'] === activeSessionId && refQuote === expectedQuote && refComment === note && refAttrs['message-id'] === assistantEventInfo?.messageId && String(refAttrs.seq) === String(assistantEventInfo?.seq), { refAttrs, refQuote, refComment });
  await page.locator('[data-composer-chip="dsh-inline-comments"]').first().click();
  await page.waitForTimeout(400);
  const reopened = await readEditor();
  await saveEditor(`${note} edited.`);
  const edited = await copyDraft(`${prefix}-edited`);
  const editedParsed = edited.ok && edited.ref ? parseRef(edited.text) : undefined;
  const editedRef = editedParsed?.ref;
  const editedAttrs = editedRef ? attrs(editedRef) : {};
  record(`${prefix}-reopen-edit`, `${kind} chip reopens Edit comment with expected quote/note and Save replaces one chip/ref`, { reopen: reopened.dialogs[0], chips: reopened.composer.chips, editedComment: editedRef ? tagText(editedRef, 'comment') : undefined, editedMessageId: editedAttrs['message-id'], editedSeq: editedAttrs.seq, editedChips: (await composerState()).chips }, reopened.dialogs[0]?.aria === 'Edit comment' && reopened.dialogs[0]?.quote === expectedQuote && reopened.dialogs[0]?.textarea === note && reopened.composer.chips === 1 && editedParsed?.kind === 'response' && tagText(editedRef, 'comment') === `${note} edited.` && editedAttrs['message-id'] === refAttrs['message-id'] && editedAttrs.seq === refAttrs.seq && (await composerState()).chips === 1, { reopened, editedAttrs });
  const cleared = await clearComposer();
  record(`${prefix}-clear`, `composer cleared after ${kind} chip check`, { chips: cleared.chips, text: cleared.text, promptRequests: promptRequests.length }, cleared.chips === 0 && (cleared.text || '').trim() === '', { cleared });
}

// ---------- sidebar preview tests ----------
async function previewMathProbe(id, description, points, options = {}) {
  await resetSelection();
  if (points.error) { record(`${id}-add`, `${description}: one Add near selected math`, points, false, points); return; }
  await dragSelect(points);
  const selection = await selectionInfo({ math: '[data-document-markdown] .katex', display: '[data-document-markdown] .katex-display' });
  const popup = await waitForAdd(3000);
  const expected = selection.projectedText;
  const near = popupNearSelection(popup, selection);
  log(`PREVIEW ${id} selection=${json(selection)} popup=${json(popup)}`);
  record(`${id}-add`, `${description}: one Add near selected math text, source preview Markdown`, { selection: selection.text, visibleText: selection.visibleText, projectedText: selection.projectedText, popup: popup || null, near, intersectsMath: selection.intersects?.math }, !!selection.text.trim() && selection.intersects?.math === true && !!popup && near, { points, selection, popup });
  if (!popup) return;
  const before = await composerSnapshot(`${id}-before-add`);
  const editor = await clickAddAndReadEditor();
  const dialog = editor.dialogs[0];
  const quote = dialog?.quote;
  const exact = quote === expected;
  const normalized = typeof quote === 'string' && typeof expected === 'string' && quote.replace(/\s+/g, ' ') === expected.replace(/\s+/g, ' ');
  const quoteOk = options.whitespaceTolerant ? normalized : exact;
  log(`PREVIEW ${id} editor=${json(editor)} expected=${json(expected)}`);
  record(`${id}-editor`, `${description}: simplified visible quote (hidden MathML/U+200B excluded) and filename-only source`, { quote, source: dialog?.source, expected, nativeSelection: selection.text, exact, normalized, beforeChips: before.chips, editorChips: editor.composer.chips }, dialog?.aria === 'Comment on selection' && quoteOk && dialog?.source === 'Source: README.md' && before.chips === 0 && editor.composer.chips === 0, { editor, selection, native: selection.text, points });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await resetSelection();
}

async function previewMathTests() {
  await ensureFilesSidebar();
  const preview = await openFixtureFile('README.md', 'markdown');
  if (!preview || !preview.kind.endsWith('/markdown')) {
    record('preview-readme-open', 'README.md rendered Markdown preview ready', preview, false, preview);
    return;
  }
  record('preview-readme-open', 'README.md rendered Markdown preview ready', preview, true, preview);
  await screenshot('reviewerL-preview-readme.png');
  const previewDom = await page.evaluate(() => {
    const root = document.querySelector('[data-document-markdown]');
    if (!root) return { rootPresent: false };
    return {
      rootPresent: true,
      katex: root.querySelectorAll('.katex').length,
      displays: root.querySelectorAll('.katex-display').length,
      mathml: root.querySelectorAll('.katex-mathml').length,
      html: root.querySelectorAll('.katex-html').length,
      katexSvgs: root.querySelectorAll('.katex-html svg').length,
      fileMentionButtons: root.querySelectorAll('button[class*="_fileMention_"], button[class*="_fileLink_"]').length,
      codeButtons: root.querySelectorAll('code > button').length,
      links: [...root.querySelectorAll('a[href]')].map(a => ({ href: a.getAttribute('href'), text: a.innerText })),
      headings: [...root.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => h.innerText),
      lists: root.querySelectorAll('li').length,
      tables: root.querySelectorAll('table').length,
      blockquotes: root.querySelectorAll('blockquote').length,
      images: root.querySelectorAll('img').length,
      codeBanners: root.querySelectorAll('[data-code-block-banner]').length,
      brs: root.querySelectorAll('br').length,
      text: (root.innerText || '').slice(0, 600),
    };
  });
  log(`PREVIEW_DOM ${json(previewDom)}`);
  record('preview-rendered-math-present', 'README preview renders inline and display math', { katex: previewDom.katex, displays: previewDom.displays, mathml: previewDom.mathml, html: previewDom.html }, previewDom.rootPresent && previewDom.katex > 0 && previewDom.displays > 0, previewDom);
  record('preview-no-file-chips', 'sidebar Markdown preview renders no file-path chips (preview chip positive is N/A)', { fileMentionButtons: previewDom.fileMentionButtons, codeButtons: previewDom.codeButtons, note: 'No preview file chip is rendered by the pinned preview; a chip negative is not required and no chip tolerance is added there.' }, previewDom.fileMentionButtons === 0 && previewDom.codeButtons === 0, previewDom);

  // ---- inline math positive with Save/chip/reopen/edit ----
  await resetSelection();
  const inlinePoints = await pointsFor({ container: '[data-document-markdown]', startText: 'Inline', endText: 'with', endOffset: 4 });
  log(`PREVIEW inline math points=${json(inlinePoints)}`);
  if (inlinePoints.error) {
    record('preview-math-inline-add', 'one Add near rendered inline math', inlinePoints, false, inlinePoints);
  } else {
    await dragSelect(inlinePoints);
    const selection = await selectionInfo({ math: '[data-document-markdown] .katex' });
    const popup = await waitForAdd(3000);
    const expectedQuote = selection.projectedText;
    const near = popupNearSelection(popup, selection);
    log(`PREVIEW inline math selection=${json(selection)} popup=${json(popup)}`);
    record('preview-math-inline-add', 'one Add near rendered inline math after real pointer drag', { selection: selection.text, visibleText: selection.visibleText, projectedText: selection.projectedText, popup: popup || null, near, intersectsMath: selection.intersects?.math }, !!selection.text.trim() && selection.intersects?.math === true && !!popup && near, { inlinePoints, selection, popup });
    if (!popup) {
      record('preview-math-inline-editor', 'editor simplified visible quote/source', { popup: null, expectedQuote }, false, { selection });
    } else {
      await screenshot('reviewerL-preview-math-add.png');
      const before = await composerSnapshot('preview-math-inline-before-add');
      const editor = await clickAddAndReadEditor();
      const dialog = editor.dialogs[0];
      const quote = dialog?.quote;
      log(`PREVIEW inline math editor=${json(editor)} expected=${json(expectedQuote)} native=${json(selection.text)}`);
      record('preview-math-inline-editor', 'editor quote equals simplified visible text (hidden MathML/U+200B excluded), Source: README.md, zero pre-Save chips', { quote, expectedQuote, nativeSelection: selection.text, source: dialog?.source, beforeChips: before.chips, editorChips: editor.composer.chips }, dialog?.aria === 'Comment on selection' && quote === expectedQuote && !quote.includes('\u200b') && !/x\^2/.test(quote) && dialog?.source === 'Source: README.md' && before.chips === 0 && editor.composer.chips === 0, { editor, selection, inlinePoints });
      await screenshot('reviewerL-preview-math-editor.png');
      const saved = await saveEditor('Preview math note.');
      record('preview-math-inline-save', 'exactly one native draft chip after Save; zero before Save', { beforeChips: before.chips, editorChips: editor.composer.chips, afterChips: saved.after.chips }, before.chips === 0 && editor.composer.chips === 0 && saved.after.chips === 1, { before, saved });
      const copied = await copyDraft('preview-math-inline');
      const parsed = copied.ok && copied.ref ? parseRef(copied.text) : undefined;
      const ref = parsed?.ref;
      const refAttrs = ref ? attrs(ref) : {};
      const source = ref ? sourceOf(ref) : undefined;
      const refQuote = ref ? tagText(ref, 'quote') : undefined;
      log(`PREVIEW inline math savedRef=${json(ref)} attrs=${json(refAttrs)} source=${json(source)}`);
      record('preview-math-inline-ref', 'saved sidebar v2 ref with filename-only Markdown source (no line attributes), exact quote and note', { kind: parsed?.kind, version: refAttrs.version, sessionId: refAttrs['session-id'], source, quote: refQuote, comment: ref ? tagText(ref, 'comment') : undefined, expectedQuote }, parsed?.kind === 'sidebar' && refAttrs.version === '2' && refAttrs['session-id'] === activeSessionId && source?.value === 'README.md' && /renderer="markdown"/.test(source?.attrs || '') && /file-kind="filename"/.test(source?.attrs || '') && !/first-line|last-line/.test(source?.attrs || '') && refQuote === expectedQuote && tagText(ref, 'comment') === 'Preview math note.', { refAttrs, source, refQuote });
      await page.locator('[data-composer-chip="dsh-inline-comments"]').first().click();
      await page.waitForTimeout(400);
      const reopened = await readEditor();
      await saveEditor('Preview math note edited.');
      const edited = await copyDraft('preview-math-inline-edited');
      const editedParsed = edited.ok && edited.ref ? parseRef(edited.text) : undefined;
      const editedRef = editedParsed?.ref;
      const editedSource = editedRef ? sourceOf(editedRef) : undefined;
      record('preview-math-inline-reopen-edit', 'chip reopens Edit comment with quote/filename source and Save replaces one chip/ref', { reopen: reopened.dialogs[0], chips: reopened.composer.chips, editedComment: editedRef ? tagText(editedRef, 'comment') : undefined, editedSource, editedChips: (await composerState()).chips }, reopened.dialogs[0]?.aria === 'Edit comment' && reopened.dialogs[0]?.quote === expectedQuote && reopened.dialogs[0]?.source === 'Source: README.md' && reopened.dialogs[0]?.textarea === 'Preview math note.' && reopened.composer.chips === 1 && editedParsed?.kind === 'sidebar' && tagText(editedRef, 'comment') === 'Preview math note edited.' && editedSource?.value === 'README.md' && (await composerState()).chips === 1, { reopened, editedSource });
      const cleared = await clearComposer();
      record('preview-math-inline-clear', 'composer cleared after preview math check, no comment sent', { chips: cleared.chips, text: cleared.text, promptRequests: promptRequests.length }, cleared.chips === 0 && (cleared.text || '').trim() === '', { cleared });
    }
  }

  // ---- display math positive (real drag inside rendered display math) ----
  const displayPoints = await pointsFor({ container: '[data-document-markdown]', startText: 'Display', endText: 'After display math words.', endOffset: 25 });
  log(`PREVIEW display math points=${json(displayPoints)}`);
  await previewMathProbe('preview-math-display', 'rendered display math between paragraphs', displayPoints);

  // ---- math constructs (\phantom, \pmb, \fcolorbox, \sqrt) ----
  const constructPoints = await pointsFor({ container: '[data-document-markdown]', startText: 'Phantom', endText: 'sqrt', endOffset: 4 });
  log(`PREVIEW constructs points=${json(constructPoints)}`);
  await previewMathProbe('preview-math-constructs', 'rendered math constructs (phantom/pmb/fcolorbox/sqrt)', constructPoints);

  // ---- math in heading/list/blockquote/table ----
  const headingPoints = await pointsFor({ container: '[data-document-markdown] h2', startText: 'Heading', endText: 'math', endOffset: 4 });
  await previewMathProbe('preview-math-heading', 'rendered Math in heading', headingPoints);
  const listPoints = await pointsFor({ container: '[data-document-markdown] li', startText: 'List', endText: 'math', endOffset: 4 });
  await previewMathProbe('preview-math-list', 'rendered Math in list item', listPoints);
  const blockquotePoints = await pointsFor({ container: '[data-document-markdown] blockquote', startText: 'Blockquote', endText: 'math', endOffset: 4 });
  await previewMathProbe('preview-math-blockquote', 'rendered Math in blockquote', blockquotePoints);
  const tablePoints = await pointsForKatex({ container: '[data-document-markdown]', selector: 'td', hasKatex: true, index: 0 });
  await previewMathProbe('preview-math-table', 'rendered Math in table cell', tablePoints);

  // ---- math fence, when the renderer renders it as math ----
  const displayCount = await page.evaluate(() => document.querySelectorAll('[data-document-markdown] .katex-display').length);
  log(`PREVIEW math fence displayCount=${displayCount}`);
  if (displayCount > 1) {
    const fencePoints = await pointsFor({ container: '[data-document-markdown]', startText: 'Math fence:', endText: 'after break.', endOffset: 12 });
    await previewMathProbe('preview-math-fence', 'rendered math fence and following line break', fencePoints);
  } else {
    const fenceAsCode = await page.evaluate(() => [...document.querySelectorAll('[data-document-markdown] pre')].map(p => p.innerText.slice(0, 200)));
    log(`N/A preview-math-fence displayCount=${displayCount} preBlocks=${json(fenceAsCode)}`);
  }

  // ---- <br> line break with math (structural whitespace tolerance per DEC-014) ----
  const brPoints = await pointsFor({ container: '[data-document-markdown]', startText: 'Line one', endText: 'after break.', endOffset: 12 });
  log(`PREVIEW br points=${json(brPoints)}`);
  await previewMathProbe('preview-math-br', 'rendered math across <br> line break', brPoints);

  // ---- negatives ----
  await resetSelection();
  const imagePoints = await pointsFor({ container: '[data-document-markdown]', startText: 'Image lead', endText: 'words after image.', endOffset: 18 });
  log(`NEGATIVE image points=${json(imagePoints)}`);
  if (imagePoints.error) record('negative-image', 'no Add/editor/chip for selection including Markdown image', imagePoints, false, imagePoints);
  else {
    await dragSelect(imagePoints);
    const imageSelection = await selectionInfo({ image: '[data-document-markdown] img' });
    const imagePopup = await waitForAdd(2500);
    const imageComposer = await composerState();
    log(`NEGATIVE image selection=${json(imageSelection)} popup=${json(imagePopup)} composer=${json(imageComposer)}`);
    record('negative-image', 'no Add/editor/chip for native selection including rendered Markdown image', { selection: imageSelection.text, intersectsImage: imageSelection.intersects?.image, popup: imagePopup || null, chips: imageComposer.chips, dialogs: imageComposer.dialogs }, imageSelection.text.trim().length > 0 && imageSelection.intersects?.image === true && imagePopup === undefined && imageComposer.chips === 0 && imageComposer.dialogs === 0, { imagePoints, imageSelection, imagePopup, imageComposer });
    if (imagePopup) { await page.keyboard.press('Escape'); }
  }
  await resetSelection();
  const codeToolbarPoints = await pointsFor({ container: '[data-document-markdown]', startText: 'ts', endText: '42', endOffset: 2 });
  log(`NEGATIVE code-toolbar points=${json(codeToolbarPoints)}`);
  if (codeToolbarPoints.error) record('negative-code-toolbar', 'no Add/editor/chip for selection including code-block toolbar', codeToolbarPoints, false, codeToolbarPoints);
  else {
    await dragSelect(codeToolbarPoints);
    const codeToolbarSelection = await selectionInfo({ banner: '[data-code-block-banner]', button: '[data-code-block-banner] button, [data-code-block-banner] [role="button"]' });
    const codeToolbarPopup = await waitForAdd(2500);
    const codeToolbarComposer = await composerState();
    log(`NEGATIVE code-toolbar selection=${json(codeToolbarSelection)} popup=${json(codeToolbarPopup)} composer=${json(codeToolbarComposer)}`);
    const hit = Object.values(codeToolbarSelection.intersects || {}).some(Boolean);
    record('negative-code-toolbar', 'no Add/editor/chip for native selection including code-block toolbar/banner', { selection: codeToolbarSelection.text, intersects: codeToolbarSelection.intersects, popup: codeToolbarPopup || null, chips: codeToolbarComposer.chips, dialogs: codeToolbarComposer.dialogs }, codeToolbarSelection.text.trim().length > 0 && hit && codeToolbarPopup === undefined && codeToolbarComposer.chips === 0 && codeToolbarComposer.dialogs === 0, { codeToolbarPoints, codeToolbarSelection, codeToolbarPopup, codeToolbarComposer });
    if (codeToolbarPopup) { await page.keyboard.press('Escape'); }
  }
  await resetSelection();
  await page.waitForTimeout(200);
  log('N/A negative-malformed-control: live preview has no form/foreign/malformed chip or math subtree to introduce without modifying the running app or product data; covered by offline I-006 allowlist negative fixtures; no synthetic DOM was injected.');
}

async function priorSidebarTests() {
  // Markdown non-link text.
  await resetSelection();
  const nonLinkPoints = await pointsFor({ container: '[data-document-markdown]', startText: 'surrounding', endText: 'words', endOffset: 5 });
  log(`PRIOR markdown nonlink points=${json(nonLinkPoints)}`);
  if (nonLinkPoints.error) record('prior-markdown-nonlink', 'Add for rendered Markdown non-link text with filename source', nonLinkPoints, false, nonLinkPoints);
  else {
    await dragSelect(nonLinkPoints);
    const selection = await selectionInfo({ anchor: '[data-document-markdown] a[href]', glyph: '[data-document-markdown] a[href] > svg' });
    const popup = await waitForAdd(3000);
    const expected = selection.text;
    log(`PRIOR markdown nonlink selection=${json(selection)} popup=${json(popup)}`);
    record('prior-markdown-nonlink-add', 'one Add for rendered Markdown non-link text, no link glyph intersection', { selection: selection.text, popup: popup || null, intersectsAnchor: selection.intersects?.anchor, intersectsGlyph: selection.intersects?.glyph }, !!selection.text.trim() && selection.intersects?.anchor === false && selection.intersects?.glyph === false && !!popup, { nonLinkPoints, selection, popup });
    if (popup) {
      const editor = await clickAddAndReadEditor();
      const dialog = editor.dialogs[0];
      record('prior-markdown-nonlink-editor', 'non-link rendered Markdown editor quote native, filename-only source', { quote: dialog?.quote, source: dialog?.source, expected }, dialog?.aria === 'Comment on selection' && dialog?.quote === expected && dialog?.source === 'Source: README.md', { editor, selection, nonLinkPoints });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
    }
  }

  // Markdown rendered link (INT-004 sidebar link regression).
  await resetSelection();
  const linkPoints = await pointsFor({ container: '[data-document-markdown]', startText: 'A ', endText: 'sits', endOffset: 4 });
  log(`PRIOR markdown link points=${json(linkPoints)}`);
  if (linkPoints.error) record('prior-markdown-link', 'Add for rendered Markdown link with filename source', linkPoints, false, linkPoints);
  else {
    await dragSelect(linkPoints);
    const selection = await selectionInfo({ anchor: '[data-document-markdown] a[href="https://www.deepseek.com/"]', glyph: '[data-document-markdown] a[href="https://www.deepseek.com/"] > svg' });
    const popup = await waitForAdd(3000);
    const expected = selection.text;
    log(`PRIOR markdown link selection=${json(selection)} popup=${json(popup)}`);
    record('prior-markdown-link-add', 'one Add for rendered Markdown link selection (INT-004 live regression)', { selection: selection.text, popup: popup || null, intersectsAnchor: selection.intersects?.anchor, intersectsGlyph: selection.intersects?.glyph }, !!selection.text.trim() && selection.intersects?.anchor === true && selection.intersects?.glyph === true && !!popup, { linkPoints, selection, popup });
    if (popup) {
      const editor = await clickAddAndReadEditor();
      const dialog = editor.dialogs[0];
      record('prior-markdown-link-editor', 'rendered Markdown link editor quote native and filename-only source', { quote: dialog?.quote, source: dialog?.source, expected }, dialog?.aria === 'Comment on selection' && dialog?.quote === expected && dialog?.source === 'Source: README.md', { editor, selection, linkPoints });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
    }
  }

  // Code preview.
  let preview = await openFixtureFile('code.ts', 'code');
  if (preview && preview.kind.endsWith('/code')) {
    await resetSelection();
    const codePoints = await pointsFor({ container: '[data-document-preview]', startText: 'alpha', endText: 'alpha', endOffset: 5 });
    let codeSelection = { text: '', intersects: {} }, codePopup;
    if (!codePoints.error) { await dragSelect(codePoints); codeSelection = await selectionInfo({}); codePopup = await waitForAdd(2500); }
    log(`PRIOR code selection=${json(codeSelection)} popup=${json(codePopup)}`);
    if (codeSelection.text.trim() && codePopup) {
      const codeEditor = await clickAddAndReadEditor();
      const dialog = codeEditor.dialogs[0];
      const expectedSource = `Source: ${FIXTURE_BASE}/code.ts:1`;
      record('prior-sidebar-code', 'Code preview Add, exact quote, workspace-relative source with line', { quote: dialog?.quote, source: dialog?.source, selection: codeSelection.text }, dialog?.quote === 'alpha' && dialog?.source === expectedSource, { codeSelection, codeEditor, expectedSource });
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    } else record('prior-sidebar-code', 'Code preview Add/source', { selection: codeSelection, popup: codePopup || null }, false, { codePoints, codeSelection, codePopup });
  } else record('prior-sidebar-code', 'Code preview ready', preview, false, preview);

  // Plain text preview.
  preview = await openFixtureFile('plain.txt', 'text');
  if (preview && preview.kind.endsWith('/text')) {
    await resetSelection();
    const plainPoints = await pointsFor({ container: '[data-document-preview]', startText: 'first', endText: 'first', endOffset: 5 });
    let plainSelection = { text: '', intersects: {} }, plainPopup;
    if (!plainPoints.error) { await dragSelect(plainPoints); plainSelection = await selectionInfo({}); plainPopup = await waitForAdd(2500); }
    log(`PRIOR plain selection=${json(plainSelection)} popup=${json(plainPopup)}`);
    if (plainSelection.text.trim() && plainPopup) {
      const plainEditor = await clickAddAndReadEditor();
      const dialog = plainEditor.dialogs[0];
      const expectedSource = `Source: ${FIXTURE_BASE}/plain.txt:1`;
      record('prior-sidebar-plain', 'Plain text preview Add, exact quote, workspace-relative source with line', { quote: dialog?.quote, source: dialog?.source, selection: plainSelection.text }, dialog?.quote === 'first' && dialog?.source === expectedSource, { plainSelection, plainEditor, expectedSource });
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    } else record('prior-sidebar-plain', 'Plain text preview Add/source', { selection: plainSelection, popup: plainPopup || null }, false, { plainPoints, plainSelection, plainPopup });
  } else record('prior-sidebar-plain', 'Plain text preview ready', preview, false, preview);

  // PDF text layer.
  preview = await openFixtureFile('report.pdf', 'pdf');
  if (preview && preview.kind.endsWith('/pdf')) {
    await resetSelection();
    const pdfPoints = await pointsFor({ container: '[data-pdf-preview] .textLayer', startText: 'second', endText: 'phrase now.', endOffset: 6 });
    let pdfSelection = { text: '', intersects: {} }, pdfPopup;
    if (!pdfPoints.error) { await dragSelect(pdfPoints, 800); pdfSelection = await selectionInfo({ pdf: '[data-pdf-preview]' }); pdfPopup = await waitForAdd(2500); }
    log(`PRIOR pdf points=${json(pdfPoints)} selection=${json(pdfSelection)} popup=${json(pdfPopup)}`);
    let pdfEditor;
    if (pdfPopup) {
      pdfEditor = await clickAddAndReadEditor().catch(() => undefined);
      log(`PRIOR pdf editor=${json(pdfEditor)}`);
      const pdfDialog = pdfEditor?.dialogs?.[0];
      record('prior-sidebar-pdf', 'PDF text-layer selection offers Add, exact quote and Source: report.pdf', { nativeSelection: pdfSelection.text, intersectsPdf: pdfSelection.intersects?.pdf, popup: pdfPopup || null, editor: pdfDialog ? { aria: pdfDialog.aria, quote: pdfDialog.quote, source: pdfDialog.source } : null }, !!pdfSelection.text.trim() && !!pdfPopup && pdfDialog?.quote === pdfSelection.text && pdfDialog?.source === 'Source: report.pdf', { pdfPoints, pdfSelection, pdfPopup, pdfEditor });
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    } else record('prior-sidebar-pdf', 'PDF text-layer selection offers Add with exact quote and Source: report.pdf', { nativeSelection: pdfSelection.text, intersectsPdf: pdfSelection.intersects?.pdf, popup: null }, false, { pdfPoints, pdfSelection, pdfPopup });
  } else record('prior-sidebar-pdf', 'PDF preview ready', preview, false, preview);

  // Office converted preview.
  preview = await openFixtureFile('report.docx', 'office');
  if (preview && preview.kind.endsWith('/office')) {
    await resetSelection();
    const officePoints = await pointsFor({ container: '[data-pdf-preview] .textLayer', startText: 'converted', endText: 'passage' });
    let officeSelection = { text: '', intersects: {} }, officePopup;
    if (!officePoints.error) { await dragSelect(officePoints, 800); officeSelection = await selectionInfo({ pdf: '[data-pdf-preview]' }); officePopup = await waitForAdd(2500); }
    log(`PRIOR office points=${json(officePoints)} selection=${json(officeSelection)} popup=${json(officePopup)}`);
    if (officePopup) {
      const officeEditor = await clickAddAndReadEditor().catch(() => undefined);
      log(`PRIOR office editor=${json(officeEditor)}`);
      const officeDialog = officeEditor?.dialogs?.[0];
      record('prior-sidebar-office', 'Office converted preview selection offers Add, exact quote and Source: report.docx', { nativeSelection: officeSelection.text, intersectsPdf: officeSelection.intersects?.pdf, popup: officePopup || null, editor: officeDialog ? { aria: officeDialog.aria, quote: officeDialog.quote, source: officeDialog.source } : null }, !!officeSelection.text.trim() && !!officePopup && officeDialog?.quote === officeSelection.text && officeDialog?.source === 'Source: report.docx', { officePoints, officeSelection, officePopup, officeEditor });
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    } else record('prior-sidebar-office', 'Office converted preview selection offers Add with exact quote and Source: report.docx', { nativeSelection: officeSelection.text, intersectsPdf: officeSelection.intersects?.pdf, popup: null }, false, { officePoints, officeSelection, officePopup });
  } else record('prior-sidebar-office', 'Office converted preview ready', preview, false, preview);
}

async function invalidationTests() {
  // Invalidation 1: switch file dismisses pending Add.
  const preview = await openFixtureFile('README.md', 'markdown');
  if (preview && preview.kind.endsWith('/markdown')) {
    await resetSelection();
    const invalidPoints = await pointsFor({ container: '[data-document-markdown]', startText: 'surrounding', endText: 'surrounding', endOffset: 10 });
    if (!invalidPoints.error) {
      await dragSelect(invalidPoints);
      const popupBefore = await waitForAdd(2500);
      log(`INVALIDATION switch-file popupBefore=${json(popupBefore)}`);
      await ensureFilesSidebar();
      if (!(await page.getByText('code.ts', { exact: true }).count())) { const dir = page.getByText(FIXTURE_BASE, { exact: true }).first(); if (await dir.count()) await dir.click(); }
      await page.getByText('code.ts', { exact: true }).first().click();
      await page.waitForTimeout(900);
      const popupAfter = await waitForAdd(500);
      const afterComposer = await composerState();
      record('invalidation-switch-file', 'pending Add dismissed when switching preview file; no editor/chip', { popupBefore: popupBefore || null, popupAfter: popupAfter || null, chips: afterComposer.chips, dialog: afterComposer.dialogs }, !!popupBefore && popupAfter === undefined && afterComposer.chips === 0 && afterComposer.dialogs === 0, { invalidPoints, popupAfter, afterComposer });
    } else record('invalidation-switch-file', 'pending Add dismissed when switching preview file', invalidPoints, false, invalidPoints);
  } else record('invalidation-switch-file', 'Markdown preview ready for switch-file invalidation', preview, false, preview);

  // Invalidation 2: collapsing/changing the native selection dismisses pending Add.
  const plain = await openFixtureFile('plain.txt', 'text');
  if (plain && plain.kind.endsWith('/text')) {
    await resetSelection();
    const selectionChangePoints = await pointsFor({ container: '[data-document-preview]', startText: 'first', endText: 'first', endOffset: 5 });
    let popupBefore;
    if (!selectionChangePoints.error) {
      await dragSelect(selectionChangePoints);
      popupBefore = await waitForAdd(2500);
      log(`INVALIDATION selection-change popupBefore=${json(popupBefore)}`);
      const previewLocator = page.locator('[data-document-preview]').first();
      const box = await previewLocator.boundingBox();
      if (box) await page.mouse.click(box.x + 20, box.y + 16);
      await page.waitForTimeout(500);
      const popupAfter = await waitForAdd(500);
      record('invalidation-selection-change', 'pending Add dismissed when native selection is collapsed/changed; no editor/chip', { popupBefore: popupBefore || null, popupAfter: popupAfter || null }, !!popupBefore && popupAfter === undefined, { selectionChangePoints, popupAfter });
    } else record('invalidation-selection-change', 'pending Add dismissed when selection changes', selectionChangePoints, false, selectionChangePoints);
  } else record('invalidation-selection-change', 'plain preview ready for selection-change invalidation', plain, false, plain);
}

async function cleanupSidebar() {
  try {
    await closeRightSidebarTabs();
    const collapse = page.locator('button[aria-label="Collapse right sidebar"]');
    if (await collapse.count() && await collapse.first().isVisible().catch(() => false)) { await collapse.first().click(); await page.waitForTimeout(250); }
    log('SIDEBAR previews closed and right sidebar collapsed');
  } catch (error) { log(`SIDEBAR cleanup warning ${String(error).slice(0, 300)}`); }
}

async function waitForAssistantReply(sentAt) {
  const timeout = 180000;
  const started = Date.now();
  let lastText = '', stableSince = 0, domState = undefined, running = undefined;
  while (Date.now() - started < timeout) {
    domState = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"]')];
      const link = document.querySelector('[data-chat-flow-kind="assistant-step"] a[href="https://www.deepseek.com/"]');
      const send = [...document.querySelectorAll('button')].map(b => ({ aria: b.getAttribute('aria-label'), disabled: b.disabled })).filter(b => /send|stop/i.test(b.aria || ''));
      const text = rows.map(row => row.innerText).join('\n').slice(0, 2000);
      return {
        rows: rows.length,
        math: document.querySelectorAll('[data-chat-flow-kind="assistant-step"] .katex').length,
        displays: document.querySelectorAll('[data-chat-flow-kind="assistant-step"] .katex-display').length,
        codeChips: document.querySelectorAll('[data-chat-flow-kind="assistant-step"] code > button').length,
        linkChips: document.querySelectorAll('[data-chat-flow-kind="assistant-step"] button[class*="_fileLink_"]').length,
        link: !!link, linkText: link?.innerText || '', text, send,
      };
    });
    if (domState.math > 0 && domState.codeChips > 0 && domState.link) {
      if (domState.text === lastText) { if (!stableSince) stableSince = Date.now(); }
      else { stableSince = 0; lastText = domState.text; }
      if (stableSince && Date.now() - stableSince > 2000) {
        const list = await sessionListItem(activeSessionId, 'wait-idle-session-list');
        running = list.item?.running;
        if (running === false) break;
      }
    } else { stableSince = 0; lastText = domState.text; }
    await page.waitForTimeout(500);
  }
  const completedAt = Date.now();
  return { domState, running, elapsedMs: sentAt ? completedAt - sentAt : null, completedAt };
}

let activeSessionId = '';
let sessionUsed = false;
let preExistingSessionIds = new Set();
let preExistingSessionsInfo = new Map();
let createdFreshSessionId = '';
let workspaceId = '';
let baselineProjection;
let assistantInfoBefore;
let reuseUnarchived = false;

async function main() {
  await openApp();
  record('served-plugin-loaded', 'browser loads the sealed worktree client bytes (no old 9e2ac115 bytes)', { comboHash: browserCombo.hash, expected: EXPECTED.combo, worktreeClientPresent: browserCombo.containsWorktree, oldClientPresent: browserCombo.containsOld, seen: browserCombo.seen }, browserCombo.seen && browserCombo.hash === EXPECTED.combo && browserCombo.containsWorktree && !browserCombo.containsOld, browserCombo);
  await chooseWorkspace();
  const preItems = await sessionListAll('pre-existing-session-list');
  preExistingSessionIds = new Set(preItems.map(item => item.sessionId));
  preExistingSessionsInfo = new Map(preItems.map(item => [item.sessionId, { blank: item.blank, cwd: item.cwd, title: item.projections?.values?.title, stats: item.projections?.values?.sessionStats }]));
  log(`SESSION preExistingCount=${preExistingSessionIds.size} totalItems=${preItems.length} workspace=${WORKSPACE}`);

  if (REUSE_SESSION_ID) {
    log(`REUSE_SESSION_NOTE session=${REUSE_SESSION_ID} prepared by the lead-authorized INS-010 chip-prompt interaction (reviewerL-chip-prompt.mjs); this runner makes 0 prompts in reuse mode and records no comment Send.`);
    const unarchived = await rpc('workspace/unarchiveSession', { request: { sessionId: REUSE_SESSION_ID } }, 'unarchive-reuse-session');
    reuseUnarchived = unarchived?.result?.ok === true;
    log(`SESSION reuse unarchive ok=${reuseUnarchived} archivedSetSize=${unarchived?.result?.value?.archivedSessionIds?.length} includes=${unarchived?.result?.value?.archivedSessionIds?.includes(REUSE_SESSION_ID)}`);
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(2500);
    await dismissNotice();
    await chooseWorkspace();
    const row = page.locator(`[role="treeitem"][data-row-key="session:${REUSE_SESSION_ID}"]`).first();
    await row.waitFor({ state: 'visible', timeout: 15000 });
    await row.click();
    await page.waitForTimeout(1500);
    const selected = await selectedSession();
    log(`SESSION reuse selected=${json(selected)}`);
    if (!selected || selected.id !== REUSE_SESSION_ID) throw new Error('reuse session not selected');
    activeSessionId = REUSE_SESSION_ID;
    sessionUsed = true;
    const projection = await sessionProjection(activeSessionId);
    log(`SESSION reuse projections turns=${projection?.sessionStats?.turns} steps=${projection?.sessionStats?.steps} title=${json(projection?.title)} modelSelection=${json(projection?.modelSelection)}`);
    await clipboardInit();
    const waited = await waitForAssistantReply(null);
    log(`SESSION reuse assistant dom=${json(waited.domState)} running=${waited.running} elapsedWaitMs=${waited.elapsedMs}`);
    baselineProjection = await sessionProjection(activeSessionId);
    record('reuse-session', 'reuse an already-prompted disposable session without a second model call', { activeSessionId, promptRequests: promptRequests.length, dom: waited.domState, running: waited.running, turns: baselineProjection?.sessionStats?.turns }, promptRequests.length === 0 && waited.domState?.math > 0 && waited.domState?.codeChips > 0, { waited });
  } else {
    const newButton = page.getByRole('button', { name: 'New session' }).first();
    const [createRequest] = await Promise.all([
      page.waitForRequest(req => req.url() === `${HOST}/api/session/create` && req.method() === 'POST', { timeout: 15000 }),
      newButton.click(),
    ]);
    let createBody;
    try { createBody = JSON.parse(createRequest.postData() || '{}'); } catch { createBody = {}; }
    workspaceId = createBody?.payload?.args?.request?.workspaceId;
    log(`SESSION workspaceId=${workspaceId}`);
    await page.waitForTimeout(800);
    if (!workspaceId) throw new Error('could not determine workspaceId from the New session RPC');
    const freshId = `session-${randomUUID()}`;
    const created = await rpc('session/create', { request: { workspaceId, sessionId: freshId } }, 'create-fresh-disposable-session');
    const createOk = created?.result?.ok === true && created?.result?.value?.sessionId === freshId;
    log(`SESSION fresh created=${freshId} ok=${createOk}`);
    if (!createOk) throw new Error('failed to create a fresh disposable session');
    createdFreshSessionId = freshId;
    await newButton.click();
    await page.waitForTimeout(1500);
    let selected = await selectedSession();
    log(`SESSION selectedAfterSecondNew=${json(selected)}`);
    if (!selected || selected.id !== freshId) {
      const row = page.locator(`[role="treeitem"][data-row-key="session:${freshId}"]`).first();
      if (await row.count()) { await row.waitFor({ state: 'visible', timeout: 15000 }); await row.click(); await page.waitForTimeout(1200); }
      selected = await selectedSession();
      log(`SESSION selectedAfterRowClick=${json(selected)}`);
    }
    if (!selected || selected.id !== freshId) {
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(2500);
      await dismissNotice();
      await chooseWorkspace();
      const row = page.locator(`[role="treeitem"][data-row-key="session:${freshId}"]`).first();
      await row.waitFor({ state: 'visible', timeout: 15000 });
      await row.click();
      await page.waitForTimeout(1200);
      selected = await selectedSession();
      log(`SESSION selectedAfterReload=${json(selected)}`);
    }
    if (!selected || selected.id !== freshId) throw new Error('fresh disposable session is not selected');
    activeSessionId = freshId;
    const { item } = await sessionListItem(freshId, 'fresh-session-item');
    const itemInfo = { id: item?.sessionId, blank: item?.blank, cwd: item?.cwd, running: item?.running, title: item?.projections?.values?.title, stats: item?.projections?.values?.sessionStats };
    log(`SESSION freshItem=${json(itemInfo)}`);
    if (!item || item.blank !== true || (item.projections?.values?.sessionStats?.turns ?? -1) !== 0 || item.cwd !== `/Users/rawhad/1_Projects/${WORKSPACE}`) throw new Error('fresh disposable session preconditions failed');
    record('fresh-disposable-session', 'a fresh blank disposable session is created and selected in the live app', itemInfo, true, itemInfo);
    await clipboardInit();
    const beforeSend = await composerSnapshot('before-prompt');
    if (beforeSend.chips !== 0 || (beforeSend.text || '').trim() !== '' || beforeSend.dialogs !== 0) {
      record('prompt-send', 'composer empty before the single authorized prompt', beforeSend, false, beforeSend);
      throw new Error('composer is not empty; refusing to send a prompt into a draft that may belong to the user');
    }
    const modelButton = page.locator('button[aria-label^="Select model"]').first();
    const modelInfo = { aria: await modelButton.getAttribute('aria-label').catch(() => null), text: await modelButton.innerText().catch(() => null) };
    log(`MODEL ${json(modelInfo)}`);
    const composer = page.locator('[contenteditable="true"]').first();
    await composer.click();
    await composer.fill(PROMPT);
    await page.waitForTimeout(300);
    const send = page.locator('button[aria-label="Send message"]').first();
    const sendEnabled = await send.isEnabled().catch(() => false);
    log(`PROMPT prepared enabled=${sendEnabled} text=${json((await composerState()).text)}`);
    if (!sendEnabled) throw new Error('Send message is disabled after filling the prompt');
    const sentAt = Date.now();
    await send.click();
    sessionUsed = true;
    log(`PROMPT sent at=${new Date(sentAt).toISOString()}`);
    const waited = await waitForAssistantReply(sentAt);
    log(`PROMPT wait completed running=${waited.running} elapsedMs=${waited.elapsedMs} dom=${json(waited.domState)}`);
    const promptEntry = promptRequests[0];
    record('prompt-response', 'single authorized model prompt produces an assistant reply with rendered inline math, inline-code file chip and DeepSeek link; no second prompt', { promptRequests: promptRequests.length, promptSessionId: promptEntry?.sessionId, promptRequestId: promptEntry?.requestId, promptRpcId: promptEntry?.rpcId, elapsedMs: waited.elapsedMs, running: waited.running, assistantRows: waited.domState?.rows, math: waited.domState?.math, displays: waited.domState?.displays, codeChips: waited.domState?.codeChips, linkChips: waited.domState?.linkChips, linkText: waited.domState?.linkText, responseText: waited.domState?.text }, promptRequests.length === 1 && waited.domState?.math > 0 && waited.domState?.codeChips > 0 && waited.domState?.link === true && waited.running === false, { domState: waited.domState, promptRequests: promptRequests.map(item => ({ at: new Date(item.at).toISOString(), method: item.method, requestId: item.requestId, rpcId: item.rpcId, sessionId: item.sessionId })), promptBody: PROMPT });
    record('prompt-target-disposable-session', 'the authorized prompt request targets the fresh disposable session', { promptSessionId: promptEntry?.sessionId, activeSessionId, requestId: promptEntry?.requestId, rpcId: promptEntry?.rpcId }, promptRequests.length === 1 && promptEntry?.sessionId === activeSessionId, { promptRequests: promptRequests.map(item => ({ sessionId: item.sessionId, requestId: item.requestId, rpcId: item.rpcId, content: item.content })) });
    assistantInfoBefore = await computeAssistantEventInfo();
    baselineProjection = await sessionProjection(activeSessionId);
    log(`SESSION afterResponse turns=${baselineProjection?.sessionStats?.turns} steps=${baselineProjection?.sessionStats?.steps} tokenUsage=${json(baselineProjection?.tokenUsage)} modelSelection=${json(baselineProjection?.modelSelection)} turnOutline=${json(baselineProjection?.turnOutline?.map(turn => ({ turn: turn.turn, seq: turn.seq, prompt: (turn.prompt || '').slice(0, 120), response: (turn.response || '').slice(0, 120) })))}`);
    record('prompt-model-call', 'single authorized model call recorded with model, timing and sanitized request/response ids', { promptRequests: promptRequests.length, sessionId: activeSessionId, requestId: promptEntry?.requestId, rpcId: promptEntry?.rpcId, modelSelection: baselineProjection?.modelSelection, sessionStats: baselineProjection?.sessionStats, tokenUsage: baselineProjection?.tokenUsage, assistantMessageId: assistantEventInfo?.messageId, assistantSeq: assistantEventInfo?.seq, provider: assistantEventInfo?.provider, model: assistantEventInfo?.model, responseId: assistantEventInfo?.responseId, elapsedMs: waited.elapsedMs }, promptRequests.length === 1 && !!assistantEventInfo?.messageId, { assistantEventInfo, promptEntry });
    await screenshot('reviewerL-assistant-response.png');
  }

  await assistantTests();
  await previewMathTests();
  await priorSidebarTests();
  await invalidationTests();

  const finalComposer = await composerSnapshot('final');
  const expectedPromptRequests = REUSE_SESSION_ID ? 0 : 1;
  record('single-prompt-no-comment-send', 'exactly the authorized prompt count, no comment message sent, draft chips cleared at end', { sessionPromptRequests: promptRequests.length, expectedPromptRequests, finalChips: finalComposer.chips, finalText: finalComposer.text, finalDialogs: finalComposer.dialogs, sessionIdsReferencedByRpc: [...referencedSessionIds] }, promptRequests.length === expectedPromptRequests && finalComposer.chips === 0 && (finalComposer.text || '').trim() === '' && finalComposer.dialogs === 0, { finalComposer, promptRequests: promptRequests.length, expectedPromptRequests });
  const endProjection = await sessionProjection(activeSessionId);
  record('no-extra-model-call', 'assistant turn/steps/token stats unchanged after all draft checks (comments were never sent)', { turnsBefore: baselineProjection?.sessionStats?.turns, turnsAfter: endProjection?.sessionStats?.turns, stepsBefore: baselineProjection?.sessionStats?.steps, stepsAfter: endProjection?.sessionStats?.steps, tokenUsageBefore: baselineProjection?.tokenUsage, tokenUsageAfter: endProjection?.tokenUsage, promptRequests: promptRequests.length, expectedPromptRequests }, JSON.stringify(baselineProjection?.sessionStats) === JSON.stringify(endProjection?.sessionStats) && JSON.stringify(baselineProjection?.tokenUsage) === JSON.stringify(endProjection?.tokenUsage) && promptRequests.length === expectedPromptRequests, { baselineStats: baselineProjection?.sessionStats, endStats: endProjection?.sessionStats, promptRequests: promptRequests.length, expectedPromptRequests });
  log(`SESSION afterTests turns=${endProjection?.sessionStats?.turns} steps=${endProjection?.sessionStats?.steps} promptRequests=${promptRequests.length}`);
  const otherSessionIds = [...referencedSessionIds].filter(id => id !== activeSessionId);
  const otherSessionMethods = Object.fromEntries(otherSessionIds.map(id => [id, [...(sessionIdMethods.get(id) || [])]]));
  const allowedBootstrapMethods = new Set(['session/create', 'commands/list', 'skills/list', 'session/modelCatalog', 'agentPresets/list', 'session/list', 'session/projections', 'session/page', 'session/search', 'session/title', 'session/status']);
  const otherSessionsOnlyBootstrap = otherSessionIds.every(id => (sessionIdMethods.get(id) || new Set()).size > 0 && [...(sessionIdMethods.get(id) || [])].every(method => allowedBootstrapMethods.has(method)));
  record('no-other-session-used', 'no session other than the disposable session is targeted by browser RPCs, except read-only app startup calls for workspace blanks (no prompt, file, preview, archive or other mutation)', { referencedSessionIds: [...referencedSessionIds], activeSessionId, otherSessionIds, otherSessionMethods, allowedBootstrapMethods: [...allowedBootstrapMethods] }, otherSessionsOnlyBootstrap, { rpcMethods: Object.fromEntries(rpcMethods), note: 'startup/reused workspace blanks are created/reused and read by the app before this runner chooses its fresh disposable session; they were never clicked for content, prompted, opened for files, or archived by this runner' });
  const consoleErrorLines = consoleErrors.filter(line => /^error:/.test(line));
  record('browser-diagnostics', 'no page errors, console errors, failed requests or non-local browser requests', { pageErrors: [...pageErrors], consoleErrors: [...consoleErrors], failedRequests: [...failedRequests], externalRequests: [...externalRequests], webSockets: [...webSockets], rpcMethods: Object.fromEntries(rpcMethods) }, pageErrors.length === 0 && consoleErrorLines.length === 0 && failedRequests.length === 0 && externalRequests.length === 0, { consoleErrorLines });
}

async function cleanup() {
  const ownsSession = sessionUsed || !!createdFreshSessionId || !!REUSE_SESSION_ID;
  const cleanupSessionId = activeSessionId || createdFreshSessionId || (reuseUnarchived ? REUSE_SESSION_ID : '');
  let finalChips = 'n/a';
  let pageCount = 0;
  try {
    const finalComposer = await composerState();
    finalChips = finalComposer.chips;
  } catch (error) { log(`CLEANUP composer-state warning ${String(error).slice(0, 300)}`); }
  try { await clearComposer(); } catch (error) { log(`CLEANUP composer warning ${String(error).slice(0, 300)}`); }
  try { await cleanupSidebar(); } catch (error) { log(`CLEANUP sidebar warning ${String(error).slice(0, 300)}`); }
  try {
    const clipboardNow = await readClipboard();
    if (clipboardNow.ok) {
      const isRef = /<dsh-(?:sidebar|response)-comment/.test(clipboardNow.text);
      if (isRef) { await writeClipboard(''); log('CLIPBOARD cleared test comment ref'); }
      else if (clipboardInitialKind !== 'unreadable' && clipboardNow.text === clipboardRestore) log('CLIPBOARD unchanged');
      else log('CLIPBOARD left unchanged (test runner did not own current content)');
    }
  } catch (error) { log(`CLEANUP clipboard warning ${String(error).slice(0, 300)}`); }
  try { pageCount = context.pages().length; } catch {}
  try { await page.waitForTimeout(300); } catch {}
  try { await browser.close(); log(`CLEANUP browserClosed=true pages=${pageCount}`); } catch (error) { log(`CLEANUP browser-close warning ${String(error).slice(0, 300)}`); }
  if (!KEEP_SESSION && cleanupSessionId && ownsSession) {
    try {
      const archived = await rpc('workspace/archiveSession', { request: { sessionId: cleanupSessionId } }, 'archive-session');
      const ok = archived?.result?.ok === true;
      const archivedIds = archived?.result?.value?.archivedSessionIds || [];
      const archivedIncludes = archivedIds.includes(cleanupSessionId);
      log(`CLEANUP archiveSession sessionId=${cleanupSessionId} ok=${ok} archivedIncludes=${archivedIncludes} archivedSetSize=${archivedIds.length} error=${json(archived?.result?.error || null)}`);
      record('cleanup-session-archived', 'disposable session is archived (host removal capability) and appears in the workspace archive set', { archivedIncludes, archivedSetSize: archivedIds.length, archiveOk: ok }, archivedIncludes, { note: 'the host has no hard-delete RPC; session/list returns the full known-session index even for archived rows, while workspace grouping surfaces hide archived sessions per the archive RPC contract' });
      const afterItems = await sessionListAll('post-cleanup-session-list');
      const remaining = new Set(afterItems.map(item => item.sessionId));
      const missing = [...preExistingSessionIds].filter(id => id !== cleanupSessionId && !remaining.has(id));
      const changed = [];
      for (const item of afterItems) {
        if (!preExistingSessionIds.has(item.sessionId)) continue;
        const before = preExistingSessionsInfo.get(item.sessionId);
        const after = { blank: item.blank, cwd: item.cwd, title: item.projections?.values?.title, stats: item.projections?.values?.sessionStats };
        if (JSON.stringify(before) !== JSON.stringify(after)) changed.push({ id: item.sessionId, before, after });
      }
      const blankWorkspaceChanged = changed.filter(item => item.before?.blank === true && item.before?.cwd === `/Users/rawhad/1_Projects/${WORKSPACE}`);
      log(`CLEANUP preExistingSessions=${preExistingSessionIds.size} totalItemsAfter=${afterItems.length} missingAfter=${missing.length} missingSample=${json(missing.slice(0, 5))} changedPreExisting=${changed.length} changedSample=${json(changed.slice(0, 5))} blankWorkspaceChanged=${blankWorkspaceChanged.length}`);
      record('cleanup-user-sessions-preserved', 'no pre-existing user session disappeared from session/list and pre-existing blank workspace sessions kept their stats/title', { preExistingCount: preExistingSessionIds.size, totalItemsAfter: afterItems.length, missingCount: missing.length, missingSample: missing.slice(0, 5), changedPreExistingCount: changed.length, blankWorkspaceChangedCount: blankWorkspaceChanged.length, changedSample: changed.slice(0, 5) }, missing.length === 0 && blankWorkspaceChanged.length === 0, { note: 'changedPreExisting may include the parent/session-agent activity concurrent with this run; this runner RPC-targeted only the disposable session and app bootstrap blanks' });
    } catch (error) { log(`CLEANUP archive warning ${String(error).slice(0, 300)}`); }
  } else if (activeSessionId && KEEP_SESSION) log(`CLEANUP session kept (KEEP_SESSION=1) sessionId=${activeSessionId}`);
  else if (activeSessionId) log(`CLEANUP session not owned (no prompt sent) sessionId=${activeSessionId}`);
  if (!KEEP_FIXTURE) {
    try { const removed = removeFixture(); log(`CLEANUP fixtureRemoved=${removed} path=${FIXTURE_DIR}`); } catch (error) { log(`CLEANUP fixture warning ${String(error).slice(0, 300)}`); }
  } else log(`CLEANUP fixture kept (KEEP_FIXTURE=1) path=${FIXTURE_DIR}`);
  log(`SUMMARY results=${results.length} pass=${results.filter(r => r.ok).length} fail=${results.filter(r => !r.ok).length}`);
  log(`SUMMARY promptRequests=${promptRequests.length} composerFinalChips=${finalChips}`);
}

let exitCode = 0;
try {
  await main();
} catch (error) {
  log(`ERROR ${error?.stack || String(error)}`);
  exitCode = 1;
} finally {
  try { await cleanup(); } catch (error) { log(`CLEANUP ERROR ${error?.stack || String(error)}`); exitCode = 1; }
  const failures = results.filter(result => !result.ok);
  if (failures.length) exitCode = 1;
  const summary = {
    startedAt: new Date().toISOString(), exitCode, promptRequests: promptRequests.length,
    results, pageErrors, consoleErrors, failedRequests, externalRequests,
    rpcMethods: Object.fromEntries(rpcMethods), rpcRequests, referencedSessionIds: [...referencedSessionIds],
    webSockets, browserCombo, browserVersion, nodeVersion: process.version,
    shell: { comboHash, rev, stateSha, specSha, head, state: status.split('\n'), diffstat: diffStat.split('\n'), pins, fixtureHashes, rootHash: sha256(html), appVersion: versionMatch?.[1], shellMatch: shellMatch?.[1] || null, shellInfo, worktreeClientSha, oldClientSha, oldClientPresent, worktreeClientPresent },
    activeSessionId, createdFreshSessionId, workspaceId, clipboardInitialKind, envNames: presentEnvNames,
    assistantEventInfo, preExistingSessionCount: preExistingSessionIds.size,
    promptRequestsSanitized: promptRequests.map(item => ({ at: new Date(item.at).toISOString(), method: item.method, requestId: item.requestId, rpcId: item.rpcId, sessionId: item.sessionId })),
  };
  writeFileSync(RESULTS_PATH, JSON.stringify(summary, null, 2));
  log(`SUMMARY wrote=${RESULTS_PATH} exitCode=${exitCode} fail=${failures.map(r => r.id).join(',') || 'none'}`);
  await browser.close().catch(() => undefined);
  process.exit(exitCode);
}
