// Lead-authorized (INS-010) minimal additional disposable-session interaction for INT-005 I-008:
// one prompt that has the assistant produce the fixture file via its normal file tool and then reply
// with inline math + the produced file's basename in inline code, so the live inline-code file-mention
// chip renders. No comment Send. Reviewer-owned; not part of npm test.
import { chromium } from '/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments/.hai/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';

if (process.env.INT005_CHIP_PROMPT !== '1') {
  console.log('INT005_CHIP_PROMPT is not set to 1; skipping the authorized chip-prompt interaction.');
  process.exit(0);
}
const WORKTREE = process.cwd();
const HOST = process.env.INT005_LIVE_HOST || 'http://127.0.0.1:52233';
const WORKSPACE = process.env.INT005_LIVE_WORKSPACE || 'dsh_plugins';
const WORKSPACE_ID = process.env.INT005_WORKSPACE_ID || '5bab4e3d-aafa-4ceb-b1ff-7c0fe373289b';
const COOKIE_PATH = process.env.INT005_LIVE_COOKIE || '/tmp/opencode/dsh-int004-live/cookie.txt';
const FIXTURE_DIR = process.env.INT005_LIVE_FIXTURE_DIR || '/Users/rawhad/1_Projects/dsh_plugins/dsh-int005-live-fixtures-reviewerL-20261219';
const FIXTURE_BASE = path.basename(FIXTURE_DIR);
const CHIP_FILE = 'int005-chip-file.md';
const CHIP_PATH = `${FIXTURE_BASE}/${CHIP_FILE}`;
const LOG_PATH = path.resolve(process.env.INT005_CHIP_LOG || 'logs/hai-build-loop/INT-005/reviewerL-chip-prompt.log');
const RESULTS_PATH = path.resolve(process.env.INT005_CHIP_RESULTS || 'logs/hai-build-loop/INT-005/reviewerL-chip-prompt.json');
const SHOT_DIR = path.resolve(process.env.INT005_LIVE_SHOTS || 'logs/hai-build-loop/INT-005');
const PROMPT = `Use your file tools to create the file ${CHIP_PATH} in the workspace with exactly this content: Created for the INT-005 live chip check.\nDo not modify any other file.\n\nAfter the file is created, reply with exactly this Markdown and nothing else: Math $x^2$ in \`${CHIP_FILE}\`, [README](${FIXTURE_BASE}/README.md), and [DeepSeek](https://www.deepseek.com/).`;

mkdirSync(path.dirname(LOG_PATH), { recursive: true });
mkdirSync(SHOT_DIR, { recursive: true });
writeFileSync(LOG_PATH, '');
const log = (message) => { const line = `[${new Date().toISOString()}] ${message}`; appendFileSync(LOG_PATH, line + '\n'); console.log(line); };
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const json = (value) => JSON.stringify(value);
const results = [];
const record = (id, expected, actual, ok, details) => { results.push({ id, expected, ok, actual, details }); log(`RESULT ${ok ? 'PASS' : 'FAIL'} ${id} | expected=${json(expected)} | actual=${json(actual)}`); if (details !== undefined) log(`DETAIL ${id} ${json(details)}`); };

log(`START reviewer chip-prompt runner=${path.resolve(process.argv[1])} sha256=${sha256(readFileSync(process.argv[1]))}`);
log('AUTHORIZATION lead (INS-010): minimal additional disposable-session interaction to produce the real inline-code file chip shape via the assistant normal tool path; one prompt; tool use only inside the disposable fixture directory; no comment Send; no product/installed-plugin edit.');
log(`ENV cwd=${WORKTREE} host=${HOST} workspace=${WORKSPACE} workspaceId=${WORKSPACE_ID} fixture=${FIXTURE_DIR} chipPath=${CHIP_PATH}`);
const stateSha = sha256(readFileSync(path.join(WORKTREE, '.hai/state.yaml')));
const specSha = sha256(readFileSync(path.join(WORKTREE, 'spec.md')));
const clientSha = sha256(readFileSync(path.join(WORKTREE, 'client.js')));
log(`SEAL state=${stateSha} spec=${specSha} client=${clientSha}`);

// Ensure the disposable fixture directory exists before the prompt. The full live runner rewrites the full fixture later.
const safeFixture = path.resolve(FIXTURE_DIR);
if (path.dirname(safeFixture) !== '/Users/rawhad/1_Projects/dsh_plugins' || !path.basename(safeFixture).startsWith('dsh-int005-live-fixtures-')) throw new Error('refusing unsafe fixture path');
mkdirSync(safeFixture, { recursive: true });
if (!existsSync(path.join(safeFixture, 'README.md'))) writeFileSync(path.join(safeFixture, 'README.md'), '# INT-005 live fixture\n\nPlaceholder fixture README; the full live runner writes the full fixture before preview checks.\n');
log(`FIXTURE_READY dir=${safeFixture} readme=${existsSync(path.join(safeFixture, 'README.md'))} chipExistsBefore=${existsSync(path.join(safeFixture, CHIP_FILE))}`);

const cookieFile = readFileSync(COOKIE_PATH, 'utf8').trim();
const eq = cookieFile.indexOf('=');
if (eq < 1) throw new Error('cookie file has no name=value pair');
const cookieName = cookieFile.slice(0, eq), cookieValue = cookieFile.slice(eq + 1);
const cookieHeader = `${cookieName}=${cookieValue}`;
const hostUrl = new URL(HOST);
const hostOrigin = hostUrl.origin;
async function httpFetch(url, options = {}) { return await fetch(url, { ...options, headers: { ...(options.headers || {}), Cookie: cookieHeader } }); }
async function rpc(method, args, label = method) {
  const res = await httpFetch(`${HOST}/api/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'client-request', rpcId: randomUUID(), method, payload: { args } }) });
  const text = await res.text(); let body; try { body = JSON.parse(text); } catch { body = undefined; }
  log(`RUNNER_RPC ${label} ${method} status=${res.status} ok=${body?.result?.ok === true} bytes=${text.length}`);
  return body;
}
async function sessionListAll(label) { const body = await rpc('session/list', { _request: {} }, label); return body?.result?.value?.items || []; }
async function sessionProjection(sessionId) { const body = await rpc('session/projections', { request: { sessionId } }, 'session-projection'); return body?.result?.value; }
async function sessionPageRecords(sessionId) {
  const proj = await sessionProjection(sessionId);
  const throughSeq = proj?.asOfSeq;
  if (typeof throughSeq !== 'number') return [];
  const page = await rpc('session/page', { request: { address: { kind: 'session', sessionId }, throughSeq, maxMessages: 400 } }, 'session-page');
  return page?.result?.value?.records || [];
}

const preItems = await sessionListAll('pre-list');
const preIds = new Set(preItems.map(item => item.sessionId));
const newId = `session-${randomUUID()}`;
const created = await rpc('session/create', { request: { workspaceId: WORKSPACE_ID, sessionId: newId } }, 'create-disposable-session');
const createdOk = created?.result?.ok === true && created?.result?.value?.sessionId === newId;
log(`SESSION created=${newId} ok=${createdOk}`);
if (!createdOk) throw new Error('failed to create disposable session');
const createCombo = { client: clientSha, state: stateSha, spec: specSha };

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--disable-dev-shm-usage'] });
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
await context.addCookies([{ name: cookieName, value: cookieValue, domain: hostUrl.hostname, path: '/', httpOnly: true, sameSite: 'Strict' }]);
const page = await context.newPage();
const pageErrors = [], consoleErrors = [], failedRequests = [], externalRequests = [], promptRequests = [], webSockets = [], toolEventLog = [];
const rpcMethods = new Map();
page.on('pageerror', error => { pageErrors.push(String(error)); log(`PAGEERROR ${String(error).slice(0, 400)}`); });
page.on('console', message => { if (message.type() === 'error' || message.type() === 'warning') { const text = `${message.type()}: ${message.text().slice(0, 400)}`; consoleErrors.push(text); log(`CONSOLE ${text}`); } });
page.on('requestfailed', request => { const info = `${request.method()} ${request.url().slice(0, 300)} ${request.failure()?.errorText || ''}`; failedRequests.push(info); log(`REQUESTFAILED ${info}`); });
page.on('request', request => {
  const url = request.url();
  if (!url.startsWith(hostOrigin) && !url.startsWith('data:') && !url.startsWith('blob:') && !url.startsWith('dsh-resource:')) externalRequests.push(url.slice(0, 300));
  if (url.startsWith(`${HOST}/api/`)) {
    const method = url.slice(`${HOST}/api/`.length).split('?')[0]; rpcMethods.set(method, (rpcMethods.get(method) || 0) + 1);
    let body; try { body = request.postData() ? JSON.parse(request.postData()) : undefined; } catch {}
    if (body?.method === 'session/prompt') {
      const a = body.payload?.args?.request || {};
      promptRequests.push({ at: Date.now(), rpcId: body.rpcId, sessionId: a.sessionId, requestId: a.requestId, content: a.content });
      log(`PROMPT_REQUEST count=${promptRequests.length} sessionId=${a.sessionId} requestId=${a.requestId} rpcId=${body.rpcId}`);
      log(`PROMPT_BODY ${json({ method: body.method, args: body.payload?.args })}`);
    }
  }
});
page.on('websocket', ws => { webSockets.push(ws.url()); log(`WEBSOCKET ${ws.url()}`); });
async function dismissNotice() { const notice = page.getByRole('button', { name: /^Continue$/ }); if (await notice.count()) { await notice.first().click(); await page.waitForTimeout(300); } }
async function chooseWorkspace() {
  const chooser = page.locator('button[aria-label="Choose workspace"]').first();
  const before = (await chooser.innerText().catch(() => '')).trim();
  if (before !== WORKSPACE) { await chooser.click(); await page.waitForTimeout(350); await page.getByRole('menuitem', { name: WORKSPACE, exact: true }).first().click(); await page.waitForTimeout(1200); }
  log(`APP workspace before=${before} after=${(await chooser.innerText().catch(() => '')).trim()}`);
}
async function selectedSession() { return await page.evaluate(() => { const row = document.querySelector('[role="treeitem"][aria-selected="true"][data-row-key^="session:"]'); return row ? { id: row.getAttribute('data-row-key').slice('session:'.length), text: (row.innerText || '').slice(0, 80) } : null; }); }
async function composerState() { return await page.evaluate(() => { const c = document.querySelector('[contenteditable="true"]'); return { present: !!c, text: c?.innerText ?? null, chips: c ? c.querySelectorAll('[data-composer-chip]').length : -1, dialogs: document.querySelectorAll('[data-inline-comments-ui] [role="dialog"]').length, popups: [...document.querySelectorAll('[data-inline-comments-ui][popover]')].filter(e => e.matches(':popover-open')).map(e => e.innerText.slice(0, 60)) }; }); }

await page.goto(`${HOST}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3000);
await dismissNotice();
await page.locator('button[aria-label="Choose workspace"]').first().waitFor({ state: 'visible', timeout: 30000 });
await chooseWorkspace();
let selected = await selectedSession();
log(`SESSION selectedInitial=${json(selected)}`);
if (!selected || selected.id !== newId) {
  const row = page.locator(`[role="treeitem"][data-row-key="session:${newId}"]`).first();
  if (await row.count()) { await row.waitFor({ state: 'visible', timeout: 15000 }); await row.click(); await page.waitForTimeout(1000); }
  selected = await selectedSession();
  log(`SESSION selectedAfterRowClick=${json(selected)}`);
}
if (!selected || selected.id !== newId) {
  const newButton = page.getByRole('button', { name: 'New session' }).first();
  await newButton.click(); await page.waitForTimeout(1500);
  selected = await selectedSession();
  log(`SESSION selectedAfterNew=${json(selected)}`);
}
if (!selected || selected.id !== newId) throw new Error('disposable session is not selected');
const { item, list } = { item: (await sessionListAll('fresh-item-list')).find(x => x.sessionId === newId), list: [] };
const itemInfo = { id: item?.sessionId, blank: item?.blank, cwd: item?.cwd, running: item?.running, stats: item?.projections?.values?.sessionStats, title: item?.projections?.values?.title };
log(`SESSION item=${json(itemInfo)}`);
if (!item || item.blank !== true || (item.projections?.values?.sessionStats?.turns ?? -1) !== 0) throw new Error('disposable session is not a fresh blank');
const beforeSend = await composerState();
log(`COMPOSER before=${json(beforeSend)}`);
if (beforeSend.chips !== 0 || (beforeSend.text || '').trim() !== '' || beforeSend.dialogs !== 0) throw new Error('composer is not empty before the authorized prompt');
const modelButton = page.locator('button[aria-label^="Select model"]').first();
log(`MODEL ${json({ aria: await modelButton.getAttribute('aria-label').catch(() => null), text: await modelButton.innerText().catch(() => null) })}`);
const composer = page.locator('[contenteditable="true"]').first();
await composer.click();
await composer.fill(PROMPT);
await page.waitForTimeout(300);
const send = page.locator('button[aria-label="Send message"]').first();
const sendEnabled = await send.isEnabled().catch(() => false);
log(`PROMPT prepared enabled=${sendEnabled} text=${json((await composerState()).text)}`);
if (!sendEnabled) throw new Error('Send message is disabled');
const sentAt = Date.now();
await send.click();
log(`PROMPT sent at=${new Date(sentAt).toISOString()}`);
let domState, running, lastText = '', stableSince = 0;
const timeout = 300000, started = Date.now();
while (Date.now() - started < timeout) {
  domState = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"]')];
    const link = document.querySelector('[data-chat-flow-kind="assistant-step"] a[href="https://www.deepseek.com/"]');
    const text = rows.map(row => row.innerText).join('\n').slice(0, 3000);
    return {
      rows: rows.length,
      math: document.querySelectorAll('[data-chat-flow-kind="assistant-step"] .katex').length,
      codeChips: [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"] code > button')].map(b => ({ cls: b.getAttribute('class'), text: b.innerText, title: b.getAttribute('title'), aria: b.getAttribute('aria-label') })),
      linkChips: [...document.querySelectorAll('[data-chat-flow-kind="assistant-step"] button[class*="_fileLink_"]')].map(b => ({ cls: b.getAttribute('class'), text: b.innerText, inCode: !!b.closest('code') })),
      link: !!link, linkText: link?.innerText || '',
      send: [...document.querySelectorAll('button')].map(b => ({ aria: b.getAttribute('aria-label'), disabled: b.disabled })).filter(b => /send|stop/i.test(b.aria || '')),
      text,
      approval: [...document.querySelectorAll('[role="dialog"], [role="alertdialog"], [data-approval]')].map(d => (d.innerText || '').slice(0, 300)),
    };
  });
  const hasChip = domState.codeChips.some(c => c.cls && c.cls.split(/\s+/).includes('_fileMention_1ypvv_85'));
  if (domState.math > 0 && hasChip && domState.link) {
    if (domState.text === lastText) { if (!stableSince) stableSince = Date.now(); }
    else { stableSince = 0; lastText = domState.text; }
    if (stableSince && Date.now() - stableSince > 2000) {
      const listNow = await sessionListAll('wait-idle-session-list');
      const itemNow = listNow.find(x => x.sessionId === newId);
      running = itemNow?.running;
      if (running === false) break;
    }
  } else {
    stableSince = 0; lastText = domState.text;
    if (domState.send.some(b => /send/i.test(b.aria || '') && b.disabled === false) && domState.text && Date.now() - started > 30000) {
      // A tool approval/blocked state would show here; log and continue until timeout.
    }
  }
  await page.waitForTimeout(500);
}
const completedAt = Date.now();
log(`PROMPT wait completed running=${running} elapsedMs=${completedAt - sentAt} dom=${json(domState)}`);
record('chip-prompt-response', 'one authorized prompt produces an assistant final reply with rendered inline math, an inline-code file-mention chip (not fileLink), and the DeepSeek link; turn idle', { promptRequests: promptRequests.length, sessionId: newId, requestId: promptRequests[0]?.requestId, rpcId: promptRequests[0]?.rpcId, elapsedMs: completedAt - sentAt, running, math: domState?.math, codeChips: domState?.codeChips, linkChips: domState?.linkChips, link: domState?.link, allAssistantText: domState?.text }, promptRequests.length === 1 && promptRequests[0]?.sessionId === newId && domState?.math > 0 && domState?.codeChips.some(c => (c.cls || '').split(/\s+/).includes('_fileMention_1ypvv_85') && !(c.cls || '').split(/\s+/).includes('_fileLink_1ypvv_59')) && domState?.link === true && running === false, { domState, promptRequests: promptRequests.map(p => ({ at: new Date(p.at).toISOString(), rpcId: p.rpcId, requestId: p.requestId, sessionId: p.sessionId, content: p.content })) });
try { await page.screenshot({ path: path.join(SHOT_DIR, 'reviewerL-chip-prompt.png'), fullPage: false }); log('SHOT reviewerL-chip-prompt.png'); } catch {}

const proj = await sessionProjection(newId);
const projectionValues = proj?.values;
log(`SESSION projections turns=${projectionValues?.sessionStats?.turns} steps=${projectionValues?.sessionStats?.steps} tokenUsage=${json(projectionValues?.tokenUsage)} modelSelection=${json(projectionValues?.modelSelection)} sessionStats=${json(projectionValues?.sessionStats)} turnOutline=${json(projectionValues?.turnOutline?.map(t => ({ turn: t.turn, seq: t.seq, prompt: (t.prompt || '').slice(0, 200), response: (t.response || '').slice(0, 300) })))}`);
log(`SESSION projections deliverables=${json(projectionValues?.deliverables)}`);
const records = await sessionPageRecords(newId);
const assistantEvents = records.filter(r => r.event?.type === 'assistant/message').map(r => {
  const m = r.event.data?.message;
  return { seq: r.event.seq, messageId: m?.id, role: m?.role, model: m?.source?.model, provider: m?.source?.provider, responseId: m?.source?.replayState?.response?.responseId, contentTypes: Array.isArray(m?.content) ? m.content.map(c => c?.type) : undefined, keys: m ? Object.keys(m) : null };
});
log(`ASSISTANT_EVENTS ${json(assistantEvents)}`);
const toolEvents = records.filter(r => /^(tool\/|deliverables\/|workspace\/)/.test(r.event?.type || '')).map(r => ({ seq: r.event.seq, type: r.event.type, dataSummary: json(r.event.data).slice(0, 1600) }));
for (const te of toolEvents) log(`TOOL_EVENT ${json(te)}`);
record('chip-prompt-tool-path', 'the assistant used a normal file tool to produce the fixture file inside the disposable fixture directory', { toolEventCount: toolEvents.length, assistantEvents, toolEvents: toolEvents.map(e => ({ type: e.type, seq: e.seq, dataSummary: e.dataSummary })) }, toolEvents.some(e => /^tool\//.test(e.type)) && assistantEvents.length >= 1, { toolEvents, assistantEvents });
const chipFile = path.join(FIXTURE_DIR, CHIP_FILE);
const chipExists = existsSync(chipFile);
const chipContent = chipExists ? readFileSync(chipFile, 'utf8') : null;
log(`FIXTURE chipFile=${chipFile} exists=${chipExists} bytes=${chipExists ? statSync(chipFile).size : 0} sha256=${chipExists ? sha256(chipContent) : '(missing)'} content=${json(chipContent)}`);
record('chip-file-created', 'the authorized prompt created exactly the requested fixture file via the normal tool path', { exists: chipExists, content: chipContent, expectedContent: 'Created for the INT-005 live chip check.' }, chipExists && chipContent === 'Created for the INT-005 live chip check.', { chipFile });
const afterItems = await sessionListAll('post-list');
const afterItem = afterItems.find(x => x.sessionId === newId);
log(`SESSION after=${json({ id: afterItem?.sessionId, blank: afterItem?.blank, running: afterItem?.running, stats: afterItem?.projections?.values?.sessionStats, title: afterItem?.projections?.values?.title })}`);
const missingPre = [...preIds].filter(id => !afterItems.some(x => x.sessionId === id));
log(`SESSION preExisting=${preIds.size} missingPre=${missingPre.length} totalAfter=${afterItems.length}`);
record('chip-prompt-no-comment-send', 'one prompt request only, no comment Send, composer final empty of chips', { promptRequests: promptRequests.length, composer: await composerState() }, promptRequests.length === 1 && (await composerState()).chips === 0, { composer: await composerState() });
const consoleErrorLines = consoleErrors.filter(line => /^error:/.test(line));
record('chip-prompt-browser-diagnostics', 'no page errors, console errors, failed requests or non-local browser requests', { pageErrors, consoleErrors, failedRequests, externalRequests, webSockets, rpcMethods: Object.fromEntries(rpcMethods) }, pageErrors.length === 0 && consoleErrorLines.length === 0 && failedRequests.length === 0 && externalRequests.length === 0, { consoleErrorLines });
const modelSelection = projectionValues?.modelSelection?.lastUsed || projectionValues?.modelSelection?.next;
const finalEvent = assistantEvents[assistantEvents.length - 1];
const summary = {
  startedAt: new Date(sentAt).toISOString(), completedAt: new Date(completedAt).toISOString(), elapsedMs: completedAt - sentAt,
  exitCode: results.every(r => r.ok) ? 0 : 1, results, sessionId: newId, promptRequests: promptRequests.map(p => ({ at: new Date(p.at).toISOString(), rpcId: p.rpcId, requestId: p.requestId, sessionId: p.sessionId, content: p.content })),
  modelSelection, sessionStats: projectionValues?.sessionStats, tokenUsage: projectionValues?.tokenUsage, turnOutline: projectionValues?.turnOutline,
  assistantEvents, toolEvents, assistantFinal: finalEvent, domState, projectionValuesDeliverables: projectionValues?.deliverables,
  chipFile: { path: chipFile, exists: chipExists, content: chipContent, sha256: chipExists ? sha256(chipContent) : null },
  pageErrors, consoleErrors, failedRequests, externalRequests, webSockets, rpcMethods: Object.fromEntries(rpcMethods),
  createCombo, fixtureDir: FIXTURE_DIR, preExistingCount: preIds.size, missingPre, afterItem: afterItem ? { id: afterItem.sessionId, blank: afterItem.blank, running: afterItem.running, title: afterItem.projections?.values?.title } : null,
  keptForFullRunner: results.every(r => r.ok),
};
writeFileSync(RESULTS_PATH, JSON.stringify(summary, null, 2));
log(`SUMMARY results=${results.length} pass=${results.filter(r => r.ok).length} fail=${results.filter(r => !r.ok).length} exitCode=${summary.exitCode} keptForFullRunner=${summary.keptForFullRunner} sessionId=${newId}`);
await browser.close().catch(() => undefined);
process.exit(summary.exitCode);
