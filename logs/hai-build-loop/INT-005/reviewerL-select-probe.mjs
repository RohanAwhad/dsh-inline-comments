import { chromium } from '/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments/.hai/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
const HOST = 'http://127.0.0.1:52233';
const cookieFile = readFileSync('/tmp/opencode/dsh-int004-live/cookie.txt', 'utf8').trim();
const eq = cookieFile.indexOf('=');
const cookie = { name: cookieFile.slice(0, eq), value: cookieFile.slice(eq + 1), domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' };
async function rpc(method, args) {
  const res = await fetch(`${HOST}/api/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookieFile }, body: JSON.stringify({ type: 'client-request', rpcId: randomUUID(), method, payload: { args } }) });
  const text = await res.text(); let body; try { body = JSON.parse(text); } catch {}
  return { status: res.status, body };
}
const workspaceId = '5bab4e3d-aafa-4ceb-b1ff-7c0fe373289b';
const newId = `session-${randomUUID()}`;
console.log('create', JSON.stringify((await rpc('session/create', { request: { workspaceId, sessionId: newId } })).body).slice(0, 200), newId);
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--disable-dev-shm-usage'] });
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
await context.addCookies([cookie]);
const page = await context.newPage();
const selected = () => page.evaluate(() => {
  const row = document.querySelector('[role="treeitem"][aria-selected="true"][data-row-key^="session:"]');
  return row ? { id: row.getAttribute('data-row-key').slice('session:'.length), text: (row.innerText || '').slice(0, 60) } : null;
});
await page.goto(`${HOST}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3000);
const notice = page.getByRole('button', { name: /^Continue$/ });
if (await notice.count()) { await notice.first().click(); await page.waitForTimeout(300); }
await page.locator('button[aria-label="Choose workspace"]').first().waitFor({ state: 'visible', timeout: 30000 });
const chooser = page.locator('button[aria-label="Choose workspace"]').first();
console.log('workspace before', (await chooser.innerText().catch(() => '')).trim());
if ((await chooser.innerText().catch(() => '')).trim() !== 'dsh_plugins') {
  await chooser.click(); await page.waitForTimeout(350);
  await page.getByRole('menuitem', { name: 'dsh_plugins', exact: true }).first().click(); await page.waitForTimeout(1200);
}
console.log('workspace after', (await chooser.innerText().catch(() => '')).trim());
console.log('selected initial', JSON.stringify(await selected()));
const row = page.locator(`[role="treeitem"][data-row-key="session:${newId}"]`).first();
console.log('row count', await row.count());
if (await row.count()) {
  await row.waitFor({ state: 'visible', timeout: 15000 });
  await row.click(); await page.waitForTimeout(1500);
}
console.log('selected after click', JSON.stringify(await selected()));
console.log('rows top', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[role="treeitem"][data-row-key^="session:"]')].slice(0, 5).map(r => ({ id: r.getAttribute('data-row-key').slice('session:'.length), text: (r.innerText || '').slice(0, 60) })))));
const proj = await rpc('session/projections', { request: { sessionId: newId } });
console.log('projections', JSON.stringify(proj.body?.result?.value?.values?.sessionStats), 'title', JSON.stringify(proj.body?.result?.value?.values?.title));
await browser.close();
const archived = await rpc('workspace/archiveSession', { request: { sessionId: newId } });
console.log('archive', archived.status, 'includes', archived.body?.result?.value?.archivedSessionIds?.includes(newId));
