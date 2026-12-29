// Reviewer-owned I-014 live acceptance runner for INT-006 (UC-037..UC-042), spec v8.
// Env-gated; never part of npm test. Required environment (no live PDF/Office):
//   INT006_LIVE=1 CHROME_BIN=/usr/bin/google-chrome node logs/hai-build-loop/INT-006-live.mjs
// Optional post-INT-007 live PDF/Office evidence (not required by G-INT006-3):
//   INT006_LIVE=1 INT006_LIVE_PDF=1 CHROME_BIN=/usr/bin/google-chrome \
//     INT006_CFT_CHROME=/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome \
//     node logs/hai-build-loop/INT-006-live.mjs
// Uses an isolated temporary DSH_HOME/profile on a dedicated loopback port, the sealed
// worktree client, a disposable workspace/session, and a headless /usr/bin/google-chrome
// browser for the required chat/Code/Plain/Markdown live scope. Live PDF/Office checks are
// deferred/out-of-scope for INT-006 and are only exercised when INT006_LIVE_PDF=1, in which
// case the hash-verified Chrome-for-Testing 148 binary is used for the whole optional run.
// No active profile or port 3080 is used. The model credential is read silently from
// ~/.dsh/.env and written to the isolated DSH_HOME/.env (mode 600); its value is never
// logged or stored in evidence.
import { chromium } from '../../.hai/node_modules/playwright/index.mjs';
import { appendFileSync, chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, writeFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

if (process.env.INT006_LIVE !== '1') {
  console.log('INT006_LIVE is not set to 1; skipping I-014 live acceptance. No host, browser, or model call was made.');
  process.exit(0);
}

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const RUN = process.env.INT006_LIVE_RUN || 'run1';
const LOG_DIR = path.join(ROOT, 'logs/hai-build-loop/INT-006');
mkdirSync(LOG_DIR, { recursive: true });
const LOG_PATH = path.join(LOG_DIR, `reviewer-live-${RUN}.log`);
const RESULT_PATH = path.join(LOG_DIR, `reviewer-live-${RUN}.json`);
const HOST_LOG_PATH = path.join(LOG_DIR, `reviewer-live-${RUN}-host.log`);
const FIXTURE_DIR = mkdtempSync(path.join(tmpdir(), 'int006-live-fixture-'));
const DSH_HOME = mkdtempSync(path.join(tmpdir(), 'int006-live-home-'));
const PROFILE = 'int006live';
const ACTIVE_PROFILE = '/home/rohan/.dsh/profiles/web';
const MAIN_ROOT = '/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments';
const SEALED_CLIENT_SHA256 = 'ccf458320812b4f3cbc6b2d03d27dc7e14b4fa23e95b7c80c25c1e4792c463a8';
const EXPECTED_SPEC_SHA = '262225016216f9a358d7df6b491a149f0428aa43adcfa25b763f6bd2ec4c5d73';
const EXPECTED_STATE_SHA = 'c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4';
const LIVE_PDF = process.env.INT006_LIVE_PDF === '1';
const CFT_CHROME = process.env.INT006_CFT_CHROME || '/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const CFT_SHA256 = 'adc1c21ceed5c2a67184766376fe816ac03e556cc0ca3f782e8212235fe05c6f';
const SYSTEM_CHROME = process.env.CHROME_BIN || '/usr/bin/google-chrome';

const PROMPT = [
  'Without calling any tools, write a long response in English as plain paragraphs about why clear writing matters. Include no file mentions, code, headings, or bullets, and exactly one Markdown link line as requested below.',
  'Use at least 30 paragraphs of ordinary prose, separating each paragraph with a blank line. Each paragraph must contain two or three sentences (at least 25 words), must not repeat another paragraph, and must stand on its own.',
  'After the first paragraph, include exactly one line: Link fixture: [Docs link](https://example.invalid/docs) for more details.',
  'End the response with the exact line: End of live scroll check.',
  'Reply directly with the prose; do not use tools and do not mention these instructions.',
].join('\n');
const ASSISTANT_MARKER = 'Scroll anchor phrase';
const ASSISTANT_SPAN_END = 'during a live scroll verification.';
const README_MARKER_START = 'Preview scroll anchor passage:';
const README_MARKER_END = 'must stay visible and anchored.';
const CODE_MARKER = 'preview code anchor passage';
const PLAIN_MARKER_START = 'Plain scroll anchor passage';
const PLAIN_MARKER_END = 'enough lines below.';
const PDF_MARKER = 'second';

writeFileSync(LOG_PATH, '');
const secrets = [];
const log = (message) => {
  const line = `[${new Date().toISOString()}] ${message}`;
  appendFileSync(LOG_PATH, line + '\n');
  console.log(line);
};
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const fileSha = (file) => existsSync(file) ? sha256(readFileSync(file)) : null;
const json = (value) => JSON.stringify(value);
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
const redact = (value) => {
  let out = String(value);
  for (const secret of secrets) if (secret) out = out.split(secret).join('<redacted>');
  return out.replace(/([?&]token=)[^\s"'&]+/g, '$1<redacted>');
};
const results = [];
const notes = [];
const record = (id, expected, actual, ok, details) => {
  results.push({ id, expected, ok, actual, details });
  log(`RESULT ${ok ? 'PASS' : 'FAIL'} ${id} | expected=${json(expected)} | actual=${json(actual)}`);
  if (details !== undefined) log(`DETAIL ${id} ${redact(json(details))}`);
};
const note = (message) => {
  notes.push(message);
  log(`NOTE ${redact(message)}`);
};
const run = (cmd, args, options = {}) => spawnSync(cmd, args, { encoding: 'utf8', ...options });

// ---------- preflight: authority, worktree, hashes, browser ----------
const head = run('git', ['rev-parse', 'HEAD'], { cwd: ROOT }).stdout.trim();
const statusBefore = run('git', ['status', '--porcelain=v1'], { cwd: ROOT }).stdout.trim();
const stateSha = fileSha(path.join(ROOT, '.hai/state.yaml'));
const specSha = fileSha(path.join(ROOT, 'spec.md'));
const clientSha = fileSha(path.join(ROOT, 'client.js'));
const pins = run('sha256sum', ['-c', 'logs/hai-spec-loop/INT-006/pins.sha256'], { cwd: ROOT });
const pinOk = pins.stdout.split('\n').filter(line => /: OK$/.test(line)).length;
const dshVersion = run('dsh', ['--version']).stdout.trim();
const cftHash = fileSha(CFT_CHROME);
const systemChromeHash = fileSha(SYSTEM_CHROME);
const systemChromeVersion = run(SYSTEM_CHROME, ['--version']).stdout.trim();
const browserExecutable = LIVE_PDF ? CFT_CHROME : SYSTEM_CHROME;
const browserSha = LIVE_PDF ? cftHash : systemChromeHash;
const mainClientShaBefore = fileSha(path.join(MAIN_ROOT, 'client.js'));
const activeBefore = {
  packageJson: fileSha(path.join(ACTIVE_PROFILE, 'package.json')),
  cordisPatch: fileSha(path.join(ACTIVE_PROFILE, 'cordis.patch.yml')),
  cordisYml: fileSha(path.join(ACTIVE_PROFILE, 'cordis.yml')),
  pluginLink: existsSync(path.join(ACTIVE_PROFILE, 'node_modules/@rohanawhad/dsh-inline-comments'))
    ? readlinkSync(path.join(ACTIVE_PROFILE, 'node_modules/@rohanawhad/dsh-inline-comments')) : null,
  listener3080: run('ss', ['-ltnp']).stdout.split('\n').filter(line => line.includes('127.0.0.1:3080')).join('\n'),
  mainClient: mainClientShaBefore,
};
log(`START runner=${path.resolve(process.argv[1])} runnerSha256=${fileSha(path.resolve(process.argv[1]))}`);
log(`ENV names=${json(Object.keys(process.env).filter(name => /^(INT006_|CHROME_BIN$|npm_config_)/.test(name)).sort())} node=${process.version} cwd=${ROOT}`);
log(`SEAL head=${head} state=${stateSha} stateExpected=${stateSha === EXPECTED_STATE_SHA} spec=${specSha} specExpected=${specSha === EXPECTED_SPEC_SHA} client=${clientSha} clientExpected=${clientSha === SEALED_CLIENT_SHA256} pins=${pinOk} dsh=${dshVersion} mainClient=${mainClientShaBefore}`);
log(`ACTIVE_BEFORE ${json(activeBefore)}`);
log(`BROWSER required=${SYSTEM_CHROME} requiredSha=${systemChromeHash} requiredVersion=${systemChromeVersion} pdf=${LIVE_PDF} cft=${CFT_CHROME} cftSha=${cftHash} cftExpected=${cftHash === CFT_SHA256}`);
if (stateSha !== EXPECTED_STATE_SHA || specSha !== EXPECTED_SPEC_SHA || clientSha !== SEALED_CLIENT_SHA256) throw new Error('worktree authority/client hashes do not match the sealed snapshot');
if (pinOk !== 2) throw new Error('INT-006 pins did not verify');
if (dshVersion !== '0.3.0-rc.5') throw new Error('installed DSH is not 0.3.0-rc.5');
if (LIVE_PDF && cftHash !== CFT_SHA256) throw new Error('Chrome-for-Testing 148 hash mismatch');
if (LIVE_PDF && !existsSync(CFT_CHROME)) throw new Error('Chrome-for-Testing 148 is missing');
if (!existsSync(browserExecutable)) throw new Error('required live browser is missing: ' + browserExecutable);

// ---------- fixture ----------
const fixtureFiles = {};
const readmeParts = ['# INT-006 live preview fixture', ''];
for (let i = 0; i < 36; i++) {
  if (i === 10) readmeParts.push(`${README_MARKER_START} the quick brown fox jumps over the lazy dog while the inline comment action ${README_MARKER_END}`, '');
  readmeParts.push(`Preview filler paragraph ${i}: alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november oscar papa quebec romeo sierra tango uniform victor whiskey xray yankee zulu.`, '');
}
fixtureFiles['README.md'] = readmeParts.join('\n');
const codeLines = ['export const alpha = 1;'];
for (let i = 2; i <= 29; i++) codeLines.push(`export const filler${i} = ${i};`);
codeLines.push(`export const scrollAnchor = '${CODE_MARKER}';`);
for (let i = 31; i <= 80; i++) codeLines.push(`export const tail${i} = ${i};`);
fixtureFiles['code.ts'] = codeLines.join('\n') + '\n';
const plainLines = ['Plain first line.'];
for (let i = 2; i <= 29; i++) plainLines.push(`Plain filler line ${i}: alpha bravo charlie delta echo foxtrot golf hotel india juliet.`);
plainLines.push(`${PLAIN_MARKER_START} with ${PLAIN_MARKER_END}`);
for (let i = 31; i <= 80; i++) plainLines.push(`Plain tail line ${i}: kilo lima mike november oscar papa quebec romeo sierra tango.`);
fixtureFiles['plain.txt'] = plainLines.join('\n') + '\n';
for (const [name, content] of Object.entries(fixtureFiles)) writeFileSync(path.join(FIXTURE_DIR, name), content);
{
  const { textPdf } = await import(pathToFileURL(path.join(ROOT, 'logs/hai-build-loop/INT-003/fixture-primitives/pdf-bytes.mjs')).href);
  writeFileSync(path.join(FIXTURE_DIR, 'report.pdf'), textPdf([
    ['Choose ', 'second ', 'phrase now.'],
    ['Page two filler text.'],
    ['Page three filler text.'],
    ['Page four filler text.'],
    ['Page five filler text.'],
  ]));
}
const docxParagraphs = [
  'Office converted passage for inline comment checks.',
  'Choose second phrase now.',
  ...Array.from({ length: 36 }, (_, i) => `Office filler paragraph ${i}: alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november oscar papa quebec romeo sierra tango.`),
];
const docxXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${docxParagraphs
  .map(text => `<w:p><w:r><w:t>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</w:t></w:r></w:p>`)
  .join('')}</w:body></w:document>`;
const docxScript = `import zipfile
from pathlib import Path
docx = Path(${JSON.stringify(path.join(FIXTURE_DIR, 'report.docx'))})
content_types = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>'''
rels = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>'''
document = ${JSON.stringify(docxXml)}
with zipfile.ZipFile(docx, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('[Content_Types].xml', content_types)
    z.writestr('_rels/.rels', rels)
    z.writestr('word/document.xml', document)
`;
const docx = run('python3', ['-c', docxScript], { cwd: FIXTURE_DIR });
if (docx.status !== 0) throw new Error('could not create docx fixture: ' + docx.stderr.slice(0, 500));
const fixtureHashes = Object.fromEntries(['README.md', 'code.ts', 'plain.txt', 'report.pdf', 'report.docx']
  .map(name => [name, fileSha(path.join(FIXTURE_DIR, name))]));
log(`FIXTURE dir=${FIXTURE_DIR} files=${json(fixtureHashes)} title=${path.basename(FIXTURE_DIR)}`);

// ---------- isolated profile/home and model credential (silent) ----------
const dshEnv = { ...process.env, DSH_HOME };
const profileDump = run('dsh', ['--profile', PROFILE, '--from-default-profile', 'web', '--dump-config'], { env: dshEnv, cwd: FIXTURE_DIR });
if (profileDump.status !== 0) throw new Error('isolated profile creation failed: ' + profileDump.stderr.slice(0, 1000));
const overlayPath = path.join(DSH_HOME, 'overlay.yml');
{
  const packageFile = path.join(DSH_HOME, 'profiles', PROFILE, 'package.json');
  const pkg = JSON.parse(readFileSync(packageFile, 'utf8'));
  pkg.dependencies = { ...(pkg.dependencies || {}), '@rohanawhad/dsh-inline-comments': `link:${ROOT}` };
  writeFileSync(packageFile, JSON.stringify(pkg, null, 2) + '\n');
  const scopeDir = path.join(DSH_HOME, 'profiles', PROFILE, 'node_modules/@rohanawhad');
  mkdirSync(scopeDir, { recursive: true });
  const link = path.join(scopeDir, 'dsh-inline-comments');
  rmSync(link, { recursive: true, force: true });
  run('ln', ['-s', ROOT, link]);
  writeFileSync(overlayPath, readFileSync(path.join(ROOT, 'cordis.patch.yml')));
  const envFile = readFileSync('/home/rohan/.dsh/.env', 'utf8');
  const line = envFile.split('\n').find(line => line.trim().startsWith('DEEPSEEK_API_KEY='));
  if (!line) throw new Error('DEEPSEEK_API_KEY not found in ~/.dsh/.env');
  const secret = line.trim().slice('DEEPSEEK_API_KEY='.length).trim().replace(/^['"]|['"]$/g, '');
  secrets.push(secret);
  const isolatedEnv = path.join(DSH_HOME, '.env');
  writeFileSync(isolatedEnv, 'DEEPSEEK_API_KEY=' + secret + '\n');
  chmodSync(isolatedEnv, 0o600);
  log(`PROFILE ${PROFILE} dshHome=${DSH_HOME} linked=${run('readlink', [link]).stdout.trim() === ROOT} envMode=${run('stat', ['-c', '%a', isolatedEnv]).stdout.trim()} credentialPresent=${secret.length > 0} credentialValueLogged=false`);
}
const configDump = run('dsh', ['--profile', PROFILE, '--patch', overlayPath, '--dump-config'], { env: dshEnv, cwd: FIXTURE_DIR });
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
  hostProc = spawn('dsh', ['--profile', PROFILE, '--patch', overlayPath, '--no-open', '--host', '127.0.0.1', '--port', '0'], {
    cwd: FIXTURE_DIR, env: dshEnv, stdio: ['ignore', 'pipe', 'pipe'], detached: true,
  });
  const onData = (chunk) => {
    const text = chunk.toString();
    hostStdout += text;
    const clean = text.replace(/\x1b\[[0-9;]*m/g, '');
    const match = /dsh web:\s*(http:\/\/127\.0\.0\.1:(\d+)\/\?token=([^\s]+))/.exec(clean)
      || /(http:\/\/127\.0\.0\.1:(\d+)\/\?token=([^\s]+))/.exec(clean);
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
try {
  await hostReady;
} catch (error) {
  log(`HOST_BOOT_FAILED ${redact(error.message)} stdout=${redact(hostStdout.slice(-2000))} stderr=${redact(hostStderr.slice(-2000))}`);
  try { process.kill(-hostProc.pid, 'SIGKILL'); } catch {}
  rmSync(FIXTURE_DIR, { recursive: true, force: true });
  rmSync(DSH_HOME, { recursive: true, force: true });
  throw error;
}
log(`HOST_READY pid=${hostProc.pid} port=${hostPort} urlSha=${sha256(hostUrl)}`);
if (hostPort === 3080 || !hostPort) throw new Error('refusing to use port 3080 or an invalid port');

// ---------- browser (required run: system Chrome; optional PDF/Office: CfT 148) ----------
const browser = await chromium.launch({
  executablePath: browserExecutable,
  headless: true,
  args: ['--enable-automation', '--disable-dev-shm-usage', '--disable-background-networking', '--disable-component-update',
    '--disable-sync', '--no-first-run'],
});
const browserVersion = browser.version();
let browserProfile = null;
try {
  const cdp = await browser.newBrowserCDPSession();
  const commandLine = await cdp.send('Browser.getBrowserCommandLine');
  const profileArg = commandLine.arguments.find(arg => arg.startsWith('--user-data-dir='));
  browserProfile = profileArg ? profileArg.slice('--user-data-dir='.length) : null;
  await cdp.detach();
} catch (error) {
  log(`BROWSER_PROFILE_CAPTURE_FAILED ${String(error).slice(0, 200)}`);
}
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
const page = await context.newPage();
page.setDefaultTimeout(15000);
await page.goto('about:blank');
const mapApi = await page.evaluate(() => typeof Map.prototype.getOrInsertComputed);
const ua = await page.evaluate(() => navigator.userAgent);
log(`BROWSER_READY version=${browserVersion} userAgent=${ua} mapGetOrInsertComputed=${mapApi} executable=${browserExecutable} sha=${browserSha} livePdf=${LIVE_PDF}`);
if (LIVE_PDF && mapApi !== 'function') {
  await browser.close();
  try { process.kill(-hostProc.pid, 'SIGTERM'); } catch {}
  rmSync(FIXTURE_DIR, { recursive: true, force: true });
  rmSync(DSH_HOME, { recursive: true, force: true });
  throw new Error('Chrome-for-Testing lacks Map.prototype.getOrInsertComputed');
}
const sealedClient = readFileSync(path.join(ROOT, 'client.js'));
const mainClient = readFileSync(path.join(MAIN_ROOT, 'client.js'));
const pluginResponses = [];
const pageErrors = [];
const consoleErrors = [];
const failedRequests = [];
const promptRequests = [];
const sessionCreateRequests = [];
const rpcMethods = new Map();
const sessionPromptBodies = [];
const seededPluginResponses = [];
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
  if (!url.includes('/plugins/')) return;
  try {
    const body = Buffer.from(await response.body());
    const containsSealed = body.includes(sealedClient);
    const containsMain = body.includes(mainClient);
    if (containsSealed || containsMain || url.includes('dsh-inline-comments')) {
      const info = { url: redact(url).slice(0, 500), status: response.status(), sha256: sha256(body), bytes: body.length, containsSealed, containsMain };
      pluginResponses.push(info);
      log(`PLUGIN_RESPONSE ${json(info)}`);
    }
  } catch (error) {
    log(`PLUGIN_RESPONSE_BODY_ERROR ${redact(url).slice(0, 300)} ${String(error).slice(0, 200)}`);
  }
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
    const info = {
      at: Date.now(), rpcId: body.rpcId, sessionId: args.request?.sessionId, requestId: args.request?.requestId,
      contentTypes: entries.map(entry => entry?.type),
      text: entries.filter(entry => entry?.type === 'text').map(entry => entry.text).join('').slice(0, 120),
    };
    promptRequests.push(info);
    sessionPromptBodies.push(body);
    log(`PROMPT_REQUEST count=${promptRequests.length} sessionId=${info.sessionId} requestId=${info.requestId}`);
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
  return body?.result?.value?.values;
}
async function sessionPageRecords(sessionId) {
  const projection = await rpc('session/projections', { request: { sessionId } }, 'session-projection-for-page');
  const throughSeq = projection?.result?.value?.asOfSeq;
  if (typeof throughSeq !== 'number') return [];
  const pageResult = await rpc('session/page', { request: { address: { kind: 'session', sessionId }, throughSeq, maxMessages: 250 } }, 'session-page');
  return pageResult?.result?.value?.records || [];
}

// ---------- UI helpers ----------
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
    if (await selectedSessionId() === sessionId) return true;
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
  for (let attempt = 0; attempt < 4; attempt++) {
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
  if (!points || points.error) throw new Error('no selection points: ' + json(points));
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
async function addState() {
  return await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('.dic-selection button')];
    return {
      count: buttons.length,
      buttons: buttons.map(button => {
        const rect = button.getBoundingClientRect();
        const hit = rect.width > 0 && rect.height > 0
          ? document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) : null;
        const style = getComputedStyle(button);
        return {
          text: (button.innerText || '').trim(), rect: rect.toJSON(),
          visible: style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0' && rect.width > 0 && rect.height > 0,
          hittable: !!hit && (hit === button || button.contains(hit)),
        };
      }),
    };
  });
}
async function waitForAdd(timeout = 5000) {
  const started = Date.now();
  for (;;) {
    const state = await addState();
    if (state.count > 0) return state;
    if (Date.now() - started > timeout) return state;
    await page.waitForTimeout(120);
  }
}
async function waitNoPopup(timeout = 4000) {
  const started = Date.now();
  for (;;) {
    const count = await page.evaluate(() => document.querySelectorAll('.dic-selection, [data-inline-comments-ui] [role="dialog"]').length);
    if (count === 0) return true;
    if (Date.now() - started > timeout) return false;
    await page.waitForTimeout(120);
  }
}
async function nativeQuoteState() {
  return await page.evaluate(() => {
    const bar = document.querySelector('[data-selection-action-bar]');
    const button = bar?.querySelector('button[aria-label="Quote text"]');
    const rect = button?.getBoundingClientRect();
    const style = button ? getComputedStyle(button) : null;
    const hit = button && rect && rect.width > 0 && rect.height > 0
      ? document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) : null;
    return {
      barPresent: !!bar, buttonPresent: !!button, text: (button?.innerText || '').trim(),
      visible: !!button && !!rect && rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0',
      hittable: !!hit && (hit === button || button.contains(hit)),
      hit: hit ? { tag: hit.tagName, cls: typeof hit.className === 'string' ? hit.className : '',
        inPluginUi: !!hit.closest?.('[data-inline-comments-ui]') } : null,
      rect: rect ? rect.toJSON() : null,
    };
  });
}
async function waitForNativeQuote(timeout = 3000) {
  const started = Date.now();
  for (;;) {
    const state = await nativeQuoteState();
    if (state.visible) return state;
    if (Date.now() - started > timeout) return state;
    await page.waitForTimeout(120);
  }
}
async function coexistenceState() {
  return await page.evaluate(() => {
    const describe = (el) => {
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      const hit = rect.width > 0 && rect.height > 0 ? document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) : null;
      return { rect: rect.toJSON(), display: style.display, visibility: style.visibility, opacity: style.opacity,
        visible: style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0' && rect.width > 0 && rect.height > 0,
        hittable: !!hit && (hit === el || el.contains(hit)),
        hit: hit ? { tag: hit.tagName, cls: typeof hit.className === 'string' ? hit.className : '',
          inPluginUi: !!hit.closest?.('[data-inline-comments-ui]') } : null };
    };
    const popup = document.querySelector('.dic-selection');
    const popupButton = popup?.querySelector('button');
    const bar = document.querySelector('[data-selection-action-bar]');
    const quoteButton = bar?.querySelector('button[aria-label="Quote text"]');
    const add = describe(popup), nativeBar = describe(bar), quote = describe(quoteButton);
    const overlap = add && nativeBar ? add.rect.left < nativeBar.rect.right && add.rect.right > nativeBar.rect.left
      && add.rect.top < nativeBar.rect.bottom && add.rect.bottom > nativeBar.rect.top : false;
    const selection = getSelection();
    const range = selection && selection.rangeCount === 1 && !selection.isCollapsed ? selection.getRangeAt(0) : null;
    const rects = range ? [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0).map(rect => rect.toJSON()) : [];
    return { add, addButton: describe(popupButton), nativeBar, quote, overlap,
      selection: { text: selection ? selection.toString() : '', rangeCount: selection ? selection.rangeCount : 0,
        collapsed: selection ? selection.isCollapsed : null, rects } };
  });
}
async function recordCoexistence(id, description, { requireBoth = false, allowHidden = true, allowNativeAbsent = false, minText = 20 } = {}) {
  const state = await coexistenceState();
  const nativeOk = !!state.nativeBar?.visible && !!state.quote?.visible && !!state.quote?.hittable;
  const addOk = !!state.add?.visible && !!state.addButton?.visible && !!state.addButton?.hittable;
  const selectionOk = state.selection.rangeCount === 1 && state.selection.text.trim().length >= minText;
  const bothOk = addOk && nativeOk && !state.overlap;
  const hiddenOk = !state.add && nativeOk;
  const nativeAbsentOk = allowNativeAbsent && addOk && !state.nativeBar && !state.overlap;
  const ok = selectionOk && (requireBoth ? bothOk : (bothOk || (allowHidden && hiddenOk) || nativeAbsentOk));
  record(id, description, {
    outcome: bothOk ? 'both-visible-nonoverlap' : !state.add ? 'add-hidden-native-visible' : nativeAbsentOk ? 'plugin-add-native-absent' : 'unexpected',
    nativeOk, addOk, overlap: state.overlap, selectionText: state.selection.text.slice(0, 200),
    add: state.add, addButton: state.addButton, nativeBar: state.nativeBar, quote: state.quote,
  }, ok);
  return state;
}
async function clickAddAndReadEditor() {
  const add = page.locator('.dic-selection button').first();
  await add.waitFor({ state: 'visible', timeout: 10000 });
  await add.click();
  await page.locator('[data-inline-comments-ui] [role="dialog"]').first().waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForTimeout(400);
  return { editor: await readEditor(), composer: await composerState() };
}
async function readEditor() {
  return await page.evaluate(() => ({
    dialogs: [...document.querySelectorAll('[data-inline-comments-ui] [role="dialog"]')].map(dialog => ({
      aria: dialog.getAttribute('aria-label'), quote: dialog.querySelector('.dic-quote')?.innerText,
      source: dialog.querySelector('.dic-source')?.innerText, textarea: dialog.querySelector('textarea')?.value,
      text: dialog.innerText.slice(0, 500),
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
async function saveEditor(noteText) {
  await page.locator('#dic-comment-text').fill(noteText);
  await page.waitForTimeout(150);
  const before = await composerState();
  await page.locator('.dic-primary').click();
  await page.waitForTimeout(900);
  const after = await composerState();
  return { before, after };
}

// ---------- selection-point and scroll helpers ----------
async function assistantPoints() {
  return await page.evaluate(({ preferredStart, preferredEnd, marker }) => {
    const rows = [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"] [data-text-interaction-source]')];
    const root = [...rows].reverse().find(el => (el.innerText || '').includes(marker)) || rows[rows.length - 1];
    if (!root) return { error: 'no assistant text source' };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (!node.data.trim() || node.parentElement?.closest('script,style,svg')) continue;
      nodes.push(node);
    }
    const find = (text, fromNode = 0) => {
      for (let i = fromNode; i < nodes.length; i++) {
        const index = nodes[i].data.indexOf(text);
        if (index >= 0) return { i, index };
      }
      return null;
    };
    let preferred = true;
    let start = find(preferredStart);
    let end = start ? find(preferredEnd, start.i) : null;
    if (!start || !end || (start.i === end.i && end.index < start.index)) {
      preferred = false;
      const usable = nodes.filter(text => !text.parentElement?.closest('a,button,code,pre') && text.data.trim().length >= 40);
      const chosen = [...usable].sort((a, b) => b.data.length - a.data.length)[0] || nodes.find(text => text.data.trim());
      if (!chosen) return { error: 'no assistant text node' };
      const index = chosen.data.search(/\S/);
      start = { i: nodes.indexOf(chosen), index };
      const maxEnd = chosen.data.trimEnd().length;
      if (maxEnd - index > 520) {
        end = { i: start.i, index: index + 520 };
      } else {
        const next = usable[usable.indexOf(chosen) + 1];
        const endNode = next && nodes.indexOf(next) > start.i ? next : chosen;
        end = { i: nodes.indexOf(endNode), index: endNode.data.trimEnd().length };
      }
    }
    const startNode = nodes[start.i], endNode = nodes[end.i];
    const startAt = start.index;
    const endAt = Math.min(endNode.data.length, end.index + (preferred ? preferredEnd.length : 0));
    const charRect = (text, index) => {
      const range = document.createRange();
      range.setStart(text, Math.max(0, Math.min(index, text.data.length - (index >= text.data.length ? 1 : 0))));
      range.setEnd(text, Math.min(text.data.length, index + 1));
      return range.getBoundingClientRect();
    };
    const rectsFor = () => ({ start: charRect(startNode, startAt), end: charRect(endNode, Math.max(0, endAt - 1)) });
    startNode.parentElement?.scrollIntoView({ block: 'center', inline: 'nearest' });
    let rects = rectsFor();
    if (rects.start.top < 0 || rects.start.bottom > innerHeight || rects.end.top < 0 || rects.end.bottom > innerHeight) {
      endNode.parentElement?.scrollIntoView({ block: 'center', inline: 'nearest' });
      rects = rectsFor();
    }
    if (rects.start.top < 0 || rects.start.bottom > innerHeight || rects.end.top < 0 || rects.end.bottom > innerHeight) {
      return { error: 'assistant selection endpoints not visible', rects: { start: rects.start.toJSON(), end: rects.end.toJSON() } };
    }
    const startRect = rects.start, endRect = rects.end;
    return {
      start: { x: startRect.left + Math.min(2, startRect.width / 2), y: startRect.top + startRect.height / 2 },
      end: { x: endRect.right - Math.min(2, endRect.width / 2), y: endRect.top + endRect.height / 2 },
      preferred,
      startText: startNode.data.slice(0, 120), endText: endNode.data.slice(0, 120),
    };
  }, { preferredStart: ASSISTANT_MARKER, preferredEnd: ASSISTANT_SPAN_END, marker: ASSISTANT_MARKER });
}
async function assistantLeftEdgePoints() {
  return await page.evaluate(() => {
    const rows = [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"] [data-text-interaction-source]')];
    const root = rows[rows.length - 1];
    if (!root) return { error: 'no assistant markdown root' };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node, chosen = null;
    while ((node = walker.nextNode())) {
      if (!node.data.trim() || node.parentElement?.closest('script,style,svg,a,button,code,pre')) continue;
      if (node.data.trim().length >= 60) { chosen = node; break; }
    }
    if (!chosen) return { error: 'no plain assistant paragraph text' };
    chosen.parentElement.scrollIntoView({ block: 'center', inline: 'nearest' });
    const startIndex = chosen.data.search(/\S/);
    const endIndex = Math.min(chosen.data.trimEnd().length, startIndex + 24);
    const firstRange = document.createRange();
    firstRange.setStart(chosen, startIndex);
    firstRange.setEnd(chosen, startIndex + 1);
    const lastRange = document.createRange();
    lastRange.setStart(chosen, endIndex - 1);
    lastRange.setEnd(chosen, endIndex);
    const first = firstRange.getBoundingClientRect(), last = lastRange.getBoundingClientRect();
    if (!(first.width > 0) || !(last.width > 0)) return { error: 'no selection rects' };
    return {
      start: { x: first.left + first.width * 0.25, y: first.top + first.height / 2 },
      end: { x: last.left + last.width * 0.75, y: last.top + last.height / 2 },
      text: chosen.data.slice(startIndex, endIndex), left: first.left,
    };
  });
}
async function assistantSourceBounds() {
  return await page.evaluate(() => {
    const selection = getSelection();
    if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return { error: 'no selection' };
    const range = selection.getRangeAt(0);
    const common = range.commonAncestorContainer;
    const startEl = common.nodeType === 1 ? common : common.parentElement;
    if (!startEl) return { error: 'no start element' };
    const owner = startEl.closest('[data-chat-flow-kind="assistant-step"]');
    if (!owner) return { error: 'no assistant owner' };
    const closest = (node, selector) => {
      let el = node.nodeType === 1 ? node : node.parentElement;
      while (el) { if (el.matches?.(selector)) return el; el = el.parentElement; }
      return null;
    };
    const marked = closest(range.startContainer, '[data-text-interaction-source]');
    const source = marked && owner.contains(marked) ? marked : owner.querySelector('[data-text-interaction-source]') || owner;
    const rootRect = owner.getBoundingClientRect();
    const bounds = { left: Math.max(0, rootRect.left), right: Math.min(innerWidth, rootRect.right), top: 0, bottom: innerHeight };
    for (let node = source; node; node = node.parentElement) {
      const style = getComputedStyle(node), rect = node.getBoundingClientRect();
      if (/(auto|scroll|hidden|clip)/u.test(style.overflowX)) { bounds.left = Math.max(bounds.left, rect.left); bounds.right = Math.min(bounds.right, rect.right); }
      if (/(auto|scroll|hidden|clip)/u.test(style.overflowY)) { bounds.top = Math.max(bounds.top, rect.top); bounds.bottom = Math.min(bounds.bottom, rect.bottom); }
    }
    const scope = owner.closest('[data-conversation-scroll]') ?? owner.closest('[data-conversation-content][data-conversation-session]');
    const composer = scope?.querySelector('[data-composer-seat]')?.getBoundingClientRect();
    if (composer && composer.height > 0 && composer.right > bounds.left && composer.left < bounds.right) bounds.bottom = Math.min(bounds.bottom, composer.top);
    const svg = owner.querySelector('a[href] svg');
    const svgRect = svg ? svg.getBoundingClientRect() : null;
    const firstRect = range.getClientRects()[0];
    return {
      ownerTag: owner.tagName, sourceTag: source.tagName, sourceMarker: source.getAttribute('data-text-interaction-source'),
      sourceClass: source.getAttribute('class'), bounds,
      selectionLeft: firstRect ? firstRect.left : null,
      svg: svgRect ? { left: svgRect.left, top: svgRect.top, right: svgRect.right, bottom: svgRect.bottom } : null,
    };
  });
}
async function glyphStartPoints() {
  return await page.evaluate(() => {
    const rows = [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"] [data-text-interaction-source]')];
    const root = rows[rows.length - 1];
    if (!root) return { error: 'no assistant markdown root' };
    const anchors = [...root.querySelectorAll('a[href]')];
    const anchor = anchors.find(a => (a.textContent || '').includes('Docs link')) || anchors[0];
    if (!anchor) return { error: 'no rendered assistant link', text: root.innerText.slice(0, 240) };
    const svg = anchor.querySelector('svg');
    if (!svg) return { error: 'assistant link has no leading glyph svg', html: anchor.outerHTML.slice(0, 400) };
    anchor.scrollIntoView({ block: 'center', inline: 'nearest' });
    const walker = document.createTreeWalker(anchor, NodeFilter.SHOW_TEXT);
    let node, lastText = null;
    while ((node = walker.nextNode())) if (node.data.trim()) lastText = node;
    if (!lastText) return { error: 'assistant link has no label text' };
    let trail = null, sibling = anchor.nextSibling;
    while (sibling && !trail) {
      if (sibling.nodeType === Node.TEXT_NODE && sibling.data.trim()) trail = sibling;
      else if (sibling.nodeType === Node.ELEMENT_NODE) {
        const textWalker = document.createTreeWalker(sibling, NodeFilter.SHOW_TEXT);
        let textNode;
        while ((textNode = textWalker.nextNode())) if (textNode.data.trim()) { trail = textNode; break; }
      }
      if (sibling.nodeType === Node.ELEMENT_NODE && ['BLOCKQUOTE', 'DIV', 'P', 'LI'].includes(sibling.tagName)) sibling = null;
      else sibling = sibling.nextSibling;
    }
    const endNode = trail || lastText;
    const endLength = endNode.data.trimEnd().length;
    const endIndex = Math.max(1, endLength - 1);
    const range = document.createRange();
    range.setStart(endNode, Math.max(0, endLength - 2));
    range.setEnd(endNode, Math.min(endNode.data.length, endLength));
    const textRect = range.getBoundingClientRect();
    const path = svg.querySelector('path') || svg;
    const pathRect = path.getBoundingClientRect();
    const anchorRange = document.createRange();
    anchorRange.setStart(lastText, 0);
    anchorRange.setEnd(lastText, lastText.data.trimEnd().length);
    return {
      anchorText: anchor.innerText, trailText: trail ? trail.data : null,
      glyph: { left: pathRect.left, top: pathRect.top, right: pathRect.right, bottom: pathRect.bottom },
      start: { x: pathRect.left + Math.max(1, pathRect.width / 2), y: pathRect.top + Math.max(1, pathRect.height / 2) },
      end: { x: textRect.left + Math.max(1, textRect.width / 2), y: textRect.top + textRect.height / 2 },
      endText: endNode.data.slice(0, 100),
    };
  });
}
async function selectGlyphStart() {
  const points = await glyphStartPoints();
  if (points.error) return { error: points.error, points };
  const scripted = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"] [data-text-interaction-source]')];
    const root = rows[rows.length - 1];
    const anchors = [...root.querySelectorAll('a[href]')];
    const anchor = anchors.find(a => (a.textContent || '').includes('Docs link')) || anchors[0];
    if (!anchor) return { error: 'no rendered assistant link' };
    const svg = anchor.querySelector('svg');
    const path = svg?.querySelector('path') || svg;
    if (!path) return { error: 'no glyph path' };
    const walker = document.createTreeWalker(anchor, NodeFilter.SHOW_TEXT);
    let node, lastText = null;
    while ((node = walker.nextNode())) if (node.data.trim()) lastText = node;
    if (!lastText) return { error: 'no label text' };
    let trail = null, sibling = anchor.nextSibling;
    while (sibling && !trail) {
      if (sibling.nodeType === Node.TEXT_NODE && sibling.data.trim()) trail = sibling;
      else if (sibling.nodeType === Node.ELEMENT_NODE) {
        const textWalker = document.createTreeWalker(sibling, NodeFilter.SHOW_TEXT);
        let textNode;
        while ((textNode = textWalker.nextNode())) if (textNode.data.trim()) { trail = textNode; break; }
      }
      if (sibling.nodeType === Node.ELEMENT_NODE && ['BLOCKQUOTE', 'DIV', 'P', 'LI'].includes(sibling.tagName)) sibling = null;
      else sibling = sibling.nextSibling;
    }
    const endNode = trail || lastText;
    const endAt = endNode.data.trimEnd().length;
    getSelection().setBaseAndExtent(path, 0, endNode, endAt);
    return { text: getSelection().toString(), endText: endNode.data.slice(0, 100) };
  });
  if (scripted.error) return { error: scripted.error, points };
  const method = 'scripted-range-inside-glyph';
  const info = await page.evaluate(() => {
    const selection = getSelection();
    const range = selection && selection.rangeCount === 1 ? selection.getRangeAt(0) : null;
    const startEl = range ? (range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement) : null;
    return { text: selection ? selection.toString() : '', startsInSvg: !!startEl?.closest?.('svg'),
      startsInAnchor: !!startEl?.closest?.('a[href]') };
  });
  return { method, points, selection: info, scripted, pointerAttempt: null };
}
async function previewPoints(startText, endText) {
  return await page.evaluate(({ startText, endText }) => {
    const renderers = [...document.querySelectorAll('[data-document-preview] [data-document-markdown], [data-document-preview] [data-code-preview], [data-document-preview] [data-textpreview-plain], [data-document-preview] [data-pdf-preview]')];
    const root = renderers[renderers.length - 1];
    if (!root) return { error: 'no preview renderer' };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (!node.data.trim() || node.parentElement?.closest('script,style,svg,.katex-mathml')) continue;
      nodes.push(node);
    }
    const find = (text, fromNode = 0) => {
      for (let i = fromNode; i < nodes.length; i++) {
        const index = nodes[i].data.indexOf(text);
        if (index >= 0) return { i, index };
      }
      return null;
    };
    const start = find(startText);
    const end = start ? find(endText, start.i) : null;
    if (!start || !end || (start.i === end.i && end.index < start.index)) {
      return { error: 'preview text not found', startText, endText, texts: nodes.map(n => n.data).slice(0, 30) };
    }
    const startNode = nodes[start.i], endNode = nodes[end.i];
    const startAt = start.index;
    const endAt = Math.min(endNode.data.length, end.index + endText.length);
    const charRect = (text, index) => {
      const range = document.createRange();
      range.setStart(text, Math.max(0, Math.min(index, text.data.length - 1)));
      range.setEnd(text, Math.min(text.data.length, index + 1));
      return range.getBoundingClientRect();
    };
    const rectsFor = () => ({ start: charRect(startNode, startAt), end: charRect(endNode, Math.max(0, endAt - 1)) });
    startNode.parentElement?.scrollIntoView({ block: 'center', inline: 'nearest' });
    let rects = rectsFor();
    if (rects.start.top < 0 || rects.start.bottom > innerHeight || rects.end.top < 0 || rects.end.bottom > innerHeight) {
      endNode.parentElement?.scrollIntoView({ block: 'center', inline: 'nearest' });
      rects = rectsFor();
    }
    if (rects.start.top < 0 || rects.start.bottom > innerHeight || rects.end.top < 0 || rects.end.bottom > innerHeight) {
      return { error: 'preview selection endpoints not visible', rects: { start: rects.start.toJSON(), end: rects.end.toJSON() } };
    }
    const startRect = rects.start, endRect = rects.end;
    return {
      start: { x: startRect.left + Math.min(2, startRect.width / 2), y: startRect.top + startRect.height / 2 },
      end: { x: endRect.right - Math.min(2, endRect.width / 2), y: endRect.top + endRect.height / 2 },
      startText: startNode.data.slice(0, 120), endText: endNode.data.slice(0, 120),
    };
  }, { startText, endText });
}
async function chatScrollerInfo() {
  return await page.evaluate(() => {
    const rows = [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"]')];
    const row = [...rows].reverse().find(r => r.querySelector('[data-text-interaction-source]')) || rows[rows.length - 1];
    let el = row;
    const chain = [];
    while (el) {
      const style = getComputedStyle(el);
      if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 20) {
        const r = el.getBoundingClientRect();
        return { found: true, tag: el.tagName, cls: typeof el.className === 'string' ? el.className : '', scrollTop: el.scrollTop,
          scrollHeight: el.scrollHeight, clientHeight: el.clientHeight, rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } };
      }
      chain.push([el.tagName, typeof el.className === 'string' ? el.className : '', style.overflowY, el.scrollHeight, el.clientHeight]);
      el = el.parentElement;
    }
    return { found: false, chain: chain.slice(0, 12) };
  });
}
async function chatSelectionPosition() {
  return await page.evaluate(() => {
    const selection = getSelection();
    const range = selection && selection.rangeCount === 1 && !selection.isCollapsed ? selection.getRangeAt(0) : null;
    const rects = range ? [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0).map(rect => rect.toJSON()) : [];
    const rows = [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"]')];
    const row = [...rows].reverse().find(entry => entry.querySelector('[data-text-interaction-source]')) || rows[rows.length - 1];
    let el = row, scroller = null;
    while (el) {
      const style = getComputedStyle(el);
      if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 20) { scroller = el; break; }
      el = el.parentElement;
    }
    if (!scroller) return { error: 'no chat scroller', rects };
    const clip = scroller.getBoundingClientRect();
    return { rects, clip: { left: clip.left, top: clip.top, right: clip.right, bottom: clip.bottom, width: clip.width, height: clip.height }, scrollTop: scroller.scrollTop };
  });
}
async function moveChatSelectionNear(fraction) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const pos = await chatSelectionPosition();
    if (pos.error) return { error: pos.error, attempt };
    const visible = pos.rects.filter(rect => rect.bottom > pos.clip.top + 1 && rect.top < pos.clip.bottom - 1);
    if (!visible.length) return { error: 'selection not visible', attempt, pos };
    const first = visible[0];
    const target = pos.clip.top + pos.clip.height * fraction;
    const delta = first.top - target;
    if (Math.abs(delta) <= 30) return { ok: true, firstTop: first.top, clip: pos.clip, visibleLines: visible.length,
      totalLines: pos.rects.length, targetFraction: fraction, attempts: attempt };
    const info = await chatScrollerInfo();
    if (!info.found) return { error: 'no chat scroller info' };
    await wheelAt(info, Math.max(-120, Math.min(120, delta)));
  }
  return { error: 'did not converge' };
}
async function previewScrollerInfo(kind) {
  return await page.evaluate((kind) => {
    const owner = document.querySelector('[data-document-preview]');
    const candidates = owner ? [...owner.querySelectorAll('*')].filter(el => {
      const style = getComputedStyle(el);
      return (style.overflowY === 'auto' || style.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 20;
    }) : [];
    const preferred = kind === 'code'
      ? owner?.querySelector('[data-code-preview] [data-code-block-content]')
      : kind === 'pdf' || kind === 'office'
        ? owner?.querySelector('[data-document-zoom-scrollport]')
        : owner?.querySelector('[data-textpreview-body]');
    const el = preferred && candidates.includes(preferred)
      ? preferred
      : candidates.sort((a, b) => (b.scrollHeight - b.clientHeight) - (a.scrollHeight - a.clientHeight))[0];
    if (el) {
      const style = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { found: true, selector: el.matches('[data-document-zoom-scrollport]') ? '[data-document-zoom-scrollport]'
        : el.matches('[data-code-block-content]') ? '[data-code-block-content]'
          : el.matches('[data-textpreview-body]') ? '[data-textpreview-body]' : el.tagName,
        overflowY: style.overflowY, tag: el.tagName, cls: typeof el.className === 'string' ? el.className : '', scrollTop: el.scrollTop,
        scrollHeight: el.scrollHeight, clientHeight: el.clientHeight, rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } };
    }
    const body = owner?.querySelector('[data-textpreview-body]');
    return { found: false, wrapper: { ownerPresent: !!owner, bodyParentTag: body?.parentElement?.tagName ?? null,
      bodyParentAttrs: body?.parentElement ? [...body.parentElement.attributes].map(a => [a.name, a.value.slice(0, 80)]) : [],
      bodyParentIsOwner: !!owner && body?.parentElement === owner,
      directBodyChildren: owner ? owner.querySelectorAll(':scope > [data-textpreview-body]').length : null,
      contentWrapperPresent: !!owner?.querySelector(':scope > [data-textpreview-content]') } };
  }, kind);
}
async function selectionVisibility(rect) {
  return await page.evaluate((clip) => {
    const selection = getSelection();
    if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return { present: false, text: selection ? selection.toString() : '', visible: false };
    const range = selection.getRangeAt(0);
    const rects = [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0);
    const visible = rects.some(r => r.right > clip.left + 1 && r.left < clip.right - 1 && r.bottom > clip.top + 1 && r.top < clip.bottom - 1);
    return { present: true, text: selection.toString(), visible, rects: rects.slice(0, 12).map(r => r.toJSON()) };
  }, rect);
}
async function wheelAt(info, deltaY) {
  const x = info.rect.left + info.rect.width * 0.85;
  const y = info.rect.top + info.rect.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, deltaY);
  await page.waitForTimeout(350);
}
async function scrollOffscreenAndRestore(label, scrollerFn, addId) {
  const before = await selectionState();
  let info = await scrollerFn();
  if (!info.found) return { ok: false, error: 'no owning scroller', before };
  let hidden = false;
  for (let i = 0; i < 8; i++) {
    const vis = await selectionVisibility(info.rect);
    if (!vis.present) return { ok: false, error: 'selection disappeared while scrolling', before };
    if (!vis.visible) { hidden = true; break; }
    await wheelAt(info, 500);
    info = await scrollerFn();
    if (!info.found) return { ok: false, error: 'scroller disappeared while scrolling', before };
  }
  if (!hidden) return { ok: false, error: 'selection did not leave the clip', before };
  const hiddenPopupGone = await waitNoPopup(3000);
  const hiddenState = await selectionState();
  const hiddenAdds = await addState();
  let restored = false;
  for (let i = 0; i < 10; i++) {
    const vis = await selectionVisibility(info.rect);
    if (vis.present && vis.visible) { restored = true; break; }
    await wheelAt(info, -500);
    info = await scrollerFn();
    if (!info.found) break;
  }
  let addAfter = await waitForAdd(2500);
  let placementScrolls = 0;
  for (let i = 0; i < 12 && !(addAfter.count === 1 && addAfter.buttons[0]?.hittable); i++) {
    await wheelAt(info, -100);
    placementScrolls++;
    info = await scrollerFn();
    if (!info.found) break;
    addAfter = await waitForAdd(1500);
  }
  if (!(addAfter.count === 1 && addAfter.buttons[0]?.hittable)) addAfter = await waitForAdd(1500);
  const afterState = await selectionState();
  return {
    ok: hiddenPopupGone && hiddenState.rangeCount === 1 && hiddenState.text === before.text && hiddenAdds.count === 0 && restored && addAfter.count === 1 && addAfter.buttons[0]?.hittable && afterState.rangeCount === 1 && afterState.text === before.text,
    hiddenPopupGone, hiddenSelectionRetained: hiddenState.rangeCount === 1 && hiddenState.text === before.text, hiddenAddCount: hiddenAdds.count,
    restored, placementScrolls, addAfterCount: addAfter.count, addAfterHittable: addAfter.buttons[0]?.hittable ?? false,
    selectionRetainedAfter: afterState.rangeCount === 1 && afterState.text === before.text,
  };
}
async function smallScrollTrack(label, scrollerFn, addId, delta = 40) {
  const beforeSel = await selectionState();
  const beforeInfo = await scrollerFn();
  if (!beforeInfo.found) return { ok: false, error: 'no owning scroller', beforeInfo };
  const beforeAdd = await addState();
  if (beforeAdd.count !== 1 || !beforeAdd.buttons[0]?.hittable) return { ok: false, error: 'Add missing before scroll', beforeAdd };
  await wheelAt(beforeInfo, delta);
  const afterInfo = await scrollerFn();
  const afterSel = await selectionState();
  const afterAdd = await waitForAdd(2500);
  const vis = await selectionVisibility(afterInfo.rect);
  const scrollMoved = afterInfo.scrollTop - beforeInfo.scrollTop;
  const addMoved = afterAdd.buttons[0] ? afterAdd.buttons[0].rect.top - beforeAdd.buttons[0].rect.top : null;
  const expected = -scrollMoved;
  const geometryDeltaOk = addMoved !== null && Math.abs(addMoved - expected) <= 5;
  return {
    ok: Math.abs(scrollMoved) >= 5 && afterSel.rangeCount === 1 && afterSel.text === beforeSel.text && vis.visible
      && afterAdd.count === 1 && afterAdd.buttons[0]?.hittable && geometryDeltaOk,
    scrollMoved, addMoved, expected, geometryDeltaOk, selectionRetained: afterSel.rangeCount === 1 && afterSel.text === beforeSel.text,
    selectionVisible: vis.visible, addCount: afterAdd.count, addHittable: afterAdd.buttons[0]?.hittable ?? false,
    beforeAdd: beforeAdd.buttons[0]?.rect ?? null, afterAdd: afterAdd.buttons[0]?.rect ?? null,
  };
}
async function previewWrapperInfo() {
  return await page.evaluate(() => {
    const owner = document.querySelector('[data-document-preview]');
    const body = owner?.querySelector('[data-textpreview-body]');
    return {
      bodyParentTag: body?.parentElement?.tagName ?? null,
      bodyParentAttrs: body?.parentElement ? [...body.parentElement.attributes].map(attr => [attr.name, attr.value.slice(0, 80)]) : [],
      bodyParentIsOwner: !!owner && body?.parentElement === owner,
      directBodyChildren: owner ? owner.querySelectorAll(':scope > [data-textpreview-body]').length : null,
      contentWrapperPresent: !!owner?.querySelector(':scope > [data-textpreview-content]'),
      contentWrapperCount: owner ? owner.querySelectorAll(':scope > [data-textpreview-content]').length : null,
    };
  });
}
async function ensureFilesSidebar() {
  const openRight = page.locator('button[aria-label="Open right sidebar"]');
  if (await openRight.count() && await openRight.first().isVisible().catch(() => false)) { await openRight.first().click(); await page.waitForTimeout(700); }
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
async function closePreviewTabs() {
  for (let guard = 0; guard < 10; guard++) {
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

// ---------- assistant response ----------
async function assistantInfo() {
  return await page.evaluate(() => {
    const rows = [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"]')];
    for (const row of rows.reverse()) {
      const source = row.querySelector('[data-text-interaction-source]');
      if (!source) continue;
      const text = source.innerText || '';
      if (text.trim().length > 40) {
        return { key: row.getAttribute('data-chat-node-key'), text, length: text.length,
          marker: source.getAttribute('data-text-interaction-source'), class: source.getAttribute('class') };
      }
    }
    return null;
  });
}
async function waitForAssistant(sessionId, timeout = 300000) {
  const started = Date.now();
  let last = '', stable = 0, item = null, info = null;
  while (Date.now() - started < timeout) {
    item = (await sessionList()).find(entry => entry.sessionId === sessionId);
    info = await assistantInfo();
    const running = item?.running;
    if (info && running === false) {
      if (info.text === last) { if (!stable) stable = Date.now(); if (Date.now() - stable > 1500) break; }
      else { last = info.text; stable = 0; }
    } else { last = info?.text || ''; stable = 0; }
    await page.waitForTimeout(500);
  }
  return { info, item, running: item?.running, elapsedMs: Date.now() - started };
}

// ---------- main ----------
let workspace = null;
let sessionId = null;
let assistantEventInfo = null;
let baselinePromptCount = 0;
let promptSentAt = 0;
let assistantWait = null;
let exitCode = 0;
try {
  await page.goto(hostUrl, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(4000);
  await dismissNotice();
  const boot = await page.evaluate(() => ({
    bootPresent: !!window.__DSH_BOOT__, bootIncludesPlugin: window.__DSH_BOOT__ ? JSON.stringify(window.__DSH_BOOT__).includes('dsh-inline-comments') : false,
    chooseWorkspace: !!document.querySelector('button[aria-label="Choose workspace"]'), title: document.title,
  }));
  for (let i = 0; i < 40 && !pluginResponses.some(response => response.containsSealed); i++) await page.waitForTimeout(150);
  log(`APP boot=${json(boot)} browser=${browserVersion} executable=${browserExecutable} browserSha=${browserSha} mapGetOrInsertComputed=${mapApi} userAgent=${ua} livePdf=${LIVE_PDF}`);
  log(`BROWSER_PROFILE_CAPTURED captured=${!!browserProfile}`);
  if (LIVE_PDF) {
    record('browser-cft-148-api', 'optional post-INT-007 PDF/Office run uses hash-verified Chrome-for-Testing 148 with Map.prototype.getOrInsertComputed', { path: CFT_CHROME, sha256: cftHash, expectedSha256: CFT_SHA256, version: browserVersion, userAgent: ua, mapGetOrInsertComputed: mapApi, headless: true },
      cftHash === CFT_SHA256 && mapApi === 'function' && browserVersion.includes('148.0.7778.96'));
  } else {
    record('browser-system-chrome', 'required live scope uses headless /usr/bin/google-chrome via CHROME_BIN', { path: SYSTEM_CHROME, sha256: systemChromeHash, version: browserVersion, reportedVersion: systemChromeVersion, userAgent: ua, headless: true },
      browserExecutable === SYSTEM_CHROME && !!systemChromeHash && !!browserVersion);
  }
  if (!LIVE_PDF) note('Live PDF/Office selection/scroll/zoom checks are explicitly deferred/out-of-scope to sibling INT-007 DSH 0.3 PreviewFrame/Office compatibility and its live gates; offline I-012/I-013 remain the required PDF/Office coverage for INT-006, and no live PDF/Office check is silently skipped or claimed.');
  record('served-plugin-bytes', 'served combined plugin bytes include the sealed worktree client and not the main-checkout client', { pluginResponses },
    pluginResponses.some(response => response.containsSealed) && !pluginResponses.some(response => response.containsMain));
  record('isolated-profile-single-row', 'exactly one injected inline-comments row in the isolated profile', { inlineRows, pluginNames, profile: PROFILE, dshHome: DSH_HOME }, inlineRows === 1 && pluginNames === 1);
  if (!boot.chooseWorkspace) note('Choose workspace control not present after startup; continuing with whatever session is active.');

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
  record('fresh-disposable-session', 'a fresh blank session in the disposable workspace is created and selected', { selected, sessionId, workspaceId: workspace.workspaceId, blank: sessionInfo?.blank, running: sessionInfo?.running, cwd: sessionInfo?.cwd, turns: sessionInfo?.projections?.values?.sessionStats?.turns },
    selected && sessionInfo?.blank === true && (sessionInfo?.projections?.values?.sessionStats?.turns ?? 0) === 0 && sessionInfo?.cwd === FIXTURE_DIR);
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
  log(`PROMPT_DONE elapsedMs=${Date.now() - promptSentAt} running=${assistantWait.running} info=${json(assistantWait.info ? { key: assistantWait.info.key, length: assistantWait.info.length, class: assistantWait.info.class, marker: assistantWait.info.marker, excerpt: assistantWait.info.text.slice(0, 300) } : null)}`);
  if (!assistantWait.info) {
    const bodies = await page.evaluate(() => [...document.querySelectorAll('[data-chat-flow-kind]')].map(row => ({ kind: row.getAttribute('data-chat-flow-kind'), key: row.getAttribute('data-chat-node-key'), text: (row.innerText || '').slice(0, 200), marker: !!row.querySelector('[data-text-interaction-source]') })));
    log(`ASSISTANT_DOM ${json(bodies)}`);
    throw new Error('assistant response did not appear');
  }
  const promptEntries = promptRequests.slice(baselinePromptCount);
  const promptEntry = promptEntries[0];
  record('prompt-response', 'one authorized model prompt produces the long closing assistant response', { elapsedMs: Date.now() - promptSentAt, running: assistantWait.running, promptRequests: promptEntries.length, promptRequestId: promptEntry?.requestId, prompt: promptEntry?.text, responseLength: assistantWait.info.length, responseExcerpt: assistantWait.info.text.slice(0, 300) },
    promptEntries.length === 1 && promptEntry?.sessionId === sessionId && assistantWait.running === false && assistantWait.info.length > 500);
  record('assistant-model-call', 'live model call recorded with provider/model, timing, session/request ids and token usage', { sessionId, requestId: promptEntry?.requestId, rpcId: promptEntry?.rpcId, elapsedMs: Date.now() - promptSentAt, modelSelection: assistantWait.item?.projections?.values?.modelSelection, sessionStats: assistantWait.item?.projections?.values?.sessionStats, tokenUsage: assistantWait.item?.projections?.values?.tokenUsage },
    !!promptEntry?.requestId && !!assistantWait.item?.projections?.values?.modelSelection);
  const records = await sessionPageRecords(sessionId);
  const assistantEvents = records.filter(record => record.event?.type === 'assistant/message');
  const lastEvent = assistantEvents[assistantEvents.length - 1];
  assistantEventInfo = { messageId: lastEvent?.event?.data?.message?.id, seq: lastEvent?.event?.seq, provider: lastEvent?.event?.data?.message?.source?.provider, model: lastEvent?.event?.data?.message?.source?.model, eventCount: assistantEvents.length };
  log(`ASSISTANT_EVENT_INFO ${json(assistantEventInfo)}`);
  record('assistant-event-record', 'session records the assistant message id/sequence used for source attribution', assistantEventInfo, !!assistantEventInfo.messageId && Number.isFinite(Number(assistantEventInfo.seq)));
  note('Sibling INT-007 rendered link/chip behavior is not an INT-006 gate and is not claimed here; the single assistant Markdown link glyph in this fixture is used only to exercise the INT-006 SD-030 v8 glyph-start/source-root-bounds edge case.');

  // ---------- UC-037 chat scroll + UC-039 offscreen hide/restore + UC-041 native Quote ----------
  await resetSelection();
  let chatPoints = await assistantPoints();
  log(`CHAT_POINTS ${json(chatPoints)}`);
  if (chatPoints.error) throw new Error('could not find chat selection points: ' + json(chatPoints));
  await dragSelect(chatPoints);
  const chatSelection = await selectionState();
  const chatAdd = await waitForAdd(5000);
  const nativeQuote = await waitForNativeQuote(3000);
  log(`CHAT_SELECTION ${json({ text: chatSelection.text.slice(0, 400), rects: chatSelection.rects.slice(0, 4), add: chatAdd, nativeQuote })}`);
  record('uc037-chat-add', 'real pointer drag in a real assistant response offers exactly one hittable Add', { selectionText: chatSelection.text.slice(0, 300), addCount: chatAdd.count, hittable: chatAdd.buttons[0]?.hittable, add: chatAdd.buttons[0] || null },
    chatSelection.text.trim().length > 20 && chatAdd.count === 1 && chatAdd.buttons[0]?.hittable === true);
  record('uc041-native-quote-present', 'native Quote text bar is present and visible for the same selection', nativeQuote,
    nativeQuote.barPresent && nativeQuote.buttonPresent && nativeQuote.visible && nativeQuote.text === 'Quote text');
  const chatScroller = await chatScrollerInfo();
  log(`CHAT_SCROLLER ${json(chatScroller)}`);
  record('uc037-chat-scroll-overflow', 'assistant chat scroll container overflows the rendered response', chatScroller, chatScroller.found && chatScroller.scrollHeight > chatScroller.clientHeight + 20);
  if (chatAdd.count === 1) {
    await recordCoexistence('uc041-chat-coexist-initial', 'initial real assistant selection shows plugin Add and native Quote text both visible, pointer-hittable and non-overlapping', { requireBoth: true });
    const topMove = await moveChatSelectionNear(0.04);
    log(`CHAT_POSITION_TOP ${json(topMove)}`);
    await recordCoexistence('uc041-chat-coexist-top', 'near the top of the chat clip plugin Add and native Quote coexist non-overlapping or plugin Add hides without dismissing while native Quote stays hittable', { allowHidden: true });
    const midMove = await moveChatSelectionNear(0.5);
    log(`CHAT_POSITION_MIDDLE ${json(midMove)}`);
    await recordCoexistence('uc041-chat-coexist-middle', 'mid-clip plugin Add and native Quote are both visible, pointer-hittable and non-overlapping', { requireBoth: true });
    const bottomMove = await moveChatSelectionNear(0.85);
    log(`CHAT_POSITION_BOTTOM ${json(bottomMove)}`);
    await recordCoexistence('uc041-chat-coexist-bottom', 'near the bottom of the chat clip plugin Add and native Quote coexist non-overlapping or plugin Add hides without dismissing while native Quote stays hittable', { allowHidden: true });
    await moveChatSelectionNear(0.5);
    const chatSmall = await smallScrollTrack('chat', chatScrollerInfo, 'uc037-chat-add', 40);
    log(`CHAT_SMALL_SCROLL ${json(chatSmall)}`);
    record('uc037-chat-scroll-track', 'real wheel scroll keeps one Add hittable and tracked to the visible selection', chatSmall, chatSmall.ok === true);
    await recordCoexistence('uc041-chat-coexist-after-scroll', 'after a real wheel scroll in chat, plugin Add and native Quote remain visible, hittable and non-overlapping', { requireBoth: true });
    const chatHide = await scrollOffscreenAndRestore('chat', chatScrollerInfo, 'uc039-chat');
    log(`CHAT_OFFSCREEN ${json(chatHide)}`);
    record('uc039-chat-offscreen', 'wholly clipped chat selection hides Add without dismissal and restores the same pending action on scroll back', chatHide, chatHide.ok === true);
  }

  // Click Add after the chat scroll/offscreen test for editor/Save/Edit and source.
  if (chatAdd.count === 1) {
    const opened = await clickAddAndReadEditor();
    const editor = opened.editor.dialogs[0];
    const expectedQuote = chatSelection.text.trim();
    record('uc037-editor-quote', 'Add opens the existing editor with the exact native assistant quote and no sidebar source', { quote: editor?.quote, expectedQuote, source: editor?.source ?? null, composerChips: opened.composer.chips },
      editor?.aria === 'Comment on selection' && editor?.quote === expectedQuote && (editor?.source ?? null) === null && opened.composer.chips === 0);
    const beforeSave = await composerState();
    const saved = await saveEditor('Live scroll note.');
    record('uc041-save-no-send', 'Save writes exactly one native draft chip, no Send and no pre-Save chip', { beforeChips: beforeSave.chips, beforeText: beforeSave.text, afterChips: saved.after.chips, promptCount: promptRequests.length, expectedPromptCount: baselinePromptCount + 1, dialogsAfter: saved.after.dialogs },
      beforeSave.chips === 0 && (beforeSave.text || '').trim() === '' && saved.after.chips === 1 && saved.after.dialogs === 0 && promptRequests.length === baselinePromptCount + 1);
    const copied = await copyDraft();
    const parsed = copied.ok ? parseRef(copied.text) : undefined;
    const refAttrs = parsed ? attrs(parsed.ref) : {};
    const refQuote = parsed ? tagText(parsed.ref, 'quote') : undefined;
    const refComment = parsed ? tagText(parsed.ref, 'comment') : undefined;
    const sourceOk = !assistantEventInfo.messageId || (refAttrs['message-id'] === assistantEventInfo.messageId && Number(refAttrs.seq) === Number(assistantEventInfo.seq));
    record('uc041-save-source', 'saved native reference carries the exact quote, note and assistant message/sequence source', { kind: parsed?.kind, attrs: refAttrs, quote: refQuote, comment: refComment, expectedQuote, messageId: assistantEventInfo.messageId, seq: assistantEventInfo.seq, copiedLength: copied.ok ? copied.text.length : 0 },
      parsed?.kind === 'response' && refQuote === expectedQuote && refComment === 'Live scroll note.' && sourceOk);
    if (copied.ok) await focusComposerAtEnd();
    const chip = page.locator('[contenteditable="true"] [data-composer-chip]').first();
    await chip.click();
    await page.locator('[data-inline-comments-ui] [role="dialog"]').first().waitFor({ state: 'visible' });
    await page.waitForTimeout(400);
    const reopened = await readEditor();
    record('uc041-reopen-edit', 'composer chip reopens the existing comment in Edit with quote/note and exactly one chip', { dialog: reopened.dialogs[0], chips: reopened.composerChips },
      reopened.dialogs[0]?.aria === 'Edit comment' && reopened.dialogs[0]?.quote === expectedQuote && reopened.dialogs[0]?.textarea === 'Live scroll note.' && reopened.composerChips === 1);
    await cancelEditor();
    const cleared = await clearComposer();
    record('uc041-draft-cleared', 'test draft chip is removed without a comment Send', { cleared, promptCount: promptRequests.length }, cleared.chips === 0 && (cleared.text || '').trim() === '' && cleared.dialogs === 0 && promptRequests.length === baselinePromptCount + 1);
  }

  // ---------- UC-041 SD-030 v8: normal left-edge and glyph-start (source-root bounds) selections ----------
  await resetSelection();
  let edgePoints = await assistantLeftEdgePoints();
  log(`CHAT_LEFT_EDGE_POINTS ${json(edgePoints)}`);
  if (edgePoints.error) {
    record('uc041-chat-left-edge', 'normal left-edge real assistant selection offers Add and coexists with native Quote', edgePoints, false);
  } else {
    await dragSelect(edgePoints);
    const edgeSel = await selectionState();
    const edgeAdd = await waitForAdd(5000);
    await waitForNativeQuote(3000);
    const edgeBounds = await assistantSourceBounds();
    log(`CHAT_LEFT_EDGE ${json({ selection: edgeSel, add: edgeAdd, bounds: edgeBounds })}`);
    record('uc041-chat-left-edge', 'normal left-edge real assistant selection starts at the clip left, keeps source-root bounds, and offers a hittable Add', {
      selectionText: edgeSel.text.slice(0, 160), selectionLeft: edgeBounds.selectionLeft, bounds: edgeBounds.bounds,
      sourceTags: { owner: edgeBounds.ownerTag, source: edgeBounds.sourceTag, marker: edgeBounds.sourceMarker, sourceClass: edgeBounds.sourceClass },
      addCount: edgeAdd.count, addHittable: edgeAdd.buttons[0]?.hittable ?? false, add: edgeAdd.buttons[0] || null,
    }, edgeSel.text.trim().length >= 10 && edgeSel.text === edgePoints.text && edgeAdd.count === 1 && edgeAdd.buttons[0]?.hittable === true
      && edgeBounds.bounds && edgeBounds.bounds.right - edgeBounds.bounds.left > 200);
    if (edgeAdd.count === 1) {
      await recordCoexistence('uc041-chat-left-edge-coexist', 'normal left-edge assistant selection shows plugin Add and native Quote visible, hittable and non-overlapping', { requireBoth: true, minText: 10 });
    }
  }
  await resetSelection();
  await waitNoPopup(2500);
  const glyph = await selectGlyphStart();
  log(`CHAT_GLYPH_START ${json({ method: glyph.method, error: glyph.error, selection: glyph.selection, pointerAttempt: glyph.pointerAttempt, points: glyph.points })}`);
  if (glyph.error) {
    record('uc041-chat-glyph-start', 'selection starting inside a rendered assistant link glyph keeps source-root bounds and offers Add', glyph, false);
  } else {
    const glyphSel = await selectionState();
    const glyphAdd = await waitForAdd(5000);
    const glyphNative = await waitForNativeQuote(3000);
    const glyphBounds = await assistantSourceBounds();
    log(`CHAT_GLYPH_STATE ${json({ selection: glyphSel, add: glyphAdd, native: glyphNative, bounds: glyphBounds })}`);
    record('uc041-chat-glyph-start', 'selection starting inside a rendered assistant link glyph is accepted, its source-root bounds are not collapsed to the SVG, and Add stays hittable', {
      method: glyph.method, pointerAttempt: glyph.pointerAttempt, selectionText: glyphSel.text.slice(0, 200),
      bounds: glyphBounds.bounds, sourceTags: { owner: glyphBounds.ownerTag, source: glyphBounds.sourceTag, marker: glyphBounds.sourceMarker, sourceClass: glyphBounds.sourceClass },
      svg: glyphBounds.svg, addCount: glyphAdd.count, addHittable: glyphAdd.buttons[0]?.hittable ?? false, add: glyphAdd.buttons[0] || null,
    }, glyphSel.text.includes('Docs link') && glyphAdd.count === 1 && glyphAdd.buttons[0]?.hittable === true
      && glyphBounds.bounds && glyphBounds.bounds.right - glyphBounds.bounds.left > 200
      && glyphBounds.svg && glyphBounds.bounds.left <= glyphBounds.svg.left && glyphBounds.bounds.right >= glyphBounds.svg.right + 100);
    if (glyphAdd.count === 1) {
      // DSH's shipped selectedText() rejects a range whose startContainer is inside the aria-hidden
      // link glyph, so the native Quote bar is legitimately absent for this edge selection; the
      // plugin Add must still be visible/hittable and must not suppress or overlap any native bar.
      await recordCoexistence('uc041-chat-glyph-start-coexist', 'glyph-start assistant selection keeps plugin Add visible/hittable; native Quote is present only if shipped native selectedText accepts the aria-hidden glyph start', { allowHidden: false, allowNativeAbsent: true, minText: 5 });
      const glyphEditorOpened = await clickAddAndReadEditor();
      const glyphEditor = glyphEditorOpened.editor.dialogs[0];
      const expectedGlyphQuote = glyphSel.text.trim();
      record('uc041-chat-glyph-start-editor', 'Add from the glyph-start selection opens the editor with the exact quote and no sidebar source', {
        quote: glyphEditor?.quote, expectedQuote: expectedGlyphQuote, source: glyphEditor?.source ?? null, composerChips: glyphEditorOpened.composer.chips,
      }, glyphEditor?.aria === 'Comment on selection' && glyphEditor?.quote === expectedGlyphQuote && (glyphEditor?.source ?? null) === null);
      await cancelEditor();
    }
  }
  await resetSelection();
  await waitNoPopup(2500);

  // ---------- UC-040 invalidation: clear, change selection, stale click, resize ----------
  await resetSelection();
  let invalPoints = await assistantPoints();
  await dragSelect(invalPoints);
  await moveChatSelectionNear(0.5);
  await waitForAdd(4000);
  await resetSelection();
  const clearedSel = await waitNoPopup(4000);
  record('uc040-selection-clear', 'clearing the native selection dismisses the pending Add', { cleared: clearedSel, selection: await selectionState() }, clearedSel === true);

  await resetSelection();
  invalPoints = await assistantPoints();
  await dragSelect(invalPoints);
  await moveChatSelectionNear(0.5);
  const staleAdd = await waitForAdd(4000);
  const staleRect = staleAdd.buttons[0]?.rect || null;
  const beforeStale = await composerState();
  await resetSelection();
  const staleGone = await waitNoPopup(4000);
  if (staleRect) await page.mouse.click(staleRect.left + staleRect.width / 2, staleRect.top + staleRect.height / 2);
  await page.waitForTimeout(500);
  const afterStale = await composerState();
  record('uc040-stale-click-inert', 'a stale click at the dismissed Add position opens no editor and writes nothing', { staleRect, staleGone, before: beforeStale, after: afterStale, promptCount: promptRequests.length },
    staleGone && staleAdd.count === 1 && afterStale.dialogs === 0 && afterStale.chips === beforeStale.chips && promptRequests.length === baselinePromptCount + 1);

  await resetSelection();
  invalPoints = await assistantPoints();
  await dragSelect(invalPoints);
  await moveChatSelectionNear(0.5);
  const beforeResize = await waitForAdd(4000);
  const selBeforeResize = await selectionState();
  await page.setViewportSize({ width: 900, height: 1000 });
  await page.waitForTimeout(700);
  const afterResizeAdd = await addState();
  await page.setViewportSize({ width: 1500, height: 1000 });
  await page.waitForTimeout(500);
  record('uc040-resize-invalidation', 'a viewport geometry change invalidates the pending Add as before', { beforeAddCount: beforeResize.count, afterResizeAddCount: afterResizeAdd.count, selectionBefore: selBeforeResize.text.slice(0, 120) },
    beforeResize.count === 1 && afterResizeAdd.count === 0);
  await resetSelection();

  // ---------- UC-041 native Quote behavior (click) ----------
  invalPoints = await assistantPoints();
  await dragSelect(invalPoints);
  await moveChatSelectionNear(0.5);
  await waitForAdd(4000);
  const quoteSel = await selectionState();
  const nativeState = await nativeQuoteState();
  const pluginAdds = await addState();
  await recordCoexistence('uc041-native-quote-coexist', 'native Quote text and plugin Add are both visible, pointer-hittable and non-overlapping on the same real selection', { requireBoth: true });
  record('uc041-native-quote-unintercepted', 'native Quote text stays hittable on the same selection and is not intercepted by the plugin Add action', { nativeQuote: nativeState, pluginAdds: pluginAdds.buttons.map(button => ({ text: button.text, rect: button.rect, hittable: button.hittable })) },
    nativeState.barPresent && nativeState.buttonPresent && nativeState.visible && nativeState.hittable);
  const quoteBtn = page.locator('[data-selection-action-bar] button[aria-label="Quote text"]').first();
  const quoteVisible = await quoteBtn.isVisible().catch(() => false);
  let clickOutcome = 'not attempted';
  let afterQuote = await composerState();
  if (nativeState.hittable) {
    try {
      await quoteBtn.click({ timeout: 3000 });
      clickOutcome = 'clicked';
      await page.waitForTimeout(700);
      afterQuote = await composerState();
    } catch (error) {
      clickOutcome = 'click failed: ' + String(error.message || error).slice(0, 400);
    }
  } else {
    clickOutcome = 'blocked: native Quote text is not hittable';
    try {
      const overlapPath = path.join(LOG_DIR, `reviewer-live-${RUN}-native-quote-overlap.png`);
      await page.screenshot({ path: overlapPath });
      note(`Native Quote / plugin Add overlap screenshot: ${overlapPath}`);
    } catch (error) {
      note('Could not capture native Quote overlap screenshot: ' + String(error).slice(0, 200));
    }
  }
  const quoteText = (afterQuote.text || '');
  const quoteWord = (quoteSel.text.trim().split(/\s+/).find(word => word.length >= 4) || '');
  record('uc041-native-quote-behavior', 'native Quote text remains clickable and inserts the shipped quote into the composer without a Send', { quoteVisible, native: nativeState, clickOutcome, selection: quoteSel.text.slice(0, 120), composer: afterQuote, promptCount: promptRequests.length },
    clickOutcome === 'clicked' && quoteVisible && quoteWord.length > 0 && quoteText.includes(quoteWord) && promptRequests.length === baselinePromptCount + 1);
  const clearedQuote = await clearComposer();
  await resetSelection();
  record('uc041-native-quote-cleared', 'native Quote insertion is cleared without a comment Send and dismisses pending plugin state', { cleared: clearedQuote, popupGone: await waitNoPopup(3000), promptCount: promptRequests.length },
    clearedQuote.chips === 0 && (clearedQuote.text || '').trim() === '' && promptRequests.length === baselinePromptCount + 1);

  // ---------- UC-041 live narrow multi-line / tight viewport coexistence ----------
  await resetSelection();
  await clearComposer();
  await page.setViewportSize({ width: 720, height: 680 });
  await page.waitForTimeout(600);
  const narrowPoints = await assistantPoints();
  if (narrowPoints.error) {
    record('uc041-narrow-selection', 'a narrow multi-line real assistant selection can be made in the tight viewport', narrowPoints, false);
  } else {
    await dragSelect(narrowPoints);
    const narrowSel = await selectionState();
    await moveChatSelectionNear(0.5);
    const narrowAdd = await waitForAdd(4000);
    record('uc041-narrow-multiline', 'tight-viewport real assistant selection spans multiple lines and offers one Add at mid-clip', { lines: narrowSel.rects.length, text: narrowSel.text.slice(0, 200), addCount: narrowAdd.count, addHittable: narrowAdd.buttons[0]?.hittable ?? false },
      narrowSel.rects.length >= 2 && narrowSel.text.trim().length > 20 && narrowAdd.count === 1 && narrowAdd.buttons[0]?.hittable === true);
    const narrowTop = await moveChatSelectionNear(0.04);
    log(`NARROW_TOP ${json(narrowTop)}`);
    const narrowTopState = await recordCoexistence('uc041-narrow-top', 'multi-line selection near the top of the tight clip keeps native Quote visible/hittable; plugin Add coexists non-overlapping or hides without dismissal', { allowHidden: true });
    record('uc041-narrow-top-retained', 'the tight/near-top selection stays live and pending (not dismissed) while native Quote is unobstructed', { selectionText: narrowTopState.selection.text.slice(0, 200), nativeVisible: narrowTopState.nativeBar?.visible, nativeHittable: narrowTopState.quote?.hittable, addPresent: !!narrowTopState.add },
      narrowTopState.selection.rangeCount === 1 && narrowTopState.selection.text === narrowSel.text && !!narrowTopState.nativeBar?.visible && !!narrowTopState.quote?.hittable);
    await moveChatSelectionNear(0.5);
    await recordCoexistence('uc041-narrow-middle-coexist', 'after scrolling back, plugin Add and native Quote both appear visible/hittable/non-overlapping on the same selection', { requireBoth: true });
    log(`NARROW_SELECTION ${json({ text: narrowSel.text.slice(0, 200), lines: narrowSel.rects.length })}`);
  }
  await resetSelection();
  await page.setViewportSize({ width: 1500, height: 1000 });
  await page.waitForTimeout(600);

  // ---------- preview cases: required Markdown, Code, Plain; PDF/Office only optional post-INT-007 ----------
  const previewCases = [
    { label: 'markdown', file: 'README.md', kind: 'markdown', startText: README_MARKER_START, endText: README_MARKER_END,
      expectPreview: 'markdown', expectSource: /^Source: .*README\.md$/, scroll: true, switchFile: 'code.ts' },
    { label: 'code', file: 'code.ts', kind: 'code', startText: CODE_MARKER, endText: CODE_MARKER,
      expectPreview: 'code', expectSource: /^Source: .*code\.ts:\d+$/, scroll: true },
    { label: 'plain', file: 'plain.txt', kind: 'text', startText: PLAIN_MARKER_START, endText: PLAIN_MARKER_END,
      expectPreview: 'text', expectSource: /^Source: .*plain\.txt:\d+$/, scroll: true },
    { label: 'pdf', file: 'report.pdf', kind: 'pdf', startText: PDF_MARKER, endText: PDF_MARKER,
      expectPreview: 'pdf', expectSource: /^Source: report\.pdf$/, scroll: true },
    { label: 'office', file: 'report.docx', kind: 'office', startText: PDF_MARKER, endText: PDF_MARKER,
      expectPreview: 'office', expectSource: /^Source: report\.docx$/, scroll: true },
  ].filter(item => LIVE_PDF || !['pdf', 'office'].includes(item.kind));
  for (const item of previewCases) {
    await resetSelection();
    await closePreviewTabs();
    const opened = await openFile(item.file);
    const openOk = String(opened.preview || '').endsWith('/' + item.expectPreview)
      && (item.kind === 'pdf' || item.kind === 'office' ? opened.textLayer && opened.sentinel && !opened.failed : true);
    record(`uc038-${item.label}-open`, `${item.file} preview opens and is ready`, { preview: opened.preview, text: (opened.text || '').slice(0, 180), textLayer: opened.textLayer, sentinel: opened.sentinel, failed: opened.failed }, openOk);
    if (!openOk) continue;
    if (item.kind === 'pdf' || item.kind === 'office') {
      const wrapper = await previewWrapperInfo();
      log(`PREVIEW_WRAPPER ${item.label} ${json(wrapper)}`);
    }
    const points = await previewPoints(item.startText, item.endText);
    log(`PREVIEW_POINTS ${item.label} ${json(points)}`);
    if (points.error) {
      record(`uc038-${item.label}-selection`, `${item.label} preview real pointer selection`, points, false);
      continue;
    }
    await dragSelect(points);
    const selection = await selectionState();
    const add = await waitForAdd(5000);
    log(`PREVIEW_SELECTION ${item.label} ${json({ text: selection.text.slice(0, 200), addCount: add.count, addHittable: add.buttons[0]?.hittable ?? false })}`);
    record(`uc038-${item.label}-add`, `${item.label} preview selection offers exactly one hittable Add`, { selectionText: selection.text.slice(0, 200), addCount: add.count, addHittable: add.buttons[0]?.hittable ?? false },
      selection.text.trim().length > 0 && add.count === 1 && add.buttons[0]?.hittable === true);
    if (add.count !== 1) {
      if (item.kind === 'pdf' || item.kind === 'office') {
        const wrapper = await previewWrapperInfo();
        record(`uc038-${item.label}-scroll`, `${item.label} preview scroll keeps Add`, { blocked: 'no Add from preview selection', preview: item.file, wrapper, hint: 'DSH 0.3 PreviewFrame inserts data-textpreview-content between owner and body; current pdfSelection requires body.parentElement === owner (INT-007 approved wrapper delta scope)' }, false);
        record(`uc040-${item.label}-zoom`, `${item.label} zoom invalidation can be exercised from a pending Add`, { blocked: 'no Add from preview selection; zoom invalidation is covered offline by I-012' }, false);
      }
      continue;
    }
    const scroller = await previewScrollerInfo(item.kind);
    log(`PREVIEW_SCROLLER ${item.label} ${json(scroller)}`);
    if (!scroller.found) {
      record(`uc038-${item.label}-scroll`, `${item.label} preview has a scrollable owning surface`, scroller, false);
      continue;
    }
    const small = await smallScrollTrack(item.label, () => previewScrollerInfo(item.kind), `uc038-${item.label}`, item.kind === 'pdf' || item.kind === 'office' ? 20 : 30);
    log(`PREVIEW_SMALL_SCROLL ${item.label} ${json(small)}`);
    record(`uc038-${item.label}-scroll`, `${item.label} preview scroll keeps Add anchored and one`, small, small.ok === true);
    const hide = await scrollOffscreenAndRestore(item.label, () => previewScrollerInfo(item.kind), `uc039-${item.label}`);
    log(`PREVIEW_OFFSCREEN ${item.label} ${json(hide)}`);
    record(`uc039-${item.label}-offscreen`, `${item.label} preview offscreen hide/restore keeps pending selection and restores one Add`, hide, hide.ok === true);
    // Re-open selection after restore, verify editor source, then cancel.
    await resetSelection();
    const pointsForEditor = await previewPoints(item.startText, item.endText);
    if (!pointsForEditor.error) {
      await dragSelect(pointsForEditor);
      const selForEditor = await selectionState();
      const addForEditor = await waitForAdd(4000);
      if (addForEditor.count === 1) {
        const openedEditor = await clickAddAndReadEditor();
        const dialog = openedEditor.editor.dialogs[0];
        record(`uc041-${item.label}-editor-source`, `${item.label} editor preserves exact quote and expected source`, { quote: dialog?.quote, selection: selForEditor.text.slice(0, 200), source: dialog?.source, expectedSource: String(item.expectSource), composerChips: openedEditor.composer.chips },
          dialog?.aria === 'Comment on selection' && dialog?.quote === selForEditor.text.trim() && item.expectSource.test(String(dialog?.source || '')) && openedEditor.composer.chips === 0);
        await cancelEditor();
      }
    }
    if (item.switchFile) {
      await resetSelection();
      const switchPoints = await previewPoints(item.startText, item.endText);
      if (!switchPoints.error) {
        await dragSelect(switchPoints);
        const beforeSwitchAdd = await waitForAdd(4000);
        const switched = await openFile(item.switchFile);
        await page.waitForTimeout(600);
        const afterSwitch = await waitNoPopup(4000);
        record(`uc040-${item.label}-file-switch`, `${item.label} preview pending Add is dismissed by switching files`, { beforeAddCount: beforeSwitchAdd.count, switchedPreview: switched.preview, dismissed: afterSwitch, composer: await composerState() },
          beforeSwitchAdd.count === 1 && afterSwitch === true && promptRequests.length === baselinePromptCount + 1);
      }
    }
    await resetSelection();
    await closePreviewTabs();
  }

  // ---------- final invariants and cleanup RPCs ----------
  await resetSelection();
  await closePreviewTabs();
  const finalComposer = await composerState();
  record('no-comment-send', 'exactly the single authorized prompt reached session/prompt; no comment was sent', { promptRequests: promptRequests.length, baselinePromptCount, expected: baselinePromptCount + 1, finalComposer },
    promptRequests.length === baselinePromptCount + 1 && finalComposer.chips === 0 && (finalComposer.text || '').trim() === '' && finalComposer.dialogs === 0);
  record('no-page-errors', 'no page errors occurred', { pageErrors, consoleErrors, failedRequests }, pageErrors.length === 0);
  const archived = await rpc('workspace/archiveSession', { request: { sessionId } }, 'archive-disposable-session');
  const archiveIds = archived?.result?.value?.archivedSessionIds || [];
  record('cleanup-session-archive', 'disposable session is archived before host shutdown', { ok: archived?.result?.ok === true, includes: archiveIds.includes(sessionId) }, archived?.result?.ok === true && archiveIds.includes(sessionId));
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
  try {
    if (sessionId) await rpc('workspace/archiveSession', { request: { sessionId } }, 'error-archive-session');
    if (workspace?.workspaceId) await rpc('workspace/delete', { request: { workspaceId: workspace.workspaceId } }, 'error-delete-workspace');
  } catch {}
}

// ---------- cleanup, always ----------
let cleanup = {};
try {
  if (browser) await browser.close().catch(() => {});
  const browserClosed = browser ? !browser.isConnected() : true;
  const profileRemoved = browserProfile ? !existsSync(browserProfile) : true;
  if (hostProc && hostProc.exitCode === null && hostProc.signalCode === null) {
    try { process.kill(-hostProc.pid, 'SIGTERM'); } catch { hostProc.kill('SIGTERM'); }
    const killDeadline = Date.now() + 8000;
    while (hostProc.exitCode === null && hostProc.signalCode === null && Date.now() < killDeadline) await sleep(200);
    if (hostProc.exitCode === null && hostProc.signalCode === null) {
      try { process.kill(-hostProc.pid, 'SIGKILL'); } catch { hostProc.kill('SIGKILL'); }
      await sleep(500);
    }
  }
  let hostPidAlive = false;
  try { process.kill(hostProc?.pid || -1, 0); hostPidAlive = true; } catch {}
  let portFree = true;
  try {
    const listeners = run('ss', ['-ltnp']).stdout.split('\n').filter(line => line.includes(`127.0.0.1:${hostPort}`));
    portFree = listeners.length === 0;
  } catch {}
  const sanitizedHost = redact(hostStdout + '\n' + hostStderr);
  writeFileSync(HOST_LOG_PATH, sanitizedHost);
  const fixtureRemoved = (() => { rmSync(FIXTURE_DIR, { recursive: true, force: true }); return !existsSync(FIXTURE_DIR); })();
  const homeRemoved = (() => { rmSync(DSH_HOME, { recursive: true, force: true }); return !existsSync(DSH_HOME); })();
  const stray = run('ps', ['-eo', 'pid,args'], { encoding: 'utf8' }).stdout.split('\n')
    .filter(line => line.includes(DSH_HOME) || line.includes(FIXTURE_DIR) || (browserProfile && line.includes(browserProfile)));
  const activeAfter = {
    packageJson: fileSha(path.join(ACTIVE_PROFILE, 'package.json')),
    cordisPatch: fileSha(path.join(ACTIVE_PROFILE, 'cordis.patch.yml')),
    cordisYml: fileSha(path.join(ACTIVE_PROFILE, 'cordis.yml')),
    pluginLink: existsSync(path.join(ACTIVE_PROFILE, 'node_modules/@rohanawhad/dsh-inline-comments'))
      ? readlinkSync(path.join(ACTIVE_PROFILE, 'node_modules/@rohanawhad/dsh-inline-comments')) : null,
    listener3080: run('ss', ['-ltnp']).stdout.split('\n').filter(line => line.includes('127.0.0.1:3080')).join('\n'),
    mainClient: fileSha(path.join(MAIN_ROOT, 'client.js')),
  };
  const statusAfter = run('git', ['status', '--porcelain=v1'], { cwd: ROOT }).stdout.trim();
  cleanup = {
    browserClosed, browserProfileCaptured: !!browserProfile, browserProfileRemoved: profileRemoved,
    hostPid: hostProc?.pid, hostPidAlive, dedicatedPort: hostPort, dedicatedPortFree: portFree,
    fixtureRemoved, dshHomeRemoved: homeRemoved, strayProcessCount: stray.length, stray: stray.map(line => redact(line.slice(0, 300))),
    activeAfter, activeProfileUnchanged: json(activeAfter) === json(activeBefore),
    worktreeStatusUnchanged: statusAfter === statusBefore, worktreeStatusAfter: statusAfter,
    hostLog: HOST_LOG_PATH,
  };
  log(`CLEANUP ${json(cleanup)}`);
  record('cleanup', 'browser/profile/host/fixture/isolated-home are removed; dedicated port free; no stray processes; active GUI/profile/main checkout untouched', cleanup,
    browserClosed && profileRemoved && !hostPidAlive && portFree && fixtureRemoved && homeRemoved && stray.length === 0 && cleanup.activeProfileUnchanged && cleanup.worktreeStatusUnchanged && hostPort !== 3080);
} catch (error) {
  exitCode = 1;
  log(`CLEANUP_ERROR ${redact(error?.stack || String(error))}`);
}

const failed = results.filter(item => !item.ok);
const summary = {
  run: RUN, exitCode, livePdf: LIVE_PDF,
  browser: { path: browserExecutable, version: browserVersion, sha256: browserSha, userAgent: ua, mapGetOrInsertComputed: mapApi },
  systemChrome: { path: SYSTEM_CHROME, version: systemChromeVersion, sha256: systemChromeHash },
  cftChrome: { path: CFT_CHROME, sha256: cftHash, expectedSha256: CFT_SHA256 },
  dsh: dshVersion, fixture: FIXTURE_DIR, dshHome: DSH_HOME, profile: PROFILE, port: hostPort,
  prompt: PROMPT, promptRequests, sessionId, workspaceId: workspace?.workspaceId, assistantEventInfo,
  results, notes, pageErrors, consoleErrors, failedRequests, pluginResponses,
  envPresent: Object.keys(process.env).filter(name => /^(INT006_|CHROME_BIN$|npm_config_)/.test(name)).sort(),
  credentialSource: '~/.dsh/.env DEEPSEEK_API_KEY copied silently to isolated DSH_HOME/.env (mode 600); value never logged',
  cleanup,
};
writeFileSync(RESULT_PATH, JSON.stringify(summary, null, 2));
log(`SUMMARY pass=${results.filter(item => item.ok).length} fail=${failed.length} results=${results.length} wrote=${RESULT_PATH}`);
for (const failure of failed) log(`FAIL ${failure.id} | ${json(failure.expected)} | ${redact(json(failure.actual))}`);
if (failed.length > 0 || exitCode !== 0) process.exitCode = 1;
