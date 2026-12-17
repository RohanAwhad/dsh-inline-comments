// Optional I-004 fixture pieces. Emit only pinned slices, not app/plugin boot code.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const pinnedRoot = '/Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai';
export const pinnedHashes = Object.freeze({
  'dsh-client-ui-sidebar-files/lib/client.js': 'd5974bf247e187eecf820f8ee8d5a7c9373fd66d111c6815b087ed8fe3ccc808',
  'dsh-client-ui-sidebar-right/lib/client.js': '7e3c8ead7f24a5b711e6554c9b3f3c0274ee5f95a50f3adc8269028ee0d978a2',
  'dsh-client-ui-sidebar-documentpreview/lib/client.js': 'd8d2b78c89febaef7f1188c7435d01e70693d73494b8f288f09c5c6dedbd7cc5',
  'dsh-client-store/lib/index.js': '7272e501f184fdee890b7a04646a6d8b38a09e3d5c6599687c79eb9d87063e3f',
});

function slicesAt(root, path) {
  const bytes = readFileSync(join(root, path));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), pinnedHashes[path], `${path}: pinned SHA-256 mismatch`);
  const lines = bytes.toString('utf8').split('\n');
  return (first, last = first) => lines.slice(first - 1, last).join('\n');
}

export function pinnedFixtureSource(root = pinnedRoot) {
  const files = slicesAt(root, 'dsh-client-ui-sidebar-files/lib/client.js');
  const right = slicesAt(root, 'dsh-client-ui-sidebar-right/lib/client.js');
  const doc = slicesAt(root, 'dsh-client-ui-sidebar-documentpreview/lib/client.js');
  const store = slicesAt(root, 'dsh-client-store/lib/index.js');
  const onOpen = files(649, 651).match(/^\s*onOpen: ([\s\S]+),$/)?.[1];
  const load = doc(646).match(/useMemo\)\((.*), \[pages\]\);$/)?.[1];
  assert.ok(onOpen && load, 'FilesBody.onOpen / TextPreview.loaded slice markers');

  return `
export function filesOnOpen({ sessionId, state, tabActions }) {
${files(363, 417)}
  return ${onOpen};
}

${store(21, 27)}
const _deepseek_ai_dsh_client_store = { notifySubscribers };
${right(8, 28)}
${right(6755, 8851)}
${doc(34, 95)}
${doc(1052, 1088)}
export function createTextRegistry(effect) {
  const ctx = { effect };
  ctx.sidebarRightTabs = new SidebarRightTabRegistry(ctx);
${doc(6811)}
  return ctx.sidebarRightTabs;
}

${doc(500, 522)}
export function textOwnerProps(useTabInfo, selected) {
${doc(596)}
  return {
${doc(836, 839)}
  };
}

${doc(459, 464)}
export function projectTextPages(current) {
${doc(645)}
  const loaded = (${load})();
${doc(769, 775)}
}

export function textSlotProps(useTabInfo, state, content, { bindScrollport, add, set } = {}) {
${doc(596)}
  return {
${doc(972, 977)}
  };
}

export function bindCodeBody({ jsxRuntime: react_jsx_runtime, CodeBlock, languageForPath }) {
  const _deepseek_ai_dsh_client_ui_primitives = { CodeBlock, languageForPath };
${doc(5027, 5030)}
${doc(5034, 5060)}
  return CodeBody;
}
`;
}

export const loadPinnedFixture = root => import('data:text/javascript;base64,' + Buffer.from(pinnedFixtureSource(root)).toString('base64'));
