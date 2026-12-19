// Reviewer probe: inspect how the live app creates/selects a session via the UI without prompting.
import { chromium } from '/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments/.hai/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
const HOST = 'http://127.0.0.1:52233';
const cookieFile = readFileSync('/tmp/opencode/dsh-int004-live/cookie.txt', 'utf8').trim();
const eq = cookieFile.indexOf('=');
const cookie = { name: cookieFile.slice(0, eq), value: cookieFile.slice(eq + 1), domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' };
const cookieHeader = `${cookie.name}=${cookie.value}`;
const log = (...a) => console.log(new Date().toISOString(), ...a);
const sha = v => createHash('sha256').update(v).digest('hex');
async function rpc(method, args) {
  const res = await fetch(`${HOST}/api/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookieHeader }, body: JSON.stringify({ type: 'client-request', rpcId: randomUUID(), method, payload: { args } }) });
  const text = await res.text(); let body; try { body = JSON.parse(text); } catch {}
  return { status: res.status, body };
}
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--disable-dev-shm-usage'] });
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
await context.addCookies([cookie]);
const page = await context.newPage();
const createCalls = [];
page.on('request', req => {
  if (!req.url().startsWith(`${HOST}/api/`)) return;
  const method = req.url().slice(`${HOST}/api/`.length).split('?')[0];
  if (method === 'session/create') createCalls.push({ at: Date.now(), payload: req.postData() });
});
page.on('response', async res => {
  if (!res.url().startsWith(`${HOST}/api/session/create`)) return;
  try { const text = await res.text(); const item = createCalls.find(c => !c.response); if (item) { item.responseStatus = res.status(); item.responseBody = text.slice(0, 2000); } log('PROBE session/create response', res.status(), text.slice(0, 500)); } catch {}
});
const selected = () => page.evaluate(() => {
  const row = document.querySelector('[role="treeitem"][aria-selected="true"][data-row-key^="session:"]');
  if (!row) return null;
  return { rowKey: row.getAttribute('data-row-key'), id: row.getAttribute('data-row-key').slice('session:'.length), text: (row.innerText || '').slice(0, 80) };
});
const beforeList = (await rpc('session/list', { _request: {} })).body?.result?.value?.items || [];
const beforeIds = new Set(beforeList.map(x => x.sessionId));
log('PROBE before items', beforeList.length, 'selected unknown');
await page.goto(`${HOST}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3000);
const notice = page.getByRole('button', { name: /^Continue$/ });
if (await notice.count()) { await notice.first().click(); await page.waitForTimeout(300); }
await page.locator('button[aria-label="Choose workspace"]').first().waitFor({ state: 'visible', timeout: 30000 });
const chooser = page.locator('button[aria-label="Choose workspace"]').first();
log('PROBE workspace before', (await chooser.innerText().catch(() => '')).trim());
if ((await chooser.innerText().catch(() => '')).trim() !== 'dsh_plugins') {
  await chooser.click(); await page.waitForTimeout(350);
  await page.getByRole('menuitem', { name: 'dsh_plugins', exact: true }).first().click();
  await page.waitForTimeout(1500);
}
log('PROBE workspace after', (await chooser.innerText().catch(() => '')).trim());
let sel = await selected();
log('PROBE selected after workspace', JSON.stringify(sel));
const newButton = page.getByRole('button', { name: 'New session' }).first();
log('PROBE newButton count', await newButton.count(), 'aria', await newButton.getAttribute('aria-label').catch(() => null));
await newButton.click();
await page.waitForTimeout(1500);
sel = await selected();
log('PROBE selected after New session #1', JSON.stringify(sel));
log('PROBE createCalls after #1', JSON.stringify(createCalls));
await newButton.click();
await page.waitForTimeout(1500);
sel = await selected();
log('PROBE selected after New session #2', JSON.stringify(sel));
log('PROBE createCalls after #2', JSON.stringify(createCalls));
// Inspect session rows near top for new session titles.
const rows = await page.evaluate(() => [...document.querySelectorAll('[role="treeitem"][data-row-key^="session:"]')].slice(0, 12).map(r => ({ id: r.getAttribute('data-row-key').slice('session:'.length), selected: r.getAttribute('aria-selected'), text: (r.innerText || '').slice(0, 80) })));
log('PROBE top rows', JSON.stringify(rows));
const afterList = (await rpc('session/list', { _request: {} })).body?.result?.value?.items || [];
const newIds = afterList.filter(x => !beforeIds.has(x.sessionId)).map(x => ({ id: x.sessionId, blank: x.blank, cwd: x.cwd, stats: x.projections?.values?.sessionStats, title: x.projections?.values?.title }));
log('PROBE new session ids', JSON.stringify(newIds));
await browser.close();
// Archive sessions created by this probe's New session clicks (from createCalls responses), not pre-existing ones.
const created = [];
for (const call of createCalls) {
  try { const body = JSON.parse(call.responseBody || '{}'); const v = body?.result?.value; const id = v?.sessionId || v?.item?.sessionId || v?.session?.sessionId; if (id) created.push(id); } catch {}
}
log('PROBE createdIds', JSON.stringify(created));
for (const id of [...new Set(created)]) {
  if (!beforeIds.has(id)) {
    const r = await rpc('workspace/archiveSession', { request: { sessionId: id } });
    log('PROBE archived', id, r.status, JSON.stringify(r.body?.result?.ok), 'includes', r.body?.result?.value?.archivedSessionIds?.includes(id));
  } else log('PROBE created id was pre-existing; not archiving', id);
}
log('PROBE done');
