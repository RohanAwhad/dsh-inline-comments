import { readFileSync } from 'node:fs';
import { chromium } from '/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments/.hai/node_modules/playwright/index.mjs';
const vendor = readFileSync('/tmp/katex-asar/vendor-DcuzkuQH.js', 'utf8');
const css = readFileSync('/tmp/katex-asar/vendor-DV2921Zo.css', 'utf8');
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--disable-background-networking'] });
const context = await browser.newContext({ offline: true, serviceWorkers: 'block' });
await context.route('**/*', route => {
  const u = route.request().url();
  if (u === 'https://probe.invalid/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head><link rel="stylesheet" href="https://probe.invalid/vendor.css"></head><body><div id="root"></div></body></html>' });
  if (u === 'https://probe.invalid/vendor.mjs') return route.fulfill({ contentType: 'text/javascript', body: vendor });
  if (u === 'https://probe.invalid/vendor.css') return route.fulfill({ contentType: 'text/css', body: css });
  return route.abort();
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
await page.goto('https://probe.invalid/');
const result = await page.evaluate(async () => {
  const { k: katex } = await import('https://probe.invalid/vendor.mjs');
  const out = { version: katex.version, renders: {}, selection: [] };
  const cmds = [
    ['x^2', false], ['x^2', true], ['\\frac{1}{2}', false], ['a\\\\b', false], ['a\\\\b', true],
    ['a\\newline b', false], ['\\smallint', false], ['\\pmb{x}', false], ['\\fcolorbox{red}{blue}{x}', false],
    ['\\sqrt{x}', false], ['\\phantom{x}', false], ['\\href{https://x}{y}', false], ['\\includegraphics{x}', false]
  ];
  const rendered = {};
  for (const [cmd, display] of cmds) {
    let html;
    try { html = katex.renderToString(cmd, { displayMode: display, throwOnError: false, strict: 'ignore' }); }
    catch (e) { html = 'ERROR ' + e.message; }
    out.renders[`${cmd} | display=${display}`] = html;
    rendered[`${cmd}|${display}`] = html;
  }
  const root = document.querySelector('#root');
  root.innerHTML = rendered['x^2|false'];
  const katexHtml = root.querySelector('.katex-html');
  out.katexHtml = katexHtml.outerHTML;
  out.katexHtmlText = JSON.stringify(katexHtml.textContent);
  out.katexHtmlCodepoints = [...katexHtml.textContent].map(c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'));
  const setup = (html) => { root.innerHTML = html; return root; };
  const selRange = (range) => { const s = getSelection(); s.removeAllRanges(); s.addRange(range); return s; };
  // inline in prose
  setup(`<p id="p1">See ${rendered['x^2|false']} here</p>`);
  {
    const p = document.querySelector('#p1'); const r = document.createRange(); r.selectNodeContents(p); const s = selRange(r);
    out.selection.push({ name: 'inline-prose', selection: s.toString(), range: r.toString(), htmlText: JSON.stringify(p.querySelector('.katex-html').textContent) });
  }
  // display between paragraphs
  setup(`<div id="wrap"><p id="p1">Before para.</p>${rendered['x^2|true']}<p id="p2">After para.</p></div>`);
  {
    const p1 = document.querySelector('#p1'), p2 = document.querySelector('#p2');
    const r = document.createRange(); r.setStart(p1, 0); r.setEnd(p2, p2.childNodes.length);
    const s = selRange(r);
    out.selection.push({ name: 'display-between-paragraphs', selection: s.toString(), range: r.toString() });
    for (const [id, node] of [['p1', p1], ['p2', p2], ['display', document.querySelector('.katex-display')]]) {
      const rr = document.createRange(); rr.selectNodeContents(node); const ss = selRange(rr);
      out.selection.push({ name: 'display-node-' + id, selection: ss.toString(), range: rr.toString() });
    }
  }
  // math-only inline
  setup(`${rendered['x^2|false']}`);
  {
    const k = document.querySelector('.katex'); const r = document.createRange(); r.selectNodeContents(k); const s = selRange(r);
    out.selection.push({ name: 'math-only-inline', selection: s.toString(), range: r.toString() });
  }
  // math-only display
  setup(`${rendered['x^2|true']}`);
  {
    const d = document.querySelector('.katex-display'); const r = document.createRange(); r.selectNodeContents(d); const s = selRange(r);
    out.selection.push({ name: 'math-only-display', selection: s.toString(), range: r.toString() });
  }
  // fraction vlist
  setup(`<p id="p1">Before ${rendered['\\frac{1}{2}|false']} after</p>`);
  {
    const p = document.querySelector('#p1'); const r = document.createRange(); r.selectNodeContents(p); const s = selRange(r);
    out.selection.push({ name: 'fraction-prose', selection: s.toString(), range: r.toString(),
      htmlText: JSON.stringify(p.querySelector('.katex-html').textContent),
      htmlCodepoints: [...p.querySelector('.katex-html').textContent].map(c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')) });
  }
  // partial math selection: select "2" in superscript of x^2
  setup(`<p id="p1">See ${rendered['x^2|false']} here</p>`);
  {
    const p = document.querySelector('#p1'); const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    const two = nodes.find(n => n.nodeValue.includes('2') && n.parentElement.closest('.katex-html'));
    const r = document.createRange(); r.setStart(two, two.nodeValue.indexOf('2')); r.setEnd(two, two.nodeValue.indexOf('2') + 1); const s = selRange(r);
    out.selection.push({ name: 'partial-superscript-2', selection: s.toString(), range: r.toString(), node: two.nodeValue });
  }
  // display boundary endpoint at math root start/end
  setup(`<div id="wrap"><p id="p1">Before para.</p>${rendered['x^2|true']}<p id="p2">After para.</p></div>`);
  {
    const d = document.querySelector('.katex-display'); const p2 = document.querySelector('#p2');
    const r = document.createRange(); r.setStart(d, 0); r.setEnd(p2, p2.childNodes.length); const s = selRange(r);
    out.selection.push({ name: 'display-start-to-after', selection: s.toString(), range: r.toString() });
    const r2 = document.createRange(); const p1 = document.querySelector('#p1'); r2.setStart(p1, 0); r2.setEnd(d, d.childNodes.length); const s2 = selRange(r2);
    out.selection.push({ name: 'before-to-display-end', selection: s2.toString(), range: r2.toString() });
  }
  return out;
});
console.log(JSON.stringify({ errors, result }, null, 2));
await browser.close();
