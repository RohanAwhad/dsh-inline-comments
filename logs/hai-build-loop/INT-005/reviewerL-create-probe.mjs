import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
const HOST = 'http://127.0.0.1:52233';
const cookieFile = readFileSync('/tmp/opencode/dsh-int004-live/cookie.txt', 'utf8').trim();
const eq = cookieFile.indexOf('='); const cookieHeader = cookieFile;
async function rpc(method, args) {
  const res = await fetch(`${HOST}/api/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookieHeader }, body: JSON.stringify({ type: 'client-request', rpcId: randomUUID(), method, payload: { args } }) });
  const text = await res.text(); let body; try { body = JSON.parse(text); } catch {}
  return { status: res.status, body };
}
const workspaceId = '5bab4e3d-aafa-4ceb-b1ff-7c0fe373289b';
const newId = `session-${randomUUID()}`;
const before = (await rpc('session/list', { _request: {} })).body?.result?.value?.items || [];
console.log('before items', before.length, 'hasNew', before.some(x=>x.sessionId===newId));
const created = await rpc('session/create', { request: { workspaceId, sessionId: newId } });
console.log('create', newId, created.status, JSON.stringify(created.body).slice(0, 600));
const after = (await rpc('session/list', { _request: {} })).body?.result?.value?.items || [];
const item = after.find(x => x.sessionId === newId);
console.log('after items', after.length, 'item', JSON.stringify(item ? { sessionId: item.sessionId, blank: item.blank, cwd: item.cwd, title: item.projections?.values?.title, stats: item.projections?.values?.sessionStats, running: item.running } : null));
const archived = await rpc('workspace/archiveSession', { request: { sessionId: newId } });
console.log('archive', archived.status, JSON.stringify(archived.body?.result).slice(0, 400));
