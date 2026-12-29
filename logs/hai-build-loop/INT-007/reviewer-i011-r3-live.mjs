// Reviewer-owned live acceptance runner for INT-007 I-011 / UC-036. Env-gated; never part of npm test.
// Usage: INT007_LIVE=1 INT007_LIVE_RUN=run10 node logs/hai-build-loop/INT-007/reviewer-i011-r3-live.mjs
import { chromium } from '../../../.hai/node_modules/playwright/index.mjs';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, writeFileSync, chmodSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.env.INT007_LIVE !== '1') {
  console.log('INT007_LIVE is not set to 1; skipping I-011 live acceptance. No host, browser, or model call was made.');
  process.exit(0);
}

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const RUN = process.env.INT007_LIVE_RUN || `run-${Date.now()}`;
const LOG_DIR = path.join(ROOT, 'logs/hai-build-loop/INT-007');
mkdirSync(LOG_DIR, { recursive: true });
const LOG_PATH = path.join(LOG_DIR, `reviewer-i011-${RUN}.log`);
const RESULT_PATH = path.join(LOG_DIR, `reviewer-i011-${RUN}.json`);
const HOST_LOG_PATH = path.join(LOG_DIR, `reviewer-i011-${RUN}-host.log`);
const FIXTURE_DIR = mkdtempSync(path.join(tmpdir(), 'int007-i011-fixture-'));
const DSH_HOME = mkdtempSync(path.join(tmpdir(), 'int007-i011-home-'));
const PROFILE = 'int007live';
const ACTIVE_PROFILE = '/home/rohan/.dsh/profiles/web';
const SEALED_CLIENT_SHA256 = '6a8c718aa8f695e27f6b1c29bb3b5e56fada810d912743049fa544e9588568fa';
const EXPECTED_SPEC_SHA = 'b9717407d793ec5de907741020ff78b18edb423fe0452d3ef6fe4a821c45edf3';
const EXPECTED_STATE_SHA = 'c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4';
const DOCUMENT_SLOT = 'sidebar.right.tab.document';
const OFFICE_NATIVE_SLOT = 'sidebar.right.tab.document.office.native';
const OFFICE_PDF_SLOT = 'sidebar.right.tab.document.office.pdf';
const PROMPT = `Use the write tool to create exactly these four files in the current workspace, with exactly these contents:
- INT-027: INT-027
- gateway.py: print("gateway")
- state.yaml: state: open
- review.py: print("review")

Then reply with exactly this Markdown and nothing else:
Live verification: \`INT-027\` \`gateway.py\`, [state.yaml](state.yaml), [review.py](review.py), [WLP-8086](https://github.com/RohanAwhad/dsh-inline-comments), [fallback](https://example.invalid/x), and math $x^2$.`;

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
const notes = [];
const secrets = [];
const redact = (value) => {
  let out = String(value);
  for (const secret of secrets) if (secret) out = out.split(secret).join('<redacted>');
  return out.replace(/([?&]token=)[^\s"']+/g, '$1<redacted>');
};
const record = (id, expected, actual, ok, details, optional = false) => {
  results.push({ id, expected, ok, actual, details, optional });
  log(`RESULT ${ok ? 'PASS' : optional ? 'SKIP' : 'FAIL'} ${id} | expected=${json(expected)} | actual=${json(actual)}`);
  if (details !== undefined) log(`DETAIL ${id} ${redact(json(details))}`);
};
const run = (cmd, args, options = {}) => spawnSync(cmd, args, { encoding: 'utf8', ...options });
const fileSha = (file) => existsSync(file) ? sha256(readFileSync(file)) : null;

// ---------- authority / worktree / active-profile preflight ----------
const head = run('git', ['rev-parse', 'HEAD'], { cwd: ROOT }).stdout.trim();
const statusBefore = run('git', ['status', '--porcelain=v1'], { cwd: ROOT }).stdout.trim();
const stateSha = fileSha(path.join(ROOT, '.hai/state.yaml'));
const specSha = fileSha(path.join(ROOT, 'spec.md'));
const clientSha = fileSha(path.join(ROOT, 'client.js'));
const pins = run('sha256sum', ['-c', 'logs/hai-spec-loop/INT-007/pins.sha256'], { cwd: ROOT });
const pinOk = pins.stdout.split('\n').filter(line => /: OK$/.test(line)).length;
const dshVersion = run('dsh', ['--version']).stdout.trim();
const activeBefore = {
  packageJson: fileSha(path.join(ACTIVE_PROFILE, 'package.json')),
  cordisPatch: fileSha(path.join(ACTIVE_PROFILE, 'cordis.patch.yml')),
  cordisYml: fileSha(path.join(ACTIVE_PROFILE, 'cordis.yml')),
  pluginLink: existsSync(path.join(ACTIVE_PROFILE, 'node_modules/@rohanawhad/dsh-inline-comments')) ? readlinkSync(path.join(ACTIVE_PROFILE, 'node_modules/@rohanawhad/dsh-inline-comments')) : null,
  listener3080: run('ss', ['-ltnp']).stdout.split('\n').filter(line => line.includes('127.0.0.1:3080')).join('\n'),
};
log(`START runner=${path.resolve(process.argv[1])} runnerSha=${fileSha(path.resolve(process.argv[1]))}`);
log(`ENV names=${json(Object.keys(process.env).filter(name => /^(INT007_|CHROME_BIN$|npm_config_)/.test(name)).sort())} node=${process.version} cwd=${ROOT}`);
log(`SEAL head=${head} state=${stateSha} stateExpected=${stateSha === EXPECTED_STATE_SHA} spec=${specSha} specExpected=${specSha === EXPECTED_SPEC_SHA} client=${clientSha} clientExpected=${clientSha === SEALED_CLIENT_SHA256} pins=${pinOk} dsh=${dshVersion}`);
log(`ACTIVE_BEFORE ${json(activeBefore)}`);
if (stateSha !== EXPECTED_STATE_SHA || specSha !== EXPECTED_SPEC_SHA || clientSha !== SEALED_CLIENT_SHA256) throw new Error('worktree authority/client hashes do not match the accepted snapshot');
if (pinOk !== 44) throw new Error('pins did not all verify');
if (dshVersion !== '0.3.0-rc.5') throw new Error('installed DSH is not 0.3.0-rc.5');

// ---------- fixture and isolated profile/home ----------
const README_MD = '# INT-007 live fixture\n\nPreview [WLP-8086](https://github.com/RohanAwhad/dsh-inline-comments) and [fallback](https://example.invalid/x) link.\n\nInline math $x^2$ with words.\n\nPlain markdown words for selection.\n';
const fixtureFiles = {
  'README.md': README_MD,
  'code.ts': 'export const alpha = 1;\nexport const beta = 2;\n',
  'plain.txt': 'Plain first line.\nPlain second line with words.\n',
};
for (const [name, content] of Object.entries(fixtureFiles)) writeFileSync(path.join(FIXTURE_DIR, name), content);
{
  const { textPdf } = await import('../INT-003/fixture-primitives/pdf-bytes.mjs');
  writeFileSync(path.join(FIXTURE_DIR, 'report.pdf'), textPdf([['Choose ', 'second ', 'phrase now.']]));
}
const docxScript = `import zipfile\nfrom pathlib import Path\ndocx=Path(${JSON.stringify(path.join(FIXTURE_DIR, 'report.docx'))})\ncontent_types='''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n<Default Extension="xml" ContentType="application/xml"/>\n<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>\n</Types>'''\nrels='''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>\n</Relationships>'''\ndocument='''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Office converted passage for inline comment checks.</w:t></w:r></w:p><w:p><w:r><w:t>Choose second phrase now.</w:t></w:r></w:p></w:body></w:document>'''\nwith zipfile.ZipFile(docx,'w',zipfile.ZIP_DEFLATED) as z:\n    z.writestr('[Content_Types].xml',content_types)\n    z.writestr('_rels/.rels',rels)\n    z.writestr('word/document.xml',document)`;
const docx = run('python3', ['-c', docxScript], { cwd: FIXTURE_DIR });
if (docx.status !== 0) throw new Error('could not create docx fixture: ' + docx.stderr);
const fixtureHashes = Object.fromEntries([...Object.keys(fixtureFiles), 'report.pdf', 'report.docx'].map(name => [name, fileSha(path.join(FIXTURE_DIR, name))]));
log(`FIXTURE dir=${FIXTURE_DIR} files=${json(fixtureHashes)} title=${path.basename(FIXTURE_DIR)}`);

const dshEnv = { ...process.env, DSH_HOME };
const profileDump = run('dsh', ['--profile', PROFILE, '--from-default-profile', 'web', '--dump-config'], { env: dshEnv, cwd: FIXTURE_DIR });
if (profileDump.status !== 0) throw new Error('profile creation failed: ' + profileDump.stderr.slice(0, 1000));
{
  const packageFile = path.join(DSH_HOME, 'profiles', PROFILE, 'package.json');
  const pkg = JSON.parse(readFileSync(packageFile, 'utf8'));
  pkg.dependencies = { '@rohanawhad/dsh-inline-comments': `link:${ROOT}` };
  writeFileSync(packageFile, JSON.stringify(pkg, null, 2) + '\n');
  const scopeDir = path.join(DSH_HOME, 'profiles', PROFILE, 'node_modules/@rohanawhad');
  mkdirSync(scopeDir, { recursive: true });
  const link = path.join(scopeDir, 'dsh-inline-comments');
  rmSync(link, { recursive: true, force: true });
  run('ln', ['-s', ROOT, link]);
  writeFileSync(path.join(DSH_HOME, 'overlay.yml'), readFileSync(path.join(ROOT, 'cordis.patch.yml')));
  const envFile = readFileSync('/home/rohan/.dsh/.env', 'utf8');
  const line = envFile.split('\n').find(line => line.trim().startsWith('DEEPSEEK_API_KEY='));
  if (!line) throw new Error('DEEPSEEK_API_KEY not found in active env file');
  const secret = line.trim().slice('DEEPSEEK_API_KEY='.length).trim().replace(/^['"]|['"]$/g, '');
  secrets.push(secret);
  const isolatedEnv = path.join(DSH_HOME, '.env');
  writeFileSync(isolatedEnv, 'DEEPSEEK_API_KEY=' + secret + '\n');
  chmodSync(isolatedEnv, 0o600);
  const envMode = run('stat', ['-c', '%a', isolatedEnv]).stdout.trim();
  log(`PROFILE ${PROFILE} linked=${run('readlink', [link]).stdout.trim() === ROOT} envMode=${envMode}`);
}
const configDump = run('dsh', ['--profile', PROFILE, '--patch', path.join(DSH_HOME, 'overlay.yml'), '--dump-config'], { env: dshEnv, cwd: FIXTURE_DIR });
const dump = configDump.stdout;
const inlineRows = (dump.match(/^- id: inline-comments$/gm) || []).length;
const pluginNames = (dump.match(/@rohanawhad\/dsh-inline-comments/g) || []).length;
log(`PROFILE_DUMP rc=${configDump.status} inlineRows=${inlineRows} pluginNames=${pluginNames}`);
if (configDump.status !== 0 || inlineRows !== 1 || pluginNames !== 1) throw new Error('isolated profile must have exactly one inline-comments row');

// ---------- host ----------
let hostProc;
let hostUrl;
let hostPort;
let hostStdout = '';
let hostStderr = '';
const hostReady = new Promise((resolve, reject) => {
  const timeout = setTimeout(() => reject(new Error('host boot timeout')), 90000);
  hostProc = spawn('dsh', ['--profile', PROFILE, '--patch', path.join(DSH_HOME, 'overlay.yml'), '--no-open', '--host', '127.0.0.1', '--port', '0'], {
    cwd: FIXTURE_DIR, env: dshEnv, stdio: ['ignore', 'pipe', 'pipe'],
  });
  const onData = (chunk) => {
    const text = chunk.toString();
    hostStdout += text;
    const clean = text.replace(/\x1b\[[0-9;]*m/g, '');
    const match = /dsh web:\s*(http:\/\/127\.0\.0\.1:(\d+)\/\?token=([^\s]+))/.exec(clean);
    if (match) {
      clearTimeout(timeout);
      secrets.push(match[3]);
      hostUrl = match[1];
      hostPort = Number(match[2]);
      resolve();
    }
  };
  hostProc.stdout.on('data', onData);
  hostProc.stderr.on('data', chunk => { hostStderr += chunk.toString(); onData(chunk); });
  hostProc.on('exit', code => { clearTimeout(timeout); reject(new Error('host exited before ready code=' + code)); });
});
try { await hostReady; } catch (error) {
  log(`HOST_BOOT_FAILED ${error.message} stdout=${redact(hostStdout.slice(-2000))} stderr=${redact(hostStderr.slice(-2000))}`);
  try { hostProc?.kill('SIGKILL'); } catch {}
  rmSync(FIXTURE_DIR, { recursive: true, force: true });
  rmSync(DSH_HOME, { recursive: true, force: true });
  throw error;
}
log(`HOST_READY pid=${hostProc.pid} port=${hostPort} urlSha=${sha256(hostUrl)}`);
if (hostPort === 3080) throw new Error('refusing to use the active GUI port');
process.on('uncaughtException', (error) => {
  log(`UNCAUGHT ${redact(error?.stack || String(error))}`);
  try { hostProc?.kill('SIGKILL'); } catch {}
  rmSync(FIXTURE_DIR, { recursive: true, force: true });
  rmSync(DSH_HOME, { recursive: true, force: true });
  process.exit(1);
});

// ---------- browser ----------
const browser = await chromium.launch({ headless: true, args: ['--enable-automation', '--disable-dev-shm-usage'] });
const browserVersion = browser.version();
let browserProfile = null;
try {
  const cdp = await browser.newBrowserCDPSession();
  const commandLine = await cdp.send('Browser.getBrowserCommandLine');
  const profileArg = commandLine.arguments.find(arg => arg.startsWith('--user-data-dir='));
  browserProfile = profileArg ? profileArg.slice('--user-data-dir='.length) : null;
  await cdp.detach();
} catch (error) { log(`BROWSER_PROFILE_CAPTURE_FAILED ${String(error).slice(0, 200)}`); }
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
const page = await context.newPage();
page.setDefaultTimeout(12000);
const pageErrors = [];
const consoleErrors = [];
const failedRequests = [];
const promptRequests = [];
const sessionCreateRequests = [];
const rpcMethods = new Map();
const pluginResponses = [];
page.on('pageerror', error => { pageErrors.push(String(error)); log(`PAGEERROR ${redact(String(error).slice(0, 500))}`); });
page.on('console', message => {
  if (['error', 'warning'].includes(message.type())) {
    const text = `${message.type()}: ${message.text().slice(0, 400)}`;
    consoleErrors.push(text);
    log(`CONSOLE ${redact(text)}`);
  }
});
page.on('requestfailed', request => {
  const info = `${request.method()} ${redact(request.url().slice(0, 300))} ${request.failure()?.errorText || ''}`;
  failedRequests.push(info);
  log(`REQUESTFAILED ${info}`);
});
page.on('response', async response => {
  const url = response.url();
  if (!url.includes('dsh-inline-comments') && !url.includes('plugins/')) return;
  try {
    const body = Buffer.from(await response.body());
    const contains = body.includes(readFileSync(path.join(ROOT, 'client.js')));
    pluginResponses.push({ url: redact(url).slice(0, 400), status: response.status(), sha256: sha256(body), bytes: body.length, containsSealedClient: contains });
    if (contains || url.includes('dsh-inline-comments')) log(`PLUGIN_RESPONSE ${json(pluginResponses[pluginResponses.length - 1])}`);
  } catch (error) { log(`PLUGIN_RESPONSE_BODY_ERROR ${redact(url).slice(0, 300)} ${String(error).slice(0, 200)}`); }
});
page.on('request', request => {
  const url = new URL(request.url());
  if (!url.pathname.startsWith('/api/')) return;
  const method = url.pathname.slice('/api/'.length);
  rpcMethods.set(method, (rpcMethods.get(method) || 0) + 1);
  let body;
  try { body = request.postData() ? JSON.parse(request.postData()) : undefined; } catch {}
  const args = body?.payload?.args || {};
  if (body?.method === 'session/prompt') {
    const entries = args.request?.content || [];
    promptRequests.push({
      at: Date.now(), rpcId: body.rpcId, sessionId: args.request?.sessionId, requestId: args.request?.requestId,
      contentTypes: entries.map(entry => entry?.type), text: entries.filter(entry => entry?.type === 'text').map(entry => entry.text).join('').slice(0, 1000),
    });
    log(`PROMPT_REQUEST count=${promptRequests.length} sessionId=${args.request?.sessionId} requestId=${args.request?.requestId}`);
  }
  if (body?.method === 'session/create') {
    sessionCreateRequests.push({ at: Date.now(), workspaceId: args.request?.workspaceId, sessionId: args.request?.sessionId });
  }
});

async function rpc(method, args, label = method) {
  const cookies = await context.cookies();
  const cookieHeader = cookies.map(cookie => `${cookie.name}=${cookie.value}`).join('; ');
  const response = await fetch(new URL(`/api/${method}`, hostUrl).toString(), {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
    body: JSON.stringify({ type: 'client-request', rpcId: randomUUID(), method, payload: { args } }),
  });
  const text = await response.text();
  let body;
  try { body = JSON.parse(text); } catch {}
  log(`RPC ${label} status=${response.status} ok=${body?.result?.ok === true} bytes=${text.length}`);
  if (response.status >= 400 || body?.result?.ok === false) log(`RPC_ERROR ${label} ${redact(text.slice(0, 1000))}`);
  return body;
}
async function sessionList() {
  const body = await rpc('session/list', { _request: {} }, 'session-list');
  return body?.result?.value?.items || [];
}
async function sessionProjection(sessionId) {
  const body = await rpc('session/projections', { request: { sessionId } }, 'session-projection');
  return body?.result?.value;
}
async function sessionPageRecords(sessionId) {
  const projection = await sessionProjection(sessionId);
  const throughSeq = projection?.asOfSeq;
  if (typeof throughSeq !== 'number') return [];
  const page = await rpc('session/page', { request: { address: { kind: 'session', sessionId }, throughSeq, maxMessages: 250 } }, 'session-page');
  return page?.result?.value?.records || [];
}

// ---------- UI ----------
async function dismissNotice() {
  const notice = page.getByRole('button', { name: /^Continue$/ });
  if (await notice.count()) { await notice.first().click().catch(() => {}); await page.waitForTimeout(400); }
}
async function chooseWorkspace(title) {
  const chooser = page.locator('button[aria-label="Choose workspace"]').first();
  await chooser.waitFor({ state: 'visible', timeout: 30000 });
  if ((await chooser.innerText().catch(() => '')).trim() === title) return true;
  await chooser.click();
  await page.waitForTimeout(500);
  const item = page.getByRole('menuitem', { name: title, exact: true }).first();
  if (await item.count()) { await item.click(); await page.waitForTimeout(1000); return (await chooser.innerText().catch(() => '')).trim() === title; }
  const menu = await page.getByRole('menuitem').allInnerTexts().catch(() => []);
  log(`WORKSPACE_MENU ${json(menu.slice(0, 20))}`);
  return false;
}
async function selectedSessionId() {
  return await page.evaluate(() => {
    const row = document.querySelector('[role="treeitem"][aria-selected="true"][data-row-key^="session:"]');
    return row ? row.getAttribute('data-row-key').slice('session:'.length) : null;
  });
}
async function ensureSessionSelected(sessionId) {
  const rowSelector = `[role="treeitem"][data-row-key="session:${sessionId}"]`;
  for (let attempt = 0; attempt < 20; attempt++) {
    const current = await selectedSessionId();
    if (current === sessionId) return true;
    const row = page.locator(rowSelector).first();
    if (await row.count()) { try { await row.click({ timeout: 3000 }); } catch {} }
    await page.waitForTimeout(400);
  }
  return (await selectedSessionId()) === sessionId;
}
async function composerState() {
  return await page.evaluate(() => {
    const composer = document.querySelector('[contenteditable="true"]');
    return {
      present: !!composer,
      text: composer ? composer.innerText : null,
      chips: composer ? composer.querySelectorAll('[data-composer-chip]').length : -1,
      dialogs: document.querySelectorAll('[data-inline-comments-ui] [role="dialog"]').length,
      popups: [...document.querySelectorAll('[data-inline-comments-ui][popover]')].filter(element => element.matches(':popover-open')).map(element => (element.innerText || '').trim().slice(0, 80)),
      plugins: [...document.querySelectorAll('[data-composer-chip]')].map(element => element.getAttribute('data-composer-chip')),
    };
  });
}
async function focusComposerAtEnd() {
  const composer = page.locator('[contenteditable="true"]').first();
  await composer.waitFor({ state: 'visible', timeout: 30000 });
  const box = await composer.boundingBox();
  if (!box) throw new Error('composer has no box');
  await page.mouse.click(box.x + box.width - 25, box.y + box.height / 2);
  await page.waitForTimeout(250);
  const state = await composerState();
  if (state.dialogs) throw new Error('clicking the composer opened a dialog');
  return state;
}
async function clearComposer() {
  if ((await composerState()).dialogs) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
  let state = await composerState();
  if (state.chips === 0 && (state.text || '').trim() === '') return state;
  await focusComposerAtEnd();
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.keyboard.press('Control+a');
    await page.waitForTimeout(150);
    await page.keyboard.press('Backspace');
    await page.waitForTimeout(400);
    state = await composerState();
    if (state.chips === 0 && (state.text || '').trim() === '') break;
  }
  log(`COMPOSER_CLEARED ${json(state)}`);
  return state;
}
async function copyDraft() {
  await page.keyboard.press('Escape').catch(() => {});
  await focusComposerAtEnd();
  await page.keyboard.press('Control+a');
  await page.waitForTimeout(150);
  await page.keyboard.press('Control+c');
  await page.waitForTimeout(400);
  const result = await page.evaluate(async () => {
    try { return { ok: true, text: await navigator.clipboard.readText() }; } catch (error) { return { ok: false, error: String(error) }; }
  });
  // Collapse the composer selection so a subsequent chip click activates the reference instead of editing text.
  await page.keyboard.press('ArrowRight').catch(() => {});
  await page.waitForTimeout(150);
  return result;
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
  return value.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}
const tagText = (ref, tag) => decodeEnvelopeText(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`).exec(ref)?.[1]);
const sourceOf = (ref) => { const match = /<source\b([^>]*)>([^<]*)<\/source>/.exec(ref); return match ? { attrs: match[1], value: match[2] } : undefined; };

async function resetSelection() {
  await page.keyboard.press('Escape').catch(() => {});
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
async function selectionState() {
  return await page.evaluate(() => {
    const selection = window.getSelection();
    const range = selection && selection.rangeCount === 1 ? selection.getRangeAt(0) : null;
    const rects = range ? [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0).map(rect => ({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom })) : [];
    return { text: selection ? selection.toString() : '', rangeCount: selection ? selection.rangeCount : 0, collapsed: selection ? selection.isCollapsed : null, rects };
  });
}
async function popupInfo() {
  return await page.evaluate(() => [...document.querySelectorAll('[data-inline-comments-ui][popover]')].filter(element => element.matches(':popover-open')).map(element => ({
    text: (element.innerText || '').trim().slice(0, 100), rect: element.getBoundingClientRect().toJSON(),
  })));
}
function popupNearSelection(popup, selection) {
  if (!popup?.rect || !selection?.rects?.length) return false;
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const rect of selection.rects) { left = Math.min(left, rect.left); top = Math.min(top, rect.top); right = Math.max(right, rect.right); bottom = Math.max(bottom, rect.bottom); }
  const horizontalGap = Math.max(0, popup.rect.left - right, left - popup.rect.right);
  const verticalGap = Math.max(0, popup.rect.top - bottom, top - popup.rect.bottom);
  return horizontalGap <= 180 && verticalGap <= 180;
}
async function waitForAdd(timeout = 4000) {
  const started = Date.now();
  for (;;) {
    const pops = await popupInfo();
    const add = pops.find(popup => popup.text.includes('Add comment'));
    if (add) return { popup: add, count: pops.length };
    if (Date.now() - started > timeout) return { popup: undefined, count: pops.length };
    await page.waitForTimeout(150);
  }
}
async function waitNoPopup(timeout = 2500) {
  const started = Date.now();
  for (;;) {
    const count = await page.evaluate(() => document.querySelectorAll('.dic-selection, [data-inline-comments-ui] [role="dialog"]').length);
    if (count === 0) return true;
    if (Date.now() - started > timeout) return false;
    await page.waitForTimeout(150);
  }
}
async function clickAddAndReadEditor() {
  const add = page.locator('.dic-selection button').first();
  await add.waitFor({ state: 'visible', timeout: 10000 });
  await add.click();
  await page.locator('[data-inline-comments-ui] [role="dialog"]').first().waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForTimeout(400);
  const editor = await readEditor();
  const composer = await composerState();
  return { editor, composer };
}
async function readEditor() {
  return await page.evaluate(() => ({
    dialogs: [...document.querySelectorAll('[data-inline-comments-ui] [role="dialog"]')].map(dialog => ({
      aria: dialog.getAttribute('aria-label'), quote: dialog.querySelector('.dic-quote')?.innerText, source: dialog.querySelector('.dic-source')?.innerText,
      textarea: dialog.querySelector('textarea')?.value, text: dialog.innerText.slice(0, 500),
    })),
    composerChips: document.querySelector('[contenteditable="true"]')?.querySelectorAll('[data-composer-chip]').length ?? -1,
  }));
}
async function cancelEditor() {
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(400);
  await resetSelection();
  await waitNoPopup(2500);
}
async function saveEditor(note) {
  await page.locator('#dic-comment-text').fill(note);
  await page.waitForTimeout(150);
  const before = await composerState();
  await page.locator('.dic-primary').click();
  await page.waitForTimeout(900);
  const after = await composerState();
  return { before, after };
}

// ---------- assistant targeting ----------
const MARKDOWN_TOKENS = ['G5Nw3G_markdown', '_markdown_1ypvv_5'];
async function inspectAssistantRoot() {
  return await page.evaluate((tokens) => {
    const has = (el, token) => (el.getAttribute('class') || '').split(/\s+/).includes(token);
    const roots = [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"] div')].filter(el => tokens.some(token => has(el, token)));
    const withTargets = roots.filter(el => el.querySelector('a[href="https://github.com/RohanAwhad/dsh-inline-comments"]') && el.querySelector('button'));
    const root = withTargets[withTargets.length - 1] || roots[roots.length - 1];
    if (!root) return null;
    return {
      rootClass: root.getAttribute('class'), marker: root.getAttribute('data-text-interaction-source'),
      text: (root.innerText || '').slice(0, 1500),
      chips: [...root.querySelectorAll('button')].map(button => ({
        cls: button.getAttribute('class'), text: (button.innerText || '').trim(), title: button.getAttribute('title'),
        ariaLabel: button.getAttribute('aria-label'), tabindex: button.getAttribute('tabindex'),
        inCode: !!button.closest('code'), iconClass: button.querySelector('svg')?.getAttribute('class') || null,
        iconPaths: [...button.querySelectorAll('svg path')].map(path => ({ vector: path.getAttribute('vector-effect'), d: (path.getAttribute('d') || '').slice(0, 40) })),
      })),
      links: [...root.querySelectorAll('a[href]')].map(anchor => ({ href: anchor.getAttribute('href'), text: (anchor.innerText || '').trim(), tabindex: anchor.getAttribute('tabindex'), target: anchor.getAttribute('target'), rel: anchor.getAttribute('rel'), iconClass: anchor.querySelector('svg')?.getAttribute('class') || null, iconPaths: [...anchor.querySelectorAll('svg path')].map(path => ({ vector: path.getAttribute('vector-effect'), d: (path.getAttribute('d') || '').slice(0, 40) })) })),
      math: root.querySelectorAll('.katex').length,
      rows: [...document.querySelectorAll('[data-chat-flow-kind]')].map(row => ({ kind: row.getAttribute('data-chat-flow-kind'), key: row.getAttribute('data-chat-node-key'), text: (row.innerText || '').slice(0, 120) })),
    };
  }, MARKDOWN_TOKENS);
}
async function markAssistantRoot() {
  return await page.evaluate((tokens) => {
    const has = (el, token) => (el.getAttribute('class') || '').split(/\s+/).includes(token);
    const roots = [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"] div')].filter(el => tokens.some(token => has(el, token)));
    const withTargets = roots.filter(el => el.querySelector('a[href="https://github.com/RohanAwhad/dsh-inline-comments"]') && el.querySelector('button'));
    const root = withTargets[withTargets.length - 1] || roots[roots.length - 1];
    if (!root) return false;
    for (const previous of document.querySelectorAll('[data-i011-target]')) previous.removeAttribute('data-i011-target');
    root.setAttribute('data-i011-target', '1');
    return true;
  }, MARKDOWN_TOKENS);
}
async function waitForAssistant(sessionId, timeout = 300000) {
  const started = Date.now();
  let lastText = '', stableSince = 0, last = null, item = null;
  while (Date.now() - started < timeout) {
    last = await inspectAssistantRoot();
    const items = await sessionList();
    item = items.find(entry => entry.sessionId === sessionId);
    const running = item?.running;
    if (last && last.chips.some(chip => /fileMention|fileLink/.test(chip.cls || '')) && last.links.length > 0 && running === false) {
      if (last.text === lastText) { if (!stableSince) stableSince = Date.now(); }
      else { stableSince = 0; lastText = last.text; }
      if (stableSince && Date.now() - stableSince > 1500) break;
    } else { lastText = last?.text || ''; stableSince = 0; }
    await page.waitForTimeout(500);
  }
  return { root: last, item, running: item?.running, elapsedMs: Date.now() - started };
}
async function targetSelectionPoints() {
  return await page.evaluate(() => {
    const root = document.querySelector('[data-i011-target="1"]');
    if (!root) return { error: 'target root missing' };
    const targets = [...root.querySelectorAll('a[href], button')].filter(element => !element.closest('.katex'));
    if (!targets.length) return { error: 'no target links/chips' };
    const first = targets[0], last = targets[targets.length - 1];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) nodes.push(node);
    const before = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    const insideTarget = text => targets.some(target => target.contains(text));
    const usable = text => !insideTarget(text) && text.data.trim() && !text.parentElement?.closest('svg') && !text.parentElement?.closest('.katex');
    const beforeNodes = nodes.filter(text => usable(text) && before(text, first));
    const afterNodes = nodes.filter(text => usable(text) && before(last, text));
    let startNode = beforeNodes[beforeNodes.length - 1], startIndex = 0;
    if (!startNode) {
      // Fall back to the first target's preceding text if any, else its own label.
      const own = nodes.filter(text => insideTarget(text) && text.data.trim() && !text.parentElement?.closest('svg'));
      startNode = own[0]; startIndex = 0;
      if (!startNode) return { error: 'no text before targets' };
    }
    while (startIndex < startNode.data.length && /\s/.test(startNode.data[startIndex])) startIndex++;
    let endNode = afterNodes[0], endIndex = 0;
    if (endNode) {
      endIndex = endNode.data.length;
      while (endIndex > 0 && /\s/.test(endNode.data[endIndex - 1])) endIndex--;
    } else {
      const own = nodes.filter(text => insideTarget(text) && text.data.trim() && !text.parentElement?.closest('svg'));
      endNode = own[own.length - 1];
      if (!endNode) return { error: 'no text after targets' };
      endIndex = endNode.data.length;
      while (endIndex > 0 && /\s/.test(endNode.data[endIndex - 1])) endIndex--;
    }
    const charRect = (text, index) => { const range = document.createRange(); range.setStart(text, index); range.setEnd(text, index + 1); return range.getBoundingClientRect(); };
    startNode.parentElement?.scrollIntoView({ block: 'center', inline: 'nearest' });
    let startRect = charRect(startNode, startIndex), endRect = charRect(endNode, endIndex - 1);
    if (startRect.top < 0 || startRect.bottom > innerHeight || endRect.top < 0 || endRect.bottom > innerHeight) {
      endNode.parentElement?.scrollIntoView({ block: 'center', inline: 'nearest' });
      startRect = charRect(startNode, startIndex); endRect = charRect(endNode, endIndex - 1);
    }
    return {
      start: { x: startRect.left + Math.min(2, startRect.width / 2), y: startRect.top + startRect.height / 2 },
      end: { x: endRect.right - Math.min(2, endRect.width / 2), y: endRect.top + endRect.height / 2 },
      labels: targets.map(target => (target.innerText || '').trim()),
      targetClasses: targets.map(target => ({ tag: target.tagName.toLowerCase(), cls: target.getAttribute('class'), inCode: !!target.closest('code'), text: (target.innerText || '').trim() })),
      startText: startNode.data.slice(0, 120), endText: endNode.data.slice(0, 120),
    };
  });
}
async function plainSelectionPoints() {
  return await page.evaluate(() => {
    const root = document.querySelector('[data-i011-target="1"]');
    if (!root) return { error: 'target root missing' };
    const targets = [...root.querySelectorAll('a[href], button')];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.data.trim() || node.parentElement?.closest('svg') || node.parentElement?.closest('.katex')) continue;
      if (targets.some(target => target.contains(node))) continue;
      const match = /[A-Za-z]{4,}/.exec(node.data);
      if (!match) continue;
      const startIndex = match.index, endIndex = match.index + match[0].length;
      const charRect = (index) => { const range = document.createRange(); range.setStart(node, index); range.setEnd(node, index + 1); return range.getBoundingClientRect(); };
      node.parentElement?.scrollIntoView({ block: 'center', inline: 'nearest' });
      const startRect = charRect(startIndex), endRect = charRect(endIndex - 1);
      return { start: { x: startRect.left + Math.min(2, startRect.width / 2), y: startRect.top + startRect.height / 2 }, end: { x: endRect.right - Math.min(2, endRect.width / 2), y: endRect.top + endRect.height / 2 }, word: match[0], nodeText: node.data.slice(0, 100) };
    }
    return { error: 'no plain text node' };
  });
}
async function mathSelectionPoints() {
  return await page.evaluate(() => {
    const root = document.querySelector('[data-i011-target="1"]');
    if (!root) return { error: 'target root missing' };
    const katex = root.querySelector('.katex');
    if (!katex) return { error: 'no katex in target root' };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) nodes.push(node);
    const before = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    const beforeNodes = nodes.filter(text => text.data.trim() && before(text, katex) && !text.parentElement?.closest('svg') && !text.parentElement?.closest('.katex'));
    const startNode = beforeNodes[beforeNodes.length - 1];
    if (!startNode) return { error: 'no text before math' };
    let startIndex = 0;
    while (startIndex < startNode.data.length && /\s/.test(startNode.data[startIndex])) startIndex++;
    const mathWord = startNode.data.indexOf('math');
    if (mathWord >= 0) startIndex = mathWord;
    const visible = nodes.filter(text => text.parentElement?.closest('.katex-html') && text.data.replace(/[\u200b\s]/g, ''));
    const endNode = visible[visible.length - 1];
    if (!endNode) return { error: 'no visible math text' };
    let endIndex = endNode.data.length;
    while (endIndex > 0 && /[\u200b\s]/.test(endNode.data[endIndex - 1])) endIndex--;
    const charRect = (text, index) => { const range = document.createRange(); range.setStart(text, index); range.setEnd(text, index + 1); return range.getBoundingClientRect(); };
    startNode.parentElement?.scrollIntoView({ block: 'center', inline: 'nearest' });
    const startRect = charRect(startNode, startIndex), endRect = charRect(endNode, endIndex - 1);
    return { start: { x: startRect.left + Math.min(2, startRect.width / 2), y: startRect.top + startRect.height / 2 }, end: { x: endRect.right - Math.min(2, endRect.width / 2), y: endRect.top + endRect.height / 2 }, startText: startNode.data.slice(0, 100), endText: endNode.data.slice(0, 100) };
  });
}

// ---------- generic sidebar/preview helpers ----------
async function ensureFilesSidebar() {
  const openRight = page.locator('button[aria-label="Open right sidebar"]');
  if (await openRight.count() && await openRight.first().isVisible().catch(() => false)) { await openRight.first().click(); await page.waitForTimeout(700); log('SIDEBAR right sidebar opened'); }
  if (await page.locator('[data-rightbar-col] [data-files-entry]').count()) return true;
  const filesTab = page.locator('[data-dockkit-strip-tabs] [role="tab"]').filter({ hasText: /^Files$/ }).first();
  if (await filesTab.count()) { await filesTab.click(); await page.waitForTimeout(700); if (await page.locator('[data-rightbar-col] [data-files-entry]').count()) return true; }
  const startTab = page.locator('[data-dockkit-strip-tabs] [role="tab"]').filter({ hasText: /^Start$/ }).first();
  if (await startTab.count()) { await startTab.click(); await page.waitForTimeout(500); }
  const wsEntry = page.getByRole('button', { name: /Workspace files/i }).first();
  if (await wsEntry.count()) { await wsEntry.click(); await page.waitForTimeout(1200); }
  return (await page.locator('[data-rightbar-col] [data-files-entry]').count()) > 0;
}
async function openFile(file) {
  if (!(await ensureFilesSidebar())) return { error: 'workspace files sidebar unavailable' };
  const entry = page.locator(`[data-rightbar-col] [data-files-entry="file"][data-files-path$="/${file}"]`).first();
  if (!(await entry.count())) return { error: 'file entry not found', files: await page.locator('[data-rightbar-col] [data-files-entry]').allInnerTexts() };
  await entry.click();
  const started = Date.now();
  let last = null;
  while (Date.now() - started < 120000) {
    last = await page.evaluate(() => {
      const owner = document.querySelector('[data-document-preview]');
      return {
        preview: owner?.getAttribute('data-document-preview') || null,
        state: owner?.getAttribute('data-textpreview-state') || null,
        text: (owner?.innerText || '').slice(0, 400),
        textLayer: !!owner?.querySelector('.textLayer'), sentinel: !!owner?.querySelector('.endOfContent'),
        failed: !!owner?.querySelector('[data-textpreview-failed]'), markdown: !!owner?.querySelector('[data-document-markdown]'),
        code: !!owner?.querySelector('[data-code-preview]'), plain: !!owner?.querySelector('[data-textpreview-plain]'),
        rootClass: owner?.querySelector('[data-document-markdown] > div')?.getAttribute('class') || null,
        anchorTabindex: owner?.querySelector('[data-document-markdown] a')?.getAttribute('tabindex') ?? 'ABSENT',
        activeTab: document.querySelector('[role=tab][aria-selected=true]')?.innerText || '',
      };
    });
    if (last.preview) {
      if (['markdown', 'code', 'text'].some(kind => last.preview.endsWith('/' + kind)) && (last.markdown || last.code || last.plain)) break;
      if ((last.preview.endsWith('/pdf') || last.preview.endsWith('/office')) && last.textLayer && last.sentinel && !last.failed) break;
      if (last.failed) break;
    }
    await page.waitForTimeout(500);
  }
  log(`OPEN_FILE ${file} ${redact(json(last || {}))}`);
  return last || { error: 'preview timeout' };
}
async function previewWrapperInfo() {
  return await page.evaluate(() => {
    const ownerControl = '[data-document-preview],[data-textpreview-body],button,input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="tab"],[role="toolbar"],[role="textbox"],[role="status"],[data-dockkit-float-title],[data-code-block-banner],[data-inline-comments-ui],iframe,object,embed,img,svg,canvas,video,audio';
    const owner = document.querySelector('[data-document-preview]');
    const body = owner?.querySelector('[data-textpreview-body]');
    const parent = body?.parentElement;
    const frame = owner?.querySelector('[data-document-zoom-frame]');
    const frameAncestorChain = [];
    for (let el = frame; el && el !== owner; el = el.parentElement) {
      frameAncestorChain.push({
        tag: el.tagName,
        slot: el.getAttribute('data-slot'),
        cls: (el.getAttribute('class') || '').slice(0, 80),
        previewBody: el.hasAttribute('data-textpreview-body'),
        content: el.hasAttribute('data-textpreview-content'),
        htmlDiv: el.namespaceURI === 'http://www.w3.org/1999/xhtml' && el.localName === 'div',
        ownerOrControl: el.matches(ownerControl),
      });
    }
    frameAncestorChain.reverse();
    return {
      bodyCount: owner ? owner.querySelectorAll('[data-textpreview-body]').length : null,
      contentWrapperCount: owner ? owner.querySelectorAll('[data-textpreview-content]').length : null,
      bodyParentTag: body?.parentElement?.tagName ?? null,
      bodyParentAttrs: body?.parentElement ? [...body.parentElement.attributes].map(attr => [attr.name, attr.value.slice(0, 60)]) : [],
      bodyParentIsOwner: !!owner && body?.parentElement === owner,
      directBodyChildren: owner ? owner.querySelectorAll(':scope > [data-textpreview-body]').length : null,
      contentWrapperPresent: !!owner?.querySelector(':scope > [data-textpreview-content]'),
      bodyParentIsDirectChildOfOwner: !!owner && !!parent && parent !== owner && parent.parentElement === owner,
      bodyParentHtmlDiv: !!parent && parent.namespaceURI === 'http://www.w3.org/1999/xhtml' && parent.localName === 'div',
      bodyParentMarked: !!parent?.hasAttribute('data-textpreview-content'),
      frameAncestorChain,
      bodySlotWrappers: body ? [...body.querySelectorAll('[data-slot]')].map(el => el.getAttribute('data-slot')) : [],
    };
  });
}
const previewChainLabels = (info) => info.frameAncestorChain.map(node => (
  node.slot ?? (node.previewBody ? 'body' : node.content ? 'wrapper' : node.tag.toLowerCase())
));
async function closePreviewTabs() {
  for (let guard = 0; guard < 8; guard++) {
    const target = await page.evaluate(() => {
      const tabs = [...document.querySelectorAll('[data-dockkit-strip-tabs] [role="tab"]')].filter(tab => !/^(Files|Start)$/.test((tab.innerText || '').trim()));
      const tab = tabs.find(item => item.querySelector('button[aria-label="Close"]'));
      return tab ? { text: (tab.innerText || '').trim() } : null;
    });
    if (!target) break;
    const tab = page.locator('[data-dockkit-strip-tabs] [role="tab"]').filter({ hasText: target.text }).first();
    await tab.hover().catch(() => {});
    await page.waitForTimeout(150);
    const close = tab.locator('button[aria-label="Close"]');
    try { await close.click({ timeout: 3000, force: true }); } catch { await close.evaluate(el => el.click()).catch(() => {}); }
    await page.waitForTimeout(300);
  }
}
async function pointsInPreview(startText, endText, endOffset) {
  return await page.evaluate(({ startText, endText, endOffset }) => {
    const owners = ['[data-document-markdown]', '[data-code-preview]', '[data-textpreview-plain]', '[data-pdf-preview]'];
    let root = null;
    for (const selector of owners) { const candidate = document.querySelector(`[data-document-preview] ${selector}`); if (candidate) { root = candidate; break; } }
    if (!root) return { error: 'no preview root' };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) { if (node.parentElement?.closest('.katex-mathml')) continue; nodes.push(node); }
    let startIndex = -1, startAt = -1;
    for (let i = 0; i < nodes.length; i++) { const index = nodes[i].data.indexOf(startText); if (index >= 0) { startIndex = i; startAt = index; break; } }
    if (startIndex < 0) return { error: 'start text not found', texts: nodes.map(n => n.data).slice(0, 40) };
    let endIndex = -1, endAt = -1;
    for (let i = startIndex; i < nodes.length; i++) {
      const index = nodes[i].data.indexOf(endText, i === startIndex ? startAt : 0);
      if (index >= 0) { endIndex = i; endAt = index + (endOffset === undefined ? endText.length : endOffset); break; }
    }
    if (endIndex < 0) return { error: 'end text not found', texts: nodes.map(n => n.data).slice(0, 40) };
    const startNode = nodes[startIndex], endNode = nodes[endIndex];
    startNode.parentElement?.scrollIntoView({ block: 'center', inline: 'nearest' });
    const charRect = (text, index) => { const range = document.createRange(); range.setStart(text, index); range.setEnd(text, index + 1); return range.getBoundingClientRect(); };
    const startRect = charRect(startNode, startAt), endRect = charRect(endNode, endAt - 1);
    return { start: { x: startRect.left + Math.min(2, startRect.width / 2), y: startRect.top + startRect.height / 2 }, end: { x: endRect.right - Math.min(2, endRect.width / 2), y: endRect.top + endRect.height / 2 }, startNode: startNode.data.slice(0, 100), endNode: endNode.data.slice(0, 100) };
  }, { startText, endText, endOffset });
}
async function pointsForPreviewMath() {
  return await page.evaluate(() => {
    const root = document.querySelector('[data-document-preview] [data-document-markdown]');
    if (!root) return { error: 'no markdown preview' };
    const katex = root.querySelector('.katex');
    if (!katex) return { error: 'no katex' };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) { if (!node.parentElement?.closest('.katex-mathml')) nodes.push(node); }
    const before = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    const startNode = [...nodes].reverse().find(text => text.data.trim() && before(text, katex));
    const visible = nodes.filter(text => text.parentElement?.closest('.katex-html') && text.data.replace(/[\u200b\s]/g, ''));
    const endNode = visible[visible.length - 1];
    if (!startNode || !endNode) return { error: 'math text nodes missing' };
    let startIndex = startNode.data.search(/\S/);
    const mathWord = startNode.data.indexOf('math');
    if (mathWord >= 0) startIndex = mathWord;
    let endIndex = endNode.data.length;
    while (endIndex > 0 && /[\u200b\s]/.test(endNode.data[endIndex - 1])) endIndex--;
    const charRect = (text, index) => { const range = document.createRange(); range.setStart(text, index); range.setEnd(text, index + 1); return range.getBoundingClientRect(); };
    startNode.parentElement?.scrollIntoView({ block: 'center', inline: 'nearest' });
    const startRect = charRect(startNode, startIndex), endRect = charRect(endNode, endIndex - 1);
    return { start: { x: startRect.left + Math.min(2, startRect.width / 2), y: startRect.top + startRect.height / 2 }, end: { x: endRect.right - Math.min(2, endRect.width / 2), y: endRect.top + endRect.height / 2 }, startNode: startNode.data.slice(0, 100), endNode: endNode.data.slice(0, 100) };
  });
}
async function previewSelection(selector) {
  const root = page.locator(selector).first();
  if (!(await root.count())) return { error: 'missing selector ' + selector };
  const text = await root.innerText();
  return { text };
}

// ---------- main ----------
let workspace = null;
let sessionId = null;
let assistantEventInfo = null;
let baselinePromptCount = 0;
let promptSentAt = 0;
let assistantWait = null;
let activeBeforeJson = json(activeBefore);
let exitCode = 0;

try {
  await page.goto(hostUrl, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(4000);
  await dismissNotice();
  const boot = await page.evaluate(() => ({
    boot: window.__DSH_BOOT__ ? JSON.stringify(window.__DSH_BOOT__).includes('dsh-inline-comments') : false,
    choose: !!document.querySelector('button[aria-label="Choose workspace"]'),
    title: document.title,
    errors: [],
  }));
  log(`APP boot=${json(boot)} browser=${browserVersion} profile=${browserProfile ? '<present>' : '<absent>'}`);
  record('served-plugin-loaded', 'browser loaded the exact sealed worktree client bytes and boot metadata includes the plugin', { response: pluginResponses, boot }, pluginResponses.some(response => response.containsSealedClient) && boot.boot === true);
  record('isolated-profile-single-row', 'exactly one injected inline-comments row in the isolated profile', { inlineRows, pluginNames, profile: PROFILE, dshHome: DSH_HOME }, inlineRows === 1 && pluginNames === 1);

  const workspaceResponse = await rpc('workspace/create', { request: { path: FIXTURE_DIR } }, 'create-fixture-workspace');
  workspace = workspaceResponse?.result?.value?.workspace;
  log(`WORKSPACE_CREATED ${json({ workspaceId: workspace?.workspaceId, title: workspace?.title, created: workspaceResponse?.result?.value?.created, path: workspace?.path })}`);
  if (!workspace?.workspaceId) throw new Error('workspace creation failed');
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(3500);
  await dismissNotice();
  const chose = await chooseWorkspace(workspace.title);
  record('isolated-workspace-selected', 'disposable fixture workspace is selected in the isolated app', { title: workspace.title, chose }, chose);

  const newButton = page.locator(`button[aria-label="New session in ${workspace.title}"]`).first();
  await newButton.waitFor({ state: 'attached', timeout: 15000 });
  const beforeCreateCount = sessionCreateRequests.length;
  await newButton.evaluate(element => element.click());
  await page.waitForTimeout(1800);
  let created = sessionCreateRequests.slice(beforeCreateCount).find(item => item.workspaceId === workspace.workspaceId);
  if (!created) {
    const globalNew = page.locator('button[aria-label="New session"]').first();
    if (await globalNew.count()) { await globalNew.click(); await page.waitForTimeout(1800); }
    created = sessionCreateRequests.slice(beforeCreateCount).find(item => item.workspaceId === workspace.workspaceId);
  }
  sessionId = created?.sessionId || await selectedSessionId();
  if (!sessionId) throw new Error('UI session creation did not produce a sessionId');
  log(`SESSION_CREATED ${json({ sessionId, workspaceId: created?.workspaceId, requestObserved: !!created })}`);
  const selected = await ensureSessionSelected(sessionId);
  const sessionInfo = (await sessionList()).find(item => item.sessionId === sessionId);
  const sessionSummary = { selected, sessionId, workspaceId: created?.workspaceId, blank: sessionInfo?.blank, running: sessionInfo?.running, cwd: sessionInfo?.cwd, turns: sessionInfo?.projections?.values?.sessionStats?.turns };
  record('fresh-disposable-session', 'a fresh blank session in the disposable workspace is created and selected', sessionSummary, selected && sessionInfo?.blank === true && (sessionInfo?.projections?.values?.sessionStats?.turns ?? 0) === 0 && sessionInfo?.cwd === FIXTURE_DIR);
  await ensureSessionSelected(sessionId);
  const beforeComposer = await composerState();
  if (beforeComposer.chips !== 0 || (beforeComposer.text || '').trim() !== '' || beforeComposer.dialogs !== 0) throw new Error('composer not empty before prompt: ' + json(beforeComposer));
  const composer = page.locator('[contenteditable="true"]').first();
  await composer.click();
  await composer.fill(PROMPT);
  await page.waitForTimeout(400);
  const send = page.locator('button[aria-label="Send message"]').first();
  const sendEnabled = await send.isEnabled().catch(() => false);
  record('prompt-prepared', 'single authorized prompt is in the composer and Send is enabled', { sendEnabled, composer: await composerState() }, sendEnabled);
  if (!sendEnabled) throw new Error('Send disabled');
  baselinePromptCount = promptRequests.length;
  promptSentAt = Date.now();
  await send.click();
  log(`PROMPT_SENT at=${new Date(promptSentAt).toISOString()}`);
  assistantWait = await waitForAssistant(sessionId);
  log(`PROMPT_DONE elapsedMs=${Date.now() - promptSentAt} running=${assistantWait.running} rootText=${json(assistantWait.root?.text?.slice(0, 500))}`);
  if (!assistantWait.root) {
    log(`ASSISTANT_DOM ${json(await inspectAssistantRoot())}`);
    throw new Error('assistant response with rendered links/chips did not appear');
  }
  const assistantRoot = await inspectAssistantRoot();
  log(`ASSISTANT_ROOT ${json(assistantRoot)}`);
  const promptEntries = promptRequests.slice(baselinePromptCount);
  const promptEntry = promptEntries[0];
  record('prompt-response', 'one authorized model prompt produces the closing assistant response with both rendered links and file-path chips', { elapsedMs: Date.now() - promptSentAt, running: assistantWait.running, promptRequests: promptEntries.length, prompt: promptEntry?.text, responseText: assistantRoot.text.slice(0, 500) }, promptEntries.length === 1 && promptEntry?.sessionId === sessionId && assistantWait.running === false && assistantRoot.links.length > 0 && assistantRoot.chips.length > 0, { promptEntry, sessionInfo });
  record('assistant-model-call', 'live model call recorded with provider/model, timing, session/request ids and token usage', { sessionId, requestId: promptEntry?.requestId, rpcId: promptEntry?.rpcId, elapsedMs: Date.now() - promptSentAt, modelSelection: assistantWait.item?.projections?.values?.modelSelection, sessionStats: assistantWait.item?.projections?.values?.sessionStats, tokenUsage: assistantWait.item?.projections?.values?.tokenUsage }, !!promptEntry?.requestId && !!assistantWait.item?.projections?.values?.modelSelection);
  const shape = {
    rootClass: assistantRoot.rootClass,
    marker: assistantRoot.marker,
    chips: assistantRoot.chips.map(chip => ({ cls: chip.cls, tabindex: chip.tabindex, iconClass: chip.iconClass, paths: chip.iconPaths.length, vectorPaths: chip.iconPaths.filter(path => path.vector === 'non-scaling-stroke').length, inCode: chip.inCode, text: chip.text })),
    links: assistantRoot.links.map(link => ({ href: link.href, tabindex: link.tabindex, iconClass: link.iconClass, vectorPaths: link.iconPaths.filter(path => path.vector === 'non-scaling-stroke').length, text: link.text })),
    math: assistantRoot.math,
  };
  log(`ASSISTANT_SHAPE ${json(shape)}`);
  const hasCodeMention = assistantRoot.chips.some(chip => (chip.cls || '').split(/\s+/).includes('G5Nw3G_fileMention') && !(chip.cls || '').split(/\s+/).includes('G5Nw3G_fileLink') && chip.inCode);
  const hasFileLink = assistantRoot.chips.some(chip => (chip.cls || '').split(/\s+/).includes('G5Nw3G_fileMention') && (chip.cls || '').split(/\s+/).includes('G5Nw3G_fileLink') && !chip.inCode);
  const hasSiteLink = assistantRoot.links.some(link => link.href === 'https://github.com/RohanAwhad/dsh-inline-comments');
  const hasFallbackLink = assistantRoot.links.some(link => link.href === 'https://example.invalid/x');
  record('assistant-0.3-shapes', 'assistant row has G5Nw3G_markdown root/marker, both G5Nw3G_fileMention chip shapes with category vector-effect icons and tabindex=0, and site/fallback links with assistant tabindex=0', shape, (assistantRoot.rootClass || '').split(/\s+/).includes('G5Nw3G_markdown') && assistantRoot.marker !== null && hasCodeMention && hasFileLink && hasSiteLink && hasFallbackLink && assistantRoot.chips.every(chip => chip.tabindex === '0') && assistantRoot.links.every(link => link.tabindex === '0') && assistantRoot.chips.some(chip => chip.iconPaths.some(path => path.vector === 'non-scaling-stroke')));

  // session message metadata for source equality
  const records = await sessionPageRecords(sessionId);
  const assistantEvents = records.filter(record => record.event?.type === 'assistant/message');
  const lastEvent = assistantEvents[assistantEvents.length - 1];
  assistantEventInfo = { messageId: lastEvent?.event?.data?.message?.id, seq: lastEvent?.event?.seq, provider: lastEvent?.event?.data?.message?.source?.provider, model: lastEvent?.event?.data?.message?.source?.model, eventCount: assistantEvents.length };
  log(`ASSISTANT_EVENT_INFO ${json(assistantEventInfo)}`);

  // --- assistant core selection across links and both chip shapes, save/reopen/restore ---
  await resetSelection();
  const marked = await markAssistantRoot();
  if (!marked) throw new Error('could not mark assistant target root');
  const points = await targetSelectionPoints();
  log(`ASSISTANT_TARGET_POINTS ${json(points)}`);
  if (points.error) throw new Error(points.error);
  await dragSelect(points);
  const selection = await selectionState();
  log(`ASSISTANT_SELECTION ${json({ ...selection, text: selection.text.slice(0, 500) })}`);
  const addResult = await waitForAdd(4000);
  record('assistant-links-chips-add', 'real drag across rendered links and both file-chip shapes offers exactly one Add near the visible passage', { selectionText: selection.text.slice(0, 500), labels: points.labels, add: addResult.popup, popupCount: addResult.count, near: popupNearSelection(addResult.popup, selection) }, !!addResult.popup && addResult.count === 1 && popupNearSelection(addResult.popup, selection) && selection.text.trim().length > 0 && points.labels.every(label => selection.text.includes(label)));
  if (!addResult.popup) throw new Error('no Add for assistant links/chips selection');
  const opened = await clickAddAndReadEditor();
  const editor = opened.editor.dialogs[0];
  const expectedQuote = selection.text.trim();
  record('assistant-links-chips-editor', 'editor quote is the exact native assistant quote (no icon characters), no sidebar source row, zero composer chips before Save', { quote: editor?.quote, native: selection.text, source: editor?.source ?? null, composerChips: opened.composer.chips }, editor?.aria === 'Comment on selection' && editor?.quote === expectedQuote && !editor?.quote.includes('\u200b') && editor?.quote.includes('WLP-8086') && editor?.quote.includes('INT-027') && editor?.quote.includes('gateway.py') && editor?.quote.includes('state.yaml') && editor?.quote.includes('review.py') && (editor?.source ?? null) === null && opened.composer.chips === 0);
  await resetSelection();
  await markAssistantRoot();
  await targetSelectionPoints();
  // re-open editor after reset for saving
  const points2 = await targetSelectionPoints();
  await dragSelect(points2);
  const selection2 = await selectionState();
  await waitForAdd(4000);
  const opened2 = await clickAddAndReadEditor();
  const beforeSave = await composerState();
  const saved = await saveEditor('Assistant live rendering note.');
  record('assistant-save', 'Save adds exactly one ordinary native draft chip and does not send', { beforeChips: saved.before.chips, afterChips: saved.after.chips, beforeDialogs: beforeSave.dialogs, afterDialogs: saved.after.dialogs, promptCount: promptRequests.length, expectedQuote: selection2.text.trim() }, saved.before.chips === 0 && saved.after.chips === 1 && saved.after.dialogs === 0 && promptRequests.length === baselinePromptCount + 1);
  const copied = await copyDraft();
  log(`DRAFT_COPY ok=${copied.ok} length=${copied.ok ? copied.text.length : 0}`);
  const parsed = copied.ok ? parseRef(copied.text) : undefined;
  const refAttrs = parsed ? attrs(parsed.ref) : {};
  const refQuote = parsed ? tagText(parsed.ref, 'quote') : undefined;
  const refComment = parsed ? tagText(parsed.ref, 'comment') : undefined;
  record('assistant-save-source', 'saved native reference carries the exact quote, note, and assistant message/sequence source', { kind: parsed?.kind, attrs: refAttrs, quote: refQuote, comment: refComment, expectedMessageId: assistantEventInfo.messageId, expectedSeq: assistantEventInfo.seq, expectedQuote: selection2.text.trim() }, parsed?.kind === 'response' && refQuote === selection2.text.trim() && refComment === 'Assistant live rendering note.' && refAttrs['message-id'] === assistantEventInfo.messageId && Number(refAttrs.seq) === assistantEventInfo.seq, { copiedLength: copied.ok ? copied.text.length : 0 });
  if (!copied.ok) { await focusComposerAtEnd(); }
  const chip = page.locator('[contenteditable="true"] [data-composer-chip]').first();
  await chip.click();
  await page.locator('[data-inline-comments-ui] [role="dialog"]').first().waitFor({ state: 'visible' });
  await page.waitForTimeout(400);
  const reopened = await readEditor();
  record('assistant-reopen', 'composer chip reopens the existing comment in Edit with quote/note and exactly one chip', { dialog: reopened.dialogs[0], chips: reopened.composerChips }, reopened.dialogs[0]?.aria === 'Edit comment' && reopened.dialogs[0]?.quote === selection2.text.trim() && reopened.dialogs[0]?.textarea === 'Assistant live rendering note.' && reopened.composerChips === 1);
  await cancelEditor();
  // reload and restore the native draft
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(3500);
  await dismissNotice();
  const chooserAfterReload = page.locator('button[aria-label="Choose workspace"]').first();
  if (await chooserAfterReload.count() && await chooserAfterReload.isVisible().catch(() => false)) await chooseWorkspace(workspace.title);
  const restoredSelected = await ensureSessionSelected(sessionId);
  await page.waitForTimeout(800);
  const restored = await composerState();
  log(`RESTORE selected=${restoredSelected} composer=${json(restored)}`);
  record('draft-restore-after-reload', 'the saved native draft chip is restored after a page reload and can reopen its comment', { selected: restoredSelected, chips: restored.chips, dialogs: restored.dialogs, text: restored.text }, restoredSelected && restored.chips === 1 && restored.dialogs === 0);
  if (restored.chips === 1) {
    await page.locator('[contenteditable="true"] [data-composer-chip]').first().click();
    await page.locator('[data-inline-comments-ui] [role="dialog"]').first().waitFor({ state: 'visible' });
    await page.waitForTimeout(400);
    const restoredEdit = await readEditor();
    record('draft-restore-reopen', 'restored draft chip reopens the original quote and note', { dialog: restoredEdit.dialogs[0] }, restoredEdit.dialogs[0]?.aria === 'Edit comment' && restoredEdit.dialogs[0]?.quote === selection2.text.trim() && restoredEdit.dialogs[0]?.textarea === 'Assistant live rendering note.');
    await cancelEditor();
  }
  const cleared = await clearComposer();
  record('draft-cleared-no-send', 'test draft chip is removed without a comment Send', { cleared, promptCount: promptRequests.length }, cleared.chips === 0 && (cleared.text || '').trim() === '' && cleared.dialogs === 0 && promptRequests.length === baselinePromptCount + 1);

  // --- plain assistant text ---
  await markAssistantRoot();
  const plainPoints = await plainSelectionPoints();
  log(`PLAIN_POINTS ${json(plainPoints)}`);
  if (!plainPoints.error) {
    await resetSelection();
    await dragSelect(plainPoints);
    const plainSelection = await selectionState();
    const plainAdd = await waitForAdd(4000);
    const plainOpened = plainAdd.popup ? await clickAddAndReadEditor() : { editor: { dialogs: [] }, composer: {} };
    record('assistant-plain-text', 'plain assistant text still offers Add with the exact native quote', { word: plainPoints.word, selection: plainSelection.text, add: plainAdd.popup, dialog: plainOpened.editor.dialogs[0] }, !!plainAdd.popup && plainAdd.count === 1 && plainOpened.editor.dialogs[0]?.aria === 'Comment on selection' && plainOpened.editor.dialogs[0]?.quote === plainSelection.text.trim());
    await cancelEditor();
  } else record('assistant-plain-text', 'plain assistant text offers Add', plainPoints, false);

  // --- assistant math (if rendered) ---
  await markAssistantRoot();
  const mathPoints = await mathSelectionPoints();
  log(`ASSISTANT_MATH_POINTS ${json(mathPoints)}`);
  if (!mathPoints.error) {
    await resetSelection();
    await dragSelect(mathPoints);
    const mathSelection = await selectionState();
    const mathAdd = await waitForAdd(4000);
    const mathOpened = mathAdd.popup ? await clickAddAndReadEditor() : { editor: { dialogs: [] } };
    record('assistant-rendered-math', 'rendered assistant math still offers Add and keeps the simplified visible quote (no U+200B/hidden MathML)', { selection: mathSelection.text, quote: mathOpened.editor.dialogs[0]?.quote }, !!mathAdd.popup && mathOpened.editor.dialogs[0]?.aria === 'Comment on selection' && !String(mathOpened.editor.dialogs[0]?.quote || '').includes('\u200b') && /x\s*2|2\s*x|x2/.test(String(mathOpened.editor.dialogs[0]?.quote || '')));
    await cancelEditor();
  } else notes.push('assistant math not present: ' + json(mathPoints));

  // --- user message negative ---
  await resetSelection();
  const userPoints = await page.evaluate(() => {
    const row = document.querySelector('[data-chat-flow-kind="user"]');
    if (!row) return { error: 'no user row' };
    const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.data.trim()) continue;
      const match = /[A-Za-z]{4,}/.exec(node.data);
      if (!match) continue;
      const start = match.index, end = start + match[0].length;
      const charRect = (index) => { const range = document.createRange(); range.setStart(node, index); range.setEnd(node, index + 1); return range.getBoundingClientRect(); };
      node.parentElement?.scrollIntoView({ block: 'center', inline: 'nearest' });
      const startRect = charRect(start), endRect = charRect(end - 1);
      return { start: { x: startRect.left + Math.min(2, startRect.width / 2), y: startRect.top + startRect.height / 2 }, end: { x: endRect.right - Math.min(2, endRect.width / 2), y: endRect.top + endRect.height / 2 }, word: match[0], rowKey: row.getAttribute('data-chat-node-key'), rowText: (row.innerText || '').slice(0, 100) };
    }
    return { error: 'no text in user row' };
  });
  if (!userPoints.error) {
    await dragSelect(userPoints);
    const userSelection = await selectionState();
    const userAdd = await waitForAdd(1800);
    record('user-message-negative', 'a real selection in the user message (including code-like prompt text) never offers Add', { rowKey: userPoints.rowKey, selection: userSelection.text, add: userAdd.popup || null, count: userAdd.count }, !userAdd.popup && userSelection.text.trim().length > 0);
  } else notes.push('user-message negative fixture unavailable: ' + json(userPoints));
  await resetSelection();

  // --- sidebar markdown preview: link, non-link, math, invalidation, code, plain, pdf, office ---
  const mdOpened = await openFile('README.md');
  record('preview-markdown-open', 'rendered Markdown preview opens with the 0.3 root token and external link glyphs without anchor tabindex', { preview: mdOpened.preview, rootClass: mdOpened.rootClass, anchorTabindex: mdOpened.anchorTabindex, text: (mdOpened.text || '').slice(0, 200) }, String(mdOpened.preview || '').endsWith('/markdown') && mdOpened.markdown === true && (mdOpened.rootClass || '').split(/\s+/).includes('G5Nw3G_markdown') && mdOpened.anchorTabindex === 'ABSENT');
  await resetSelection();
  const mdLinkPoints = await pointsInPreview('Preview', 'WLP-8086');
  log(`MD_LINK_POINTS ${json(mdLinkPoints)}`);
  if (!mdLinkPoints.error) {
    await dragSelect(mdLinkPoints);
    const mdSelection = await selectionState();
    const mdAdd = await waitForAdd(4000);
    const mdOpenedEditor = mdAdd.popup ? await clickAddAndReadEditor() : { editor: { dialogs: [] } };
    record('preview-markdown-link', 'Markdown preview external link offers Add, exact quote, filename-only source and no composer chip before Save', { quote: mdOpenedEditor.editor.dialogs[0]?.quote, source: mdOpenedEditor.editor.dialogs[0]?.source, composerChips: mdOpenedEditor.composer?.chips, selection: mdSelection.text }, !!mdAdd.popup && mdAdd.count === 1 && mdOpenedEditor.editor.dialogs[0]?.aria === 'Comment on selection' && mdOpenedEditor.editor.dialogs[0]?.quote === mdSelection.text && mdOpenedEditor.editor.dialogs[0]?.source === 'Source: README.md' && mdOpenedEditor.composer?.chips === 0, { selection: mdSelection });
    await cancelEditor();
  } else record('preview-markdown-link', 'Markdown preview external link offers Add', mdLinkPoints, false);
  await resetSelection();
  const mdPlainPoints = await pointsInPreview('Plain markdown', 'selection');
  const mdPlainAdd = mdPlainPoints.error ? { popup: undefined } : await (async () => { await dragSelect(mdPlainPoints); return await waitForAdd(4000); })();
  record('preview-markdown-nonlink', 'Markdown preview non-link prose still offers Add', { points: mdPlainPoints, popup: mdPlainAdd.popup || null, count: mdPlainAdd.count }, !mdPlainPoints.error && !!mdPlainAdd.popup && mdPlainAdd.count === 1);
  if (mdPlainAdd.popup) await cancelEditor();
  await resetSelection();
  const mdMathPoints = await pointsForPreviewMath();
  const mdMathAdd = mdMathPoints.error ? { popup: undefined } : await (async () => { await dragSelect(mdMathPoints); return await waitForAdd(4000); })();
  let mdMathQuote = null;
  if (mdMathAdd.popup) {
    const mdMathOpened = await clickAddAndReadEditor();
    mdMathQuote = mdMathOpened.editor.dialogs[0]?.quote;
    record('preview-markdown-math', 'Markdown preview math keeps the prior simplified quote on the 0.3 root', { points: mdMathPoints, quote: mdMathQuote, source: mdMathOpened.editor.dialogs[0]?.source }, mdMathOpened.editor.dialogs[0]?.aria === 'Comment on selection' && !String(mdMathQuote || '').includes('\u200b') && mdMathOpened.editor.dialogs[0]?.source === 'Source: README.md');
    await cancelEditor();
  } else record('preview-markdown-math', 'Markdown preview math offers Add', { points: mdMathPoints, add: mdMathAdd.popup || null }, false);
  // Pending-Add invalidation: valid markdown selection then switch to code.ts preview.
  await resetSelection();
  await markAssistantRoot();
  const mdPlainAgain = await pointsInPreview('Plain markdown', 'selection');
  if (!mdPlainAgain.error) {
    await dragSelect(mdPlainAgain);
    const invalidationAdd = await waitForAdd(4000);
    await openFile('code.ts');
    const dismissed = await waitNoPopup(4000);
    record('pending-add-invalidation', 'changing the preview file dismisses a pending Add', { addBefore: invalidationAdd.popup || null, dismissed }, !!invalidationAdd.popup && dismissed);
  } else record('pending-add-invalidation', 'changing the preview file dismisses a pending Add', mdPlainAgain, false);
  await resetSelection();
  await closePreviewTabs();
  await resetSelection();
  const codeOpened = await openFile('code.ts');
  record('preview-code-open', 'Code preview opens and still offers source-line comments', { preview: codeOpened.preview, code: codeOpened.code, text: (codeOpened.text || '').slice(0, 150) }, String(codeOpened.preview || '').endsWith('/code') && codeOpened.code === true);
  const codePoints = await pointsInPreview('alpha', 'alpha');
  if (!codePoints.error) {
    await dragSelect(codePoints);
    const codeSelection = await selectionState();
    const codeAdd = await waitForAdd(4000);
    const codeOpenedEditor = codeAdd.popup ? await clickAddAndReadEditor() : { editor: { dialogs: [] } };
    record('preview-code-select', 'Code preview selection offers Add with filename/line source', { quote: codeOpenedEditor.editor.dialogs[0]?.quote, source: codeOpenedEditor.editor.dialogs[0]?.source, selection: codeSelection.text }, !!codeAdd.popup && codeOpenedEditor.editor.dialogs[0]?.aria === 'Comment on selection' && codeOpenedEditor.editor.dialogs[0]?.quote === 'alpha' && /^Source: .*code\.ts:1$/.test(String(codeOpenedEditor.editor.dialogs[0]?.source || '')));
    await cancelEditor();
  } else record('preview-code-select', 'Code preview selection offers Add with filename/line source', codePoints, false);
  await closePreviewTabs();
  const plainOpened = await openFile('plain.txt');
  record('preview-plain-open', 'Plain text preview opens', { preview: plainOpened.preview, plain: plainOpened.plain }, String(plainOpened.preview || '').endsWith('/text') && plainOpened.plain === true);
  const plainPreviewPoints = await pointsInPreview('second', 'second');
  if (!plainPreviewPoints.error) {
    await dragSelect(plainPreviewPoints);
    const plainPreviewSelection = await selectionState();
    const plainPreviewAdd = await waitForAdd(4000);
    const plainPreviewEditor = plainPreviewAdd.popup ? await clickAddAndReadEditor() : { editor: { dialogs: [] } };
    record('preview-plain-select', 'Plain text preview selection offers Add with filename/line source', { quote: plainPreviewEditor.editor.dialogs[0]?.quote, source: plainPreviewEditor.editor.dialogs[0]?.source, selection: plainPreviewSelection.text }, !!plainPreviewAdd.popup && plainPreviewEditor.editor.dialogs[0]?.aria === 'Comment on selection' && plainPreviewEditor.editor.dialogs[0]?.quote === 'second' && /^Source: .*plain\.txt:2$/.test(String(plainPreviewEditor.editor.dialogs[0]?.source || '')));
    await cancelEditor();
  } else record('preview-plain-select', 'Plain text preview selection offers Add with filename/line source', plainPreviewPoints, false);
  await closePreviewTabs();
  // PDF and Office (feasible with bundled Playwright Chromium 151; system Chrome 144 lacks a PDF.js-required API).
  await closePreviewTabs();
  const pdfOpened = await openFile('report.pdf');
  record('preview-pdf-open', 'PDF preview reaches a text-layer-ready state', { preview: pdfOpened.preview, textLayer: pdfOpened.textLayer, sentinel: pdfOpened.sentinel, failed: pdfOpened.failed, text: (pdfOpened.text || '').slice(0, 200) }, String(pdfOpened.preview || '').endsWith('/pdf') && pdfOpened.textLayer === true && pdfOpened.sentinel === true && !pdfOpened.failed);
  if (String(pdfOpened.preview || '').endsWith('/pdf') && pdfOpened.textLayer) {
    const pdfWrapper = await previewWrapperInfo();
    log(`PDF_WRAPPER ${json(pdfWrapper)}`);
    const pdfWrapperOk = pdfWrapper.bodyCount === 1 && pdfWrapper.contentWrapperCount === 1
      && pdfWrapper.bodyParentTag === 'DIV' && pdfWrapper.bodyParentIsOwner === false
      && pdfWrapper.bodyParentIsDirectChildOfOwner === true && pdfWrapper.bodyParentHtmlDiv === true
      && pdfWrapper.bodyParentMarked === true && pdfWrapper.contentWrapperPresent === true;
    record('preview-pdf-wrapper', 'PDF preview has exactly one body inside exactly one direct HTML div[data-textpreview-content] wrapper of the owner', pdfWrapper, pdfWrapperOk);
    const pdfChain = previewChainLabels(pdfWrapper);
    const pdfChainOk = json(pdfChain) === json(['wrapper', 'body', DOCUMENT_SLOT, 'section'])
      && json(pdfWrapper.bodySlotWrappers) === json([DOCUMENT_SLOT])
      && pdfWrapper.frameAncestorChain.length === 4;
    record('preview-pdf-chain', 'PDF preview frame sits under body > document slot > frame and keeps the document slot chain', { chain: pdfChain, slots: pdfWrapper.bodySlotWrappers, frameAncestorChain: pdfWrapper.frameAncestorChain }, pdfChainOk);
    const pdfPoints = await pointsInPreview('second', 'second');
    if (!pdfPoints.error) {
      await dragSelect(pdfPoints);
      const pdfSelection = await selectionState();
      const pdfAdd = await waitForAdd(4000);
      const pdfEditor = pdfAdd.popup ? await clickAddAndReadEditor() : { editor: { dialogs: [] } };
      record('preview-pdf-select', 'PDF preview selection offers Add with filename-only source', { quote: pdfEditor.editor.dialogs[0]?.quote, source: pdfEditor.editor.dialogs[0]?.source, selection: pdfSelection.text, wrapper: pdfWrapper, chain: pdfChain }, pdfWrapperOk && pdfChainOk && !!pdfAdd.popup && pdfEditor.editor.dialogs[0]?.aria === 'Comment on selection' && pdfEditor.editor.dialogs[0]?.quote === 'second' && pdfEditor.editor.dialogs[0]?.source === 'Source: report.pdf');
      await cancelEditor();
    } else record('preview-pdf-select', 'PDF preview selection offers Add with filename-only source', { points: pdfPoints, wrapper: pdfWrapper }, false);
  }
  await closePreviewTabs();
  const officeOpened = await openFile('report.docx');
  await page.waitForTimeout(2000);
  record('preview-office-open', 'Office preview reaches a text-layer-ready state', { preview: officeOpened.preview, textLayer: officeOpened.textLayer, sentinel: officeOpened.sentinel, failed: officeOpened.failed, text: (officeOpened.text || '').slice(0, 200) }, String(officeOpened.preview || '').endsWith('/office') && officeOpened.textLayer === true && officeOpened.sentinel === true && !officeOpened.failed);
  if (String(officeOpened.preview || '').endsWith('/office') && officeOpened.textLayer) {
    const officeWrapper = await previewWrapperInfo();
    log(`OFFICE_WRAPPER ${json(officeWrapper)}`);
    const officeWrapperOk = officeWrapper.bodyCount === 1 && officeWrapper.contentWrapperCount === 1
      && officeWrapper.bodyParentTag === 'DIV' && officeWrapper.bodyParentIsOwner === false
      && officeWrapper.bodyParentIsDirectChildOfOwner === true && officeWrapper.bodyParentHtmlDiv === true
      && officeWrapper.bodyParentMarked === true && officeWrapper.contentWrapperPresent === true;
    record('preview-office-wrapper', 'Office preview has exactly one body inside exactly one direct HTML div[data-textpreview-content] wrapper of the owner', officeWrapper, officeWrapperOk);
    const officeChain = previewChainLabels(officeWrapper);
    const officeContainer = officeWrapper.frameAncestorChain.find(node => node.tag === 'DIV' && !node.slot && !node.previewBody && !node.content);
    const officeChainOk = json(officeChain) === json(['wrapper', 'body', DOCUMENT_SLOT, OFFICE_NATIVE_SLOT, 'div', OFFICE_PDF_SLOT, 'section'])
      && json(officeWrapper.bodySlotWrappers) === json([DOCUMENT_SLOT, OFFICE_NATIVE_SLOT, OFFICE_PDF_SLOT])
      && officeWrapper.frameAncestorChain.length === 7
      && !!officeContainer && officeContainer.htmlDiv === true && officeContainer.ownerOrControl === false;
    record('preview-office-chain', 'Office preview frame traverses wrapper > body > document slot > office.native slot > OfficeBody container > office.pdf slot > frame', { chain: officeChain, slots: officeWrapper.bodySlotWrappers, container: officeContainer, frameAncestorChain: officeWrapper.frameAncestorChain }, officeChainOk);
    const officePoints = await pointsInPreview('second', 'second');
    if (!officePoints.error) {
      await dragSelect(officePoints);
      const officeSelection = await selectionState();
      const officeAdd = await waitForAdd(4000);
      const officeEditor = officeAdd.popup ? await clickAddAndReadEditor() : { editor: { dialogs: [] } };
      record('preview-office-select', 'Office preview selection offers Add with filename-only source', { quote: officeEditor.editor.dialogs[0]?.quote, source: officeEditor.editor.dialogs[0]?.source, selection: officeSelection.text, wrapper: officeWrapper, chain: officeChain }, officeWrapperOk && officeChainOk && !!officeAdd.popup && officeEditor.editor.dialogs[0]?.aria === 'Comment on selection' && officeEditor.editor.dialogs[0]?.quote === 'second' && officeEditor.editor.dialogs[0]?.source === 'Source: report.docx');
      await cancelEditor();
    } else record('preview-office-select', 'Office preview selection offers Add with filename-only source', { points: officePoints, wrapper: officeWrapper }, false);
  } else record('preview-office-select', 'Office preview selection offers Add with filename-only source', { preview: officeOpened.preview, text: officeOpened.text, failed: officeOpened.failed }, false);

  await closePreviewTabs();
  await clearComposer();

  // final invariants
  const finalComposer = await composerState();
  record('no-comment-send', 'exactly the single authorized prompt reached session/prompt; no comment was sent', { promptRequests: promptRequests.length, baselinePromptCount, expected: baselinePromptCount + 1, finalComposer }, promptRequests.length === baselinePromptCount + 1 && finalComposer.chips === 0 && (finalComposer.text || '').trim() === '' && finalComposer.dialogs === 0);
  record('no-page-errors', 'no page errors or unexpected failed requests except benign resource 404s', { pageErrors, consoleErrors, failedRequests, pluginResponses }, pageErrors.length === 0, { consoleErrors, failedRequests });

  // cleanup RPCs while host is alive
  const archived = await rpc('workspace/archiveSession', { request: { sessionId } }, 'archive-disposable-session');
  const archiveIds = archived?.result?.value?.archivedSessionIds || [];
  record('cleanup-session-archive', 'disposable session is archived before host shutdown', { ok: archived?.result?.ok === true, includes: archiveIds.includes(sessionId), archivedSetSize: archiveIds.length }, archived?.result?.ok === true && archiveIds.includes(sessionId));
  const deleted = await rpc('workspace/delete', { request: { workspaceId: workspace.workspaceId } }, 'delete-disposable-workspace');
  record('cleanup-workspace-remove', 'disposable workspace registration is removed', { ok: deleted?.result?.ok === true, deleted: deleted?.result?.value?.deleted }, deleted?.result?.ok === true && deleted?.result?.value?.deleted === true);
} catch (error) {
  exitCode = 1;
  log(`RUN_ERROR ${redact(error?.stack || error?.message || String(error))}`);
  try {
    const current = await page.evaluate(() => ({
      body: (document.body.innerText || '').slice(0, 1500),
      dialogs: [...document.querySelectorAll('[data-inline-comments-ui] [role="dialog"]')].map(dialog => dialog.innerText.slice(0, 300)),
      rows: [...document.querySelectorAll('[data-chat-flow-kind]')].map(row => ({ kind: row.getAttribute('data-chat-flow-kind'), key: row.getAttribute('data-chat-node-key'), text: (row.innerText || '').slice(0, 150) })),
      composer: document.querySelector('[contenteditable="true"]')?.innerText || null,
    }));
    current.prompts = promptRequests.length;
    log(`RUN_ERROR_DOM ${redact(json(current))}`);
  } catch (inner) { log(`RUN_ERROR_DOM_FAILED ${String(inner).slice(0, 300)}`); }
  // Best-effort cleanup of the disposable session/workspace while the host is alive.
  try {
    if (sessionId) await rpc('workspace/archiveSession', { request: { sessionId } }, 'error-archive-session');
    if (workspace?.workspaceId) await rpc('workspace/delete', { request: { workspaceId: workspace.workspaceId } }, 'error-delete-workspace');
    if (hostProc && hostProc.exitCode === null) { await clearComposer().catch(() => {}); }
  } catch {}
}

// ---------- cleanup, always ----------
let cleanup = {};
try {
  if (browser) { await browser.close().catch(() => {}); }
  const browserClosed = browser ? !browser.isConnected() : true;
  const profileRemoved = browserProfile ? !existsSync(browserProfile) : true;
  if (hostProc && hostProc.exitCode === null) {
    hostProc.kill('SIGTERM');
    const killDeadline = Date.now() + 8000;
    while (hostProc.exitCode === null && Date.now() < killDeadline) await sleep(200);
    if (hostProc.exitCode === null) { hostProc.kill('SIGKILL'); await sleep(500); }
  }
  const hostPidAlive = hostProc?.pid ? (() => { try { process.kill(hostProc.pid, 0); return true; } catch { return false; } })() : false;
  // sanitize host output for retained raw evidence
  let sanitizedHost = redact(hostStdout + '\n' + hostStderr);
  writeFileSync(HOST_LOG_PATH, sanitizedHost);
  const fixtureRemoved = (() => { rmSync(FIXTURE_DIR, { recursive: true, force: true }); return !existsSync(FIXTURE_DIR); })();
  const homeRemoved = (() => { rmSync(DSH_HOME, { recursive: true, force: true }); return !existsSync(DSH_HOME); })();
  const stray = run('ps', ['-eo', 'pid,args'], { encoding: 'utf8' }).stdout.split('\n').filter(line => line.includes(DSH_HOME) || line.includes(FIXTURE_DIR) || (browserProfile && line.includes(browserProfile)));
  const activeAfter = {
    packageJson: fileSha(path.join(ACTIVE_PROFILE, 'package.json')),
    cordisPatch: fileSha(path.join(ACTIVE_PROFILE, 'cordis.patch.yml')),
    cordisYml: fileSha(path.join(ACTIVE_PROFILE, 'cordis.yml')),
    pluginLink: existsSync(path.join(ACTIVE_PROFILE, 'node_modules/@rohanawhad/dsh-inline-comments')) ? readlinkSync(path.join(ACTIVE_PROFILE, 'node_modules/@rohanawhad/dsh-inline-comments')) : null,
    listener3080: run('ss', ['-ltnp']).stdout.split('\n').filter(line => line.includes('127.0.0.1:3080')).join('\n'),
  };
  const statusAfter = run('git', ['status', '--porcelain=v1'], { cwd: ROOT }).stdout.trim();
  cleanup = {
    browserClosed, browserProfileCaptured: !!browserProfile, browserProfileRemoved: profileRemoved, hostPid: hostProc?.pid, hostPidAlive, fixtureRemoved, dshHomeRemoved: homeRemoved,
    strayProcessCount: stray.length, stray: stray.map(line => redact(line.slice(0, 300))), activeAfter, activeProfileUnchanged: json(activeAfter) === activeBeforeJson,
    worktreeStatusUnchanged: statusAfter === statusBefore, worktreeStatusAfter: statusAfter, hostLog: HOST_LOG_PATH,
  };
  log(`CLEANUP ${json(cleanup)}`);
  record(
    'cleanup',
    'browser/profile/host/fixture/isolated-home are removed; no stray processes remain; active GUI/profile untouched',
    cleanup,
    browserClosed && profileRemoved && !hostPidAlive && fixtureRemoved && homeRemoved && stray.length === 0 && cleanup.activeProfileUnchanged && cleanup.worktreeStatusUnchanged,
  );
} catch (error) {
  exitCode = 1;
  log(`CLEANUP_ERROR ${redact(error?.stack || String(error))}`);
}

const failed = results.filter(item => !item.ok && !item.optional);
const summary = {
  run: RUN, exitCode, browser: browserVersion, dsh: dshVersion, fixture: FIXTURE_DIR, dshHome: DSH_HOME,
  prompt: PROMPT, promptRequests, sessionId, workspaceId: workspace?.workspaceId,
  assistantEventInfo, results, notes, pageErrors, consoleErrors, failedRequests, cleanup,
  envPresent: Object.keys(process.env).filter(name => /^(INT007_|CHROME_BIN$|npm_config_)/.test(name)).sort(),
};
writeFileSync(RESULT_PATH, JSON.stringify(summary, null, 2));
log(`SUMMARY pass=${results.filter(item => item.ok).length} optionalSkip=${results.filter(item => !item.ok && item.optional).length} fail=${failed.length} results=${results.length}`);
for (const note of notes) log(`NOTE ${redact(note)}`);
for (const failure of failed) log(`FAIL ${failure.id} | ${json(failure.expected)} | ${redact(json(failure.actual))}`);
if (failed.length > 0 || exitCode !== 0) process.exitCode = 1;
