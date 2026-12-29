// Evidence probe: current src/selection.ts against DSH 0.3.0-rc.5 shapes.
// Not acceptance; the sealed client is not loaded or written.
import { readFileSync } from 'node:fs';
import { buildSync } from 'esbuild';
import { chromium } from '../../../.hai/node_modules/playwright/index.mjs';

const source = buildSync({ entryPoints: ['src/selection.ts'], bundle: true, write: false, format: 'iife', globalName: 'capture' }).outputFiles[0].text;
const katex = JSON.parse(readFileSync('logs/hai-spec-loop/INT-005/pins/katex-0.18.7-post-react.json', 'utf8')).post_react_dom['x^2 | display=false'];
const oldIcon = '<svg width="14" height="14" class="_linkIcon_1ypvv_94" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M7.99986 14.0887C11.3626 14.0887 14.0886 11.3627 14.0886 7.99998C14.0886 4.63727 11.3626 1.91125 7.99986 1.91125C4.63715 1.91125 1.91113 4.63727 1.91113 7.99998C1.91113 11.3627 4.63715 14.0887 7.99986 14.0887Z" stroke="currentColor"></path><path d="M2.34619 8H13.6538" stroke="currentColor" stroke-linecap="square"></path></svg>';
const newIcon = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M1 1H4" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M4 1L1 4" stroke="currentColor"></path></svg>';
const siteIcon = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="-2 -2 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M1 1H4Z" fill="currentColor"></path></svg>';
const pageHtml = `<style>body{font:16px/20px sans-serif;margin:0;width:800px}</style>
  <section data-conversation-content data-conversation-session="A">
    <div id="row" data-chat-flow-kind="assistant-step" data-chat-node-key="done"></div>
  </section>`;

const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_BIN ?? '/usr/bin/google-chrome',
  args: ['--enable-caret-browsing', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--host-resolver-rules=MAP * ~NOTFOUND'],
});
const context = await browser.newContext({ offline: true, serviceWorkers: 'block' });
await context.route('**/*', route => route.abort());
const page = await context.newPage();
await page.setContent(pageHtml);
await page.addScriptTag({ content: source });
const result = await page.evaluate(({ katex, oldIcon, newIcon, siteIcon }) => {
  const row = document.getElementById('row');
  const room = document.querySelector('[data-conversation-content]');
  const nodes = new Map([['done', { kind: 'assistant-step', data: { status: 'done', finalNode: { messageId: 'm1', seq: 2.125 } } }]]);
  const read = () => {
    const c = capture.resolveSelection(getSelection(), room, nodes);
    return c ? { quote: c.quote, source: c.source } : null;
  };
  const selectNodes = (...args) => getSelection().setBaseAndExtent(...args);
  const out = {};
  row.innerHTML = `<p id="old">Old lead <a href="https://example.invalid/old">${oldIcon}Old link</a> and <code><button type="button" class="_fileMention_1ypvv_85" title="src/app.ts" aria-label="src/app.ts">${oldIcon}src/app.ts</button></code> <button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="docs/guide.md">${oldIcon}Guide</button> tail</p>`;
  let p = document.getElementById('old');
  selectNodes(p.firstChild, 0, p.lastChild, p.lastChild.textContent.length); out.oldShapes = read();

  row.innerHTML = `<p id="new">New lead <a href="https://example.invalid/new" tabindex="0" target="_blank" rel="noopener noreferrer">${newIcon}New link</a> and <code><button type="button" class="G5Nw3G_fileMention" title="src/app.ts" aria-label="src/app.ts" tabindex="0">${newIcon}src/app.ts</button></code> <button type="button" class="G5Nw3G_fileMention G5Nw3G_fileLink" title="docs/guide.md" tabindex="0">${newIcon}Guide</button> tail</p>`;
  p = document.getElementById('new');
  const a = p.querySelector('a'), inline = p.querySelector('code button'), file = p.querySelector('button:not(code button)');
  selectNodes(p.firstChild, 0, p.lastChild, p.lastChild.textContent.length); out.newAllShapes = read();
  selectNodes(a.firstChild, 0, a.lastChild, 8); out.newGlobeGlyphLink = read();
  selectNodes(inline.firstChild, 0, inline.lastChild, 9); out.newInlineChip = read();
  selectNodes(file.firstChild, 0, file.lastChild, 5); out.newFileLinkChip = read();

  row.innerHTML = `<p id="site">Site lead <a href="https://github.com/x" tabindex="0">${siteIcon}GitHub</a> tail</p>`;
  p = document.getElementById('site');
  const site = p.querySelector('a');
  selectNodes(site.firstChild, 0, site.lastChild, 6); out.newSiteGlyphLink = read();

  row.innerHTML = `<div class="G5Nw3G_markdown"><p id="m0">Before ${katex}</p>\n<p id="m1">After</p></div>`;
  const p0 = document.getElementById('m0'), p1 = document.getElementById('m1');
  selectNodes(p0.firstChild, 0, p1.firstChild, 5); out.newRootClassMath = read();
  row.innerHTML = `<div class="_markdown_1ypvv_5"><p id="m0">Before ${katex}</p>\n<p id="m1">After</p></div>`;
  const q0 = document.getElementById('m0'), q1 = document.getElementById('m1');
  selectNodes(q0.firstChild, 0, q1.firstChild, 5); out.oldRootClassMath = read();
  return out;
}, { katex, oldIcon, newIcon, siteIcon });
console.log(JSON.stringify({ dsh: '0.3.0-rc.5', node: process.version, browser: browser.version(), result }, null, 2));
await browser.close();
