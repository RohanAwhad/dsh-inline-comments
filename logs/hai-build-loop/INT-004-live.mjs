// INT-004 M1 I-008 (UC-024) live acceptance runner. Env-gated: never part of npm test.
// Usage:
//   INT004_LIVE=1 CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
//     /usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))(allow network-outbound (remote ip "localhost:*"))' \
//     node logs/hai-build-loop/INT-004-live.mjs
// Optional: INT004_LIVE_SESSION_ID (reuse an already-prompted disposable session, no second model call),
//           INT004_LIVE_KEEP_SESSION=1, INT004_LIVE_KEEP_FIXTURE=1, INT004_LIVE_FIXTURE_DIR, INT004_LIVE_LOG,
//           INT004_LIVE_RESULTS, INT004_LIVE_SHOTS, INT004_LIVE_COOKIE, INT004_LIVE_HOST, INT004_LIVE_WORKSPACE.
import { chromium } from '/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-004-rendered-links/.hai/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

if (process.env.INT004_LIVE !== '1') {
  console.log('INT004_LIVE is not set to 1; skipping I-008 live acceptance. No browser, host request, or model call was made.');
  process.exit(0);
}

const WORKTREE = process.cwd();
const HOST = process.env.INT004_LIVE_HOST || 'http://127.0.0.1:52233';
const WORKSPACE = process.env.INT004_LIVE_WORKSPACE || 'dsh_plugins';
const COOKIE_PATH = process.env.INT004_LIVE_COOKIE || '/tmp/opencode/dsh-int004-live/cookie.txt';
const FIXTURE_DIR = process.env.INT004_LIVE_FIXTURE_DIR || '/Users/rawhad/1_Projects/dsh_plugins/dsh-int004-live-fixtures-reviewerC';
const FIXTURE_BASE = path.basename(FIXTURE_DIR);
const LOG_PATH = path.resolve(process.env.INT004_LIVE_LOG || 'logs/hai-build-loop/INT-004/reviewerC-live.log');
const RESULTS_PATH = path.resolve(process.env.INT004_LIVE_RESULTS || 'logs/hai-build-loop/INT-004/reviewerC-live.json');
const SHOT_DIR = path.resolve(process.env.INT004_LIVE_SHOTS || 'logs/hai-build-loop/INT-004');
const REUSE_SESSION_ID = process.env.INT004_LIVE_SESSION_ID || '';
const KEEP_SESSION = process.env.INT004_LIVE_KEEP_SESSION === '1';
const KEEP_FIXTURE = process.env.INT004_LIVE_KEEP_FIXTURE === '1';
const PROMPT = 'Reply with exactly this Markdown and nothing else: Live check [DeepSeek](https://www.deepseek.com/).';
const TARGET_LINK = 'https://www.deepseek.com/';
const EXPECTED = {
  client: '1dfc894813584b9b55f2fe40759a8085768ad5cddc69b9b939947b43a4912400',
  combo: '57f959ea72367828fb1bd5468b1c331b9163151ec6ed4377ebe6eb4209c2ff8c',
  backup: '21f546983744761c7500d030739135af221e14510ddfbf767b41f2808d0eab98',
  state: 'c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5',
  spec: 'deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177',
};
const SOURCE_BACKUP = '/tmp/opencode/dsh-int004-live/source-client.backup.js';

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
const results = [];
const record = (id, expected, actual, ok, details) => {
  results.push({ id, expected, ok, actual, details });
  log(`RESULT ${ok ? 'PASS' : 'FAIL'} ${id} | expected=${json(expected)} | actual=${json(actual)}`);
  if (details !== undefined) log(`DETAIL ${id} ${json(details)}`);
};
const envNames = ['INT004_LIVE', 'INT004_LIVE_SESSION_ID', 'INT004_LIVE_KEEP_SESSION', 'INT004_LIVE_KEEP_FIXTURE', 'INT004_LIVE_FIXTURE_DIR', 'INT004_LIVE_LOG', 'INT004_LIVE_RESULTS', 'INT004_LIVE_SHOTS', 'INT004_LIVE_COOKIE', 'INT004_LIVE_HOST', 'INT004_LIVE_WORKSPACE', 'CHROME_BIN', 'npm_config_offline', 'npm_config_audit', 'npm_config_fund'];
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
async function sessionListItem(sessionId) {
  const body = await rpc('session/list', { _request: {} }, 'session-list');
  const items = body?.result?.value?.items || [];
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
  if (path.dirname(resolved) !== '/Users/rawhad/1_Projects/dsh_plugins' || !path.basename(resolved).startsWith('dsh-int004-live-fixtures-')) {
    throw new Error(`Refusing to manage unsafe fixture path: ${resolved}`);
  }
  return resolved;
}

async function ensureFixture() {
  const dir = safeFixturePath();
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'README.md'), `# Live fixture\n\nIntro text with a [DeepSeek link](https://www.deepseek.com/) and trailing words.\n\nA plain paragraph with selectable words.\n\n\`\`\`ts\nconst answer = 42;\n\`\`\`\n\nImage lead words before ![Pixel](pixel.png) words after image.\n\nLinked context [DeepSeek link](https://www.deepseek.com/) next to ![Pixel](pixel.png) control.\n`);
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
log(`START runner=${path.resolve(process.argv[1] || 'INT-004-live.mjs')} runnerSha256=${sha256(readFileSync(process.argv[1] || 'logs/hai-build-loop/INT-004-live.mjs'))}`);
log(`ENV names-present=${json(presentEnvNames)}`);
log(`ENV cwd=${WORKTREE} host=${HOST} workspace=${WORKSPACE} fixture=${FIXTURE_DIR} reuseSession=${REUSE_SESSION_ID || '(none)'} keepSession=${KEEP_SESSION} keepFixture=${KEEP_FIXTURE}`);

const stateSha = sha256(readFileSync(path.join(WORKTREE, '.hai/state.yaml')));
const specSha = sha256(readFileSync(path.join(WORKTREE, 'spec.md')));
const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: WORKTREE, encoding: 'utf8' }).trim();
const status = execFileSync('git', ['status', '--short', '--branch'], { cwd: WORKTREE, encoding: 'utf8' }).trim();
const diffStat = execFileSync('git', ['diff', '--stat'], { cwd: WORKTREE, encoding: 'utf8' }).trim();
let pins = '';
try { pins = execFileSync('shasum', ['-a', '256', '-c', 'logs/hai-spec-loop/INT-004/pins.sha256'], { cwd: WORKTREE, encoding: 'utf8' }).trim(); } catch (error) { pins = `FAILED: ${error.message}`; }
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
const backupBuf = existsSync(SOURCE_BACKUP) ? readFileSync(SOURCE_BACKUP) : Buffer.alloc(0);
const worktreeClientPresent = comboBuf.includes(worktreeClient);
const backupAbsent = backupBuf.length > 0 && !comboBuf.includes(backupBuf);
log(`SERVED combo status=${comboRes.status} sha256=${comboHash} expected=${comboHash === EXPECTED.combo} worktreeClientPresent=${worktreeClientPresent} backupPresent=${!backupAbsent} worktreeClientSha=${sha256(worktreeClient)} backupSha=${backupBuf.length ? sha256(backupBuf) : '(missing)'}`);
if (versionMatch) log(`SERVED appVersion=${versionMatch[1]}`);
if (shellMatch) {
  const shellPath = shellMatch[1].replace(/^\.\//, '');
  const shellRes = await httpFetch(`${HOST}/${shellPath}`);
  const shellBuf = Buffer.from(await shellRes.arrayBuffer());
  log(`SERVED shellPath=${shellPath} status=${shellRes.status} sha256=${sha256(shellBuf)} bytes=${shellBuf.length}`);
}
if (comboHash !== EXPECTED.combo || !worktreeClientPresent || !backupAbsent) throw new Error('served plugin is not the sealed worktree client; refusing live checks');
if (stateSha !== EXPECTED.state || specSha !== EXPECTED.spec) throw new Error('state/spec hashes do not match this review request');
log('PREFLIGHT served-plugin/state/spec verified');

const fixtureHashes = await ensureFixture();

// ---------- browser ----------
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--disable-dev-shm-usage'] });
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
const browserCombo = { seen: false, hash: '', containsWorktree: false, containsBackup: true, url: '' };
const comboPromise = page.waitForResponse(response => response.url().includes('dsh-inline-comments/client.js') && response.url().includes('plugins/??'), { timeout: 60000 }).catch(() => undefined);

page.on('pageerror', error => { pageErrors.push(String(error)); log(`PAGEERROR ${String(error).slice(0, 500)}`); });
page.on('console', message => { if (message.type() === 'error' || message.type() === 'warning') { const text = `${message.type()}: ${message.text().slice(0, 400)}`; consoleErrors.push(text); log(`CONSOLE ${text}`); } });
page.on('requestfailed', request => { const info = `${request.method()} ${request.url().slice(0, 300)} ${request.failure()?.errorText || ''}`; failedRequests.push(info); log(`REQUESTFAILED ${info}`); });
page.on('request', request => {
  const url = request.url();
  let parsedHost = '';
  try { parsedHost = new URL(url).host; } catch {}
  if (!url.startsWith(hostOrigin) && !url.startsWith('data:') && !url.startsWith('blob:') && !url.startsWith('dsh-resource:')) externalRequests.push(url.slice(0, 300));
  if (url.startsWith(`${HOST}/api/`)) {
    const method = url.slice(`${HOST}/api/`.length).split('?')[0];
    rpcMethods.set(method, (rpcMethods.get(method) || 0) + 1);
    let body = undefined;
    try { body = request.postData() ? JSON.parse(request.postData()) : undefined; } catch {}
    const entry = { method: request.method(), rpcMethod: body?.method || method, rpcId: body?.rpcId };
    rpcRequests.push(entry);
    if (body?.method === 'session/prompt') {
      const request = body.payload?.args?.request || {};
      promptRequests.push({ at: Date.now(), method: body.method, sessionId: request.sessionId, requestId: request.requestId, content: request.content });
      log(`PROMPT_REQUEST sessionPromptCount=${promptRequests.length} sessionId=${request.sessionId} requestId=${request.requestId}`);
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
      browserCombo.containsBackup = backupBuf.length > 0 && body.includes(backupBuf);
      log(`BROWSER_COMBO status=${comboResponse.status()} sha256=${browserCombo.hash} containsWorktree=${browserCombo.containsWorktree} containsBackup=${browserCombo.containsBackup}`);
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
  // The select-all used to read the draft would otherwise make the next chip click only collapse the selection.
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

// The right sidebar has a session "Files" panel and a separate workspace-files tool also titled "Files".
// Find the workspace tool by its content, then open the fixture directory only when aria-expanded is false.
async function ensureFilesSidebar() {
  const open = page.locator('button[aria-label="Open right sidebar"]');
  if (await open.count()) { await open.first().click(); await page.waitForTimeout(400); }
  const fixtureDirShown = async () => (await page.getByText(FIXTURE_BASE, { exact: true }).count()) > 0;
  if (await fixtureDirShown()) { log('SIDEBAR workspace-files already active'); return; }
  const fileTabs = page.locator('[role="tab"]').filter({ hasText: /^Files$/ });
  const fileTabsCount = await fileTabs.count();
  for (let index = 0; index < fileTabsCount; index++) {
    await fileTabs.nth(index).click();
    await page.waitForTimeout(600);
    if (await fixtureDirShown()) { log(`SIDEBAR workspace-files tab=${index + 1}/${fileTabsCount}`); return; }
  }
  const startTab = page.locator('[role="tab"]').filter({ hasText: /^Start$/ }).first();
  if (await startTab.count()) {
    await startTab.click();
    await page.waitForTimeout(350);
    const entry = page.locator('button, [role="button"]').filter({ hasText: /Workspace files/ }).first();
    if (await entry.count()) {
      await entry.click();
      await page.waitForTimeout(1000);
      if (await fixtureDirShown()) { log('SIDEBAR workspace-files opened from Start'); return; }
    }
  }
  log(`SIDEBAR workspace-files not found fileTabs=${fileTabsCount} startTab=${await page.locator('[role="tab"]').filter({ hasText: /^Start$/ }).count()}`);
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
      } else if (state.state === 'text') { log(`PREVIEW open file=${file} kind=${kind} state=${json(state)} waitMs=${Date.now() - started}`); return state; }
    }
    if (Date.now() - started > timeout) { log(`PREVIEW timeout file=${file} kind=${kind} last=${json(state)}`); return state; }
    await page.waitForTimeout(250);
  }
}

async function pointsFor({ container, anchorHref, anchorScope, startText, startOffset = 0, endText, endOffset }) {
  return await page.evaluate(({ container, anchorHref, anchorScope, startText, startOffset, endText, endOffset }) => {
    let root;
    if (anchorHref) {
      const scope = anchorScope ? document.querySelector(anchorScope) : document;
      const anchor = scope ? [...scope.querySelectorAll('a[href]')].find(a => a.getAttribute('href') === anchorHref) : null;
      if (!anchor) return { error: `anchor not found: ${anchorHref}` };
      root = anchor.closest('p, li, blockquote, h1, h2, h3, h4, h5, h6, td, th') || anchor.parentElement;
    } else {
      root = document.querySelector(container);
    }
    if (!root) return { error: `missing container ${container}` };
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
    const startRange = document.createRange(); startRange.setStart(startNode, startAt); startRange.setEnd(startNode, startAt + 1);
    const endRange = document.createRange(); endRange.setStart(endNode, endAt - 1); endRange.setEnd(endNode, endAt);
    const s = startRange.getBoundingClientRect(), e = endRange.getBoundingClientRect();
    const inAnchor = node => !!node.parentElement?.closest('a');
    return {
      start: { x: s.left + 2, y: s.top + s.height / 2, left: s.left, top: s.top, right: s.right, bottom: s.bottom },
      end: { x: e.right - 2, y: e.top + e.height / 2, left: e.left, top: e.top, right: e.right, bottom: e.bottom },
      startNode: startNode.data.slice(0, 120), endNode: endNode.data.slice(0, 120),
      startInAnchor: inAnchor(startNode), endInAnchor: inAnchor(endNode),
      startParent: startNode.parentElement?.tagName, endParent: endNode.parentElement?.tagName,
    };
  }, { container, anchorHref, anchorScope, startText, startOffset, endText, endOffset });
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
    return {
      text: selection ? selection.toString() : '',
      rangeCount: selection ? selection.rangeCount : 0,
      collapsed: selection ? selection.isCollapsed : null,
      rects,
      startContainer: range ? (range.startContainer.textContent || '').slice(0, 80) : null,
      endContainer: range ? (range.endContainer.textContent || '').slice(0, 80) : null,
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
  const box = selection.rects.reduce((union, rect) => union ? {
    left: Math.min(union.left, rect.left), top: Math.min(union.top, rect.top),
    right: Math.max(union.right, rect.right), bottom: Math.max(union.bottom, rect.bottom),
  } : { ...rect }, undefined);
  const horizontalGap = Math.max(0, popup.rect.left - box.right, box.left - popup.rect.right);
  const verticalGap = Math.max(0, popup.rect.top - box.bottom, box.top - popup.rect.bottom);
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
function tagText(ref, tag) { const match = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`).exec(ref); return match?.[1]; }
function sourceOf(ref) { const match = /<source\b([^>]*)>([^<]*)<\/source>/.exec(ref); return match ? { attrs: match[1], value: match[2] } : undefined; }

async function resetSelection() {
  await page.keyboard.press('Escape').catch(() => undefined);
  await page.waitForTimeout(100);
  // Click the (non-editable, non-control) preview path label to collapse a native selection.
  const preview = page.locator('[data-document-preview]').first();
  if (await preview.count()) {
    const box = await preview.boundingBox();
    if (box) await page.mouse.click(box.x + 20, box.y + 16);
  }
  await page.waitForTimeout(200);
}

// ---------- assistant tests ----------
async function assistantTests() {
  const rows = await page.evaluate(() => [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"]')].map(row => ({
    kind: row.getAttribute('data-chat-flow-kind'), key: row.getAttribute('data-chat-node-key'),
    links: [...row.querySelectorAll('a[href]')].map(a => ({ href: a.getAttribute('href'), text: a.innerText, svg: a.querySelector('svg')?.outerHTML.slice(0, 500) })),
    text: row.innerText.slice(0, 600),
  })));
  log(`ASSISTANT rows=${json(rows)}`);
  const targetRow = rows.find(row => row.links.some(link => link.href === TARGET_LINK));
  if (!targetRow) {
    record('assistant-response-link', 'assistant-step row with rendered link', { rows: rows.length }, false);
    return;
  }
  const anchorInfo = targetRow.links.find(link => link.href === TARGET_LINK);
  log(`ASSISTANT target key=${targetRow.key} text=${json(targetRow.text)} anchor=${json(anchorInfo)}`);
  const linkRowSelector = `[data-chat-flow-kind="assistant-step"]:has(a[href="${TARGET_LINK}"])`;
  log(`ASSISTANT linkRowScope=${linkRowSelector} matchingRows=${await page.locator(linkRowSelector).count()}`);
  const rowLocator = page.locator(linkRowSelector).first();
  await rowLocator.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await resetSelection();

  // Link selection: start in text before the anchor, end at the anchor's text.
  let points = await pointsFor({ anchorHref: TARGET_LINK, anchorScope: linkRowSelector, startText: 'Live', endText: 'DeepSeek' });
  log(`ASSISTANT link points=${json(points)}`);
  let selection = { text: '', intersects: {} };
  let popup;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (points.error) break;
    await dragSelect(points);
    selection = await selectionInfo({ anchor: `[data-chat-flow-kind="assistant-step"][data-chat-node-key="${targetRow.key}"] a[href="${TARGET_LINK}"]`, glyph: `[data-chat-flow-kind="assistant-step"][data-chat-node-key="${targetRow.key}"] a[href="${TARGET_LINK}"] > svg` });
    popup = await waitForAdd(3000);
    log(`ASSISTANT link attempt=${attempt + 1} selection=${json(selection)} popup=${json(popup)}`);
    if (selection.text.trim() && popup) break;
    await resetSelection();
  }
  const linkExpectedQuote = selection.text.trim();
  const beforeLinkSave = await composerSnapshot('assistant-link-before-add');
  if (!popup) {
    record('assistant-link-positive', 'one Add near selected text, exact quote, assistant source, editor, Save/chip/reopen, zero pre-Save writes/sends', { selection: selection.text, popup: null, startInAnchor: points.startInAnchor, endInAnchor: points.endInAnchor }, false, { selection, points });
    await clearComposer();
    return;
  }
  const assistantNear = popupNearSelection(popup, selection);
  record('assistant-link-add', 'one Add near text after real drag starting outside anchor; selection intersects glyph', { selection: selection.text, popup, near: assistantNear, startInAnchor: points.startInAnchor, endInAnchor: points.endInAnchor, intersectsGlyph: selection.intersects?.glyph }, !!selection.text.trim() && selection.intersects?.glyph === true && selection.intersects?.anchor === true && assistantNear, { selection, popup, points });
  const editor = await clickAddAndReadEditor();
  log(`ASSISTANT link editor=${json(editor)}`);
  const editorDialog = editor.dialogs[0];
  record('assistant-link-editor', 'editor opens with exact quote and no sidebar source line', { quote: editorDialog?.quote, source: editorDialog?.source, aria: editorDialog?.aria }, editorDialog?.aria === 'Comment on selection' && editorDialog?.quote === linkExpectedQuote && editorDialog?.source === undefined, editor);
  const saved = await saveEditor('Assistant link note.');
  record('assistant-link-save', 'exactly one native draft chip after Save; zero chips before Save', { beforeChips: beforeLinkSave.chips, beforeText: beforeLinkSave.text, editorComposerChips: editor.composer.chips, afterChips: saved.after.chips, afterHtml: saved.after.html }, beforeLinkSave.chips === 0 && editor.composer.chips === 0 && saved.after.chips === 1, { before: beforeLinkSave, saved });
  const copied = await copyDraft('assistant-link');
  const parsed = copied.ok && copied.ref ? parseRef(copied.text) : undefined;
  const ref = parsed?.ref;
  const refAttrs = ref ? attrs(ref) : {};
  const quote = ref ? tagText(ref, 'quote') : undefined;
  const comment = ref ? tagText(ref, 'comment') : undefined;
  log(`ASSISTANT link savedRef=${json(ref)} attrs=${json(refAttrs)} rowKey=${targetRow.key}`);
  record('assistant-link-ref', 'saved draft envelope has assistant message-id/seq, exact quote, note; session is this disposable session', { tag: parsed?.kind, messageId: refAttrs['message-id'], seq: refAttrs.seq, sessionId: refAttrs['session-id'], quote, comment, rowKey: targetRow.key }, parsed?.kind === 'response' && !!refAttrs['message-id'] && !!refAttrs.seq && refAttrs['session-id'] === activeSessionId && quote === linkExpectedQuote && comment === 'Assistant link note.', { refAttrs, quote, comment, rowKey: targetRow.key });
  const sourceRecords = await sessionPageRecords(activeSessionId);
  const assistantEvents = sourceRecords.filter(record => record.event?.type === 'assistant/message');
  const sourceMatch = assistantEvents.find(record => record.event.data?.message?.id === refAttrs['message-id'] && String(record.event.seq) === refAttrs.seq);
  const sourceResponseId = sourceMatch?.event?.data?.message?.source?.replayState?.response?.responseId;
  log(`ASSISTANT source-session-log records=${sourceRecords.length} assistantEvents=${assistantEvents.length} match=${!!sourceMatch} messageId=${refAttrs['message-id']} seq=${refAttrs.seq} responseId=${sourceResponseId} model=${json(sourceMatch?.event?.data?.message?.source?.model)}`);
  record('assistant-source-session-log', 'saved assistant ref message-id and seq match the persisted assistant/message event in the session log (chat row key is a node key)', { messageId: refAttrs['message-id'], seq: refAttrs.seq, found: !!sourceMatch, responseId: sourceResponseId, rowKey: targetRow.key, assistantEvents: assistantEvents.length }, !!sourceMatch, { note: 'data-chat-node-key is the chat node key; finalNode.messageId is the assistant message id, so the row key is not expected to equal the saved message-id' });
  // Reopen/edit.
  await page.locator('[data-composer-chip="dsh-inline-comments"]').first().click();
  await page.waitForTimeout(400);
  const reopened = await page.evaluate(() => ({
    dialog: [...document.querySelectorAll('[data-inline-comments-ui] [role="dialog"]')].map(d => ({ aria: d.getAttribute('aria-label'), quote: d.querySelector('.dic-quote')?.innerText, source: d.querySelector('.dic-source')?.innerText, textarea: d.querySelector('textarea')?.value })),
    chips: document.querySelectorAll('[data-composer-chip="dsh-inline-comments"]').length,
  }));
  log(`ASSISTANT link reopen=${json(reopened)}`);
  let editedParsed, editedRef, editedAttrs = {};
  if (reopened.dialog[0]) {
    await saveEditor('Assistant link note edited.');
    const edited = await copyDraft('assistant-link-edited');
    editedParsed = edited.ok && edited.ref ? parseRef(edited.text) : undefined;
    editedRef = editedParsed?.ref;
    editedAttrs = editedRef ? attrs(editedRef) : {};
  }
  record('assistant-link-reopen-edit', 'chip reopens Edit comment with quote/note and Save replaces one chip/ref', { reopen: reopened.dialog[0], chips: reopened.chips, editedComment: editedRef ? tagText(editedRef, 'comment') : undefined, editedMessageId: editedAttrs['message-id'], editedSeq: editedAttrs.seq, editedChips: (await composerState()).chips }, reopened.dialog[0]?.aria === 'Edit comment' && reopened.dialog[0]?.quote === linkExpectedQuote && reopened.dialog[0]?.textarea === 'Assistant link note.' && reopened.chips === 1 && editedParsed?.kind === 'response' && tagText(editedRef, 'comment') === 'Assistant link note edited.' && editedAttrs['message-id'] === refAttrs['message-id'] && editedAttrs.seq === refAttrs.seq && (await composerState()).chips === 1, { reopened, editedAttrs });
  const cleared = await clearComposer();
  record('assistant-link-draft-clear', 'draft cleared after link check, no comment sent', { chips: cleared.chips, text: cleared.text, promptRequests: promptRequests.length }, cleared.chips === 0 && (cleared.text || '').trim() === '', { cleared });

  // Plain assistant text (non-link) with Save/chip/reopen.
  await resetSelection();
  const plainPoints = await pointsFor({ anchorHref: TARGET_LINK, anchorScope: linkRowSelector, startText: 'Live', endText: 'check' });
  log(`ASSISTANT plain points=${json(plainPoints)}`);
  let plainSelection = { text: '', intersects: {} };
  let plainPopup;
  if (!plainPoints.error) {
    await dragSelect(plainPoints);
    plainSelection = await selectionInfo({ anchor: `[data-chat-flow-kind="assistant-step"][data-chat-node-key="${targetRow.key}"] a[href="${TARGET_LINK}"]`, glyph: `[data-chat-flow-kind="assistant-step"][data-chat-node-key="${targetRow.key}"] a[href="${TARGET_LINK}"] > svg` });
    plainPopup = await waitForAdd(3000);
    log(`ASSISTANT plain selection=${json(plainSelection)} popup=${json(plainPopup)}`);
  }
  if (!plainSelection.text.trim() || !plainPopup) record('assistant-plain-add', 'Add for plain assistant text', { selection: plainSelection.text, popup: plainPopup }, false, { plainPoints, plainSelection, plainPopup });
  else {
    record('assistant-plain-add', 'Add for plain assistant text (non-link), no glyph intersection', { selection: plainSelection.text, popup: plainPopup, intersectsGlyph: plainSelection.intersects?.glyph, startInAnchor: plainPoints.startInAnchor }, !plainSelection.intersects?.glyph && plainPoints.startInAnchor === false, { plainSelection, plainPopup });
    const plainEditor = await clickAddAndReadEditor();
    const plainQuote = plainSelection.text.trim();
    record('assistant-plain-editor', 'editor quote and assistant source behavior for plain text', { quote: plainEditor.dialogs[0]?.quote, source: plainEditor.dialogs[0]?.source }, plainEditor.dialogs[0]?.quote === plainQuote && plainEditor.dialogs[0]?.source === undefined, plainEditor);
    await saveEditor('Assistant plain note.');
    const plainCopy = await copyDraft('assistant-plain');
    const plainParsed = plainCopy.ok && plainCopy.ref ? parseRef(plainCopy.text) : undefined;
    const plainRef = plainParsed?.ref;
    const plainAttrs = plainRef ? attrs(plainRef) : {};
    log(`ASSISTANT plain savedRef=${json(plainRef)} attrs=${json(plainAttrs)}`);
    record('assistant-plain-save-ref', 'one chip and saved assistant ref for plain text, same message-id/seq', { kind: plainParsed?.kind, messageId: plainAttrs['message-id'], seq: plainAttrs.seq, quote: plainRef ? tagText(plainRef, 'quote') : undefined, comment: plainRef ? tagText(plainRef, 'comment') : undefined, chips: (await composerState()).chips }, plainParsed?.kind === 'response' && plainAttrs['message-id'] === refAttrs['message-id'] && plainAttrs.seq === refAttrs.seq && tagText(plainRef, 'quote') === plainQuote && tagText(plainRef, 'comment') === 'Assistant plain note.' && (await composerState()).chips === 1, { plainAttrs });
    await page.locator('[data-composer-chip="dsh-inline-comments"]').first().click();
    await page.waitForTimeout(400);
    const plainReopened = await page.evaluate(() => ({
      dialog: [...document.querySelectorAll('[data-inline-comments-ui] [role="dialog"]')].map(d => ({ aria: d.getAttribute('aria-label'), quote: d.querySelector('.dic-quote')?.innerText, source: d.querySelector('.dic-source')?.innerText, textarea: d.querySelector('textarea')?.value })),
      chips: document.querySelectorAll('[data-composer-chip="dsh-inline-comments"]').length,
    }));
    log(`ASSISTANT plain reopen=${json(plainReopened)}`);
    record('assistant-plain-reopen', 'non-link chip reopens Edit comment with quote/note/source', { dialog: plainReopened.dialog[0], chips: plainReopened.chips }, plainReopened.dialog[0]?.aria === 'Edit comment' && plainReopened.dialog[0]?.quote === plainQuote && plainReopened.dialog[0]?.textarea === 'Assistant plain note.' && plainReopened.dialog[0]?.source === undefined && plainReopened.chips === 1, plainReopened);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    const plainCleared = await clearComposer();
    record('assistant-plain-clear', 'composer cleared after plain assistant check', { chips: plainCleared.chips, text: plainCleared.text }, plainCleared.chips === 0 && (plainCleared.text || '').trim() === '', { plainCleared });
  }
}

// ---------- sidebar tests ----------
async function sidebarLinkTests() {
  await ensureFilesSidebar();
  const preview = await openFixtureFile('README.md', 'markdown');
  if (!preview || !preview.kind.endsWith('/markdown')) { record('sidebar-markdown-open', 'rendered Markdown preview ready', preview, false, preview); return; }
  await resetSelection();
  const points = await pointsFor({ anchorHref: TARGET_LINK, anchorScope: '[data-document-markdown]', startText: 'Intro text with a', endText: 'DeepSeek link' });
  log(`SIDEBAR markdown link points=${json(points)}`);
  let selection = { text: '', intersects: {} }, popup;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (points.error) break;
    await dragSelect(points);
    selection = await selectionInfo({ anchor: '[data-document-markdown] a[href="https://www.deepseek.com/"]', glyph: '[data-document-markdown] a[href="https://www.deepseek.com/"] > svg', image: '[data-document-markdown] img' });
    popup = await waitForAdd(3000);
    log(`SIDEBAR markdown link attempt=${attempt + 1} selection=${json(selection)} popup=${json(popup)}`);
    if (selection.text.trim() && popup) break;
    await resetSelection();
  }
  const before = await composerSnapshot('sidebar-markdown-link-before-add');
  const expectedQuote = selection.text;
  if (!selection.text.trim() || !popup) {
    record('sidebar-markdown-link-positive', 'one Add for rendered link selection, exact quote, filename-only source, editor, Save/chip/reopen', { selection: selection.text, popup: popup || null, startInAnchor: points.startInAnchor, intersectsGlyph: selection.intersects?.glyph }, false, { selection, points });
    return;
  }
  const sidebarNear = popupNearSelection(popup, selection);
  record('sidebar-markdown-link-add', 'one Add near text for rendered link selection (real drag starts outside anchor, includes glyph)', { selection: selection.text, popup, near: sidebarNear, startInAnchor: points.startInAnchor, endInAnchor: points.endInAnchor, intersectsGlyph: selection.intersects?.glyph, intersectsAnchor: selection.intersects?.anchor }, selection.intersects?.glyph === true && selection.intersects?.anchor === true && points.startInAnchor === false && sidebarNear, { selection, popup, points });
  const editor = await clickAddAndReadEditor();
  const dialog = editor.dialogs[0];
  log(`SIDEBAR markdown link editor=${json(editor)}`);
  record('sidebar-markdown-link-editor', 'exact quote; Source: README.md filename only, no lines; zero chips before Save', { quote: dialog?.quote, source: dialog?.source, beforeChips: before.chips, editorComposerChips: editor.composer.chips }, dialog?.aria === 'Comment on selection' && dialog?.quote === expectedQuote && dialog?.source === 'Source: README.md' && before.chips === 0 && editor.composer.chips === 0, { editor, before });
  const saved = await saveEditor('Sidebar link note.');
  record('sidebar-markdown-link-save', 'exactly one chip after Save; zero before Save', { beforeChips: before.chips, editorChips: editor.composer.chips, afterChips: saved.after.chips }, before.chips === 0 && editor.composer.chips === 0 && saved.after.chips === 1, saved);
  const copied = await copyDraft('sidebar-markdown-link');
  const parsed = copied.ok && copied.ref ? parseRef(copied.text) : undefined;
  const ref = parsed?.ref;
  const refAttrs = ref ? attrs(ref) : {};
  const source = ref ? sourceOf(ref) : undefined;
  const quote = ref ? tagText(ref, 'quote') : undefined;
  log(`SIDEBAR markdown link savedRef=${json(ref)} attrs=${json(refAttrs)} source=${json(source)}`);
  record('sidebar-markdown-link-ref', 'saved sidebar v2 ref with filename-only markdown source, no line attributes, exact quote', { kind: parsed?.kind, version: refAttrs.version, sessionId: refAttrs['session-id'], source, quote, comment: ref ? tagText(ref, 'comment') : undefined }, parsed?.kind === 'sidebar' && refAttrs.version === '2' && refAttrs['session-id'] === activeSessionId && source?.value === 'README.md' && /renderer="markdown"/.test(source?.attrs || '') && /file-kind="filename"/.test(source?.attrs || '') && !/first-line|last-line/.test(source?.attrs || '') && quote === expectedQuote && tagText(ref, 'comment') === 'Sidebar link note.', { refAttrs, source, quote });
  await page.locator('[data-composer-chip="dsh-inline-comments"]').first().click();
  await page.waitForTimeout(400);
  const reopened = await page.evaluate(() => ({
    dialog: [...document.querySelectorAll('[data-inline-comments-ui] [role="dialog"]')].map(d => ({ aria: d.getAttribute('aria-label'), quote: d.querySelector('.dic-quote')?.innerText, source: d.querySelector('.dic-source')?.innerText, textarea: d.querySelector('textarea')?.value })),
    chips: document.querySelectorAll('[data-composer-chip="dsh-inline-comments"]').length,
  }));
  log(`SIDEBAR markdown link reopen=${json(reopened)}`);
  let editedParsed, editedRef, editedSource;
  if (reopened.dialog[0]) {
    await saveEditor('Sidebar link note edited.');
    const edited = await copyDraft('sidebar-markdown-link-edited');
    editedParsed = edited.ok && edited.ref ? parseRef(edited.text) : undefined;
    editedRef = editedParsed?.ref;
    editedSource = editedRef ? sourceOf(editedRef) : undefined;
  }
  record('sidebar-markdown-link-reopen-edit', 'chip reopens Edit comment with filename source and edits one chip/ref', { dialog: reopened.dialog[0], chips: reopened.chips, editedComment: editedRef ? tagText(editedRef, 'comment') : undefined, editedSource, editedChips: (await composerState()).chips }, reopened.dialog[0]?.aria === 'Edit comment' && reopened.dialog[0]?.quote === expectedQuote && reopened.dialog[0]?.source === 'Source: README.md' && reopened.dialog[0]?.textarea === 'Sidebar link note.' && editedParsed?.kind === 'sidebar' && tagText(editedRef, 'comment') === 'Sidebar link note edited.' && editedSource?.value === 'README.md' && (await composerState()).chips === 1, { reopened, editedSource });
  const cleared = await clearComposer();
  record('sidebar-markdown-link-clear', 'composer cleared after Markdown link check', { chips: cleared.chips, text: cleared.text, promptRequests: promptRequests.length }, cleared.chips === 0 && (cleared.text || '').trim() === '', { cleared });

  // Prior rendered-Markdown non-link selection.
  await resetSelection();
  await page.waitForTimeout(200);
  const nonLinkPoints = await pointsFor({ container: '[data-document-markdown]', startText: 'plain paragraph', endText: 'paragraph' });
  let nonLinkSelection = { text: '', intersects: {} }, nonLinkPopup;
  if (!nonLinkPoints.error) {
    await dragSelect(nonLinkPoints);
    nonLinkSelection = await selectionInfo({ anchor: '[data-document-markdown] a[href="https://www.deepseek.com/"]', glyph: '[data-document-markdown] a[href="https://www.deepseek.com/"] > svg' });
    nonLinkPopup = await waitForAdd(3000);
  }
  log(`SIDEBAR markdown plain points=${json(nonLinkPoints)} selection=${json(nonLinkSelection)} popup=${json(nonLinkPopup)}`);
  if (!nonLinkSelection.text.trim() || !nonLinkPopup) record('sidebar-markdown-plain-add', 'Add for non-link rendered Markdown text', { points: nonLinkPoints, selection: nonLinkSelection, popup: nonLinkPopup }, false, { nonLinkPoints, nonLinkSelection, nonLinkPopup });
  else {
    const nonLinkEditor = await clickAddAndReadEditor();
    record('sidebar-markdown-plain-add', 'Add/editor for non-link rendered Markdown text with filename source', { selection: nonLinkSelection.text, quote: nonLinkEditor.dialogs[0]?.quote, source: nonLinkEditor.dialogs[0]?.source, glyph: nonLinkSelection.intersects?.glyph }, nonLinkSelection.intersects?.glyph === false && nonLinkEditor.dialogs[0]?.quote === nonLinkSelection.text && nonLinkEditor.dialogs[0]?.source === 'Source: README.md', { nonLinkEditor });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    await clearComposer();
  }

  // Negatives: image, link+image, code-block toolbar.
  const negatives = [
    { id: 'negative-image', startText: 'Image lead', endText: 'words after image.', selectors: { image: '[data-document-markdown] img' }, verifies: 'image included in native selection' },
    { id: 'negative-link-plus-image', startText: 'Linked context', endText: 'control.', selectors: { anchor: '[data-document-markdown] a[href="https://www.deepseek.com/"]', glyph: '[data-document-markdown] a[href="https://www.deepseek.com/"] > svg', image: '[data-document-markdown] img' }, verifies: 'link-plus-excluded image' },
    { id: 'negative-code-toolbar', startText: 'ts', endText: '42', selectors: { banner: '[data-code-block-banner]', button: '[data-code-block-banner] button, [data-code-block-banner] [role="button"]' }, verifies: 'code-block toolbar/banner included' },
  ];
  for (const negative of negatives) {
    await resetSelection();
    const negativePoints = await pointsFor({ container: '[data-document-markdown]', startText: negative.startText, endText: negative.endText });
    log(`NEGATIVE ${negative.id} points=${json(negativePoints)}`);
    if (negativePoints.error) { record(negative.id, `no Add/write for ${negative.verifies}`, { points: negativePoints }, false, negativePoints); continue; }
    await dragSelect(negativePoints);
    const negativeSelection = await selectionInfo(negative.selectors);
    const negativePopup = await waitForAdd(2500);
    const negativeComposer = await composerState();
    log(`NEGATIVE ${negative.id} selection=${json(negativeSelection)} popup=${json(negativePopup)} composer=${json(negativeComposer)}`);
    const hit = Object.values(negativeSelection.intersects).some(Boolean);
    record(negative.id, `no Add/editor/chip for ${negative.verifies}; native selection nonempty`, { selection: negativeSelection.text, intersects: negativeSelection.intersects, popup: negativePopup || null, chips: negativeComposer.chips, dialog: negativeComposer.dialogs }, negativeSelection.text.trim().length > 0 && negativePopup === undefined && negativeComposer.chips === 0 && negativeComposer.dialogs === 0 && hit, { negativePoints, negativeSelection, negativePopup, negativeComposer });
    if (negativePopup) { await page.keyboard.press('Escape'); }
  }
  // File-reference chips are not present in the sidebar preview or this assistant response; record honestly.
  const fileChips = await page.evaluate(() => [...document.querySelectorAll('button[class*="fileLink"], button[class*="fileMention"], [class*="fileLink"], [class*="fileMention"]')].filter(el => !el.closest('[data-composer-chip]')).length);
  record('negative-file-reference-chip', 'file-reference chip/button negative if present', { count: fileChips, present: fileChips > 0 }, fileChips === 0, { note: 'no file-reference chip/button present in this live sidebar/assistant content; not feasible' });

  // Invalidation 1: switch file dismisses pending Add.
  await resetSelection();
  const invalidationPoints = await pointsFor({ container: '[data-document-markdown]', startText: 'selectable', endText: 'selectable', endOffset: 10 });
  let invalidationPopup;
  if (!invalidationPoints.error) {
    await dragSelect(invalidationPoints);
    invalidationPopup = await waitForAdd(2500);
    log(`INVALIDATION switch-file popupBefore=${json(invalidationPopup)}`);
    await ensureFilesSidebar();
    if (!(await page.getByText('code.ts', { exact: true }).count())) { const dir = page.getByText(FIXTURE_BASE, { exact: true }).first(); if (await dir.count()) await dir.click(); }
    await page.getByText('code.ts', { exact: true }).first().click();
    await page.waitForTimeout(900);
    const afterSwitchPopup = await waitForAdd(500);
    const afterSwitchComposer = await composerState();
    record('invalidation-switch-file', 'pending Add dismissed when switching preview file; no editor/chip', { popupBefore: invalidationPopup || null, popupAfter: afterSwitchPopup || null, chips: afterSwitchComposer.chips, dialog: afterSwitchComposer.dialogs }, !!invalidationPopup && afterSwitchPopup === undefined && afterSwitchComposer.chips === 0 && afterSwitchComposer.dialogs === 0, { invalidationPoints, afterSwitchPopup, afterSwitchComposer });
  } else record('invalidation-switch-file', 'pending Add dismissed when switching file', invalidationPoints, false, invalidationPoints);

  // Invalidation 2: selection change/collapse dismisses pending Add in plain text preview.
  const plain = await openFixtureFile('plain.txt', 'text');
  if (plain && plain.kind.endsWith('/text')) {
    await resetSelection();
    const selectionChangePoints = await pointsFor({ container: '[data-document-preview]', startText: 'first', endText: 'first' });
    let selectionChangePopup;
    if (!selectionChangePoints.error) {
      await dragSelect(selectionChangePoints);
      selectionChangePopup = await waitForAdd(2500);
      log(`INVALIDATION selection-change popupBefore=${json(selectionChangePopup)}`);
      const preview = page.locator('[data-document-preview]').first();
      const box = await preview.boundingBox();
      if (box) await page.mouse.click(box.x + 20, box.y + 16);
      await page.waitForTimeout(500);
      const afterClickPopup = await waitForAdd(600);
      record('invalidation-selection-change', 'pending Add dismissed when native selection is collapsed/changed; no editor/chip', { popupBefore: selectionChangePopup || null, popupAfter: afterClickPopup || null }, !!selectionChangePopup && afterClickPopup === undefined, { selectionChangePoints, afterClickPopup });
    } else record('invalidation-selection-change', 'pending Add dismissed when selection changes', selectionChangePoints, false, selectionChangePoints);
  } else record('invalidation-selection-change', 'plain preview ready for selection-change invalidation', plain, false, plain);
}

async function priorSidebarTests() {
  // Code preview.
  let preview = await openFixtureFile('code.ts', 'code');
  if (preview && preview.kind.endsWith('/code')) {
    await resetSelection();
    const codePoints = await pointsFor({ container: '[data-document-preview]', startText: 'alpha', endText: 'alpha' });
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
    const plainPoints = await pointsFor({ container: '[data-document-preview]', startText: 'first', endText: 'first' });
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
    // Structural audit of the live slot ownership (evidence for the live failure).
    const pdfAudit = await page.evaluate(() => {
      const OWNER = '[data-document-markdown],[data-code-preview],[data-textpreview-plain],[data-pdf-preview],[data-textpreview-body],[data-document-preview],[data-sidebar-right-tab][data-sidebar-right-occurrence],[data-dockkit-pane],[data-dockkit-float],[data-sidebar-right-panel],[data-sidebar-right-session],[data-rightbar-col]';
      const above = el => el?.parentElement?.closest(OWNER);
      const renderer = document.querySelector('[data-pdf-preview]');
      const body = above(renderer);
      const frame = renderer?.parentElement?.parentElement;
      return {
        renderer: renderer ? { tag: renderer.tagName, attrs: [...renderer.attributes].map(a => `${a.name}=${a.value.slice(0, 80)}`) } : null,
        body: body ? { tag: body.tagName, attrs: [...body.attributes].map(a => `${a.name}=${a.value.slice(0, 80)}`) } : null,
        frameParent: frame?.parentElement ? { tag: frame.parentElement.tagName, attrs: [...frame.parentElement.attributes].map(a => `${a.name}=${a.value.slice(0, 80)}`) } : null,
        frameParentIsBody: frame?.parentElement === body,
        codePredicate: "frame.parentElement !== body (src/selection.ts PDF path)",
      };
    });
    log(`PRIOR pdf audit=${json(pdfAudit)}`);
    let pdfEditor;
    if (pdfPopup) {
      pdfEditor = await clickAddAndReadEditor().catch(() => undefined);
      log(`PRIOR pdf editor=${json(pdfEditor)}`);
    } else {
      const unexpectedEditor = await clickAddAndReadEditor().catch(() => undefined);
      if (unexpectedEditor) log(`PRIOR pdf unexpectedEditor=${json(unexpectedEditor)}`);
    }
    const pdfDialog = pdfEditor?.dialogs?.[0];
    record('prior-sidebar-pdf', 'PDF text-layer selection offers Add with exact quote and Source: report.pdf', { nativeSelection: pdfSelection.text, intersectsPdf: pdfSelection.intersects?.pdf, popup: pdfPopup || null, editor: pdfDialog ? { aria: pdfDialog.aria, quote: pdfDialog.quote, source: pdfDialog.source } : null, structuralAudit: pdfAudit }, !!pdfSelection.text.trim() && !!pdfPopup && pdfDialog?.quote === pdfSelection.text && pdfDialog?.source === 'Source: report.pdf', { pdfPoints, pdfSelection, pdfPopup, pdfEditor, pdfAudit });
    if (pdfPopup) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
  } else record('prior-sidebar-pdf', 'PDF preview ready', preview, false, preview);

  // Office converted preview.
  preview = await openFixtureFile('report.docx', 'office');
  if (preview && preview.kind.endsWith('/office')) {
    await resetSelection();
    const officePoints = await pointsFor({ container: '[data-pdf-preview] .textLayer', startText: 'converted', endText: 'passage' });
    let officeSelection = { text: '', intersects: {} }, officePopup;
    if (!officePoints.error) { await dragSelect(officePoints, 800); officeSelection = await selectionInfo({ pdf: '[data-pdf-preview]' }); officePopup = await waitForAdd(2500); }
    log(`PRIOR office points=${json(officePoints)} selection=${json(officeSelection)} popup=${json(officePopup)}`);
    const officeAudit = await page.evaluate(() => {
      const OWNER = '[data-document-markdown],[data-code-preview],[data-textpreview-plain],[data-pdf-preview],[data-textpreview-body],[data-document-preview],[data-sidebar-right-tab][data-sidebar-right-occurrence],[data-dockkit-pane],[data-dockkit-float],[data-sidebar-right-panel],[data-sidebar-right-session],[data-rightbar-col]';
      const above = el => el?.parentElement?.closest(OWNER);
      const renderer = document.querySelector('[data-pdf-preview]');
      const body = above(renderer);
      const frame = renderer?.parentElement?.parentElement;
      return {
        previewKind: document.querySelector('[data-document-preview]')?.getAttribute('data-document-preview'),
        body: body ? { tag: body.tagName, attrs: [...body.attributes].map(a => `${a.name}=${a.value.slice(0, 80)}`) } : null,
        frameParent: frame?.parentElement ? { tag: frame.parentElement.tagName, attrs: [...frame.parentElement.attributes].map(a => `${a.name}=${a.value.slice(0, 80)}`) } : null,
        frameGrandparent: frame?.parentElement?.parentElement ? { tag: frame.parentElement.parentElement.tagName, attrs: [...frame.parentElement.parentElement.attributes].map(a => `${a.name}=${a.value.slice(0, 80)}`) } : null,
        frameGrandparentIsBody: frame?.parentElement?.parentElement === body,
        codePredicate: "frame.parentElement?.parentElement !== body (src/selection.ts Office path)",
      };
    });
    log(`PRIOR office audit=${json(officeAudit)}`);
    let officeEditor;
    if (officePopup) {
      officeEditor = await clickAddAndReadEditor().catch(() => undefined);
      log(`PRIOR office editor=${json(officeEditor)}`);
    }
    const officeDialog = officeEditor?.dialogs?.[0];
    record('prior-sidebar-office', 'Office converted preview selection offers Add with exact quote and Source: report.docx', { nativeSelection: officeSelection.text, intersectsPdf: officeSelection.intersects?.pdf, popup: officePopup || null, editor: officeDialog ? { aria: officeDialog.aria, quote: officeDialog.quote, source: officeDialog.source } : null, structuralAudit: officeAudit }, !!officeSelection.text.trim() && !!officePopup && officeDialog?.quote === officeSelection.text && officeDialog?.source === 'Source: report.docx', { officePoints, officeSelection, officePopup, officeEditor, officeAudit });
    if (officePopup) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
  } else record('prior-sidebar-office', 'Office converted preview ready', preview, false, preview);
}

async function cleanupSidebar() {
  try {
    // Close file preview tabs; leave the Files tool for the final collapse.
    for (let guard = 0; guard < 12; guard++) {
      const tab = await page.evaluate(() => {
        const tabs = [...document.querySelectorAll('[role="tab"]')];
        const target = tabs.find(tab => !/^(Files|Start)$/.test((tab.innerText || '').trim()));
        if (!target) return null;
        const close = target.querySelector('button[aria-label="Close"]');
        return { text: (target.innerText || '').trim(), hasClose: !!close };
      });
      if (!tab) break;
      if (!tab.hasClose) break;
      const target = page.locator('[role="tab"]').filter({ hasText: tab.text }).first();
      await target.hover();
      await page.waitForTimeout(150);
      const close = target.locator('button[aria-label="Close"]');
      try { await close.click({ timeout: 3000, force: true }); }
      catch { await close.evaluate(el => el.click()).catch(() => undefined); }
      await page.waitForTimeout(300);
    }
    const collapse = page.locator('button[aria-label="Collapse right sidebar"]');
    if (await collapse.count()) { await collapse.first().click(); await page.waitForTimeout(250); }
    log('SIDEBAR previews closed and right sidebar collapsed');
  } catch (error) { log(`SIDEBAR cleanup warning ${String(error).slice(0, 300)}`); }
}

async function main() {
  await openApp();
  record('served-plugin-loaded', 'browser loads the sealed worktree client bytes (no old backup bytes)', { comboHash: browserCombo.hash, expected: EXPECTED.combo, worktreeClientPresent: browserCombo.containsWorktree, backupPresent: browserCombo.containsBackup, seen: browserCombo.seen }, browserCombo.seen && browserCombo.hash === EXPECTED.combo && browserCombo.containsWorktree && !browserCombo.containsBackup, browserCombo);
  await chooseWorkspace();
  let session = await selectedSession();
  if (REUSE_SESSION_ID) {
    const row = page.locator(`[role="treeitem"][data-row-key="session:${REUSE_SESSION_ID}"]`).first();
    await row.waitFor({ state: 'visible', timeout: 15000 });
    await row.click();
    await page.waitForTimeout(1500);
    session = await selectedSession();
    sessionUsed = true;
    log(`SESSION reuse requested=${REUSE_SESSION_ID} selected=${json(session)}`);
  } else if (!session) {
    const newSession = page.getByRole('button', { name: 'New session' }).first();
    await newSession.click();
    await page.waitForTimeout(1200);
    session = await selectedSession();
    log(`SESSION created=${json(session)}`);
  }
  if (!session) throw new Error('no selected disposable session');
  activeSessionId = session.id;
  log(`SESSION selected=${json(session)}`);

  // Snapshot only what we need: the disposable session projections and whether the draft is empty.
  const projections = await sessionProjection(activeSessionId);
  log(`SESSION initialProjections turns=${projections?.sessionStats?.turns} steps=${projections?.sessionStats?.steps} title=${json(projections?.title)} modelSelection=${json(projections?.modelSelection)}`);
  const initialList = await sessionListItem(activeSessionId);
  preExistingSessionIds = new Set(initialList.items.map(item => item.sessionId));
  const bootstrapOther = initialList.items.filter(item => item.sessionId !== activeSessionId && referencedSessionIds.has(item.sessionId)).map(item => ({ id: item.sessionId, blank: item.blank, cwd: item.cwd, title: item.projections?.values?.title }));
  log(`SESSION initialList items=${initialList.items.length} blank=${initialList.item?.blank} running=${initialList.item?.running} cwd=${initialList.item?.cwd} bootstrapOther=${json(bootstrapOther)}`);

  if (!REUSE_SESSION_ID) {
    const beforeSend = await composerSnapshot('before-prompt');
    if (beforeSend.chips !== 0 || (beforeSend.text || '').trim() !== '' || beforeSend.dialogs !== 0) {
      record('prompt-send', 'composer empty before the single authorized prompt', beforeSend, false, beforeSend);
      throw new Error('composer is not empty; refusing to send a prompt into a draft that may belong to the user');
    }
    if ((projections?.sessionStats?.turns || 0) !== 0) throw new Error('selected session already has turns; refusing to send a second model prompt');
    if (initialList.item?.blank !== true) throw new Error('selected session is not blank');
    await clipboardInit();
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
    // Wait for the assistant-step row and the rendered target link, then for the session to become idle.
    const timeout = 180000;
    const started = Date.now();
    let lastText = '', stableSince = 0, linkSeen = false, domState = undefined, running = undefined;
    while (Date.now() - started < timeout) {
      domState = await page.evaluate(() => {
        const rows = [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"]')];
        const link = document.querySelector(`[data-chat-flow-kind="assistant-step"] a[href="https://www.deepseek.com/"]`);
        const send = [...document.querySelectorAll('button')].map(b => ({ aria: b.getAttribute('aria-label'), disabled: b.disabled })).filter(b => /send|stop/i.test(b.aria || ''));
        const text = rows.map(row => row.innerText).join('\n').slice(0, 2000);
        return { rows: rows.length, link: !!link, linkText: link?.innerText || '', text, send };
      });
      if (domState.link) linkSeen = true;
      if (domState.link && domState.text === lastText) { if (!stableSince) stableSince = Date.now(); }
      else { stableSince = 0; lastText = domState.text; }
      if (domState.link && stableSince && Date.now() - stableSince > 2000) {
        const list = await sessionListItem(activeSessionId);
        running = list.item?.running;
        if (running === false) break;
      }
      await page.waitForTimeout(500);
    }
    const completedAt = Date.now();
    log(`PROMPT wait completed linkSeen=${linkSeen} running=${running} elapsedMs=${completedAt - sentAt} dom=${json(domState)}`);
    record('prompt-response', 'single authorized model prompt produces an assistant-step response with rendered https://www.deepseek.com/ link; no second prompt', { promptRequests: promptRequests.length, promptSessionId: promptRequests[0]?.sessionId, promptRequestId: promptRequests[0]?.requestId, linkSeen, running, elapsedMs: completedAt - sentAt, assistantRows: domState?.rows, linkText: domState?.linkText, responseText: domState?.text, sendButtons: domState?.send }, promptRequests.length === 1 && linkSeen && running === false, { domState, promptRequests: promptRequests.map(item => ({ at: new Date(item.at).toISOString(), method: item.method, requestId: item.requestId, sessionId: item.sessionId })) });
    record('prompt-target-disposable-session', 'the authorized prompt request targets the disposable session', { promptSessionId: promptRequests[0]?.sessionId, activeSessionId, requestId: promptRequests[0]?.requestId }, promptRequests.length === 1 && promptRequests[0]?.sessionId === activeSessionId, { promptRequests: promptRequests.map(item => ({ sessionId: item.sessionId, requestId: item.requestId, content: item.content })) });
  } else {
    await clipboardInit();
    const rows = await page.evaluate(() => ({ assistant: document.querySelectorAll('[data-chat-flow-kind="assistant-step"]').length, link: !!document.querySelector('[data-chat-flow-kind="assistant-step"] a[href="https://www.deepseek.com/"]'), text: [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"]')].map(row => row.innerText).join('\n').slice(0, 1000) }));
    log(`SESSION reuse assistantState=${json(rows)}`);
  }

  const afterResponse = await sessionProjection(activeSessionId);
  log(`SESSION afterResponse turns=${afterResponse?.sessionStats?.turns} steps=${afterResponse?.sessionStats?.steps} tokenUsage=${json(afterResponse?.tokenUsage)} modelSelection=${json(afterResponse?.modelSelection)} turnOutline=${json(afterResponse?.turnOutline?.map(turn => ({ turn: turn.turn, seq: turn.seq, prompt: (turn.prompt || '').slice(0, 120), response: (turn.response || '').slice(0, 120) })))}`);

  await assistantTests();
  await sidebarLinkTests();
  await priorSidebarTests();

  const finalComposer = await composerSnapshot('final');
  const expectedPromptRequests = REUSE_SESSION_ID ? 0 : 1;
  record('single-prompt-no-comment-send', 'exactly one session/prompt for this live run (the authorized prompt), no comment message sent, draft chips cleared at end', { sessionPromptRequests: promptRequests.length, expectedPromptRequests, finalChips: finalComposer.chips, finalText: finalComposer.text, finalDialogs: finalComposer.dialogs, sessionIdsReferencedByRpc: [...referencedSessionIds] }, promptRequests.length === expectedPromptRequests && finalComposer.chips === 0 && (finalComposer.text || '').trim() === '' && finalComposer.dialogs === 0, { finalComposer, promptRequests: promptRequests.length, expectedPromptRequests });
  const endProjection = await sessionProjection(activeSessionId);
  record('no-extra-model-call', 'assistant turn/steps/token stats unchanged after all draft checks (comments were never sent)', { turnsBefore: afterResponse?.sessionStats?.turns, turnsAfter: endProjection?.sessionStats?.turns, stepsBefore: afterResponse?.sessionStats?.steps, stepsAfter: endProjection?.sessionStats?.steps, tokenUsageBefore: afterResponse?.tokenUsage, tokenUsageAfter: endProjection?.tokenUsage, promptRequests: promptRequests.length, expectedPromptRequests }, JSON.stringify(afterResponse?.sessionStats) === JSON.stringify(endProjection?.sessionStats) && JSON.stringify(afterResponse?.tokenUsage) === JSON.stringify(endProjection?.tokenUsage) && promptRequests.length === expectedPromptRequests, { afterResponseStats: afterResponse?.sessionStats, endStats: endProjection?.sessionStats, promptRequests: promptRequests.length, expectedPromptRequests });
  log(`SESSION afterTests turns=${endProjection?.sessionStats?.turns} steps=${endProjection?.sessionStats?.steps} promptRequests=${promptRequests.length}`);
  const otherSessionIds = [...referencedSessionIds].filter(id => id !== activeSessionId);
  const otherSessionMethods = Object.fromEntries(otherSessionIds.map(id => [id, [...(sessionIdMethods.get(id) || [])]]));
  const allowedBootstrapMethods = new Set(['session/create', 'commands/list', 'skills/list', 'session/modelCatalog', 'agentPresets/list', 'session/list', 'session/projections', 'session/page', 'session/search', 'session/title', 'session/status']);
  const otherSessionsOnlyBootstrap = otherSessionIds.every(id => (sessionIdMethods.get(id) || new Set()).size > 0 && [...sessionIdMethods.get(id)].every(method => allowedBootstrapMethods.has(method)));
  record('no-other-session-used', 'no session other than the disposable session is targeted by browser RPCs, except read-only app startup calls for the previously selected workspace blank (no prompt, file, preview, archive or other mutation)', { referencedSessionIds: [...referencedSessionIds], activeSessionId, otherSessionIds, otherSessionMethods, allowedBootstrapMethods: [...allowedBootstrapMethods] }, otherSessionsOnlyBootstrap, { rpcMethods: Object.fromEntries(rpcMethods), note: 'the initially selected workspace blank is created/reused and read by the app before this runner chooses dsh_plugins; it was never clicked, prompted, opened for files, or archived' });
  const consoleErrorLines = consoleErrors.filter(line => /^error:/.test(line));
  record('browser-diagnostics', 'no page errors, console errors, failed requests or non-local browser requests', { pageErrors: [...pageErrors], consoleErrors: [...consoleErrors], failedRequests: [...failedRequests], externalRequests: [...externalRequests], webSockets: [...webSockets], rpcMethods: Object.fromEntries(rpcMethods) }, pageErrors.length === 0 && consoleErrorLines.length === 0 && failedRequests.length === 0 && externalRequests.length === 0, { consoleErrorLines });
}

async function cleanup() {
  const ownsSession = sessionUsed;
  let finalChips = 'n/a';
  let pageCount = 0;
  try {
    const finalComposer = await composerState();
    finalChips = finalComposer.chips;
  } catch (error) { log(`CLEANUP composer-state warning ${String(error).slice(0, 300)}`); }
  try { await clearComposer(); } catch (error) { log(`CLEANUP composer warning ${String(error).slice(0, 300)}`); }
  try { await cleanupSidebar(); } catch (error) { log(`CLEANUP sidebar warning ${String(error).slice(0, 300)}`); }
  // Restore/clear clipboard only if it still holds an inline-comment draft envelope.
  try {
    const clipboardNow = await readClipboard();
    if (clipboardNow.ok) {
      const isRef = /<dsh-(?:sidebar|response)-comment/.test(clipboardNow.text);
      if (isRef) { await writeClipboard(''); log('CLIPBOARD cleared test comment ref'); }
      else if (clipboardInitialKind !== 'unreadable' && clipboardNow.text === clipboardRestore) log('CLIPBOARD unchanged');
      else log(`CLIPBOARD left unchanged (test runner did not own current content)`);
    }
  } catch (error) { log(`CLEANUP clipboard warning ${String(error).slice(0, 300)}`); }
  try { pageCount = context.pages().length; } catch {}
  try { await page.waitForTimeout(300); } catch {}
  try { await browser.close(); log(`CLEANUP browserClosed=true pages=${pageCount}`); } catch (error) { log(`CLEANUP browser-close warning ${String(error).slice(0, 300)}`); }
  if (!KEEP_SESSION && activeSessionId && ownsSession) {
    try {
      const archived = await rpc('workspace/archiveSession', { request: { sessionId: activeSessionId } }, 'archive-session');
      const ok = archived?.result?.ok === true;
      const archivedIds = archived?.result?.value?.archivedSessionIds || [];
      const archivedIncludes = archivedIds.includes(activeSessionId);
      log(`CLEANUP archiveSession sessionId=${activeSessionId} ok=${ok} archivedIncludes=${archivedIncludes} archivedSetSize=${archivedIds.length} error=${json(archived?.result?.error || null)}`);
      record('cleanup-session-archived', 'disposable session is archived (the host supported removal) and appears in the workspace archive set', { archivedIncludes, archivedSetSize: archivedIds.length, archiveOk: ok }, archivedIncludes, { note: 'the host has no hard-delete RPC; session/list returns the full known-session index even for archived rows, while workspace grouping surfaces hide archived sessions per the archive RPC contract' });
      const after = await sessionListItem(activeSessionId);
      log(`CLEANUP sessionStillInFullSessionIndex=${!!after.item} totalItems=${after.items.length} (archive hides from workspace grouping, not the full index)`);
      const remaining = new Set(after.items.map(item => item.sessionId));
      const missing = [...preExistingSessionIds].filter(id => id !== activeSessionId && !remaining.has(id));
      log(`CLEANUP preExistingSessions=${preExistingSessionIds.size} missingAfter=${missing.length} missingSample=${json(missing.slice(0, 5))}`);
      record('cleanup-user-sessions-preserved', 'no pre-existing user session disappeared from session/list during this run', { preExistingCount: preExistingSessionIds.size, missingCount: missing.length, missingSample: missing.slice(0, 5) }, missing.length === 0, { note: 'missing entries could also be concurrent user activity; no RPC from this run referenced any session other than the disposable one' });
    } catch (error) { log(`CLEANUP archive warning ${String(error).slice(0, 300)}`); }
  } else if (activeSessionId && KEEP_SESSION) log(`CLEANUP session kept (KEEP_SESSION=1) sessionId=${activeSessionId}`);
  else if (activeSessionId) log(`CLEANUP session not owned (no prompt sent) sessionId=${activeSessionId}`);
  if (!KEEP_FIXTURE) {
    try { const removed = removeFixture(); log(`CLEANUP fixtureRemoved=${removed} path=${FIXTURE_DIR}`); } catch (error) { log(`CLEANUP fixture warning ${String(error).slice(0, 300)}`); }
  } else log(`CLEANUP fixture kept (KEEP_FIXTURE=1) path=${FIXTURE_DIR}`);
  log(`SUMMARY results=${results.length} pass=${results.filter(r => r.ok).length} fail=${results.filter(r => !r.ok).length}`);
  log(`SUMMARY promptRequests=${promptRequests.length} composerFinalChips=${finalChips}`);
}

let activeSessionId = '';
let sessionUsed = false;
let preExistingSessionIds = new Set();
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
    webSockets, browserCombo, shell: { comboHash, rev, stateSha, specSha, head, state: status.split('\n'), diffstat: diffStat.split('\n'), pins },
    fixtureHashes, activeSessionId, clipboardInitialKind, envNames: presentEnvNames,
    promptRequestsSanitized: promptRequests.map(item => ({ at: new Date(item.at).toISOString(), method: item.method })),
  };
  writeFileSync(RESULTS_PATH, JSON.stringify(summary, null, 2));
  log(`SUMMARY wrote=${RESULTS_PATH} exitCode=${exitCode} fail=${failures.map(r => r.id).join(',') || 'none'}`);
  await browser.close().catch(() => undefined);
  process.exit(exitCode);
}
