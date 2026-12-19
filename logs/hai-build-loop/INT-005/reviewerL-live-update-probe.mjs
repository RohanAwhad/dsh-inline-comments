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
const created = [];
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--disable-dev-shm-usage'] });
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
await context.addCookies([cookie]);
const page = await context.newPage();
await page.goto(`${HOST}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3000);
const notice = page.getByRole('button', { name: /^Continue$/ });
if (await notice.count()) { await notice.first().click(); await page.waitForTimeout(300); }
await page.locator('button[aria-label="Choose workspace"]').first().waitFor({ state: 'visible', timeout: 30000 });
const chooser = page.locator('button[aria-label="Choose workspace"]').first();
if ((await chooser.innerText().catch(() => '')).trim() !== 'dsh_plugins') {
  await chooser.click(); await page.waitForTimeout(350);
  await page.getByRole('menuitem', { name: 'dsh_plugins', exact: true }).first().click(); await page.waitForTimeout(1200);
}
const workspaceId = '5bab4e3d-aafa-4ceb-b1ff-7c0fe373289b';
const newId = `session-${randomUUID()}`;
const createRes = await rpc('session/create', { request: { workspaceId, sessionId: newId } });
console.log('create', newId, createRes.status, JSON.stringify(createRes.body).slice(0, 200));
let found = false;
for (let i=0;i<20;i++) {
  const row = page.locator(`[role="treeitem"][data-row-key="session:${newId}"]`);
  if (await row.count()) { found = true; console.log('row appeared after ms', (i+1)*500); break; }
  await page.waitForTimeout(500);
}
console.log('found without reload', found);
if (found) {
  const row = page.locator(`[role="treeitem"][data-row-key="session:${newId}"]`).first();
  await row.click(); await page.waitForTimeout(800);
  console.log('selected', JSON.stringify(await page.evaluate(() => { const r = document.querySelector('[role="treeitem"][aria-selected="true"][data-row-key^="session:"]'); return r ? r.getAttribute('data-row-key') : null; })));
} else {
  // try New session button; it may now target the new blank
  const nb = page.getByRole('button', { name: 'New session' }).first();
  console.log('newButton count', await nb.count());
  if (await nb.count()) { await nb.click(); await page.waitForTimeout(1000); console.log('selected after New session', JSON.stringify(await page.evaluate(() => { const r = document.querySelector('[role="treeitem"][aria-selected="true"][data-row-key^="session:"]'); return r ? r.getAttribute('data-row-key') : null; }))); }
  console.log('found after click', await page.locator(`[role="treeitem"][data-row-key="session:${newId}"]`).count());
}
await browser.close();
const archived = await rpc('workspace/archiveSession', { request: { sessionId: newId } });
console.log('archive', archived.status, 'includes', archived.body?.result?.value?.archivedSessionIds?.includes(newId));
