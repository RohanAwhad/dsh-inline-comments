// Exercising only pinned fixture wiring; no product entry point or renderer mount.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runInThisContext } from 'node:vm';
import { build } from '../../../node_modules/esbuild/lib/main.js';
import { loadPinnedFixture } from './pinned-source.mjs';

const fixture = await loadPinnedFixture();
const registry = fixture.createTextRegistry(run => run());
const state = { root: '/sample/project', wrap: false };
let claim;
const open = fixture.filesOnOpen({ sessionId: 'S A', state, tabActions: { openResource: uri => { claim = registry.claim(uri); } } });
open('/sample/project/code/smoke?.ts');
assert.deepEqual(claim, { kind: 'text', contentId: 'dsh-resource://file/session/S%20A/code/smoke%3F.ts', title: 'smoke?.ts' });
assert.throws(() => registry.claim('dsh-resource://file/absolute/code/smoke.ts'), /no registered tab type claims/);
const useTabInfo = () => ({ tab: { id: 'fixture-code', ...claim } });
const selected = { id: '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/code' };
assert.equal(fixture.textOwnerProps(useTabInfo, selected)['data-textpreview-url'], claim.contentId);

// Exercise the existing peer extractor with only its allowlist extended, in memory.
const asModule = source => import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const prior = readFileSync(new URL('../M2-r1/peer-source.mjs', import.meta.url), 'utf8');
const allowlist = "['DockLayout','MarkdownText','CodeBlock']";
assert.ok(prior.includes(allowlist));
const ts = new URL('../../../node_modules/typescript/lib/typescript.js', import.meta.url).href;
const { pinnedUI, assets } = await asModule(prior
  .replace(allowlist, "['CodeBlock','languageForPath','projectUserText']")
  // Keep the actual CodeBlock declaration as an unmounted leaf; its renderer deps need a DOM.
  .replace('ts.forEachChild(d,visit);', 'if (name !== names[0]) ts.forEachChild(d,visit);')
  .replace("'../../../node_modules/typescript/lib/typescript.js'", JSON.stringify(ts)));
const { outputFiles } = await build({
  stdin: { contents: pinnedUI() + '\nexport { l as jsxRuntime };', resolveDir: assets },
  bundle: true, write: false, format: 'iife', globalName: 'fixtureUI',
  nodePaths: [fileURLToPath(new URL('../fixture-deps/node_modules', import.meta.url))],
  define: { 'process.env.NODE_ENV': '"production"' },
});
const ui = runInThisContext(outputFiles[0].text + '\nfixtureUI;', { filename: 'pinned-ui-smoke.js' });
const CodeBody = fixture.bindCodeBody(ui);
const prefix = current => CodeBody({ ...fixture.textSlotProps(useTabInfo, state, fixture.projectTextPages(current)), t: key => key }).props.children;
const first = { lines: 2, text: 'one\ntwo' };
const second = { lines: 1, text: 'three' };
const streaming = prefix({ pages: { 1: first }, eof: false });
const settled = prefix({ pages: { 3: second, 1: first }, eof: true });
assert.equal(streaming.type, ui.CodeBlock);
assert.equal(settled.type, ui.CodeBlock);
assert.deepEqual([streaming.props.code, streaming.props.streaming], ['one\ntwo', true]);
assert.deepEqual([settled.props.code, settled.props.streaming, settled.props.lineNumbers, settled.props.lang], ['one\ntwo\nthree', false, true, 'typescript']);
const plain = ui.projectUserText('plain fixture input', ['label'], ['skill']);
const decorated = ui.projectUserText('@label /skill', ['label'], ['skill']);
assert.equal(plain.props.children, 'plain fixture input');
assert.deepEqual(decorated.props.children.flatMap(node => node.props['data-ref-chip'] ?? []), ['session', 'skill']);
console.log('Fixture smoke: opener/claim/owner, continuous CodeBody props, projector plain/chip controls. No mounts.');
