import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const require = createRequire(pathToFileURL(process.cwd() + '/package.json'));
const { buildSync } = require('esbuild');
const { chromium } = await import(pathToFileURL(process.cwd() + '/.hai/node_modules/playwright/index.mjs').href);

const source = buildSync({ entryPoints: ['src/selection.ts'], bundle: true, write: false, format: 'iife', globalName: 'capture' }).outputFiles[0].text;

const shell = `
<style>body{font:16px/20px sans-serif;margin:0}main,aside,[data-rightbar-col]{display:inline-block;vertical-align:top}p,pre{margin:0}
[data-sidebar-right-panel]:not([data-sidebar-right-open]) [data-dockkit-host=dock]{visibility:hidden}</style>
<div><aside>side</aside><main>
<section data-conversation-content data-conversation-session="A">
  <div data-chat-flow-kind="assistant-step" data-chat-node-key="done">Finished!</div>
  <div data-inline-comments-dock id="dock-A" hidden></div>
</section></main>
<div data-rightbar-col><div data-sidebar-right-session="A"><div data-sidebar-right-session="A" data-sidebar-right-panel="push" data-sidebar-right-open>
<div data-dockkit-host="dock"><section id="A-md" data-dockkit-pane="A-md" data-dockkit-content="tab-A-md">
  <div role="tab" aria-selected="true" data-dockkit-tab="tab-A-md"><span data-sidebar-right-tab="tab-A-md" data-sidebar-right-occurrence="occ-A-md">Title</span></div>
  <div data-sidebar-right-tab="tab-A-md" data-sidebar-right-occurrence="occ-A-md"><div data-document-preview="@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown" data-textpreview-url="file:A-md"><div data-textpreview-body><div data-document-markdown></div><p>Loading more…</p></div></div></div>
</section></div>
</div></div></div><div data-shell-overlay></div></div>`;

const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN, args: ['--disable-background-networking', '--disable-component-update', '--disable-sync', '--host-resolver-rules=MAP * ~NOTFOUND'] });
const context = await browser.newContext({ offline: true, serviceWorkers: 'block' });
await context.route('**/*', route => route.abort());
const page = await context.newPage();
await page.setContent(shell);
await page.addScriptTag({ content: source });
const result = await page.evaluate(() => {
  const $ = (s) => document.querySelector(s);
  const { $: $sel, select, read, all, address } = (() => {
    const $ = (s) => document.querySelector(s);
    const select = (a, from, b, to) => getSelection().setBaseAndExtent(a, from, b, to);
    const all = (el) => getSelection().selectAllChildren(el);
    const nodes = new Map([['done', { kind: 'assistant-step', data: { status: 'done', finalNode: { messageId: 'm1', seq: 1 } } }]]);
    const cwd = new Map([['A', '/fixture/project']]);
    const read = (session = 'A') => capture.resolveSelection(getSelection(), capture.foregroundConversation($('#dock-' + session), session), nodes, id => cwd.get(id));
    const address = (pane, path, id = 'A') => { const owner = $(`#${pane} [data-document-preview]`); owner.dataset.textpreviewUrl = `dsh-resource://file/session/${encodeURIComponent(id)}/${path}`; return owner; };
    return { $, select, read, all, address };
  })();
  const row = $('[data-chat-flow-kind]');
  const md = $('#A-md [data-document-markdown]');
  address('A-md', 'docs/probe.md');
  const x2 = `<span class="katex"><span class="katex-mathml"><math xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msup><mi>x</mi><mn>2</mn></msup></mrow><annotation encoding="application/x-tex">x^2</annotation></semantics></math></span><span class="katex-html" aria-hidden="true"><span class="katex-base"><span class="katex-strut" style="height: 0.8141em;"></span><span class="mord"><span class="mord mathnormal">x</span><span class="msupsub"><span class="vlist-t"><span class="vlist-r"><span class="vlist" style="height: 0.8141em;"><span style="top: -3.063em; margin-right: 0.05em;"><span class="pstrut" style="height: 2.7em;"></span><span class="katex-sizing reset-size6 size3 mtight"><span class="mord mtight">2</span></span></span></span></span></span></span></span></span></span></span></span>`;
  const icon = `<svg width="14" height="14" class="_linkIcon_1ypvv_94" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M0 0H4"></path></svg>`;
  const validB = `<button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t">${icon}label</button>`;
  const quote = () => { const c = read(); return c ? { quote: c.quote, source: c.source } : null; };
  const run = (root, html, pick) => { root.innerHTML = html; pick(root); return quote(); };
  const out = {};
  for (const [name, surf] of [['assistant', row], ['markdown', md]]) {
    out[name + ' refchip span skill'] = run(surf, `<p>Lead <span class="_refChip_fbulu_11 _slashChip_fbulu_30" data-ref-chip="skill">skillName</span> tail</p>`, r => all(r));
    out[name + ' refchip span file no icon'] = run(surf, `<p>Lead <span class="_refChip_fbulu_11" data-ref-chip="file">src/app.ts</span> tail</p>`, r => all(r));
    out[name + ' refchip span mixed with valid chip'] = run(surf, `<p>${validB} <span data-ref-chip="skill">skillName</span> tail</p>`, r => all(r));
    out[name + ' form text mixed with valid chip'] = run(surf, `<p>${validB} <form><span>formtext</span></form> tail</p>`, r => all(r));
    out[name + ' form text mixed with math'] = run(surf, `<p>${x2} <form><span>formtext</span></form> tail</p>`, r => all(r));
    out[name + ' refchip span mixed with math'] = run(surf, `<p>${x2} <span data-ref-chip="skill">skillName</span> tail</p>`, r => all(r));
    out[name + ' whitespace-only chip label'] = run(surf, `<p>Lead <code><button type="button" class="_fileMention_1ypvv_85" title="t" aria-label="l">${icon} </button></code> tail</p>`, r => all(r));
  }
  for (const [name, surf] of [['assistant', row], ['markdown', md]]) {
    out[name + ' form plain text only'] = run(surf, `<form><p>plain form text</p></form>`, r => all(r));
    out[name + ' refchip nested strong inside'] = run(surf, `<p>Lead <span data-ref-chip="skill"><strong>nested ref</strong></span> tail</p>`, r => all(r.querySelector('strong')));
    out[name + ' em data-ref-chip'] = run(surf, `<p>Lead <em data-ref-chip="file">emref</em> tail</p>`, r => all(r));
  }
  return out;
});
console.log(JSON.stringify(result, null, 2));
await browser.close();
