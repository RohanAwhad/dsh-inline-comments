// Reviewer-owned offline integration runner for INT-005 I-006 (UC-025..UC-030).
// Headless Chromium against the sealed built client.js with route-fulfilled HTTPS .invalid assets.
// No HTTP listener, no live DSH, no model call, no Send, no external requests.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { build } from '../../node_modules/esbuild/lib/main.js';
import { chromium } from '../../.hai/node_modules/playwright/index.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const ORIGIN = 'https://int005-file-math.invalid';
const PREVIEW = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/';
const SEALED_CLIENT_SHA256 = '53b3684bc2094dce80d1161f6e58706f41805d0b3c6a11da3d65b0132aeb6d9f';
const PIN_FILE = 'logs/hai-spec-loop/INT-005/pins.sha256';
const POST_REACT_FILE = 'logs/hai-spec-loop/INT-005/pins/katex-0.18.7-post-react.json';
const RAW_RENDERS_FILE = 'logs/hai-spec-loop/INT-005/pins/katex-0.18.7-renders.json';

assert.equal(process.version, 'v24.21.0', 'I-006 requires the bundled Node v24.21.0');
assert.equal(process.env.HAI_LEGACY_CLIENT, undefined, 'HAI_LEGACY_CLIENT must be unset');

// Verify pins first; a missing or mismatched pin is a blocked gate, never invented evidence.
const pinCheck = spawnSync('shasum', ['-a', '256', '-c', PIN_FILE], { cwd: ROOT, encoding: 'utf8' });
assert.equal(pinCheck.status, 0, 'renderer pins must verify:\n' + pinCheck.stdout + pinCheck.stderr);
const pinOk = pinCheck.stdout.split('\n').filter(line => /: OK$/.test(line));
assert.equal(pinOk.length, 9, 'all nine pinned entries must verify:\n' + pinCheck.stdout);
for (const expected of [
  'pins/rc2-documentpreview.js: OK', 'pins/rc5-documentpreview.js: OK', 'pins/rc5-web-shell.js: OK',
  'katex-probe.log: OK', 'katex-probe.mjs: OK', 'pins/katex-0.18.7-renders.json: OK',
  'pins/katex-0.18.7-post-react.json: OK', 'scaffolding-probe.log: OK', 'scaffolding-probe.mjs: OK',
]) assert.ok(pinOk.some(line => line.includes(expected)), 'missing verified pin ' + expected);

const shellPin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-005/pins/rc5-web-shell.js'), 'utf8');
const previewPin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-005/pins/rc5-documentpreview.js'), 'utf8');
assert.ok(shellPin.includes('_fileMention_1ypvv_85'), 'pinned shell must contain fileMention token');
assert.ok(shellPin.includes('_fileLink_1ypvv_59'), 'pinned shell must contain fileLink token');
assert.ok(shellPin.includes('_linkIcon_1ypvv_94'), 'pinned shell must contain linkIcon token');
assert.ok(shellPin.includes('_markdown_1ypvv_5'), 'pinned shell must contain the Markdown root class');
for (const needle of ['function cU(', 'function lU(', 'function a2(', 'function iU(', 'fileMentions', 'katex-error']) {
  assert.ok(shellPin.includes(needle), 'pinned shell missing ' + needle);
}
assert.ok(previewPin.includes('data-document-markdown'), 'pinned preview must contain the Markdown owner');

const post = JSON.parse(readFileSync(resolve(ROOT, POST_REACT_FILE), 'utf8')).post_react_dom;
const rawRenders = JSON.parse(readFileSync(resolve(ROOT, RAW_RENDERS_FILE), 'utf8')).renders;
assert.equal(post['x^2 | display=false'].startsWith('<span class="katex">'), true, 'post-React x^2 fixture');
assert.ok(post['x^2 | display=true'].startsWith('<span class="katex-display">'), 'post-React display fixture');
assert.notEqual(rawRenders['\\pmb{x} | display=false'], post['\\pmb{x} | display=false'], 'post-React fixture must carry CSSOM-trailing style semicolons');
assert.ok(post['\\pmb{x} | display=false'].includes('<mstyle style="text-shadow: 0.02em 0.01em 0.04px;">'), 'pmb mstyle style');
assert.ok(post['\\fcolorbox{red}{blue}{x} | display=false'].includes('<mpadded width="+6pt" height="+6pt" lspace="3pt" voffset="3pt" mathbackground="blue" style="border: 0.04em solid red;">'), 'fcolorbox mpadded style');
assert.ok(post['a\\\\b | display=false'].includes('<mspace linebreak="newline">'), 'newline mspace');
assert.ok(post['\\smallint | display=false'].includes('<mo largeop="false">'), 'smallint mo');
assert.ok(post['\\sqrt{x} | display=false'].includes('<svg xmlns="http://www.w3.org/2000/svg"') && post['\\sqrt{x} | display=false'].includes('<path d="'), 'sqrt svg');
assert.ok(post['\\phantom{x} | display=false'].includes('color: transparent;'), 'phantom transparent');
assert.ok(post['\\frac{1}{2} | display=false'].includes('vlist-s'), 'fraction vlist');
for (const key of ['x^2 | display=false', 'x^2 | display=true', '\\frac{1}{2} | display=false', 'a\\\\b | display=false', 'a\\\\b | display=true', 'a\\newline b | display=false', '\\smallint | display=false', '\\pmb{x} | display=false', '\\fcolorbox{red}{blue}{x} | display=false', '\\sqrt{x} | display=false', '\\phantom{x} | display=false', '\\href{https://x}{y} | display=false', '\\includegraphics{x} | display=false']) {
  assert.ok(typeof post[key] === 'string' && post[key].length > 0, 'missing post-React fixture ' + key);
}
const X2 = post['x^2 | display=false'];
const X2D = post['x^2 | display=true'];
const FRAC = post['\\frac{1}{2} | display=false'];
const BS_INLINE = post['a\\\\b | display=false'];
const BS_DISPLAY = post['a\\\\b | display=true'];
const NEWLINE = post['a\\newline b | display=false'];
const SMALLINT = post['\\smallint | display=false'];
const PMB = post['\\pmb{x} | display=false'];
const FCOLOR = post['\\fcolorbox{red}{blue}{x} | display=false'];
const SQRT = post['\\sqrt{x} | display=false'];
const PHANTOM = post['\\phantom{x} | display=false'];
const HREF = post['\\href{https://x}{y} | display=false'];
const INCLUDE = post['\\includegraphics{x} | display=false'];

const ghStart = shellPin.indexOf('x0={title:"GitHub"');
assert.ok(ghStart >= 0, 'pinned shell must contain the GitHub favicon source');
const ghPathStart = shellPin.indexOf('path:"', ghStart);
const ghPathEnd = shellPin.indexOf('",source:', ghPathStart);
assert.ok(ghPathStart >= 0 && ghPathEnd > ghPathStart, 'pinned GitHub favicon path must be extractable');
const GITHUB_ICON_PATH = shellPin.slice(ghPathStart + 6, ghPathEnd);
assert.ok(GITHUB_ICON_PATH.startsWith('M12 .297c-6.63'), 'pinned GitHub favicon path shape');
for (const d of [
  'M7.99986 14.0887C11.3626 14.0887',
  'M2.34619 8H13.6538',
  'M7.99976 14.0889C9.23509 14.0889',
  'M7.99973 14.0889C6.76445 14.0889',
]) assert.ok(shellPin.includes(d), 'pinned X3 fallback path missing: ' + d);

const clientBytes = readFileSync(resolve(ROOT, 'client.js'));
const clientSha = createHash('sha256').update(clientBytes).digest('hex');
assert.equal(clientSha, SEALED_CLIENT_SHA256, 'loaded client.js must be the sealed T-009 artifact');
if (process.env.INT005_CLIENT_SHA256) assert.equal(process.env.INT005_CLIENT_SHA256, SEALED_CLIENT_SHA256, 'INT005_CLIENT_SHA256 must match the sealed digest');

const iconGA = `<svg width="14" height="14" class="_linkIcon_1ypvv_94" viewBox="-2 -2 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="${GITHUB_ICON_PATH}" fill="currentColor"></path></svg>`;
const iconX3 = '<svg width="14" height="14" class="_linkIcon_1ypvv_94" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.5"><path d="M7.99986 14.0887C11.3626 14.0887 14.0886 11.3627 14.0886 7.99998C14.0886 4.63727 11.3626 1.91125 7.99986 1.91125C4.63715 1.91125 1.91113 4.63727 1.91113 7.99998C1.91113 11.3627 4.63715 14.0887 7.99986 14.0887Z" stroke="currentColor"></path><path d="M2.34619 8H13.6538" stroke="currentColor" stroke-linecap="square"></path><path d="M7.99976 14.0889C9.23509 14.0889 10.1743 11.3629 10.1743 8.00006C10.1743 4.63739 9.23509 1.91138 7.99976 1.91138" stroke="currentColor"></path><path d="M7.99973 14.0889C6.76445 14.0889 5.8252 11.3629 5.8252 8.00006C5.8252 4.63739 6.76445 1.91138 7.99973 1.91138" stroke="currentColor"></path></svg>';
const IMG = '<img class="_image_1ypvv_287" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="preview" loading="lazy" decoding="async" referrerpolicy="no-referrer">';
const anchor = (href, children) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${children}</a>`;
const linkX3 = (text, href = 'https://example.invalid/links') => anchor(href, iconX3 + text);
const linkGA = (text, href = 'https://github.com/RohanAwhad/dsh-inline-comments/issues/10') => anchor(href, iconGA + text);
const rawSvg = (attrs, children) => `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"${attrs ? ' ' + attrs : ''}>${children}</svg>`;
const shape = '<path d="M0 0H4" fill="currentColor"></path>';

// Pinned assistant chat chip shapes (exact class tokens, leading linkIcon svg, exact attributes).
const codeButton = (inner = 'label', { icon = iconX3, attrs = '' } = {}) => `<button type="button" class="_fileMention_1ypvv_85" title="src/app.ts" aria-label="src/app.ts"${attrs}>${icon}${inner}</button>`;
const codeChip = (inner = 'label', { icon = iconX3, attrs = '', codeAttrs = '' } = {}) => `<code${codeAttrs}>${codeButton(inner, { icon, attrs })}</code>`;
const linkButton = (inner = 'label', { icon = iconX3, attrs = '', cls = '_fileMention_1ypvv_85 _fileLink_1ypvv_59', title = 'docs/guide.md' } = {}) => `<button type="button" class="${cls}" title="${title}"${attrs}>${icon}${inner}</button>`;
const linkChip = (inner = 'label', opts = {}) => linkButton(inner, opts);

// Pinned renderer scaffolding shapes for Markdown fixtures.
const katexParts = (k) => {
  const open = '<span class="katex">';
  assert.ok(k.startsWith(open), 'fixture must start with a katex root');
  const mathmlStart = k.indexOf('<span class="katex-mathml">');
  assert.ok(mathmlStart > 0, 'fixture must have katex-mathml');
  const mathmlEnd = k.indexOf('</span>', mathmlStart) + '</span>'.length;
  const mathml = k.slice(mathmlStart, mathmlEnd);
  const htmlStart = k.indexOf('<span class="katex-html"');
  const katexEnd = k.lastIndexOf('</span>');
  const html = k.slice(htmlStart, katexEnd);
  assert.equal(open + mathml + html + '</span>', k, 'katex split must reconstruct the fixture');
  return { open, mathml, html, close: '</span>' };
};
const PX2 = katexParts(X2);
const displayOf = (d) => ({ open: '<span class="katex-display">', katex: d.slice(d.indexOf('<span class="katex">'), d.lastIndexOf('</span>')), close: '</span>' });
const PDISPLAY = displayOf(X2D);
assert.equal(PDISPLAY.open + PDISPLAY.katex + PDISPLAY.close, X2D, 'display split must reconstruct the fixture');
const rebuild = (p, mathml = p.mathml, html = p.html) => p.open + mathml + html + p.close;
const rebuildDisplay = (katex) => PDISPLAY.open + katex + PDISPLAY.close;

// SD-016 golden suite executed on both eligible surfaces (real drags unless marked as an edge probe).
const GOLDENS = [
  { name: 'inline-prose', html: `<p>See ${X2} here</p>`, expect: 'See x2 here', drag: { start: { sel: '@root', text: 'See' }, end: { sel: '@root', text: 'here', which: 'end' } } },
  { name: 'display-between-paragraphs', html: `<p>Before para.</p>${X2D}<p>After para.</p>`, expect: 'Before para.\n\nx2\nAfter para.', drag: { start: { sel: '@root', text: 'Before' }, end: { sel: '@root', text: 'After para.', which: 'end' } } },
  { name: 'tight-list', html: `<ul><li>a ${X2}</li><li>b</li></ul>`, expect: 'a x2\nb', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'table', html: `<table><tbody><tr><td>a</td><td>${X2}</td></tr><tr><td>c</td><td>d</td></tr></tbody></table>`, expect: 'a\tx2\nc\td', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'd', which: 'end' } } },
  { name: 'heading-paragraph', html: `<h2>a</h2><p>${X2} b</p>`, expect: 'a\nx2 b', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'math-only-inline', html: `${X2}`, expect: 'x2', drag: { start: { sel: '@root .katex-html', text: 'x2' }, end: { sel: '@root .katex-html', text: 'x2', which: 'end' } } },
  { name: 'math-only-display', html: `${X2D}`, expect: 'x2', drag: { start: { sel: '@root .katex-display .katex-html', text: 'x2' }, end: { sel: '@root .katex-display .katex-html', text: 'x2', which: 'end' } } },
  { name: 'fraction', html: `<p>Before ${FRAC} after</p>`, expect: 'Before 21 after', drag: { start: { sel: '@root', text: 'Before' }, end: { sel: '@root', text: 'after', which: 'end' } } },
  { name: 'phantom', html: `<p>Before ${PHANTOM} after</p>`, expect: 'Before x after', drag: { start: { sel: '@root', text: 'Before' }, end: { sel: '@root', text: 'after', which: 'end' } } },
  { name: 'sqrt', html: `<p>Before ${SQRT} after</p>`, expect: 'Before x after', drag: { start: { sel: '@root', text: 'Before' }, end: { sel: '@root', text: 'after', which: 'end' } } },
  { name: 'top-level-newline', html: `<p>Before ${NEWLINE} after</p>`, expect: 'Before ab after', drag: { start: { sel: '@root', text: 'Before' }, end: { sel: '@root', text: 'after', which: 'end' } } },
  { name: 'top-level-backslash', html: `<p>Before ${BS_INLINE} after</p>`, expect: 'Before ab after', drag: { start: { sel: '@root', text: 'Before' }, end: { sel: '@root', text: 'after', which: 'end' } } },
  { name: 'display-backslash', html: `<p>Start</p>${BS_DISPLAY}<p>End</p>`, expect: 'Start\n\nab\nEnd', drag: { start: { sel: '@root', text: 'Start' }, end: { sel: '@root', text: 'End', which: 'end' } } },
  { name: 'smallint', html: `<p>Before ${SMALLINT} after</p>`, expect: 'Before \u222b after', drag: { start: { sel: '@root', text: 'Before' }, end: { sel: '@root', text: 'after', which: 'end' } } },
  { name: 'pmb', html: `<p>Before ${PMB} after</p>`, expect: 'Before x after', drag: { start: { sel: '@root', text: 'Before' }, end: { sel: '@root', text: 'after', which: 'end' } } },
  { name: 'fcolorbox', html: `<p>Before ${FCOLOR} after</p>`, expect: 'Before x after', drag: { start: { sel: '@root', text: 'Before' }, end: { sel: '@root', text: 'after', which: 'end' } } },
  { name: 'default-trust-href', html: `<p>Before ${HREF} after</p>`, expect: 'Before \\href after', drag: { start: { sel: '@root', text: 'Before' }, end: { sel: '@root', text: 'after', which: 'end' } } },
  { name: 'default-trust-includegraphics', html: `<p>Before ${INCLUDE} after</p>`, expect: 'Before \\includegraphics after', drag: { start: { sel: '@root', text: 'Before' }, end: { sel: '@root', text: 'after', which: 'end' } } },
  { name: 'strong', html: `<p><strong>See ${X2} end</strong></p>`, expect: 'See x2 end', drag: { start: { sel: '@root', text: 'See' }, end: { sel: '@root', text: 'end', which: 'end' } } },
  { name: 'em-and-del', html: `<p><em>a ${X2}</em> <del>b</del></p>`, expect: 'a x2 b', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'link', html: `<p>See <a href="https://example.invalid/page">${X2}</a> tail</p>`, expect: 'See x2 tail', drag: { start: { sel: '@root', text: 'See' }, end: { sel: '@root', text: 'tail', which: 'end' } } },
  { name: 'blockquote', html: `<blockquote><p>a ${X2} end</p></blockquote>`, expect: 'a x2 end', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'end', which: 'end' } } },
  { name: 'display-in-blockquote', html: `<blockquote><p>a</p>${X2D}<p>b</p></blockquote>`, expect: 'a\n\nx2\nb', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'math-fence-shape', html: `<p>Before</p>${X2D}<p>After</p>`, expect: 'Before\n\nx2\nAfter', drag: { start: { sel: '@root', text: 'Before' }, end: { sel: '@root', text: 'After', which: 'end' } } },
  { name: 'surrounding-whitespace', html: `<p> ${X2} </p>`, expect: { assistant: 'x2', markdown: ' x2 ' }, select: { kind: 'contents', sel: '@root' } },
  { name: 'partial-superscript', html: `<p>See ${X2} here</p>`, expect: '2', select: { kind: 'text', sel: '@root .katex-html', text: '2' } },
  { name: 'partial-x', html: `<p>See ${X2} here</p>`, expect: 'x', select: { kind: 'text', sel: '@root .katex-html', text: 'x' } },
  { name: 'display-p', html: `${X2D}<p>b</p>`, expect: 'x2\nb', drag: { start: { sel: '@root .katex-display .katex-html', text: 'x2' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'p-display', html: `<p>a</p>${X2D}`, expect: 'a\n\nx2', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root .katex-display .katex-html', text: 'x2', which: 'end' } } },
  { name: 'display-heading', html: `${X2D}<h2>b</h2>`, expect: 'x2\nb', drag: { start: { sel: '@root .katex-display .katex-html', text: 'x2' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'display-list', html: `${X2D}<ul><li>b</li><li>c</li></ul>`, expect: 'x2\nb\nc', drag: { start: { sel: '@root .katex-display .katex-html', text: 'x2' }, end: { sel: '@root', text: 'c', which: 'end' } } },
  { name: 'display-blockquote', html: `${X2D}<blockquote><p>b</p></blockquote>`, expect: 'x2\nb', drag: { start: { sel: '@root .katex-display .katex-html', text: 'x2' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'display-table', html: `${X2D}<table><tbody><tr><td>b</td></tr></tbody></table>`, expect: 'x2\nb', drag: { start: { sel: '@root .katex-display .katex-html', text: 'x2' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'display-pre', html: `${X2D}<pre><code>b</code></pre>`, expect: 'x2\nb', drag: { start: { sel: '@root .katex-display .katex-html', text: 'x2' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'heading-display', html: `<h2>a</h2>${X2D}<p>b</p>`, expect: 'a\nx2\nb', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'list-display', html: `<ul><li>a</li></ul>${X2D}<p>b</p>`, expect: 'a\nx2\nb', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'table-display', html: `<table><tbody><tr><td>a</td></tr></tbody></table>${X2D}<p>b</p>`, expect: 'a\nx2\nb', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'blockquote-display', html: `<blockquote><p>a</p></blockquote>${X2D}<p>b</p>`, expect: 'a\n\nx2\nb', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'p-display-list', html: `<p>a</p>${X2D}<ul><li>b</li></ul>`, expect: 'a\n\nx2\nb', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'blockquote-p-display-p', html: `<blockquote><p>a</p>${X2D}<p>b</p></blockquote>`, expect: 'a\n\nx2\nb', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'tight-list-display', html: `<ul><li>a ${X2}</li></ul>${X2D}<p>b</p>`, expect: 'a x2\nx2\nb', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'root-newline-top', html: `<p>a ${X2} end</p>\n<p>b</p>`, expect: 'a x2 end\n\nb', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'streaming-frozen-tail', html: `<p>frozen1</p>\n<p>frozen2</p>\n<p>tail ${X2}</p>`, expect: 'frozen1\n\nfrozen2\n\ntail x2', drag: { start: { sel: '@root', text: 'frozen1' }, end: { sel: '@root p:last-child .katex-html', text: '2', which: 'end' } } },
  { name: 'footnote-newline', html: `<p>a ${X2}</p>\n<section data-footnotes class="footnotes"><h2>Footnotes</h2><ol><li>foot</li></ol></section>`, expect: 'a x2\n\nFootnotes\nfoot', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'foot', which: 'end' } } },
  { name: 'loose-list', html: `<ul><li>\n<p>a ${X2}</p>\n</li><li>\n<p>b</p>\n</li></ul>`, expect: 'a x2\n\nb', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'blockquote-root-newlines', html: `<blockquote>\n<p>a ${X2}</p>\n<p>b</p>\n</blockquote>`, expect: 'a x2\n\nb', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'nested-blockquote-list', html: `<blockquote>\n<ul><li>\n<p>a ${X2}</p>\n</li><li>\n<p>b</p>\n</li></ul>\n</blockquote>`, expect: 'a x2\n\nb', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'heading-paragraph-root-newline', html: `<h2>a</h2>\n<p>${X2} b</p>`, expect: 'a\nx2 b', drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  // Accepted simplified structural-edge goldens (scripted edge probes; math fixtures need no native parity).
  { name: 'edge-middle-empty-cell', html: `<table><tbody><tr><td>a</td><td></td><td>${X2}</td></tr></tbody></table>`, expect: 'a\tx2', select: { kind: 'contents', sel: '@root' } },
  { name: 'edge-trailing-empty-row', html: `<table><tbody><tr><td>${X2}</td></tr><tr><td></td><td></td></tr></tbody></table>`, expect: 'x2', select: { kind: 'contents', sel: '@root' } },
  { name: 'edge-trailing-br-run', html: `<p>a ${X2}<br>\n<br>\n</p>`, expect: 'a x2', select: { kind: 'contents', sel: '@root' } },
  { name: 'edge-empty-li-edges', html: `<ul><li></li><li>a ${X2}</li><li></li></ul>`, expect: 'a x2', select: { kind: 'contents', sel: '@root' } },
  { name: 'edge-trailing-hr', html: `<p>a ${X2}</p><hr>`, expect: 'a x2', select: { kind: 'contents', sel: '@root' } },
  { name: 'edge-leading-br', html: `<p><br>\n${X2} b</p>`, expect: 'x2 b', select: { kind: 'contents', sel: '@root' } },
  { name: 'edge-double-internal-br', html: `<p>a<br>\n<br>\n${X2}</p>`, expect: 'a\n\nx2', select: { kind: 'contents', sel: '@root' } },
  { name: 'edge-block-change-wins-br', html: `<p>a</p><p><br>\n${X2}</p>`, expect: 'a\n\nx2', select: { kind: 'contents', sel: '@root' } },
  { name: 'edge-leading-empty-cell', html: `<table><tbody><tr><td></td><td>${X2}</td></tr></tbody></table>`, expect: 'x2', select: { kind: 'contents', sel: '@root' } },
  { name: 'edge-table-scroll', html: `<div class="_tableScroll_1ypvv_192"><table><tbody><tr><td>a</td><td>${X2}</td></tr><tr><td>c</td><td>d</td></tr></tbody></table></div>`, expect: 'a\tx2\nc\td', select: { kind: 'contents', sel: '@root' } },
  { name: 'edge-table-empty-cell-and-row', html: `<table><tbody><tr><td>a</td><td></td><td>${X2}</td></tr><tr><td></td><td>d</td><td></td></tr></tbody></table>`, expect: 'a\tx2\nd', select: { kind: 'contents', sel: '@root' } },
  { name: 'edge-table-scroll-trailing-empty-row', html: `<div class="_tableScroll_1ypvv_192"><table><tbody><tr><td>${X2}</td></tr><tr><td></td></tr></tbody></table></div>`, expect: 'x2', select: { kind: 'contents', sel: '@root' } },
  // Non-math fixtures keep the exact native quote (assistant trims; Markdown does not).
  { name: 'native-top-paragraphs', html: `<p>a</p>\n<p>b</p>`, expect: { native: true }, drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'native-tight-list', html: `<ul><li>a</li><li>b</li></ul>`, expect: { native: true }, drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'native-table', html: `<table><tbody><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></tbody></table>`, expect: { native: true }, drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'd', which: 'end' } } },
  { name: 'native-blockquote', html: `<blockquote>\n<p>a</p>\n<p>b</p>\n</blockquote>`, expect: { native: true }, drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
  { name: 'native-heading-paragraph', html: `<h2>a</h2>\n<p>b</p>`, expect: { native: true }, drag: { start: { sel: '@root', text: 'a' }, end: { sel: '@root', text: 'b', which: 'end' } } },
];

// Math allowlist violations (UC-029). Every case is wrapped with visible prose and a real selection.
const MATH_NEGATIVES = [
  ['katex-error plain', '<span class="katex-error" title="ParseError">\\bad</span>'],
  ['katex-error styled', '<span class="katex-error" style="color:#cc0000" title="ParseError">x</span>'],
  ['katex missing mathml', PX2.open + PX2.html + PX2.close],
  ['katex missing html', PX2.open + PX2.mathml + PX2.close],
  ['katex reversed wrappers', PX2.open + PX2.html + PX2.mathml + PX2.close],
  ['katex whitespace child before mathml', PX2.open + '\n' + PX2.mathml + PX2.html + PX2.close],
  ['katex whitespace child between wrappers', PX2.open + PX2.mathml + '\n' + PX2.html + PX2.close],
  ['katex whitespace child after html', PX2.open + PX2.mathml + PX2.html + '\n' + PX2.close],
  ['katex comment child', PX2.open + '<!--x-->' + PX2.mathml + PX2.html + PX2.close],
  ['katex extra element child', PX2.open + PX2.mathml + PX2.html + '<span></span>' + PX2.close],
  ['katex extra attribute id', X2.replace('<span class="katex">', '<span class="katex" id="x">')],
  ['katex extra class token', X2.replace('<span class="katex">', '<span class="katex extra">')],
  ['katex root style attribute', X2.replace('<span class="katex">', '<span class="katex" style="color:red">')],
  ['katex-mathml extra class', X2.replace('<span class="katex-mathml">', '<span class="katex-mathml extra">')],
  ['katex-mathml extra attribute', X2.replace('<span class="katex-mathml">', '<span class="katex-mathml" data-x="1">')],
  ['katex-mathml extra element child', X2.replace('</math></span><span class="katex-html"', '</math><span></span></span><span class="katex-html"')],
  ['katex-mathml extra whitespace child', X2.replace('<span class="katex-mathml"><math', '<span class="katex-mathml">\n<math')],
  ['katex-mathml missing math', X2.replace(/<math xmlns="http:\/\/www\.w3\.org\/1998\/Math\/MathML">[\s\S]*?<\/math>/, '')],
  ['katex-mathml two math children', X2.replace('<math xmlns="http://www.w3.org/1998/Math/MathML">', '<math xmlns="http://www.w3.org/1998/Math/MathML"></math><math xmlns="http://www.w3.org/1998/Math/MathML">')],
  ['math missing xmlns', X2.replace(' xmlns="http://www.w3.org/1998/Math/MathML"', '')],
  ['math wrong xmlns', X2.replace('xmlns="http://www.w3.org/1998/Math/MathML"', 'xmlns="http://example.invalid/ns"')],
  ['math display inline', X2.replace('<math xmlns="http://www.w3.org/1998/Math/MathML">', '<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline">')],
  ['math extra attribute', X2.replace('<math xmlns="http://www.w3.org/1998/Math/MathML">', '<math xmlns="http://www.w3.org/1998/Math/MathML" id="x">')],
  ['mathml unlisted element mglyph', X2.replace('<mi>x</mi>', '<mglyph src="x"></mglyph>')],
  ['mathml nested math', X2.replace('<mi>x</mi>', '<mi>x<math></math></mi>')],
  ['mathml role attribute', X2.replace('<mi>x</mi>', '<mi role="img">x</mi>')],
  ['mathml class attribute', X2.replace('<mi>x</mi>', '<mi class="x">x</mi>')],
  ['mathml event handler', X2.replace('<mi>x</mi>', '<mi onclick="void 0">x</mi>')],
  ['mathml href attribute', X2.replace('<mi>x</mi>', '<mi href="https://example.invalid/x">x</mi>')],
  ['mathml alt attribute', X2.replace('<mi>x</mi>', '<mi alt="x">x</mi>')],
  ['mathml style on mi', X2.replace('<mi>x</mi>', '<mi style="color: red;">x</mi>')],
  ['annotation wrong encoding', X2.replace('encoding="application/x-tex"', 'encoding="text/plain"')],
  ['annotation missing encoding', X2.replace(' encoding="application/x-tex"', '')],
  ['annotation extra attribute', X2.replace('<annotation encoding="application/x-tex">', '<annotation encoding="application/x-tex" data-x="1">')],
  ['annotation element child', X2.replace('>x^2</annotation>', '><mi>x</mi></annotation>')],
  ['mspace wrong linebreak value', NEWLINE.replace('linebreak="newline"', 'linebreak="always"')],
  ['mspace linebreak wrong element', NEWLINE.replace('<mi>a</mi>', '<mi linebreak="newline">a</mi>')],
  ['mo wrong largeop value', SMALLINT.replace('largeop="false"', 'largeop="true"')],
  ['largeop wrong element', X2.replace('<mi>x</mi>', '<mi largeop="false">x</mi>')],
  ['mstyle second declaration', PMB.replace('text-shadow: 0.02em 0.01em 0.04px;', 'text-shadow: 0.02em 0.01em 0.04px; color: red;')],
  ['mstyle wrong value', PMB.replace('text-shadow: 0.02em 0.01em 0.04px;', 'text-shadow: 0.1em 0.1em 0.1em;')],
  ['mstyle unlisted property', PMB.replace('text-shadow: 0.02em 0.01em 0.04px;', 'box-shadow: 0 0 0;')],
  ['mpadded second declaration', FCOLOR.replace('border: 0.04em solid red;', 'border: 0.04em solid red; background-color: blue;')],
  ['mpadded invalid length', FCOLOR.replace('border: 0.04em solid red;', 'border: 0.04 solid red;')],
  ['mpadded invalid color', FCOLOR.replace('border: 0.04em solid red;', 'border: 0.04em solid url(x);')],
  ['mpadded expression color', FCOLOR.replace('border: 0.04em solid red;', 'border: 0.04em solid expression(x);')],
  ['mpadded wrong property on mstyle', FCOLOR.replace('<mstyle scriptlevel="0" displaystyle="false">', '<mstyle style="border: 0.04em solid red;" scriptlevel="0" displaystyle="false">')],
  ['katex-html missing aria-hidden', X2.replace(' aria-hidden="true"', '')],
  ['katex-html aria-hidden false', X2.replace('aria-hidden="true"', 'aria-hidden="false"')],
  ['katex-html extra attribute', X2.replace('<span class="katex-html" aria-hidden="true">', '<span class="katex-html" aria-hidden="true" id="x">')],
  ['katex-html extra class', X2.replace('<span class="katex-html" aria-hidden="true">', '<span class="katex-html extra" aria-hidden="true">')],
  ['katex-html style unlisted property', X2.replace('<span class="katex-html" aria-hidden="true">', '<span class="katex-html" aria-hidden="true" style="display:block">')],
  ['katex-html span style second declaration', X2.replace('height: 0.8141em;', 'height: 0.8141em; background: red;')],
  ['katex-html span style invalid length', X2.replace('height: 0.8141em;', 'height: calc(1em);')],
  ['katex-html span style keyword wrong', X2.replace('height: 0.8141em;', 'height: 0.8141em; position: absolute;')],
  ['katex-html span style border-style wrong', X2.replace('height: 0.8141em;', 'height: 0.8141em; border-style: dashed;')],
  ['katex-html span style too many lengths', X2.replace('height: 0.8141em;', 'margin: 1em 1em 1em 1em 1em;')],
  ['katex-html span style color invalid', X2.replace('height: 0.8141em;', 'color: expression(x);')],
  ['katex-html span style text-shadow wrong', X2.replace('height: 0.8141em;', 'text-shadow: 0 0;')],
  ['katex-html unlisted element div', PX2.open + PX2.mathml + PX2.html.replace(/<\/span>$/, '<div>x</div></span>') + PX2.close],
  ['katex-html img child', PX2.open + PX2.mathml + PX2.html.replace(/<\/span>$/, IMG + '</span>') + PX2.close],
  ['katex-html anchor child', PX2.open + PX2.mathml + PX2.html.replace(/<\/span>$/, '<a href="https://example.invalid">x</a></span>') + PX2.close],
  ['katex-html button child', PX2.open + PX2.mathml + PX2.html.replace(/<\/span>$/, '<button type="button">x</button></span>') + PX2.close],
  ['katex-html aria-hidden child', PX2.open + PX2.mathml + PX2.html.replace(/<\/span>$/, '<span aria-hidden="true">x</span></span>') + PX2.close],
  ['katex-html role child', PX2.open + PX2.mathml + PX2.html.replace(/<\/span>$/, '<span role="img">x</span></span>') + PX2.close],
  ['katex-html reserved class child', PX2.open + PX2.mathml + PX2.html.replace(/<\/span>$/, '<span class="katex">x</span></span>') + PX2.close],
  ['math svg use child', SQRT.replace('</svg>', '<use href="#x"></use></svg>')],
  ['math svg text child', SQRT.replace('</svg>', '<text>x</text></svg>')],
  ['math svg role attribute', SQRT.replace('<svg xmlns="http://www.w3.org/2000/svg"', '<svg role="img" xmlns="http://www.w3.org/2000/svg"')],
  ['math svg aria-hidden attribute', SQRT.replace('<svg xmlns="http://www.w3.org/2000/svg"', '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg"')],
  ['math svg href attribute', SQRT.replace('<svg xmlns="http://www.w3.org/2000/svg"', '<svg href="https://example.invalid/x" xmlns="http://www.w3.org/2000/svg"')],
  ['math svg nested svg', SQRT.replace('</svg>', '<svg></svg></svg>')],
  ['math path role attribute', SQRT.replace('<path d=', '<path role="img" d=')],
  ['math path style invalid', SQRT.replace('<path d=', '<path style="display:block" d=')],
  ['katex-display extra child', `<span class="katex-display">${X2}<span></span></span>`],
  ['katex-display whitespace child', `<span class="katex-display"> \n ${X2}</span>`],
  ['katex-display missing katex', '<span class="katex-display"></span>'],
  ['katex-display wrong child', '<span class="katex-display"><span class="katex-error">x</span></span>'],
  ['katex-display extra class', X2D.replace('<span class="katex-display">', '<span class="katex-display extra">')],
  ['katex-display extra attribute', X2D.replace('<span class="katex-display">', '<span class="katex-display" style="display:block">')],
  // Valid math mixed with excluded controls must fail closed.
  ['valid math mixed with button', `${X2}<button type="button">Copy</button>`],
  ['valid math mixed with image', `${X2}${IMG}`],
  ['valid math mixed with svg', `${X2}${rawSvg('', shape)}`],
  ['valid math mixed with aria-hidden', `${X2}<span aria-hidden="true">hidden</span>`],
  ['valid math mixed with hidden', `${X2}<span hidden>hidden</span>`],
  ['valid math inside aria-hidden wrapper', `<span aria-hidden="true">${X2}</span>`],
  ['ref-chip text only', '<span data-ref-chip="file">ref text</span>'],
  ['nested ref-chip span', '<span data-ref-chip="file"><span>ref text</span></span>'],
  ['math inside ref-chip ancestor', `<span data-ref-chip="file">${X2}</span>`],
  ['math mixed with ref-chip span', `${X2}<span data-ref-chip="file">ref</span>`],
  ['form text only', '<form><span>form text</span></form>'],
  ['math inside form ancestor', `<form>${X2}</form>`],
  ['math mixed with form element', `${X2}<form><span>form text</span></form>`],
  ['math mixed with form-only text', `<form><span>${X2}</span></form>`],
];

// Chip allowlist violations (UC-029). Every case is wrapped with visible prose and selected natively.
const VALID_CODE = codeChip('label');
const VALID_LINK = linkChip('label');
const CHIP_NEGATIVES = [
  ['ordinary button', '<button type="button">Plain</button>'],
  ['code toolbar', '<div data-code-block-banner>TypeScript <button type="button">Copy</button></div><pre><code>const alpha = 1;</code></pre>'],
  ['code toolbar chip classes', '<button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t" data-code-block-banner>Copy</button>'],
  ['image chip button', `<button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t">${IMG}label</button>`],
  ['button wrapped image', `<button type="button">${IMG}</button>`],
  ['image only link', `<a href="https://example.invalid/img">${IMG}</a>`],
  ['glyph image only link', `<a href="https://example.invalid/img">${iconX3}${IMG}</a>`],
  ['reference chip', '<button type="button" data-ref-chip="file">src/app.ts</button>'],
  ['reference chip chip classes', `<button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t" data-ref-chip="file">${iconX3}src/app.ts</button>`],
  ['form controls', '<form><input value="x"><select><option>x</option></select><textarea>x</textarea><button type="button">Submit</button></form>'],
  ['other svg', rawSvg('', shape)],
  ['other aria-hidden node', '<span aria-hidden="true">hidden</span>'],
  ['hidden node', '<span hidden>hidden</span>'],
  ['aria-hidden wrapper around valid chip', `<span aria-hidden="true">${VALID_LINK}</span>`],
  ['hidden wrapper around valid chip', `<span hidden>${VALID_LINK}</span>`],
  ['form ancestor around valid chip', `<form>${VALID_LINK}</form>`],
  ['anchor ancestor around valid chip', `<a href="https://example.invalid">${VALID_LINK}</a>`],
  ['valid chip mixed with button', `${VALID_LINK}<button type="button">Copy</button>`],
  ['valid chip mixed with image', `${VALID_LINK}${IMG}`],
  ['valid chip mixed with svg', `${VALID_LINK}${rawSvg('', shape)}`],
  ['valid chip mixed with aria-hidden', `${VALID_LINK}<span aria-hidden="true">hidden</span>`],
  ['valid chip mixed with hidden', `${VALID_LINK}<span hidden>hidden</span>`],
  ['valid chip mixed with input', `${VALID_LINK}<input value="x">`],
  ['valid code chip mixed with button', `${VALID_CODE}<button type="button">Copy</button>`],
  ['code wrapper attribute', codeChip('label', { codeAttrs: ' data-x="1"' })],
  ['code wrapper extra text', `<code>${codeButton('label')} </code>`],
  ['code wrapper extra element', `<code>${codeButton('label')}<span></span></code>`],
  ['code wrapper extra comment', `<code>${codeButton('label')}<!--x--></code>`],
  ['code button missing aria-label', VALID_CODE.replace(' aria-label="src/app.ts"', '')],
  ['code button empty aria-label', VALID_CODE.replace('aria-label="src/app.ts"', 'aria-label=""')],
  ['code button missing title', VALID_CODE.replace(' title="src/app.ts"', '')],
  ['code button empty title', VALID_CODE.replace('title="src/app.ts"', 'title=""')],
  ['code button wrong type', VALID_CODE.replace('type="button"', 'type="submit"')],
  ['code button missing type', VALID_CODE.replace(' type="button"', '')],
  ['code button extra style', codeChip('label', { attrs: ' style="color:red"' })],
  ['code button extra role', codeChip('label', { attrs: ' role="button"' })],
  ['code button extra onclick', codeChip('label', { attrs: ' onclick="void 0"' })],
  ['code button data-ref-chip', codeChip('label', { attrs: ' data-ref-chip="file"' })],
  ['code class wrong token', codeChip('label', { attrs: '' }).replace('class="_fileMention_1ypvv_85"', 'class="_fileMention_1ypvv_84"')],
  ['code class extra token', codeChip('label').replace('class="_fileMention_1ypvv_85"', 'class="_fileMention_1ypvv_85 extra"')],
  ['code class missing', VALID_CODE.replace(' class="_fileMention_1ypvv_85"', '')],
  ['code icon missing', `<code><button type="button" class="_fileMention_1ypvv_85" title="src/app.ts" aria-label="src/app.ts">label</button></code>`],
  ['code icon wrapped', `<code><button type="button" class="_fileMention_1ypvv_85" title="src/app.ts" aria-label="src/app.ts"><span>${iconX3}</span>label</button></code>`],
  ['code icon wrong class', VALID_CODE.replace('class="_linkIcon_1ypvv_94"', 'class="_linkIcon_1ypvv_95"')],
  ['code icon missing aria-hidden', VALID_CODE.replace(' aria-hidden="true"', '')],
  ['code icon aria-hidden false', VALID_CODE.replace('aria-hidden="true"', 'aria-hidden="false"')],
  ['code icon extra role', codeChip('label', { icon: iconX3.replace('aria-hidden="true"', 'aria-hidden="true" role="img"') })],
  ['code icon extra tabindex', codeChip('label', { icon: iconX3.replace('aria-hidden="true"', 'aria-hidden="true" tabindex="0"') })],
  ['code icon extra style', codeChip('label', { icon: iconX3.replace('aria-hidden="true"', 'aria-hidden="true" style="color:red"') })],
  ['code icon extra onclick', codeChip('label', { icon: iconX3.replace('aria-hidden="true"', 'aria-hidden="true" onclick="void 0"') })],
  ['code icon extra attribute', codeChip('label', { icon: iconX3.replace('aria-hidden="true"', 'aria-hidden="true" focusable="false"') })],
  ['code icon use child', codeChip('label', { icon: rawSvg('class="_linkIcon_1ypvv_94" aria-hidden="true"', '<use href="#x"></use>') })],
  ['code icon title child', codeChip('label', { icon: rawSvg('class="_linkIcon_1ypvv_94" aria-hidden="true"', '<title>icon</title>' + shape) })],
  ['code icon image child', codeChip('label', { icon: rawSvg('class="_linkIcon_1ypvv_94" aria-hidden="true"', '<image href="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"></image>') })],
  ['code icon foreignObject child', codeChip('label', { icon: rawSvg('class="_linkIcon_1ypvv_94" aria-hidden="true"', '<foreignObject><span>foreign</span></foreignObject>') })],
  ['code icon text child', codeChip('label', { icon: rawSvg('class="_linkIcon_1ypvv_94" aria-hidden="true"', '<text>icon</text>') })],
  ['code icon script child', codeChip('label', { icon: rawSvg('class="_linkIcon_1ypvv_94" aria-hidden="true"', '<script>void 0</script>') })],
  ['code icon style child', codeChip('label', { icon: rawSvg('class="_linkIcon_1ypvv_94" aria-hidden="true"', '<style>path{fill:red}</style>') })],
  ['code icon nested svg', codeChip('label', { icon: rawSvg('class="_linkIcon_1ypvv_94" aria-hidden="true"', '<svg><path d="M0 0H4"></path></svg>') })],
  ['code icon nested g', codeChip('label', { icon: rawSvg('class="_linkIcon_1ypvv_94" aria-hidden="true"', '<g><g>' + shape + '</g></g>') })],
  ['code icon nonempty text', codeChip('label', { icon: rawSvg('class="_linkIcon_1ypvv_94" aria-hidden="true"', 'icon' + shape) })],
  ['code icon non-leading text', `<code><button type="button" class="_fileMention_1ypvv_85" title="src/app.ts" aria-label="src/app.ts">x${iconX3}label</button></code>`],
  ['code label element', `<code><button type="button" class="_fileMention_1ypvv_85" title="src/app.ts" aria-label="src/app.ts">${iconX3}<strong>label</strong></button></code>`],
  ['code icon only', `<code><button type="button" class="_fileMention_1ypvv_85" title="src/app.ts" aria-label="src/app.ts">${iconX3}</button></code>`],
  ['code button outside code', codeButton('label')],
  ['link class missing token', VALID_LINK.replace('class="_fileMention_1ypvv_85 _fileLink_1ypvv_59"', 'class="_fileMention_1ypvv_85"')],
  ['link class wrong token', VALID_LINK.replace('_fileLink_1ypvv_59', '_fileLink_1ypvv_60')],
  ['link class extra token', VALID_LINK.replace('class="_fileMention_1ypvv_85 _fileLink_1ypvv_59"', 'class="_fileMention_1ypvv_85 _fileLink_1ypvv_59 extra"')],
  ['link class duplicate token', VALID_LINK.replace('class="_fileMention_1ypvv_85 _fileLink_1ypvv_59"', 'class="_fileMention_1ypvv_85 _fileMention_1ypvv_85"')],
  ['link class prefix token', VALID_LINK.replace('class="_fileMention_1ypvv_85 _fileLink_1ypvv_59"', 'class="x_fileMention_1ypvv_85 _fileLink_1ypvv_59"')],
  ['link missing title', VALID_LINK.replace(' title="docs/guide.md"', '')],
  ['link empty title', VALID_LINK.replace('title="docs/guide.md"', 'title=""')],
  ['link extra aria-label', linkButton('label', { attrs: ' aria-label="label"' })],
  ['link extra button attribute', linkButton('label', { attrs: ' id="x"' })],
  ['link extra style', linkButton('label', { attrs: ' style="color:red"' })],
  ['link extra role', linkButton('label', { attrs: ' role="button"' })],
  ['link extra onclick', linkButton('label', { attrs: ' onclick="void 0"' })],
  ['link data-ref-chip', linkButton('label', { attrs: ' data-ref-chip="file"' })],
  ['link inside code', `<code>${VALID_LINK}</code>`],
  ['link label span child', VALID_LINK.replace('label</button>', '<span>label</span></button>')],
  ['link label u child', VALID_LINK.replace('label</button>', '<u>label</u></button>')],
  ['link label img child', VALID_LINK.replace('label</button>', IMG + 'label</button>')],
  ['link label anchor child', VALID_LINK.replace('label</button>', '<a href="https://example.invalid">label</a></button>')],
  ['link label input child', VALID_LINK.replace('label</button>', '<input value="x">label</button>')],
  ['link label svg child', VALID_LINK.replace('label</button>', rawSvg('', shape) + 'label</button>')],
  ['link label strong attribute', VALID_LINK.replace('label</button>', '<strong class="x">label</strong></button>')],
  ['link label strong nested anchor', VALID_LINK.replace('label</button>', '<strong><a href="https://example.invalid">label</a></strong></button>')],
  ['link label code attribute', VALID_LINK.replace('label</button>', '<code class="x">label</code></button>')],
  ['link label code element child', VALID_LINK.replace('label</button>', '<code><strong>label</strong></code></button>')],
  ['link label br attribute', VALID_LINK.replace('label</button>', 'label<br class="x"></button>')],
  ['link label del attribute', VALID_LINK.replace('label</button>', '<del class="x">label</del></button>')],
  ['link label comment', VALID_LINK.replace('label</button>', '<!--x-->label</button>')],
  ['link label katex display', VALID_LINK.replace('label</button>', `label${X2D}</button>`)],
  ['link label malformed katex', VALID_LINK.replace('label</button>', `label${SQRT.replace('</span><span class="katex-html"', ' <!--x--><span class="katex-html"')}</button>`)],
  ['link label malformed katex strong', VALID_LINK.replace('label</button>', `label<strong>${SQRT.replace('class="katex"', 'class="katex extra"')}</strong></button>`)],
  ['link icon only', VALID_LINK.replace('label</button>', '</button>')],
  ['code label whitespace only', codeChip('   ')],
  ['link label whitespace only', linkChip('   ')],
  ['standalone ref-chip span', '<span data-ref-chip="file">src/app.ts</span>'],
  ['nested ref-chip span', '<span data-ref-chip="file"><span>src/app.ts</span></span>'],
  ['ref-chip ancestor around valid chip', `<span data-ref-chip="file">${VALID_LINK}</span>`],
  ['ref-chip mixed with valid chip', `${VALID_LINK}<span data-ref-chip="file">ref</span>`],
  ['form text only', '<form><span>form text</span></form>'],
  ['form mixed with valid chip', `${VALID_LINK}<form><span>form text</span></form>`],
  ['form ancestor around valid math', `<form>${X2}</form>`],
  ['ref-chip ancestor around valid math', `<span data-ref-chip="file">${X2}</span>`],
  ['valid math mixed with ref-chip span', `${X2}<span data-ref-chip="file">ref</span>`],
  ['valid math mixed with form', `${X2}<form><span>form text</span></form>`],
];

const CSS = `:root{--dsw-font-family:system-ui;--dsw-alias-bg-base:#fff;--dsw-alias-bg-overlay:#fff;--dsw-alias-label-primary:#132039;--dsw-alias-brand-primary:#14556e;--dsw-alias-label-secondary:#30455d;--dsw-alias-border-l2:#ccd3dd;--dsw-alias-bg-layer-1:#f7f8fa;--dsw-alias-bg-layer-2:#eef2f6;--dsw-alias-state-error-primary:#c00}
*{box-sizing:border-box}html,body{margin:0;height:100%;font:14px/1.4 system-ui;background:#fff}#shell{display:grid;grid-template-columns:minmax(0,1fr) 480px;height:100vh;position:relative;overflow:hidden}
main{padding:40px 20px;overflow:auto;min-width:0}aside[data-rightbar-col]{grid-column:2;grid-row:1;min-width:0;height:100vh;overflow:hidden;border-left:1px solid #ccc;background:#fff;position:relative}
aside [data-sidebar-right-session]{height:100%}aside [data-sidebar-right-panel]{height:100%}section[data-dockkit-pane],section[data-dockkit-float]{height:100%;display:flex;flex-direction:column;min-height:0;margin:0}
[role=tab]{flex:0 0 auto;height:32px;line-height:32px;padding:0 8px;border-bottom:1px solid #ddd}div[data-dockkit-float-title]{flex:0 0 auto;padding:4px 8px;border-bottom:1px solid #ddd}
div[data-sidebar-right-tab][data-sidebar-right-occurrence]{flex:1;min-height:0;display:flex;flex-direction:column}div[data-sidebar-right-tab][data-sidebar-right-occurrence]>[data-textpreview-url]{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}div[data-textpreview-url]>div:first-child{flex:0 0 auto}
[data-textpreview-body]{flex:1;min-height:0;position:relative;overflow:auto}[data-shell-overlay]{position:absolute;inset:0;pointer-events:none;z-index:10}[data-shell-overlay]>*{pointer-events:auto}
#dock-A{min-height:90px;border-top:1px solid #ddd;padding:8px}pre{white-space:pre-wrap;margin:0;padding:8px}button{font:inherit;text-align:left}
[data-code-block-content] code{display:block;counter-reset:line;white-space:normal}.line{display:block;position:relative;padding-left:3ch;white-space:pre-wrap;counter-increment:line}.line::before{position:absolute;left:0;content:counter(line);user-select:none}
[data-document-zoom-scrollport]{width:280px;height:180px;overflow:auto}[data-pdf-preview]{display:flex;flex-direction:column;gap:8px}[data-document-zoom-surface]{position:relative;height:58px}
[data-document-zoom-surface] > canvas,[data-pdf-text]{position:absolute;inset:0;width:100%;height:100%}[data-pdf-text],.textLayer{overflow:clip}.textLayer{height:100%;white-space:pre}.textLayer [role=presentation]{user-select:text}.textLayer .markedContent{display:contents}.endOfContent{position:absolute;user-select:none}
.katex-display{display:block;margin:1em 0;text-align:center}.katex-mathml{position:absolute;clip:rect(1px,1px,1px,1px);padding:0;border:0;height:1px;width:1px;overflow:hidden}.katex-html{white-space:nowrap}.katex svg{width:14px;height:14px;vertical-align:middle}`;

// Browser-side harness helper. This is serialized into the fixture page.
function installHelpers() {
  const $ = (selector) => {
    const el = document.querySelector(selector);
    if (!el) throw Error('missing ' + selector);
    return el;
  };
  const nodesOf = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let full = '';
    let node;
    while ((node = walker.nextNode())) {
      nodes.push({ node, start: full.length });
      full += node.data;
    }
    return { nodes, full };
  };
  const locate = (nodes, offset, end) => {
    if (end) {
      for (const { node, start } of nodes) {
        const stop = start + node.data.length;
        if (offset > start && offset <= stop) return { node, offset: offset - start };
      }
    } else {
      for (const { node, start } of nodes) {
        const stop = start + node.data.length;
        if (offset >= start && offset < stop) return { node, offset: offset - start };
      }
    }
    throw Error('text offset out of range: ' + offset);
  };
  const area = (r) => r && r.right > r.left && r.bottom > r.top && [r.left, r.top, r.right, r.bottom].every(Number.isFinite);
  const clipBounds = (start) => {
    let left = 0, top = 0, right = innerWidth, bottom = innerHeight;
    for (let el = start; el; el = el.parentElement) {
      const style = getComputedStyle(el);
      if (style.display !== 'contents' && (style.overflowX !== 'visible' || style.overflowY !== 'visible')) {
        const r = el.getBoundingClientRect();
        if (style.overflowX !== 'visible') { left = Math.max(left, r.left); right = Math.min(right, r.right); }
        if (style.overflowY !== 'visible') { top = Math.max(top, r.top); bottom = Math.min(bottom, r.bottom); }
      }
      if (style.position === 'fixed') break;
    }
    return { left, top, right, bottom };
  };
  const popupPosition = (anchor, size, viewport) => {
    const margin = 12;
    const left = Math.max(margin, Math.min((anchor.left + anchor.right - size.width) / 2, viewport.width - size.width - margin));
    const above = anchor.top - size.height - 8;
    const preferred = above >= margin ? above : anchor.bottom + 8;
    return { left, top: Math.max(margin, Math.min(preferred, viewport.height - size.height - margin)) };
  };
  const isScaffold = (text) => {
    if (text.data !== '\n' || !text.parentElement) return false;
    const parent = text.parentElement;
    return parent.namespaceURI === 'http://www.w3.org/1999/xhtml' && (parent.localName === 'blockquote' || parent.localName === 'li' || parent.matches('div._markdown_1ypvv_5'));
  };
  const anchorInfo = () => {
    const selection = getSelection();
    if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) {
      return { text: selection ? selection.toString() : '', empty: true, visible: null, textAnchor: null, range: null };
    }
    const range = selection.getRangeAt(0);
    const common = range.commonAncestorContainer;
    const startEl = common.nodeType === 1 ? common : common.parentElement;
    if (!startEl) return { text: selection.toString(), empty: true, visible: null, textAnchor: null, range: null };
    const clip = clipBounds(startEl);
    const rangeRect = range.getBoundingClientRect();
    const rect = { left: rangeRect.left, top: rangeRect.top, right: rangeRect.right, bottom: rangeRect.bottom, width: rangeRect.width, height: rangeRect.height };
    const intersects = (r) => r.width > 0 && r.height > 0 && r.right > clip.left && r.bottom > clip.top && r.left < clip.right && r.top < clip.bottom;
    let visible = null;
    if (clip.right > clip.left && clip.bottom > clip.top && [...range.getClientRects()].some(intersects)) {
      const candidate = { left: Math.max(clip.left, rect.left), top: Math.max(clip.top, rect.top), right: Math.min(clip.right, rect.right), bottom: Math.min(clip.bottom, rect.bottom) };
      if (area(candidate)) visible = candidate;
    }
    let union = null;
    let hit = false;
    let brSince = 0;
    const slice = document.createRange();
    const add = (text, from, to) => {
      if (from >= to) return;
      slice.setStart(text, from);
      slice.setEnd(text, to);
      for (const r of slice.getClientRects()) {
        union = union
          ? { left: Math.min(union.left, r.left), top: Math.min(union.top, r.top), right: Math.max(union.right, r.right), bottom: Math.max(union.bottom, r.bottom) }
          : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
        if (area(r) && r.right > clip.left && r.bottom > clip.top && r.left < clip.right && r.top < clip.bottom) hit = true;
      }
    };
    const walker = document.createTreeWalker(startEl, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
    });
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node;
        if (el.namespaceURI === 'http://www.w3.org/1999/xhtml' && el.localName === 'br' && range.intersectsNode(el)) brSince++;
        continue;
      }
      const text = node;
      if (text.parentElement && text.parentElement.closest('svg')) continue;
      if (text.parentElement && text.parentElement.closest('.katex-mathml')) continue;
      if (isScaffold(text)) continue;
      let from = text === range.startContainer ? range.startOffset : 0;
      const to = text === range.endContainer ? range.endOffset : text.length;
      if (from >= to) continue;
      if (brSince > 0 && text.data.startsWith('\n', from)) from++;
      if (from >= to) continue;
      let kept = false;
      if (text.parentElement && text.parentElement.closest('.katex-html')) {
        let run = from;
        for (let i = from; i < to; i++) {
          if (text.data.charCodeAt(i) !== 0x200b) continue;
          if (i > run) { add(text, run, i); kept = true; }
          run = i + 1;
        }
        if (to > run) { add(text, run, to); kept = true; }
      } else {
        add(text, from, to);
        kept = true;
      }
      if (kept) brSince = 0;
    }
    let textAnchor = null;
    if (union && hit) {
      const candidate = { left: Math.max(clip.left, union.left), top: Math.max(clip.top, union.top), right: Math.min(clip.right, union.right), bottom: Math.min(clip.bottom, union.bottom) };
      if (area(candidate)) textAnchor = candidate;
    }
    return {
      text: selection.toString(),
      range: rect,
      rangeRects: [...range.getClientRects()].map(r => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height })),
      visible,
      textAnchor,
      clip,
    };
  };
  window.__i006 = {
    settle() { return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))); },
    clear() { getSelection().removeAllRanges(); },
    points({ selector, text, occurrence = 0 }) {
      const { nodes, full } = nodesOf($(selector));
      let index = -1;
      for (let i = 0; i <= occurrence; i++) {
        index = full.indexOf(text, index + 1);
        if (index < 0) throw Error('points: missing text ' + JSON.stringify(text) + ' in ' + JSON.stringify(full.slice(0, 240)));
      }
      const at = (offset, side) => {
        for (const { node, start } of nodes) {
          const stop = start + node.data.length;
          if (offset >= start && offset < stop) {
            const range = document.createRange();
            range.setStart(node, offset - start);
            range.setEnd(node, offset - start + 1);
            const box = range.getClientRects()[0] || range.getBoundingClientRect();
            if (!box || !(box.width || box.height)) throw Error('points: zero rect at ' + offset);
            return { x: side === 'start' ? box.left + box.width * 0.25 : box.left + box.width * 0.75, y: box.top + box.height / 2, left: box.left, right: box.right };
          }
        }
        throw Error('points: offset out of range: ' + offset);
      };
      return { start: at(index, 'start'), end: at(index + text.length - 1, 'end') };
    },
    point({ selector, text, occurrence = 0, which = 'start' }) {
      const p = this.points({ selector, text, occurrence });
      const at = which === 'end' ? p.end : p.start;
      return { x: at.x, y: at.y };
    },
    selectText({ selector, text, occurrence = 0 }) {
      const root = $(selector);
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let seen = -1;
      let node;
      while ((node = walker.nextNode())) {
        const index = node.data.indexOf(text);
        if (index < 0) continue;
        seen++;
        if (seen !== occurrence) continue;
        getSelection().setBaseAndExtent(node, index, node, index + text.length);
        return;
      }
      throw Error('selectText: missing ' + JSON.stringify(text) + ' in ' + selector);
    },
    selectContents(selector) {
      const el = $(selector);
      getSelection().setBaseAndExtent(el, 0, el, el.childNodes.length);
    },
    selectCollapsed(selector, offset) {
      const { nodes } = nodesOf($(selector));
      const at = locate(nodes, offset, false);
      getSelection().setBaseAndExtent(at.node, at.offset, at.node, at.offset);
    },
    anchorInfo,
    popupInfo() {
      const info = anchorInfo();
      const popup = document.querySelector('.dic-selection');
      if (!popup) return { ...info, popup: null };
      const rect = popup.getBoundingClientRect();
      const button = popup.querySelector('button');
      const size = { width: rect.width, height: rect.height };
      const viewport = { width: innerWidth, height: innerHeight };
      const expectedFor = (anchor) => anchor ? popupPosition(anchor, size, viewport) : null;
      return {
        ...info,
        popup: {
          count: document.querySelectorAll('.dic-selection').length,
          buttonCount: popup.querySelectorAll('button').length,
          buttonText: button ? button.textContent : null,
          styleLeft: parseFloat(popup.style.left),
          styleTop: parseFloat(popup.style.top),
          rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
          expectedText: expectedFor(info.textAnchor),
          expectedVisible: expectedFor(info.visible),
          inViewport: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,
        },
      };
    },
    editorState() {
      const dialog = document.querySelector('[role=dialog]');
      if (!dialog) return null;
      return {
        title: dialog.querySelector('.dic-title')?.textContent ?? '',
        quote: dialog.querySelector('blockquote')?.textContent ?? null,
        source: dialog.querySelector('.dic-source')?.textContent ?? null,
        note: dialog.querySelector('#dic-comment-text')?.value ?? null,
        label: dialog.querySelector('.dic-label')?.textContent ?? null,
        hint: dialog.querySelector('.dic-hint')?.textContent ?? null,
        primary: dialog.querySelector('.dic-primary')?.textContent ?? null,
        buttons: [...dialog.querySelectorAll('button')].map((button) => button.textContent),
        ui: !!dialog.closest('[data-inline-comments-ui]'),
        scrim: !!dialog.closest('.dic-scrim[popover]'),
      };
    },
  };
}

function fixtureHostBody(React, createPortal, createRoot) {
  const host = window.fixture = { sessions: {}, slots: new Map(), effects: [], roots: [], imports: [], sends: [] };
  const requireThat = (ok, detail) => { if (!ok) throw Error('fixture: ' + detail); };
  const submit = (...args) => { host.sends.push(args.length); throw Error('No submit in fixture'); };
  const t = (key, args = {}) => host.strings[key].replace(/\{(\w+)\}/g, (_, k) => String(args[k]));
  const chars = (pieces) => pieces.flatMap((piece) => typeof piece === 'string' ? piece.split('') : [piece]);
  const clipboard = (cells) => cells.map((cell) => typeof cell === 'string' ? cell : cell.clipboardText).join('');
  const compact = (units) => units.reduce((parts, unit) => {
    if (typeof unit === 'string' && typeof parts.at(-1) === 'string') parts[parts.length - 1] += unit;
    else parts.push(unit);
    return parts;
  }, []);
  function session(id, seed) {
    let cells = chars(seed);
    let rev = 10;
    let phase = 'plain';
    let snap;
    let nextId = Math.max(0, ...cells.map((cell) => cell.occurrenceId || 0)) + 1;
    const writes = [];
    const listeners = new Set();
    const attachments = ['attachment:' + id];
    const snapshot = () => {
      const occurrences = [];
      let offset = 0;
      for (const unit of cells) {
        if (typeof unit === 'string') offset++;
        else {
          occurrences.push({ ...unit, offset, length: unit.clipboardText.length });
          offset += unit.clipboardText.length;
        }
      }
      return { draft: clipboard(cells), occurrences, draftRev: rev, phase, attachments };
    };
    const notify = () => { for (const listener of listeners) listener(); };
    const update = () => { ++rev; snap = snapshot(); notify(); };
    snap = snapshot();
    const write = (kind, value, span) => {
      const { start, end, draftRev } = span;
      const removed = cells.slice(start, end);
      const accepted = draftRev === rev && Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start <= end && end <= cells.length
        && (kind === 'text' || phase === 'plain' || phase === 'claimed');
      writes.push({ kind, value, span: { ...span }, target: clipboard(removed), targets: removed.filter((cell) => typeof cell !== 'string').map((cell) => cell.occurrenceId), accepted, beforeRev: rev, beforeCount: snap.occurrences.length });
      if (!accepted) return false;
      const next = kind === 'text' ? value.split('') : [{ ...value, occurrenceId: nextId++ }, ...(cells[end] === ' ' ? [] : [' '])];
      cells.splice(start, end - start, ...next);
      update();
      return true;
    };
    const inputActions = { insertText: (text, span) => write('text', text, span), send: submit, submit };
    const facade = { state: { getSnapshot: () => snap }, insertReference: (ref, span) => write('reference', ref, span), focus() {}, send: submit, submit };
    const scope = {
      sessionId: id,
      get(name) {
        requireThat(name === 'conversation', 'unexpected session capability ' + name);
        return { input: { for(target) { requireThat(target === scope, 'wrong scope'); return facade; } }, send: submit, submit };
      },
    };
    const nodes = new Map(['done', 'running'].map((status) => [id + '-' + status, { kind: 'assistant-step', data: { status, finalNode: { messageId: id + '-message', seq: 12.125 } } }]));
    const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
    return {
      scope, writes, read: () => snap, parts: () => compact(cells),
      props: { sessionId: id, t, inputActions, useChat: (selector) => selector({ nodes }), useInput: (selector) => selector(React.useSyncExternalStore(subscribe, () => snap)) },
    };
  }
  function FixtureChips({ sessionId, useInput }) {
    return useInput((state) => state.occurrences).map(({ source, ref, occurrenceId, label }) => React.createElement('button', {
      key: occurrenceId, type: 'button', 'data-fixture-chip': source, 'data-fixture-occurrence': occurrenceId,
      onClick: () => {
        const ok = host.source?.name === source && host.source.openReference({ sessionId }, { ref });
        host.chipActivation = { sessionId, ref, occurrenceId, ok };
      },
    }, label));
  }
  host.registration = () => ({ id: host.pluginId, source: host.source?.name, slots: [...host.slots.keys()], imports: host.imports, react: React.version });
  window.__ModuleLoader__ = {
    load({ id, factory }) {
      requireThat(id === '@local/dsh-inline-comments', 'wrong client id ' + id);
      host.pluginId = id;
      host.plugin = factory((name) => {
        requireThat(name === 'react', 'unexpected client import ' + name);
        host.imports.push(name);
        return React;
      });
    },
  };
  host.mount = ({ A = ['Draft before. '], B = ['B general feedback'] } = {}) => {
    requireThat(host.roots.length === 0, 'double mount');
    for (const [id, parts] of Object.entries({ A, B })) host.sessions[id] = session(id, parts);
    const info = (id) => ({ id, sessionId: id, cwd: '/fixture/project', cwdPath: '/fixture/project', workingDirectory: '/fixture/project', directory: '/fixture/project', root: '/fixture/project', worktreeRoot: '/fixture/project' });
    host.catalog = { byId: { A: info('A'), B: info('B') }, activeId: 'A' };
    host.plugin.apply({
      sessions: { scope: (id) => host.sessions[id]?.scope, list: { getSnapshot: () => host.catalog } },
      effect(setup) { host.effects.push(setup()); },
      locale: { bind: () => t, register(ns, dictionaries) { host.strings = dictionaries.en; return () => { host.strings = {}; }; } },
      inputTriggers: { registerSource(source) { requireThat(!host.source, 'duplicate source'); host.source = source; return () => { host.source = null; }; } },
      slots: {
        inject(name, setup) { host.effects.push(setup()); },
        register({ name, id }, view) {
          requireThat(!host.slots.has(name) && id === 'dsh-inline-comments', 'wrong slot registration');
          host.slots.set(name, view);
          return () => host.slots.delete(name);
        },
      },
      send: submit, submit,
    });
    const render = (name, el, props) => {
      const root = createRoot(el);
      const view = React.createElement(host.slots.get(name), props);
      root.render(name === 'conversation.input.dock'
        ? React.createElement(React.Fragment, null, view, createPortal(React.createElement(FixtureChips, props), el.parentElement))
        : view);
      host.roots.push(root);
    };
    render('shell.overlay', document.querySelector('[data-shell-overlay]'), { t });
    for (const id of ['A', 'B']) render('conversation.input.dock', document.querySelector('#dock-' + id), host.sessions[id].props);
  };
  host.dispose = () => {
    for (const off of host.effects.splice(0).reverse()) off();
    for (const root of host.roots.splice(0)) root.unmount();
    return { A: host.sessions.A.parts(), B: host.sessions.B.parts(), source: host.source?.name ?? null, slots: host.slots.size, roots: host.roots.length, sends: host.sends.length };
  };
}

const pane = ({ id, kind, content, float = false, url, label, title, marker }) => {
  const tab = `data-sidebar-right-tab="tab-${id}" data-sidebar-right-occurrence="occ-${id}"`;
  const head = float
    ? `<div data-dockkit-float-title><span ${tab}>${label}</span></div>`
    : `<div role="tab" aria-selected="true" data-dockkit-tab="tab-${id}"><span ${tab}>${label}</span></div>`;
  return `<div data-dockkit-host="${float ? 'float' : 'dock'}"><section id="${id}" data-dockkit-${float ? 'float' : 'pane'}="${id}" data-dockkit-content="tab-${id}">${head}<div ${tab}><div data-document-preview="${marker}" data-textpreview-url="${url}"><div><span data-textpreview-path data-path-label title="${title}">${label}</span></div><div data-textpreview-body>${content}</div></div></div></section></div>`;
};
const sidebar = (panes) => `<aside data-rightbar-col><div data-sidebar-right-session="A"><div data-sidebar-right-session="A" data-sidebar-right-panel="push" data-sidebar-right-open>${panes.join('')}</div></div></aside>`;
const markdownPane = ({ id, body, file = 'docs/review.md', label = 'review.md', kind = 'markdown', float = false, marker }) => pane({
  id, kind, float, marker: marker ?? PREVIEW + kind, url: `dsh-resource://file/session/A/${file}`, label, title: file,
  content: `<div data-document-markdown><div class="_markdown_1ypvv_5" id="${id}-root">${body}</div></div>`,
});
const codeBody = '<div data-code-preview><div data-line-numbers="true"><div data-code-block-banner>TypeScript <button type="button">Copy</button></div><div data-code-block-content><pre><code><span class="line">const <i>alpha</i> = 1;</span>\n<span class="line">  return <i>alpha</i> + 2;</span></code></pre></div></div></div>';
const plainBody = '<div data-textpreview-plain><pre data-textpreview-page="1"><div data-textpreview-line="1">prefix middle\n</div><div data-textpreview-line="2">  second tail\n</div></pre></div>';
const pdfFrame = (text) => `<section data-document-zoom-frame data-document-zoom-mode="fit-width" style="--document-zoom:1"><div data-document-zoom-scrollport><section data-pdf-preview><div data-pdf-page="1"><div data-document-zoom-surface><canvas role="img"></canvas><div data-pdf-text><div class="textLayer">${text}<div class="endOfContent"></div></div></div></div></div></section></div><button type="button">Zoom</button></section>`;
const docSlot = (name, inner) => `<div data-slot="${name}" style="display: contents">${inner}</div>`;
const officeBody = (inner) => `<div class="QRQHxG_body">${inner}</div>`;
const livePdfPane = ({ id, text, file = 'docs/report.pdf', kind = 'pdf', float = false }) => pane({
  id, kind, float, url: `dsh-resource://file/session/A/${file}`, label: file.split('/').pop(), title: file,
  marker: PREVIEW + kind,
  content: kind === 'pdf'
    ? docSlot('sidebar.right.tab.document', pdfFrame(text))
    : docSlot('sidebar.right.tab.document', officeBody(docSlot('sidebar.right.tab.document.office.pdf', pdfFrame(text)))),
});

const fixtureHtml = ({ assistant = '<p>Finished assistant passage.</p>', sidebarHtml = '' } = {}) => `<!doctype html><html lang="en"><meta charset="utf-8"><link rel="icon" href="data:,"><title>INT-005 I-006 fixture</title><style>${CSS}</style><div id="shell"><main data-conversation-content data-conversation-session="A"><section id="assistant-row" data-chat-flow-kind="assistant-step" data-chat-node-key="A-done"><div class="_markdown_1ypvv_5" id="assistant-markdown">${assistant}</div></section><section id="running-row" data-chat-flow-kind="assistant-step" data-chat-node-key="A-running"><div class="_markdown_1ypvv_5"><p>Streaming assistant passage.</p></div></section><section id="tool-row" data-chat-flow-kind="tool-call" data-chat-node-key="A-tool"><div class="_markdown_1ypvv_5"><p>Tool call passage.</p></div></section><div id="unowned"></div><div id="dock-A"></div></main><div hidden data-conversation-content data-conversation-session="B"><div id="dock-B"></div></div>${sidebarHtml}<div data-shell-overlay></div></div><script src="/fixture-host.js"></script><script src="/inline-comments.js"></script><script>fixture.mount({A:["Draft before. "]})</script></html>`;

const ALL_AUDIT = { pages: 0, requests: [], unexpected: [], failed: [], sockets: [], errors: [], console: [], sends: 0 };
let fixtureDeps;
let hostBundle;
let browser;
let browserPid;
let browserProfile;
let chromeVersion;
let reactVersion;
let reactDomVersion;
let playwrightVersion;

function installFixtureDeps() {
  const dir = mkdtempSync(join(tmpdir(), 'int005-i006-deps-'));
  const npm = spawnSync('npm', ['--prefix', dir, 'install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', 'react@19.2.8', 'react-dom@19.2.8'], {
    encoding: 'utf8',
    env: { ...process.env, npm_config_offline: 'true', npm_config_audit: 'false', npm_config_fund: 'false' },
  });
  assert.equal(npm.status, 0, 'offline fixture React install must succeed (isolated temp dir):\n' + npm.stdout + npm.stderr);
  const nodeModules = join(dir, 'node_modules');
  assert.equal(JSON.parse(readFileSync(join(nodeModules, 'react/package.json'), 'utf8')).version, '19.2.8');
  assert.equal(JSON.parse(readFileSync(join(nodeModules, 'react-dom/package.json'), 'utf8')).version, '19.2.8');
  return { dir, nodeModules, source: 'npm --offline --ignore-scripts into isolated mkdtemp' };
}

before(async () => {
  assert.equal(resolve(ROOT), process.cwd(), 'runner must be executed from the INT-005 worktree root');
  fixtureDeps = installFixtureDeps();
  const hostEntry = [
    "import * as React from 'react';",
    "import { createPortal } from 'react-dom';",
    "import { createRoot } from 'react-dom/client';",
    `(${fixtureHostBody.toString()})(React, createPortal, createRoot);`,
  ].join('\n');
  hostBundle = (await build({
    stdin: { contents: hostEntry, resolveDir: ROOT, loader: 'js' },
    bundle: true, write: false, format: 'iife', platform: 'browser', target: 'chrome120',
    nodePaths: [fixtureDeps.nodeModules], define: { 'process.env.NODE_ENV': '"production"' },
  })).outputFiles[0].contents;
  reactVersion = JSON.parse(readFileSync(join(fixtureDeps.nodeModules, 'react/package.json'), 'utf8')).version;
  reactDomVersion = JSON.parse(readFileSync(join(fixtureDeps.nodeModules, 'react-dom/package.json'), 'utf8')).version;
  playwrightVersion = JSON.parse(readFileSync(resolve(ROOT, '.hai/node_modules/playwright/package.json'), 'utf8')).version;
  assert.equal(reactVersion, '19.2.8');
  assert.equal(reactDomVersion, '19.2.8');

  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: [
      '--enable-automation', '--disable-background-networking', '--disable-component-update', '--disable-sync',
      '--disable-default-apps', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--no-first-run',
      '--host-resolver-rules=MAP * ~NOTFOUND',
    ],
  });
  chromeVersion = await browser.version();
  const cdp = await browser.newBrowserCDPSession();
  const processInfo = await cdp.send('SystemInfo.getProcessInfo');
  browserPid = processInfo.processInfo.find((entry) => entry.type === 'browser').id;
  const commandLine = await cdp.send('Browser.getBrowserCommandLine');
  const profileArg = commandLine.arguments.find((arg) => arg.startsWith('--user-data-dir='));
  browserProfile = profileArg ? profileArg.slice('--user-data-dir='.length) : undefined;
  const headlessArg = commandLine.arguments.find((arg) => arg === '--headless' || arg === '--headless=new');
  await cdp.detach();
  assert.ok(browserPid > 0, 'browser pid must be observable');
  assert.ok(browserProfile && existsSync(browserProfile), 'browser profile must exist while running');
  assert.ok(headlessArg, 'Chrome must attest headless mode');
  console.log('I006_ENV', JSON.stringify({
    node: process.version, chrome: chromeVersion, headlessArg, playwright: playwrightVersion, react: reactVersion, reactDom: reactDomVersion,
    clientSha, sealedClientSha: SEALED_CLIENT_SHA256, pins: pinOk, origin: ORIGIN, offline: true, serviceWorkers: 'block',
    servers: 0, fixtureDeps: fixtureDeps.source, envNames: Object.keys(process.env).filter((name) => /^(INT005_|CHROME_BIN$|npm_config_)/.test(name)).sort(),
    worktree: ROOT, browserPid, profileCaptured: !!browserProfile,
  }));
});

after(async () => {
  if (browser) {
    await browser.close();
    assert.equal(browser.isConnected(), false, 'browser must be closed');
  }
  const alive = browserPid ? spawnSync('/bin/ps', ['-p', String(browserPid), '-o', 'pid=']).status === 0 : false;
  const profileExists = browserProfile ? existsSync(browserProfile) : false;
  if (fixtureDeps?.dir) rmSync(fixtureDeps.dir, { recursive: true, force: true });
  const depsRemoved = !!fixtureDeps?.dir && !existsSync(fixtureDeps.dir);
  console.log('I006_CLEANUP', JSON.stringify({
    browserClosed: browser ? !browser.isConnected() : true, browserPid, pidAlive: alive, profileCaptured: !!browserProfile,
    profileRemoved: !profileExists, depsRemoved, pages: ALL_AUDIT.pages, sends: ALL_AUDIT.sends,
    unexpectedRequests: ALL_AUDIT.unexpected.length, failedRequests: ALL_AUDIT.failed.length, sockets: ALL_AUDIT.sockets.length,
    pageErrors: ALL_AUDIT.errors.length, consoleWarningsErrors: ALL_AUDIT.console.length,
  }));
  assert.equal(alive, false, 'browser process must be gone after close');
  assert.equal(profileExists, false, 'browser profile must be removed after close');
  assert.equal(depsRemoved, true, 'isolated fixture dependency directory must be removed');
  assert.deepEqual(ALL_AUDIT.unexpected, [], 'no unexpected requests across all pages');
  assert.deepEqual(ALL_AUDIT.failed, [], 'no failed requests across all pages');
  assert.deepEqual(ALL_AUDIT.sockets, [], 'no WebSockets across all pages');
  assert.deepEqual(ALL_AUDIT.errors, [], 'no page errors across all pages');
  assert.deepEqual(ALL_AUDIT.console, [], 'no console warnings/errors across all pages');
  assert.equal(ALL_AUDIT.sends, 0, 'no Send may occur in this offline gate');
});

async function openFixture(t, { label, assistant, sidebarHtml = '' }) {
  assert.ok(browser, 'browser must be started');
  const html = fixtureHtml({ assistant, sidebarHtml });
  const audit = { requests: [], unexpected: [], failed: [], sockets: [], errors: [], console: [] };
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1200 }, reducedMotion: 'reduce', serviceWorkers: 'block', offline: true,
  });
  const routes = new Map([
    ['/', ['text/html; charset=utf-8', html]],
    ['/fixture-host.js', ['application/javascript; charset=utf-8', Buffer.from(hostBundle)]],
    ['/inline-comments.js', ['application/javascript; charset=utf-8', clientBytes]],
  ]);
  await context.route('**/*', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
    const allowed = request.method() === 'GET' && url.origin === ORIGIN && !url.search && routes.get(url.pathname);
    if (!allowed) {
      audit.unexpected.push([request.method(), url.origin, url.pathname]);
      return route.abort('blockedbyclient');
    }
    audit.requests.push(url.pathname);
    return route.fulfill({ status: 200, contentType: allowed[0], body: allowed[1] });
  });
  await context.routeWebSocket('**/*', (ws) => {
    audit.sockets.push(new URL(ws.url()).origin);
    ws.close();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', (error) => audit.errors.push(error.stack ?? error.message));
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) audit.console.push({ type: message.type(), msg: message.text() });
  });
  page.on('requestfailed', (request) => {
    const url = new URL(request.url());
    audit.failed.push([url.pathname, request.failure()?.errorText]);
  });
  await page.goto(ORIGIN + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.fixture?.plugin);
  await page.addScriptTag({ content: `(${installHelpers.toString()})();` });
  let closed = false;
  const handle = {
    page, context, audit,
    async close() {
      if (closed) return;
      closed = true;
      const beforeClose = await page.evaluate(() => ({
        sends: window.fixture.sends.length,
        plugin: window.fixture.registration(),
      })).catch(() => null);
      await context.close();
      const sends = beforeClose?.sends ?? 0;
      ALL_AUDIT.pages++;
      ALL_AUDIT.sends += sends;
      ALL_AUDIT.requests.push(...audit.requests);
      ALL_AUDIT.unexpected.push(...audit.unexpected.map((entry) => [label, ...entry]));
      ALL_AUDIT.failed.push(...audit.failed.map((entry) => [label, ...entry]));
      ALL_AUDIT.sockets.push(...audit.sockets);
      ALL_AUDIT.errors.push(...audit.errors.map((error) => [label, error]));
      ALL_AUDIT.console.push(...audit.console.map((entry) => [label, entry]));
      console.log('I006_PAGE', JSON.stringify({
        label, requests: audit.requests, unexpected: audit.unexpected, failed: audit.failed, sockets: audit.sockets,
        errors: audit.errors, console: audit.console, sends, serviceWorkersBlocked: 'block', host: beforeClose?.plugin ?? null,
      }));
      assert.deepEqual(audit.unexpected, [], label + ': unexpected requests');
      assert.deepEqual(audit.failed, [], label + ': failed requests');
      assert.deepEqual(audit.sockets, [], label + ': unexpected websockets');
      assert.deepEqual(audit.errors, [], label + ': page errors');
      assert.deepEqual(audit.console, [], label + ': console warnings/errors');
      assert.equal(sends, 0, label + ': Send must not be called');
      for (const path of ['/', '/fixture-host.js', '/inline-comments.js']) assert.ok(audit.requests.includes(path), label + ': missing fixture request ' + path);
      assert.equal(await context.serviceWorkers().length, 0, label + ': no service worker');
    },
  };
  t.after(() => handle.close());
  return handle;
}

const settle = (page) => page.evaluate(() => window.__i006.settle());
async function dragBetween(page, from, to) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 5; i++) await page.mouse.move(from.x + (to.x - from.x) * i / 5, from.y + (to.y - from.y) * i / 5);
  await page.mouse.up();
  await settle(page);
}
const subRoot = (value, rootSelector) => typeof value === 'string' ? value.replaceAll('@root', rootSelector) : value;
async function pointFor(page, spec, rootSelector) {
  const args = { selector: subRoot(spec.sel, rootSelector), text: spec.text, occurrence: spec.occurrence ?? 0, which: spec.which ?? 'start' };
  return page.evaluate((value) => window.__i006.point(value), args);
}
async function dragSpec(page, drag, rootSelector) {
  const from = await pointFor(page, drag.start, rootSelector);
  const to = await pointFor(page, drag.end, rootSelector);
  await dragBetween(page, from, to);
}
async function dragAcross(page, start, end) {
  const from = await pointFor(page, start, '');
  const to = await pointFor(page, end, '');
  await dragBetween(page, from, to);
  return page.evaluate(() => getSelection().toString());
}
async function waitAdd(page, count = 1, timeout = 3000) {
  await page.waitForFunction((expected) => document.querySelectorAll('.dic-selection button').length === expected, count, { timeout }).catch(() => {});
  return page.locator('.dic-selection button').count();
}
async function waitNoPopup(page, timeout = 1500) {
  await page.waitForFunction(() => document.querySelectorAll('.dic-selection, [role=dialog]').length === 0, null, { timeout }).catch(() => {});
  return page.locator('.dic-selection, [role=dialog]').count();
}
async function clearSelection(page) {
  await page.evaluate(() => window.__i006.clear());
  await settle(page);
  await waitNoPopup(page).catch(() => {});
}
async function fixtureState(page) {
  return page.evaluate(() => ({
    writes: window.fixture.sessions.A.writes.map((write) => ({ kind: write.kind, accepted: write.accepted, target: write.target, targets: write.targets, value: write.value, span: write.span })),
    count: window.fixture.sessions.A.writes.length,
    draft: window.fixture.sessions.A.read().draft,
    occurrences: window.fixture.sessions.A.read().occurrences.map((item) => ({ source: item.source, ref: item.ref, offset: item.offset, length: item.length, occurrenceId: item.occurrenceId })),
    sends: window.fixture.sends.length,
    chips: [...document.querySelectorAll('[data-fixture-chip]')].map((el) => ({ label: el.textContent, occurrence: el.getAttribute('data-fixture-occurrence'), source: el.getAttribute('data-fixture-chip') })),
  }));
}
async function openEditor(page) {
  const baseline = await fixtureState(page);
  assert.equal(await page.locator('.dic-selection button').count(), 1, 'exactly one Add before clicking it');
  await page.locator('.dic-selection button').click();
  await page.getByRole('dialog').waitFor({ state: 'visible' });
  await settle(page);
  const editor = await page.evaluate(() => window.__i006.editorState());
  const after = await fixtureState(page);
  assert.equal(after.count, baseline.count, 'opening the editor writes nothing');
  assert.equal(after.draft, baseline.draft, 'opening the editor leaves the draft unchanged');
  assert.equal(after.sends, 0, 'opening the editor sends nothing');
  return { editor, baseline, after };
}
async function cancelEditor(page) {
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'detached' }).catch(() => {});
  await settle(page);
  await clearSelection(page);
}
async function assertPopup(page, { feature = false, label = '' } = {}) {
  const info = await page.evaluate(() => window.__i006.popupInfo());
  assert.ok(info.popup, label + ' Add popup must be present');
  assert.equal(info.popup.count, 1, label + ' exactly one Add popup');
  assert.equal(info.popup.buttonCount, 1, label + ' exactly one Add button');
  assert.equal(info.popup.buttonText, 'Add comment', label + ' Add button label');
  assert.ok(info.popup.inViewport, label + ' Add popup must be visible in the viewport');
  const anchor = feature ? info.textAnchor : info.visible;
  const expected = feature ? info.popup.expectedText : info.popup.expectedVisible;
  assert.ok(anchor, label + ' expected ' + (feature ? 'SD-019 text-slice' : 'visibleAnchor') + ' anchor');
  assert.ok(expected, label + ' expected popup position');
  assert.ok(Math.abs(info.popup.styleLeft - expected.left) <= 1, label + ' Add left ' + info.popup.styleLeft + ' must equal expected ' + expected.left);
  assert.ok(Math.abs(info.popup.styleTop - expected.top) <= 1, label + ' Add top ' + info.popup.styleTop + ' must equal expected ' + expected.top);
  return info;
}
async function expectNoAdd(page, label, { writes = 0, requireSelection = true } = {}) {
  await settle(page);
  await page.waitForTimeout(80);
  const state = await page.evaluate(() => ({
    adds: document.querySelectorAll('.dic-selection').length,
    buttons: document.querySelectorAll('.dic-selection button').length,
    dialogs: document.querySelectorAll('[role=dialog]').length,
    writes: window.fixture.sessions.A.writes.length,
    sends: window.fixture.sends.length,
    selection: getSelection().toString(),
    ranges: getSelection() ? getSelection().rangeCount : 0,
    collapsed: getSelection() ? getSelection().isCollapsed : true,
  }));
  assert.equal(state.adds, 0, label + ': no Add popup');
  assert.equal(state.buttons, 0, label + ': no Add button');
  assert.equal(state.dialogs, 0, label + ': no editor');
  assert.equal(state.writes, writes, label + ': no draft write');
  assert.equal(state.sends, 0, label + ': no Send');
  if (requireSelection) assert.ok(state.ranges === 1 && !state.collapsed, label + ': a non-collapsed native selection existed');
  return state;
}
const fillNoteAndSave = async (page, note) => {
  await page.locator('#dic-comment-text').fill(note);
  const beforeClick = await fixtureState(page);
  await page.locator('[role=dialog] .dic-primary').click();
  await page.getByRole('dialog').waitFor({ state: 'detached' }).catch(() => {});
  await settle(page);
  const after = await fixtureState(page);
  assert.equal(after.sends, 0, 'Save never sends');
  return { beforeClick, after };
};
const codecText = (page, ref) => page.evaluate(async (value) => {
  const codec = window.fixture.source.codec;
  return { clipboard: codec.clipboardText(value), serialized: await codec.serialize(value, new AbortController().signal) };
}, ref);

async function runGoldenCases(page, { surface, rootSelector, editorSource }) {
  const results = [];
  for (const entry of GOLDENS) {
    await clearSelection(page);
    await page.evaluate(({ selector, html }) => { document.querySelector(selector).innerHTML = html; }, { selector: rootSelector, html: entry.html });
    await settle(page);
    if (entry.select?.kind === 'contents') {
      await page.evaluate((selector) => window.__i006.selectContents(selector), subRoot(entry.select.sel, rootSelector));
    } else if (entry.select?.kind === 'text') {
      await page.evaluate((args) => window.__i006.selectText(args), { selector: subRoot(entry.select.sel, rootSelector), text: entry.select.text, occurrence: entry.select.occurrence ?? 0 });
    } else {
      await dragSpec(page, entry.drag, rootSelector);
    }
    const native = await page.evaluate(() => getSelection().toString());
    assert.equal(await waitAdd(page, 1), 1, `${surface} ${entry.name}: one Add`);
    const opened = await openEditor(page);
    let expected;
    if (entry.expect && typeof entry.expect === 'object' && entry.expect.native) {
      expected = surface === 'assistant' ? native.trim() : native;
      assert.ok(expected.length > 0, `${surface} ${entry.name}: native path quote must be non-empty`);
    } else if (entry.expect && typeof entry.expect === 'object') {
      expected = entry.expect[surface];
    } else {
      expected = entry.expect;
    }
    assert.equal(opened.editor.quote, expected, `${surface} ${entry.name}: quote`);
    assert.equal(opened.editor.source, editorSource, `${surface} ${entry.name}: source`);
    assert.equal(opened.editor.primary, 'Add comment', `${surface} ${entry.name}: primary label`);
    assert.equal(opened.baseline.count, 0, `${surface} ${entry.name}: zero draft writes before Save`);
    assert.equal(opened.baseline.sends, 0, `${surface} ${entry.name}: zero sends before Save`);
    await cancelEditor(page);
    results.push({ name: entry.name, quote: opened.editor.quote, native });
  }
  return results;
}

test('I-006 environment: pins verified and sealed client.js digest recorded', () => {
  assert.equal(pinOk.length, 9);
  assert.equal(clientSha, SEALED_CLIENT_SHA256);
  assert.ok(shellPin.includes(GITHUB_ICON_PATH));
  console.log('I006_SEALS', JSON.stringify({
    pins: pinOk, clientSha, expectedClientSha: SEALED_CLIENT_SHA256,
    stateSha: '3790ee31be272d67220aea287d982d467f131b798909e2bd4a2e98a2b22cd103',
    specSha: '29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed',
    postReactFixture: POST_REACT_FILE, rawFixture: RAW_RENDERS_FILE,
    fixtureShapes: 'assistant inline-code/cU chips with leading linkIcon svg, recursive labels, inline KaTeX label; pinned KaTeX 0.18.7 post-React inline/display output; renderer-shaped Markdown scaffolding; sidebar markdown owner; real editor/draft overlay',
  }));
});

test('UC-025 assistant file chips: real drags across inline-code and cU chips, recursive labels, contexts and exact quotes', async (t) => {
  const assistant = `<p id="code-p">Lead ${codeChip('src/app.ts')} tail</p>
<p id="link-p">Lead ${linkChip('Guide')} tail</p>
<p id="nested-p">Before ${linkChip('<strong>Bold <em>inner</em></strong> <del>old</del> <code>snippet</code>')} after</p>
<p id="math-label-p">Root ${linkChip('Root ' + SQRT)} end</p>
<p id="br-label-p">Before ${linkChip('one<br>two')} after</p>
<p id="comment-p">Lead <code><button type="button" class="_fileMention_1ypvv_85" title="src/app.ts" aria-label="src/app.ts"><!--note-->${iconX3}src/app.ts</button></code> tail</p>
<ul><li id="chip-li">Item ${linkChip('List')} end</li></ul>
<table><tbody><tr><td id="chip-td">Cell ${linkChip('Table')} end</td></tr></tbody></table>
<blockquote><p id="chip-bq">Quote ${linkChip('Quote')} end</p></blockquote>
<h4 id="chip-h">Head ${linkChip('Heading')} end</h4>`;
  const h = await openFixture(t, { label: 'assistant-file-chips', assistant });
  const { page } = h;
  const cases = [
    { name: 'inline-code whole', htmlSelector: '#code-p', drag: { start: { sel: '#code-p', text: 'Lead' }, end: { sel: '#code-p', text: 'tail', which: 'end' } }, quote: 'Lead src/app.ts tail', feature: true },
    { name: 'inline-code reverse', htmlSelector: '#code-p', drag: { start: { sel: '#code-p', text: 'tail', which: 'end' }, end: { sel: '#code-p', text: 'Lead' } }, quote: 'Lead src/app.ts tail', feature: true },
    { name: 'cU whole', htmlSelector: '#link-p', drag: { start: { sel: '#link-p', text: 'Lead' }, end: { sel: '#link-p', text: 'tail', which: 'end' } }, quote: 'Lead Guide tail', feature: true },
    { name: 'cU reverse', htmlSelector: '#link-p', drag: { start: { sel: '#link-p', text: 'tail', which: 'end' }, end: { sel: '#link-p', text: 'Lead' } }, quote: 'Lead Guide tail', feature: true },
    { name: 'recursive label grammar', htmlSelector: '#nested-p', drag: { start: { sel: '#nested-p', text: 'Before' }, end: { sel: '#nested-p', text: 'after', which: 'end' } }, quote: 'Before Bold inner old snippet after', feature: true },
    { name: 'inline KaTeX label', htmlSelector: '#math-label-p', drag: { start: { sel: '#math-label-p', text: 'Root' }, end: { sel: '#math-label-p', text: 'end', which: 'end' } }, quote: 'Root Root x end', feature: true },
    { name: 'br label', htmlSelector: '#br-label-p', drag: { start: { sel: '#br-label-p', text: 'Before' }, end: { sel: '#br-label-p', text: 'after', which: 'end' } }, quote: 'Before one\ntwo after', feature: true },
    { name: 'comment before icon', htmlSelector: '#comment-p', drag: { start: { sel: '#comment-p', text: 'Lead' }, end: { sel: '#comment-p', text: 'tail', which: 'end' } }, quote: 'Lead src/app.ts tail', feature: true },
    { name: 'list chip', htmlSelector: '#chip-li', drag: { start: { sel: '#chip-li', text: 'Item' }, end: { sel: '#chip-li', text: 'end', which: 'end' } }, quote: 'Item List end', feature: true },
    { name: 'table chip', htmlSelector: '#chip-td', drag: { start: { sel: '#chip-td', text: 'Cell' }, end: { sel: '#chip-td', text: 'end', which: 'end' } }, quote: 'Cell Table end', feature: true },
    { name: 'blockquote chip', htmlSelector: '#chip-bq', drag: { start: { sel: '#chip-bq', text: 'Quote' }, end: { sel: '#chip-bq', text: 'end', which: 'end' } }, quote: 'Quote Quote end', feature: true },
    { name: 'heading chip', htmlSelector: '#chip-h', drag: { start: { sel: '#chip-h', text: 'Head' }, end: { sel: '#chip-h', text: 'end', which: 'end' } }, quote: 'Head Heading end', feature: true },
  ];
  const actual = [];
  for (const entry of cases) {
    await clearSelection(page);
    await dragSpec(page, entry.drag, '');
    const native = await page.evaluate(() => getSelection().toString());
    assert.equal(await waitAdd(page, 1), 1, entry.name + ': one Add');
    const info = await assertPopup(page, { feature: entry.feature, label: entry.name });
    const opened = await openEditor(page);
    assert.equal(opened.editor.title, 'Comment on selection', entry.name + ': editor title');
    assert.equal(opened.editor.quote, entry.quote, entry.name + ': exact quote');
    assert.equal(opened.editor.source, null, entry.name + ': assistant editor has no sidebar source');
    assert.equal(opened.editor.primary, 'Add comment', entry.name + ': primary button');
    assert.equal(opened.editor.ui, true, entry.name + ': plugin UI marker');
    assert.equal(opened.editor.scrim, true, entry.name + ': scrim popover');
    assert.equal(opened.baseline.count, 0, entry.name + ': zero writes before Save');
    assert.equal(opened.baseline.sends, 0, entry.name + ': zero sends before Save');
    assert.ok(info.textAnchor, entry.name + ': chip selection uses SD-019 text anchor');
    await cancelEditor(page);
    actual.push({ name: entry.name, quote: opened.editor.quote, native, anchor: 'text' });
  }
  const state = await fixtureState(page);
  assert.equal(state.count, 0, 'no draft writes across chip positives');
  assert.equal(state.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-025-assistant-file-chips',
    expected: 'one Add near visible text; quote is selected label text (icon contributes none); assistant message/sequence attribution; editor; zero writes/sends before Save',
    actual: { cases: actual, writes: state.count, sends: state.sends },
  }));
  await h.close();
});

test('UC-025 assistant file chips: element/label endpoints, Save, chip reopen/edit and zero writes before Save', async (t) => {
  const assistant = `<p id="edge-code">Lead ${codeChip('src/app.ts')} tail</p>
<p id="edge-link">Lead ${linkChip('Guide')} tail</p>
<p id="edge-partial">${linkChip('Guide')}</p>`;
  const h = await openFixture(t, { label: 'assistant-chip-endpoints', assistant });
  const { page } = h;
  const run = async (name, apply, expected, feature = true) => {
    await clearSelection(page);
    await page.evaluate(apply);
    await settle(page);
    assert.equal(await waitAdd(page, 1), 1, name + ': one Add');
    if (feature) await assertPopup(page, { feature: true, label: name });
    const opened = await openEditor(page);
    assert.equal(opened.editor.quote, expected, name + ': exact quote');
    assert.equal(opened.editor.source, null, name + ': assistant source line absent');
    assert.equal(opened.baseline.count, 0, name + ': zero writes before Save');
    assert.equal(opened.baseline.sends, 0, name + ': zero sends before Save');
    await cancelEditor(page);
    return opened.editor.quote;
  };
  const results = [];
  results.push(await run('code element element-offset', () => {
    const code = document.querySelector('#edge-code code');
    getSelection().setBaseAndExtent(code, 0, code, 1);
  }, 'src/app.ts'));
  results.push(await run('code button child contents', () => {
    const button = document.querySelector('#edge-code button');
    getSelection().setBaseAndExtent(button, 0, button, button.childNodes.length);
  }, 'src/app.ts'));
  results.push(await run('code button label child offset', () => {
    const button = document.querySelector('#edge-code button');
    getSelection().setBaseAndExtent(button, 1, button, 2);
  }, 'src/app.ts'));
  results.push(await run('code partial label', () => {
    const text = document.querySelector('#edge-code button').lastChild;
    const at = text.data.indexOf('app');
    getSelection().setBaseAndExtent(text, at, text, at + 3);
  }, 'app'));
  results.push(await run('icon-only chip with prose', () => {
    const p = document.querySelector('#edge-code');
    const button = p.querySelector('button');
    getSelection().setBaseAndExtent(p.firstChild, 0, button, 1);
  }, 'Lead'));
  results.push(await run('from label text to trailing prose', () => {
    const p = document.querySelector('#edge-link');
    const text = p.querySelector('button').lastChild;
    const at = text.data.indexOf('uid');
    getSelection().setBaseAndExtent(text, at, p.lastChild, p.lastChild.data.length);
  }, 'uide tail'));
  results.push(await run('prefix to button end', () => {
    const p = document.querySelector('#edge-link');
    const button = p.querySelector('button');
    getSelection().setBaseAndExtent(p.firstChild, 0, button, button.childNodes.length);
  }, 'Lead Guide'));
  results.push(await run('partial chip selection', () => {
    const text = document.querySelector('#edge-partial button').lastChild;
    const at = text.data.indexOf('ui');
    getSelection().setBaseAndExtent(text, at, text, at + 2);
  }, 'ui'));

  await clearSelection(page);
  await dragSpec(page, { start: { sel: '#edge-link', text: 'Lead' }, end: { sel: '#edge-link', text: 'tail', which: 'end' } }, '');
  assert.equal(await waitAdd(page, 1), 1, 'save case offers one Add');
  const opened = await openEditor(page);
  assert.equal(opened.editor.quote, 'Lead Guide tail');
  assert.equal(opened.baseline.count, 0, 'zero writes before Save');
  assert.equal(opened.baseline.sends, 0, 'zero sends before Save');
  const saved = await fillNoteAndSave(page, 'File chip note.');
  assert.equal(saved.beforeClick.count, 0, 'no write before Save click');
  assert.equal(saved.beforeClick.sends, 0, 'no send before Save click');
  assert.equal(saved.after.count, 1, 'Save writes exactly once');
  assert.equal(saved.after.writes[0].kind, 'reference');
  assert.equal(saved.after.writes[0].accepted, true);
  assert.equal(saved.after.sends, 0);
  assert.equal(saved.after.occurrences.length, 1);
  assert.equal(saved.after.chips.length, 1);
  const ref = saved.after.writes[0].value.ref;
  assert.match(ref, /^<dsh-response-comment version="1" [^>]*message-id="A-message" seq="12\.125"/);
  assert.ok(ref.includes('<quote>Lead Guide tail</quote>'));
  assert.ok(ref.includes('<comment>File chip note.</comment>'));
  const codec = await codecText(page, ref);
  assert.ok(codec.serialized.includes('Source: message A-message, sequence 12.125'), 'assistant source is message/sequence');
  assert.ok(codec.serialized.includes('> Lead Guide tail'));
  await page.locator('[data-fixture-chip]').first().click();
  await page.getByRole('dialog').waitFor({ state: 'visible' });
  await settle(page);
  const edit = await page.evaluate(() => window.__i006.editorState());
  assert.equal(edit.title, 'Edit comment');
  assert.equal(edit.quote, 'Lead Guide tail');
  assert.equal(edit.source, null);
  assert.equal(edit.note, 'File chip note.');
  assert.equal(edit.primary, 'Save comment');
  const beforeEdit = await fixtureState(page);
  assert.equal(beforeEdit.count, 1, 'reopening a chip does not write');
  const edited = await fillNoteAndSave(page, 'Edited chip note.');
  assert.equal(edited.beforeClick.count, 1, 'editing chip does not write before Save');
  assert.equal(edited.after.count, 2, 'note edit writes once');
  assert.equal(edited.after.writes[1].accepted, true);
  assert.ok(edited.after.writes[1].targets.includes(saved.after.occurrences[0].occurrenceId), 'edit replaces only the old chip');
  assert.equal(edited.after.occurrences.length, 1);
  assert.equal(edited.after.chips.length, 1);
  assert.ok(edited.after.occurrences[0].ref.includes('<comment>Edited chip note.</comment>'));
  assert.equal(edited.after.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-025-assistant-chip-endpoints-save-reopen',
    expected: 'chip element/label endpoints quote label text; Save writes one response-comment chip with message/sequence source; reopen/edit replaces one chip; zero writes/sends before Save',
    actual: { endpoints: results, saved: { writes: saved.after.count, ref, codecSource: codec.serialized.includes('Source: message A-message, sequence 12.125'), chips: saved.after.chips.length },
      edit: { title: edit.title, quote: edit.quote, source: edit.source, writes: edited.after.count, targets: edited.after.writes[1].targets, occurrences: edited.after.occurrences.length, sends: edited.after.sends } },
  }));
  await h.close();
});

test('UC-026/028 Markdown preview math: real drags across pinned KaTeX, SD-016 goldens, dock/float, filename-only source, Save/reopen/edit', async (t) => {
  const dock = markdownPane({ id: 'md-dock', file: 'docs/review.md', label: 'review.md', body: '' });
  const floatPane = markdownPane({ id: 'md-float', file: 'docs/float.md', label: 'float.md', float: true, body: `<p id="float-p">See ${X2} here</p>` });
  const h = await openFixture(t, { label: 'markdown-math-goldens', sidebarHtml: sidebar([dock, floatPane]) });
  const { page } = h;
  const results = await runGoldenCases(page, { surface: 'markdown', rootSelector: '#md-dock-root', editorSource: 'Source: review.md' });
  assert.equal((await fixtureState(page)).count, 0, 'no writes after markdown goldens');

  await clearSelection(page);
  await dragSpec(page, { start: { sel: '#float-p', text: 'See' }, end: { sel: '#float-p', text: 'here', which: 'end' } }, '');
  assert.equal(await waitAdd(page, 1), 1, 'float drag offers one Add');
  await assertPopup(page, { feature: true, label: 'float' });
  const floatOpened = await openEditor(page);
  assert.equal(floatOpened.editor.quote, 'See x2 here');
  assert.equal(floatOpened.editor.source, 'Source: float.md', 'visible float source is filename-only');
  assert.equal(floatOpened.baseline.count, 0, 'float zero writes before Save');
  await cancelEditor(page);

  await clearSelection(page);
  await page.evaluate((html) => { document.querySelector('#md-dock-root').innerHTML = html; }, `<p id="md-save-p">See ${X2} here</p>`);
  await settle(page);
  await dragSpec(page, { start: { sel: '#md-save-p', text: 'See' }, end: { sel: '#md-save-p', text: 'here', which: 'end' } }, '');
  assert.equal(await waitAdd(page, 1), 1, 'save drag offers one Add');
  const opened = await openEditor(page);
  assert.equal(opened.editor.quote, 'See x2 here');
  assert.equal(opened.editor.source, 'Source: review.md');
  assert.equal(opened.baseline.count, 0, 'zero writes before Save');
  assert.equal(opened.baseline.sends, 0);
  const saved = await fillNoteAndSave(page, 'Math preview note.');
  assert.equal(saved.beforeClick.count, 0, 'no write before Save click');
  assert.equal(saved.after.count, 1, 'Save writes exactly once');
  assert.equal(saved.after.writes[0].kind, 'reference');
  assert.equal(saved.after.writes[0].accepted, true);
  assert.equal(saved.after.sends, 0);
  assert.equal(saved.after.occurrences.length, 1);
  assert.equal(saved.after.chips.length, 1);
  const ref = saved.after.writes[0].value.ref;
  assert.match(ref, /^<dsh-sidebar-comment version="2" /);
  assert.ok(ref.includes('<source renderer="markdown" file-kind="filename">review.md</source>'), 'filename-only markdown location');
  assert.ok(!ref.includes('first-line='), 'markdown must not invent line numbers');
  assert.ok(ref.includes('<quote>See x2 here</quote>'));
  assert.ok(ref.includes('<comment>Math preview note.</comment>'));
  const codec = await codecText(page, ref);
  assert.ok(codec.serialized.includes('Source: review.md'));
  assert.ok(!codec.serialized.includes('review.md:'));
  await page.locator('[data-fixture-chip]').first().click();
  await page.getByRole('dialog').waitFor({ state: 'visible' });
  await settle(page);
  const edit = await page.evaluate(() => window.__i006.editorState());
  assert.equal(edit.title, 'Edit comment');
  assert.equal(edit.quote, 'See x2 here');
  assert.equal(edit.source, 'Source: review.md');
  assert.equal(edit.note, 'Math preview note.');
  assert.equal(edit.primary, 'Save comment');
  const beforeEdit = await fixtureState(page);
  assert.equal(beforeEdit.count, 1, 'reopening a chip does not write');
  const edited = await fillNoteAndSave(page, 'Edited preview note.');
  assert.equal(edited.beforeClick.count, 1, 'editing chip does not write before Save');
  assert.equal(edited.after.count, 2, 'note edit writes once');
  assert.equal(edited.after.writes[1].accepted, true);
  assert.ok(edited.after.writes[1].targets.includes(saved.after.occurrences[0].occurrenceId), 'edit replaces only the old chip');
  assert.equal(edited.after.occurrences.length, 1);
  assert.equal(edited.after.chips.length, 1);
  assert.ok(edited.after.occurrences[0].ref.includes('<comment>Edited preview note.</comment>'));
  assert.equal(edited.after.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-026-028-markdown-math',
    expected: 'real drags across pinned math quote simplified SD-016 visible text; non-math fixtures keep native quote; filename-only source; float works; Save adds one chip; reopen/edit replaces one chip; zero writes/sends before Save',
    actual: { goldens: results, float: { quote: floatOpened.editor.quote, source: floatOpened.editor.source, writes: 0 },
      saved: { writes: saved.after.count, ref, codecSource: codec.serialized.includes('Source: review.md'), chips: saved.after.chips.length },
      edit: { title: edit.title, quote: edit.quote, source: edit.source, writes: edited.after.count, targets: edited.after.writes[1].targets, occurrences: edited.after.occurrences.length, sends: edited.after.sends } },
  }));
  await h.close();
});

test('UC-026 Markdown preview: plain path text has no chip; invalidation dismisses pending Add; fresh selection works; Save adds one chip', async (t) => {
  const body = `<p id="plain-path">Edit <code>src/app.ts</code> now</p><p id="live-p">Intro ${X2} tail</p>`;
  const paneMarkup = markdownPane({ id: 'md-live', file: 'docs/live.md', label: 'live.md', body });
  const h = await openFixture(t, { label: 'markdown-invalidation', sidebarHtml: sidebar([paneMarkup]) });
  const { page } = h;
  assert.equal(await page.locator('#md-live-root button._fileMention_1ypvv_85').count(), 0, 'preview renders no file chip');
  await dragSpec(page, { start: { sel: '#plain-path', text: 'Edit' }, end: { sel: '#plain-path', text: 'now', which: 'end' } }, '');
  const plainNative = await page.evaluate(() => getSelection().toString());
  assert.equal(await waitAdd(page, 1), 1, 'plain path text offers one Add');
  const plainOpened = await openEditor(page);
  assert.equal(plainOpened.editor.quote, plainNative, 'plain path text keeps native quote');
  assert.equal(plainOpened.editor.source, 'Source: live.md');
  assert.equal(plainOpened.baseline.count, 0);
  await cancelEditor(page);

  const freshDrag = async () => {
    await clearSelection(page);
    await dragSpec(page, { start: { sel: '#live-p', text: 'Intro' }, end: { sel: '#live-p', text: 'tail', which: 'end' } }, '');
    const native = await page.evaluate(() => getSelection().toString());
    assert.equal(await waitAdd(page, 1), 1, 'fresh drag offers one Add');
    return native;
  };
  const fresh = await freshDrag();
  assert.notEqual(fresh, '', 'fresh drag has a selection');
  const dismissed = async (label) => {
    await settle(page);
    await page.waitForFunction(() => document.querySelectorAll('.dic-selection').length === 0, null, { timeout: 1500 }).catch(() => {});
    assert.equal(await page.locator('.dic-selection').count(), 0, label + ': pending Add dismissed');
    assert.equal(await page.locator('[role=dialog]').count(), 0, label + ': no editor');
    const state = await fixtureState(page);
    assert.equal(state.count, 0, label + ': no draft write');
    assert.equal(state.sends, 0, label + ': no Send');
  };
  const originalContent = await page.evaluate(() => document.querySelector('#md-live-root').innerHTML);
  await page.evaluate(() => { document.querySelector('#md-live-root').innerHTML = '<p>Replaced content</p>'; });
  await dismissed('content');
  await page.evaluate((html) => { document.querySelector('#md-live-root').innerHTML = html; }, originalContent);
  await freshDrag();
  await page.evaluate(() => { document.querySelector('#md-live [data-document-preview]').dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/html'; });
  await dismissed('mode');
  await page.evaluate(() => { document.querySelector('#md-live [data-document-preview]').dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown'; });
  await freshDrag();
  await page.evaluate(() => { document.querySelector('#md-live [data-document-preview]').dataset.textpreviewUrl = 'dsh-resource://file/session/A/docs/other.md'; });
  await dismissed('file');
  await page.evaluate(() => { document.querySelector('#md-live [data-document-preview]').dataset.textpreviewUrl = 'dsh-resource://file/session/A/docs/live.md'; });
  await freshDrag();
  await page.evaluate(() => { document.querySelector('#md-live [data-sidebar-right-tab][data-sidebar-right-occurrence]').dataset.sidebarRightOccurrence = 'occ-md-changed'; });
  await dismissed('tab');
  await page.evaluate(() => { document.querySelector('#md-live [data-sidebar-right-tab][data-sidebar-right-occurrence]').dataset.sidebarRightOccurrence = 'occ-md-live'; });
  await freshDrag();
  await page.evaluate(() => { document.querySelector('#md-live').closest('[data-sidebar-right-panel]').dataset.sidebarRightSession = 'B'; });
  await dismissed('session');
  await page.evaluate(() => { document.querySelector('#md-live').closest('[data-sidebar-right-panel]').dataset.sidebarRightSession = 'A'; });
  await freshDrag();
  await page.evaluate(() => { document.querySelector('#md-live').hidden = true; });
  await dismissed('visibility');
  await page.evaluate(() => { document.querySelector('#md-live').hidden = false; });
  const freshNative = await freshDrag();
  const opened = await openEditor(page);
  assert.equal(opened.editor.quote, 'Intro x2 tail');
  assert.equal(opened.editor.source, 'Source: live.md');
  const saved = await fillNoteAndSave(page, 'Fresh math preview note.');
  assert.equal(saved.beforeClick.count, 0, 'no write before Save click');
  assert.equal(saved.after.count, 1, 'fresh Save writes once');
  assert.equal(saved.after.occurrences.length, 1);
  assert.equal(saved.after.chips.length, 1);
  assert.equal(saved.after.sends, 0);
  assert.ok(saved.after.writes[0].value.ref.includes('<quote>Intro x2 tail</quote>'));
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-026-markdown-invalidation',
    expected: 'preview renders no file chip; plain path text quotes natively; content/mode/file/tab/session/visibility dismiss pending Add; fresh drag works; Save adds one chip',
    actual: { plain: { native: plainNative, quote: plainOpened.editor.quote, source: plainOpened.editor.source, chipsRendered: 0 },
      dismissed: ['content', 'mode', 'file', 'tab', 'session', 'visibility'], fresh: { native: freshNative, quote: opened.editor.quote, source: opened.editor.source, writes: saved.after.count, chips: saved.after.chips.length, sends: saved.after.sends } },
  }));
  await h.close();
});

test('UC-027 assistant math: real drags across pinned KaTeX constructs quote simplified SD-016 visible text; Save/reopen', async (t) => {
  const assistant = '<p>placeholder</p>';
  const h = await openFixture(t, { label: 'assistant-math-goldens', assistant });
  const { page } = h;
  const results = await runGoldenCases(page, { surface: 'assistant', rootSelector: '#assistant-markdown', editorSource: null });
  assert.equal((await fixtureState(page)).count, 0, 'no writes after assistant goldens');

  await clearSelection(page);
  await page.evaluate((html) => { document.querySelector('#assistant-markdown').innerHTML = html; }, `<p id="save-p">Lead ${X2} tail</p>`);
  await settle(page);
  await dragSpec(page, { start: { sel: '#save-p', text: 'Lead' }, end: { sel: '#save-p', text: 'tail', which: 'end' } }, '');
  assert.equal(await waitAdd(page, 1), 1, 'assistant math save drag offers one Add');
  await assertPopup(page, { feature: true, label: 'assistant math save' });
  const opened = await openEditor(page);
  assert.equal(opened.editor.quote, 'Lead x2 tail');
  assert.equal(opened.editor.source, null);
  assert.equal(opened.baseline.count, 0, 'zero writes before Save');
  assert.equal(opened.baseline.sends, 0);
  const saved = await fillNoteAndSave(page, 'Assistant math note.');
  assert.equal(saved.beforeClick.count, 0, 'no write before Save click');
  assert.equal(saved.after.count, 1, 'Save writes exactly once');
  assert.equal(saved.after.writes[0].kind, 'reference');
  assert.equal(saved.after.writes[0].accepted, true);
  assert.equal(saved.after.sends, 0);
  assert.equal(saved.after.occurrences.length, 1);
  assert.equal(saved.after.chips.length, 1);
  const ref = saved.after.writes[0].value.ref;
  assert.match(ref, /^<dsh-response-comment version="1" [^>]*message-id="A-message" seq="12\.125"/);
  assert.ok(ref.includes('<quote>Lead x2 tail</quote>'));
  assert.ok(ref.includes('<comment>Assistant math note.</comment>'));
  const codec = await codecText(page, ref);
  assert.ok(codec.serialized.includes('Source: message A-message, sequence 12.125'));
  await page.locator('[data-fixture-chip]').first().click();
  await page.getByRole('dialog').waitFor({ state: 'visible' });
  await settle(page);
  const edit = await page.evaluate(() => window.__i006.editorState());
  assert.equal(edit.title, 'Edit comment');
  assert.equal(edit.quote, 'Lead x2 tail');
  assert.equal(edit.note, 'Assistant math note.');
  assert.equal(edit.primary, 'Save comment');
  const edited = await fillNoteAndSave(page, 'Edited assistant math note.');
  assert.equal(edited.beforeClick.count, 1, 'editing chip does not write before Save');
  assert.equal(edited.after.count, 2, 'note edit writes once');
  assert.equal(edited.after.occurrences.length, 1);
  assert.equal(edited.after.chips.length, 1);
  assert.equal(edited.after.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-027-assistant-math',
    expected: 'real drags across pinned math quote simplified SD-016 visible text; assistant message/sequence attribution; Save adds one chip; reopen/edit replaces one chip; zero writes/sends before Save',
    actual: { goldens: results, saved: { writes: saved.after.count, ref, codecSource: codec.serialized.includes('Source: message A-message, sequence 12.125'), chips: saved.after.chips.length },
      edit: { title: edit.title, quote: edit.quote, writes: edited.after.count, occurrences: edited.after.occurrences.length, sends: edited.after.sends } },
  }));
  await h.close();
});

test('UC-028 endpoints: .katex/.katex-display/.katex-html/hidden-only and trailing-edge A→B in both surfaces', async (t) => {
  const h = await openFixture(t, { label: 'endpoint-semantics', sidebarHtml: sidebar([markdownPane({ id: 'md-endpoint', file: 'docs/endpoints.md', label: 'endpoints.md', body: '' })]) });
  const { page } = h;
  const cases = [
    { name: 'katex-whole', html: `<p>${X2}</p>`, kind: 'katex-whole', expect: 'x2' },
    { name: 'katex-visible-start', html: `<p>${X2}</p>`, kind: 'katex-visible-start', expect: 'x2' },
    { name: 'katex-hidden-only', html: `<p>${X2}</p>`, kind: 'katex-hidden-only', noAdd: true },
    { name: 'mathml-contents', html: `<p>${X2}</p>`, kind: 'mathml-contents', noAdd: true },
    { name: 'math-contents', html: `<p>${X2}</p>`, kind: 'math-contents', noAdd: true },
    { name: 'mathml-text', html: `<p>${X2}</p>`, kind: 'mathml-text', noAdd: true },
    { name: 'html-root-contents', html: `<p>${X2}</p>`, kind: 'html-root-contents', expect: 'x2' },
    { name: 'html-text-x', html: `<p>${X2}</p>`, kind: 'html-text-x', expect: 'x' },
    { name: 'html-text-2', html: `<p>${X2}</p>`, kind: 'html-text-2', expect: '2' },
    { name: 'katex-end-zero', html: `<p>Before${X2}</p>`, kind: 'katex-end-zero', expectNative: true },
    { name: 'katex-end-one-hidden', html: `<p>Before${X2}</p>`, kind: 'katex-end-one-hidden', noAdd: true },
    { name: 'katex-start-zero', html: `<p>${X2}after</p>`, kind: 'katex-start-zero', expect: 'x2after' },
    { name: 'katex-start-one', html: `<p>${X2}after</p>`, kind: 'katex-start-one', expect: 'x2after' },
    { name: 'katex-trailing-start', html: `<p>${X2}after</p>`, kind: 'katex-trailing-start', expectNative: true },
    { name: 'trailing-edge-into-visible', html: `<p>${X2}${X2}</p>`, kind: 'trailing-edge-into-visible', expect: 'x2' },
    { name: 'trailing-edge-partial', html: `<p>${X2}${X2}</p>`, kind: 'trailing-edge-partial', expect: 'x' },
    { name: 'hidden-endpoint-visible-elsewhere', html: `<p>${X2}</p>`, kind: 'hidden-endpoint-visible-elsewhere', expect: 'x' },
    { name: 'display-whole', html: `<p>a</p>${X2D}<p>b</p>`, kind: 'display-whole', expect: 'x2' },
    { name: 'display-end-zero', html: `<p>a</p>${X2D}<p>b</p>`, kind: 'display-end-zero', expectNative: true },
    { name: 'display-end-one', html: `<p>a</p>${X2D}<p>b</p>`, kind: 'display-end-one', expect: 'a\n\nx2' },
    { name: 'display-start-zero', html: `<p>a</p>${X2D}<p>b</p>`, kind: 'display-start-zero', expect: 'x2\nb' },
    { name: 'display-start-one', html: `<p>a</p>${X2D}<p>b</p>`, kind: 'display-start-one', expectNative: true },
  ];
  const actual = [];
  for (const surface of ['assistant', 'markdown']) {
    const rootSelector = surface === 'assistant' ? '#assistant-markdown' : '#md-endpoint-root';
    for (const entry of cases) {
      await clearSelection(page);
      await page.evaluate(({ rootSelector, html, kind }) => {
        const root = document.querySelector(rootSelector);
        root.innerHTML = html;
        const sel = getSelection();
        const byClass = (c) => root.querySelector('.' + c);
        const all = (el) => sel.setBaseAndExtent(el, 0, el, el.childNodes.length);
        const textNode = (el, test) => {
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          let node;
          while ((node = walker.nextNode())) if (test(node.data)) return node;
          throw new Error('endpoint text node not found');
        };
        const katexList = root.querySelectorAll('.katex');
        const display = byClass('katex-display');
        const katex = display ? display.querySelector('.katex') : byClass('katex');
        const mathml = katex.querySelector('.katex-mathml');
        const htmlEl = katex.querySelector('.katex-html');
        switch (kind) {
          case 'katex-whole': sel.setBaseAndExtent(katex, 0, katex, 2); break;
          case 'katex-visible-start': sel.setBaseAndExtent(katex, 1, katex, 2); break;
          case 'katex-hidden-only': sel.setBaseAndExtent(katex, 0, katex, 1); break;
          case 'mathml-contents': all(mathml); break;
          case 'math-contents': all(mathml.querySelector('math')); break;
          case 'mathml-text': { const t = textNode(mathml, (v) => v.includes('x')); sel.setBaseAndExtent(t, 0, t, 1); break; }
          case 'html-root-contents': all(htmlEl); break;
          case 'html-text-x': { const t = textNode(htmlEl, (v) => v.includes('x')); sel.setBaseAndExtent(t, 0, t, 1); break; }
          case 'html-text-2': { const t = textNode(htmlEl, (v) => v === '2'); sel.setBaseAndExtent(t, 0, t, 1); break; }
          case 'katex-end-zero': {
            const p = root.querySelector('p');
            sel.setBaseAndExtent(p.firstChild, 0, katex, 0);
            break;
          }
          case 'katex-end-one-hidden': {
            const p = root.querySelector('p');
            sel.setBaseAndExtent(p.firstChild, 0, katex, 1);
            break;
          }
          case 'katex-start-zero': {
            const p = root.querySelector('p');
            sel.setBaseAndExtent(katex, 0, p.lastChild, p.lastChild.data.length);
            break;
          }
          case 'katex-start-one': {
            const p = root.querySelector('p');
            sel.setBaseAndExtent(katex, 1, p.lastChild, p.lastChild.data.length);
            break;
          }
          case 'katex-trailing-start': {
            const p = root.querySelector('p');
            sel.setBaseAndExtent(katex, 2, p.lastChild, p.lastChild.data.length);
            break;
          }
          case 'trailing-edge-into-visible': sel.setBaseAndExtent(katexList[0], 2, katexList[1], 2); break;
          case 'trailing-edge-partial': {
            const t = textNode(katexList[1].querySelector('.katex-html'), (v) => v.includes('x'));
            sel.setBaseAndExtent(katexList[0], 2, t, 1);
            break;
          }
          case 'hidden-endpoint-visible-elsewhere': {
            const hidden = textNode(katex.querySelector('.katex-mathml'), (v) => v.includes('x'));
            const visible = textNode(htmlEl, (v) => v.includes('x'));
            sel.setBaseAndExtent(hidden, 0, visible, 1);
            break;
          }
          case 'display-whole': sel.setBaseAndExtent(display, 0, display, 1); break;
          case 'display-end-zero': {
            const p = root.querySelector('p');
            sel.setBaseAndExtent(p.firstChild, 0, display, 0);
            break;
          }
          case 'display-end-one': {
            const p = root.querySelector('p');
            sel.setBaseAndExtent(p.firstChild, 0, display, 1);
            break;
          }
          case 'display-start-zero': {
            const p = root.querySelectorAll('p')[1];
            sel.setBaseAndExtent(display, 0, p.firstChild, p.firstChild.data.length);
            break;
          }
          case 'display-start-one': {
            const p = root.querySelectorAll('p')[1];
            sel.setBaseAndExtent(display, 1, p.firstChild, p.firstChild.data.length);
            break;
          }
          default: throw new Error('unknown endpoint kind ' + kind);
        }
      }, { rootSelector, html: entry.html, kind: entry.kind });
      await settle(page);
      if (entry.noAdd) {
        await expectNoAdd(page, `${surface} ${entry.name}`);
        actual.push({ surface, name: entry.name, add: false });
        continue;
      }
      const native = await page.evaluate(() => getSelection().toString());
      assert.equal(await waitAdd(page, 1), 1, `${surface} ${entry.name}: one Add`);
      const opened = await openEditor(page);
      const expected = entry.expectNative ? (surface === 'assistant' ? native.trim() : native) : entry.expect;
      assert.equal(opened.editor.quote, expected, `${surface} ${entry.name}: quote`);
      assert.equal(opened.editor.source, surface === 'assistant' ? null : 'Source: endpoints.md');
      assert.equal(opened.baseline.count, 0, `${surface} ${entry.name}: zero writes`);
      assert.equal(opened.baseline.sends, 0, `${surface} ${entry.name}: zero sends`);
      await cancelEditor(page);
      actual.push({ surface, name: entry.name, quote: opened.editor.quote, native, expected });
    }
  }
  const state = await fixtureState(page);
  assert.equal(state.count, 0, 'no draft writes across endpoint probes');
  assert.equal(state.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-028-endpoints',
    expected: '.katex 0/1/2 and .katex-display 0/1 endpoint semantics; hidden-only rejected; trailing-edge A to visible B accepted; hidden endpoint plus visible elsewhere accepted; native path kept when no visible .katex-html text is selected',
    actual: { cases: actual, writes: state.count, sends: state.sends },
  }));
  await h.close();
});

test('UC-029 file chip negatives: controls, images, forms, references, preview chips, malformed predicates, icon/label allowlist and excluded mixing', async (t) => {
  const h = await openFixture(t, { label: 'chip-negatives', sidebarHtml: sidebar([markdownPane({ id: 'md-neg', file: 'docs/neg.md', label: 'neg.md', body: '<p id="neg-md">Markdown path <code>src/app.ts</code></p>' })]) });
  const { page } = h;
  const results = [];
  const runCase = async (name, html) => {
    await clearSelection(page);
    await page.evaluate((markup) => {
      document.querySelector('#assistant-markdown').innerHTML = `<div id="neg-slot">${markup}</div>`;
      document.querySelector('#neg-md').innerHTML = '';
    }, `<div>Before ${html} after</div>`);
    await settle(page);
    await page.evaluate(() => window.__i006.selectContents('#neg-slot'));
    const state = await expectNoAdd(page, 'chip-' + name);
    results.push({ name, selection: state.selection });
    await clearSelection(page);
  };
  for (const [name, html] of CHIP_NEGATIVES) await runCase(name, html);
  // Live-DOM-only shapes that the HTML parser would restructure.
  await clearSelection(page);
  await page.evaluate((valid) => {
    document.querySelector('#assistant-markdown').innerHTML = `<div id="neg-slot"><div>Before ${valid} after</div></div>`;
    document.querySelector('#neg-slot button').appendChild(document.createElement('button')).textContent = 'nested';
  }, VALID_LINK);
  await settle(page);
  await page.evaluate(() => window.__i006.selectContents('#neg-slot'));
  const nestedButton = await expectNoAdd(page, 'chip-live-nested-button');
  results.push({ name: 'live nested button', selection: nestedButton.selection });
  await clearSelection(page);
  await page.evaluate((valid) => {
    document.querySelector('#assistant-markdown').innerHTML = `<div id="neg-slot"><div>Before ${valid} after</div></div>`;
    document.querySelector('#neg-slot button').appendChild(document.createTextNode('x'));
  }, VALID_CODE);
  await settle(page);
  await page.evaluate(() => window.__i006.selectContents('#neg-slot'));
  const extraText = await expectNoAdd(page, 'chip-live-code-extra-text-node');
  results.push({ name: 'live code label extra text node', selection: extraText.selection });
  await clearSelection(page);
  await page.evaluate((valid) => {
    document.querySelector('#assistant-markdown').innerHTML = `<div id="neg-slot"><div>Before ${valid} after</div></div>`;
    const button = document.querySelector('#neg-slot button');
    const br = document.createElement('br');
    br.appendChild(document.createTextNode('x'));
    button.append('label', br);
  }, VALID_LINK.replace('label</button>', '</button>'));
  await settle(page);
  await page.evaluate(() => window.__i006.selectContents('#neg-slot'));
  const brChild = await expectNoAdd(page, 'chip-live-br-child');
  results.push({ name: 'live br child', selection: brChild.selection });
  await clearSelection(page);
  // Icon-only selection of an otherwise valid chip.
  await page.evaluate((valid) => { document.querySelector('#assistant-markdown').innerHTML = `<div id="neg-slot"><div>Before ${valid} after</div></div>`; }, VALID_CODE);
  await settle(page);
  await page.evaluate(() => window.__i006.selectContents('#neg-slot svg'));
  const iconOnly = await expectNoAdd(page, 'chip-icon-only-selection');
  results.push({ name: 'icon-only selection', selection: iconOnly.selection });
  await clearSelection(page);
  await page.evaluate(() => window.__i006.selectContents('#neg-slot button'));
  const collapsedProbe = await page.evaluate(() => {
    const text = document.querySelector('#neg-slot button').lastChild;
    getSelection().setBaseAndExtent(text, 0, text, 0);
    return true;
  });
  assert.equal(collapsedProbe, true);
  const collapsed = await expectNoAdd(page, 'chip-collapsed-selection', { requireSelection: false });
  results.push({ name: 'collapsed selection', selection: collapsed.selection });
  await clearSelection(page);
  await page.evaluate(() => window.__i006.clear());
  const empty = await expectNoAdd(page, 'chip-empty-selection', { requireSelection: false });
  results.push({ name: 'empty selection', selection: empty.selection });
  // A blank chip label selected alone has no visible text; the icon contributes no characters.
  for (const [name, markup, selector] of [
    ['code blank label alone', codeChip('   '), '#neg-slot code'],
    ['link blank label alone', linkChip('   '), '#neg-slot button'],
  ]) {
    await clearSelection(page);
    await page.evaluate((html) => { document.querySelector('#assistant-markdown').innerHTML = `<div id="neg-slot">${html}</div>`; }, markup);
    await settle(page);
    await page.evaluate((sel) => window.__i006.selectContents(sel), selector);
    const state = await expectNoAdd(page, 'chip-' + name);
    results.push({ name, selection: state.selection });
    await clearSelection(page);
  }

  // Markdown preview negatives: no chip tolerance, and ref-chip/form nodes must fail closed in both surfaces.
  for (const [name, markup] of [
    ['preview synthetic valid chip', `<p>Before ${VALID_LINK} after</p>`],
    ['preview ref-chip span', '<p>Before <span data-ref-chip="file">src/app.ts</span> after</p>'],
    ['preview nested ref-chip span', '<p>Before <span data-ref-chip="file"><span>src/app.ts</span></span> after</p>'],
    ['preview ref-chip with valid math', `<p>Before <span data-ref-chip="file">${X2}</span> after</p>`],
    ['preview form text only', '<form><span>form text</span></form>'],
    ['preview form with valid math', `<form><span>${X2}</span></form>`],
    ['preview math mixed with ref-chip', `<p>${X2}<span data-ref-chip="file">ref</span></p>`],
    ['preview math mixed with form', `<div>${X2}<form><span>form text</span></form></div>`],
    ['preview valid chip mixed with ref-chip', `<div>${VALID_LINK}<span data-ref-chip="file">ref</span></div>`],
  ]) {
    await clearSelection(page);
    await page.evaluate(({ html, selector }) => { document.querySelector(selector).innerHTML = html; }, { html: markup, selector: '#md-neg-root' });
    await settle(page);
    await page.evaluate(() => window.__i006.selectContents('#md-neg-root'));
    const state = await expectNoAdd(page, 'chip-' + name);
    results.push({ name, selection: state.selection });
    await clearSelection(page);
  }
  const state = await fixtureState(page);
  assert.equal(state.count, 0, 'no draft writes across chip negatives');
  assert.equal(state.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-029-chip-negatives',
    expected: 'ordinary buttons, code toolbars, images image-only links, reference chips, forms, other svg/aria-hidden, malformed chip predicates/labels/icons, preview chips, icon-only/blank/collapsed/empty and excluded mixing never Add/open editor/write',
    actual: { count: results.length, results, writes: state.count, sends: state.sends },
  }));
  await h.close();
});

test('UC-029 math negatives: katex-error, wrapper structure, MathML/HTML allowlists, styles, children, foreign namespaces and hidden-only', async (t) => {
  const h = await openFixture(t, { label: 'math-negatives' });
  const { page } = h;
  const results = [];
  for (const [name, html] of MATH_NEGATIVES) {
    await clearSelection(page);
    await page.evaluate((markup) => {
      document.querySelector('#assistant-markdown').innerHTML = `<div id="neg-slot"><div>Before ${markup} after</div></div>`;
    }, html);
    await settle(page);
    await page.evaluate(() => window.__i006.selectContents('#neg-slot'));
    const state = await expectNoAdd(page, 'math-' + name);
    results.push({ name, selection: state.selection });
    await clearSelection(page);
  }
  // Live-DOM namespace cases (the HTML parser would normalize these).
  for (const entry of [
    { name: 'foreign namespace span in katex-html', apply: (root) => {
      const html = root.querySelector('.katex-html');
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'span');
      el.textContent = 'x';
      html.appendChild(el);
    } },
    { name: 'html namespace mi in mathml', apply: (root) => {
      const mrow = root.querySelector('.katex-mathml mrow');
      const el = document.createElementNS('http://www.w3.org/1999/xhtml', 'mi');
      el.textContent = 'y';
      mrow.appendChild(el);
    } },
    { name: 'mathml namespace element in katex-html', apply: (root) => {
      const html = root.querySelector('.katex-html');
      const el = document.createElementNS('http://www.w3.org/1998/Math/MathML', 'mi');
      el.textContent = 'y';
      html.appendChild(el);
    } },
  ]) {
    await clearSelection(page);
    await page.evaluate(({ fixture, name }) => {
      document.querySelector('#assistant-markdown').innerHTML = `<div id="neg-slot"><p>Before ${fixture} after</p></div>`;
      const root = document.querySelector('#neg-slot');
      if (name === 'foreign namespace span in katex-html') {
        const el = document.createElementNS('http://www.w3.org/2000/svg', 'span'); el.textContent = 'x'; root.querySelector('.katex-html').appendChild(el);
      } else if (name === 'html namespace mi in mathml') {
        const el = document.createElementNS('http://www.w3.org/1999/xhtml', 'mi'); el.textContent = 'y'; root.querySelector('.katex-mathml mrow').appendChild(el);
      } else {
        const el = document.createElementNS('http://www.w3.org/1998/Math/MathML', 'mi'); el.textContent = 'y'; root.querySelector('.katex-html').appendChild(el);
      }
    }, { fixture: X2, name: entry.name });
    await settle(page);
    await page.evaluate(() => window.__i006.selectContents('#neg-slot'));
    const state = await expectNoAdd(page, 'math-' + entry.name);
    results.push({ name: entry.name, selection: state.selection });
    await clearSelection(page);
  }
  // Hidden-only selections never produce a candidate.
  for (const entry of [
    { name: 'hidden-only mathml contents', apply: () => { const el = document.querySelector('#neg-slot .katex-mathml'); getSelection().setBaseAndExtent(el, 0, el, el.childNodes.length); } },
    { name: 'hidden-only katex zero-to-one', apply: () => { const el = document.querySelector('#neg-slot .katex'); getSelection().setBaseAndExtent(el, 0, el, 1); } },
    { name: 'hidden-only math node', apply: () => { const el = document.querySelector('#neg-slot .katex-mathml math'); getSelection().setBaseAndExtent(el, 0, el, el.childNodes.length); } },
  ]) {
    await clearSelection(page);
    await page.evaluate((fixture) => {
      document.querySelector('#assistant-markdown').innerHTML = `<div id="neg-slot"><p>Before ${fixture} after</p></div>`;
    }, X2);
    await settle(page);
    await page.evaluate(entry.apply);
    await settle(page);
    const state = await expectNoAdd(page, 'math-' + entry.name);
    results.push({ name: entry.name, selection: state.selection });
    await clearSelection(page);
  }
  const state = await fixtureState(page);
  assert.equal(state.count, 0, 'no draft writes across math negatives');
  assert.equal(state.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-029-math-negatives',
    expected: 'katex-error, malformed/extra/missing wrappers, unlisted MathML/HTML elements/attributes/namespaces, invalid or second style declarations, invalid style values, disallowed svg children/attrs, hidden-only and mixed excluded controls never Add/open editor/write',
    actual: { count: results.length, results, writes: state.count, sends: state.sends },
  }));
  await h.close();
});

test('UC-029 surfaces and owners: chip+math tolerance never reaches PDF/Office/plain/code/rendered HTML/plugin UI/tool/reasoning/user/unowned; mixed panes/concealed/hidden/running/stale owners reject', async (t) => {
  const h = await openFixture(t, {
    label: 'surface-and-owner-scope',
    assistant: '<p id="scope-placeholder">Placeholder.</p>',
    sidebarHtml: sidebar([markdownPane({ id: 'md-mix', file: 'docs/mix.md', label: 'mix.md', body: `<p id="mix-md">Markdown ${X2} tail</p>` })]),
  });
  const { page } = h;
  const results = [];
  const swap = async (selector, html) => {
    await clearSelection(page);
    await page.evaluate(({ selector, html }) => { document.querySelector(selector).innerHTML = html; }, { selector, html });
    await settle(page);
  };
  const selectAndAssert = async (name, selector) => {
    await page.evaluate((sel) => window.__i006.selectContents(sel), selector);
    const state = await expectNoAdd(page, 'scope-' + name);
    results.push({ name, selection: state.selection });
    await clearSelection(page);
  };
  await swap('#tool-row ._markdown_1ypvv_5', `<p>Tool ${linkChip('ToolLink')} ${X2}</p>`);
  await selectAndAssert('tool-call row', '#tool-row ._markdown_1ypvv_5');
  await clearSelection(page);
  await page.evaluate((html) => {
    const section = document.createElement('section');
    section.id = 'user-row';
    section.dataset.chatFlowKind = 'user-message';
    section.innerHTML = html;
    document.querySelector('main').append(section);
  }, `<div class="_markdown_1ypvv_5"><p>User ${linkChip('UserLink')} ${X2}</p></div>`);
  await settle(page);
  await selectAndAssert('user-message row', '#user-row p');
  await swap('#user-row ._markdown_1ypvv_5', '<p>User <button type="button" data-ref-chip="file">src/app.ts</button></p>');
  await selectAndAssert('user-message reference chip', '#user-row p');
  await swap('#unowned', `<p>Unowned ${linkChip('Unowned')} ${X2}</p>`);
  await selectAndAssert('unowned content', '#unowned p');
  await swap('#assistant-markdown', `<div data-chat-group-part="reasoning"><p>Reasoning ${linkChip('Reasoning')} ${X2}</p></div>`);
  await selectAndAssert('reasoning part', '#assistant-markdown p');
  await swap('#assistant-markdown', `<div data-inline-comments-ui><p>Plugin ${linkChip('Plugin')} ${X2}</p></div>`);
  await selectAndAssert('plugin UI assistant', '#assistant-markdown p');
  // Mixed panes: assistant -> markdown preview (original markdown content).
  await clearSelection(page);
  await page.evaluate((chip) => {
    document.querySelector('#assistant-markdown').innerHTML = `<p id="mix-assistant">Assistant ${chip} tail</p>`;
    const start = document.querySelector('#mix-assistant').firstChild;
    const end = document.querySelector('#mix-md');
    getSelection().setBaseAndExtent(start, 0, end, end.childNodes.length);
  }, linkChip('MixChip'));
  await settle(page);
  await expectNoAdd(page, 'mixed assistant-markdown');
  results.push({ name: 'mixed assistant-markdown', selection: await page.evaluate(() => getSelection().toString()) });
  await clearSelection(page);
  // assistant -> user-message row
  await page.evaluate((chip) => {
    document.querySelector('#assistant-markdown').innerHTML = `<p id="mix-assistant">Assistant ${chip} tail</p>`;
    document.querySelector('#user-row ._markdown_1ypvv_5').innerHTML = `<p id="mix-user">User ${chip} tail</p>`;
    const start = document.querySelector('#mix-assistant').firstChild;
    const end = document.querySelector('#mix-user');
    getSelection().setBaseAndExtent(start, 0, end, end.childNodes.length);
  }, linkChip('MixChip'));
  await settle(page);
  await expectNoAdd(page, 'mixed assistant-user');
  results.push({ name: 'mixed assistant-user', selection: await page.evaluate(() => getSelection().toString()) });
  await clearSelection(page);
  await swap('#md-mix-root', `<div data-inline-comments-ui><p>Plugin ${X2} and ${linkChip('PreviewPlugin')}</p></div>`);
  await selectAndAssert('plugin UI markdown', '#md-mix-root p');
  await swap('#md-mix-root', `<p id="mix-md">Markdown ${X2} tail</p>`);
  const ownerMarkup = `<p id="owner-p">Owner ${linkChip('Owner')} ${X2}</p>`;
  await swap('#assistant-markdown', ownerMarkup);
  await page.evaluate(() => { document.querySelector('#assistant-row').hidden = true; });
  await selectAndAssert('assistant hidden owner', '#owner-p');
  await page.evaluate(() => { document.querySelector('#assistant-row').hidden = false; });
  await swap('#assistant-markdown', ownerMarkup);
  await page.evaluate(() => { document.querySelector('#assistant-row').dataset.chatNodeKey = 'A-running'; });
  await selectAndAssert('assistant running owner', '#owner-p');
  await page.evaluate(() => { document.querySelector('#assistant-row').dataset.chatNodeKey = 'A-done'; });
  await swap('#assistant-markdown', ownerMarkup);
  await page.evaluate(() => { document.querySelector('#assistant-row').dataset.chatNodeKey = 'A-tool'; });
  await selectAndAssert('assistant unknown node key', '#owner-p');
  await page.evaluate(() => { document.querySelector('#assistant-row').dataset.chatNodeKey = 'A-done'; });
  await swap('#assistant-markdown', `<p>Before <span aria-hidden="true">${X2}</span> after</p>`);
  await selectAndAssert('concealed wrapper around math', '#assistant-markdown p');
  await swap('#tool-row ._markdown_1ypvv_5', `<p>Tool ${X2}</p>`);
  await selectAndAssert('tool-call row math only', '#tool-row ._markdown_1ypvv_5 p');
  await swap('#user-row ._markdown_1ypvv_5', `<p>User ${X2}</p>`);
  await selectAndAssert('user-message row math only', '#user-row p');
  await swap('#unowned', `<p>Unowned ${X2}</p>`);
  await selectAndAssert('unowned math only', '#unowned p');

  // Per-surface fixtures for the remaining panes.
  const scopeCases = [
    {
      name: 'rendered-html',
      make: () => markdownPane({ id: 'scope-html', file: 'docs/scope.html', label: 'scope.html', kind: 'html', marker: PREVIEW + 'html', body: `<p>Before ${linkChip('HTMLLink')} ${X2} after</p>` }),
      selector: '#scope-html-root',
    },
    {
      name: 'preview-synthetic-chip',
      make: () => markdownPane({ id: 'scope-chip', file: 'docs/scope.md', label: 'scope.md', body: `<p>Before ${linkChip('PreviewLink')} after</p>` }),
      selector: '#scope-chip-root',
    },
    {
      name: 'plain-preview',
      make: () => pane({
        id: 'scope-plain', kind: 'text', marker: PREVIEW + 'text', url: 'dsh-resource://file/session/A/data/scope.txt', label: 'scope.txt', title: 'data/scope.txt',
        content: `<div data-textpreview-plain><pre data-textpreview-page="1"><div id="scope-plain-line" data-textpreview-line="1">Before ${linkChip('PlainLink')} ${X2} after\n</div></pre></div>`,
      }),
      selector: '#scope-plain-line',
    },
    {
      name: 'code-preview',
      make: () => pane({
        id: 'scope-code', kind: 'code', marker: PREVIEW + 'code', url: 'dsh-resource://file/session/A/src/scope.ts', label: 'scope.ts', title: 'src/scope.ts',
        content: `<div data-code-preview><div data-line-numbers="true"><div data-code-block-banner>TypeScript <button type="button">Copy</button></div><div data-code-block-content><pre><code id="scope-code-line"><span class="line">Before ${linkChip('CodeLink')} ${X2} after</span>\n</code></pre></div></div></div>`,
      }),
      selector: '#scope-code-line',
    },
  ];
  for (const entry of scopeCases) {
    const scopeHandle = await openFixture(t, { label: 'scope-' + entry.name, sidebarHtml: sidebar([entry.make()]) });
    await scopeHandle.page.evaluate((selector) => window.__i006.selectContents(selector), entry.selector);
    const state = await expectNoAdd(scopeHandle.page, 'scope-' + entry.name);
    results.push({ name: entry.name, selection: state.selection });
    assert.equal((await fixtureState(scopeHandle.page)).count, 0, entry.name + ': no write');
    await scopeHandle.close();
  }
  for (const entry of [
    { name: 'pdf', kind: 'pdf', file: 'docs/scope.pdf', text: `<span role="presentation">PDF passage.</span><button id="scope-pdf-chip" type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t">${iconX3}PDFChip</button><span id="scope-pdf-math" class="katex">${X2}</span>` },
    { name: 'office', kind: 'office', file: 'docs/scope.docx', text: `<span role="presentation">Office passage.</span><button id="scope-office-chip" type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t">${iconX3}OfficeChip</button><span id="scope-office-math" class="katex">${X2}</span>` },
  ]) {
    const scopeHandle = await openFixture(t, { label: 'scope-' + entry.name, sidebarHtml: sidebar([livePdfPane({ id: 'scope-' + entry.kind, kind: entry.kind, file: entry.file, text: entry.text })]) });
    const buttonSel = entry.kind === 'pdf' ? '#scope-pdf-chip' : '#scope-office-chip';
    const mathSel = entry.kind === 'pdf' ? '#scope-pdf-math' : '#scope-office-math';
    await scopeHandle.page.evaluate((selector) => window.__i006.selectContents(selector), buttonSel);
    const chipState = await expectNoAdd(scopeHandle.page, 'scope-' + entry.name + '-chip');
    results.push({ name: entry.name + ' chip', selection: chipState.selection });
    await clearSelection(scopeHandle.page);
    await scopeHandle.page.evaluate((selector) => window.__i006.selectContents(selector), mathSel);
    const mathState = await expectNoAdd(scopeHandle.page, 'scope-' + entry.name + '-math');
    results.push({ name: entry.name + ' math', selection: mathState.selection });
    assert.equal((await fixtureState(scopeHandle.page)).count, 0, entry.name + ': no write');
    await scopeHandle.close();
  }

  const state = await fixtureState(page);
  assert.equal(state.count, 0, 'no draft writes across surface/owner negatives');
  assert.equal(state.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-029-surfaces-owners',
    expected: 'chip+math tolerance stays inside assistant-step rows and sidebar markdown; other surfaces/owners/mixed panes/concealed wrappers reject with no Add/editor/write',
    actual: { count: results.length, results: results.map(({ name, selection }) => ({ name, selection })), writes: state.count, sends: state.sends },
  }));
  await h.close();
});

test('UC-030 preservation: plain assistant/Markdown native quotes and visibleAnchor, INT-004 link glyphs, Code/Plain/PDF/Office sources, Save', async (t) => {
  const h = await openFixture(t, {
    label: 'preserve-native',
    assistant: '<p id="plain-a">Finished assistant passage here.</p>',
    sidebarHtml: sidebar([markdownPane({ id: 'md-preserve', file: 'docs/preserve.md', label: 'preserve.md', body: '<p id="plain-m">Choose <strong>second</strong> phrase now.</p>' })]),
  });
  const { page } = h;
  await dragSpec(page, { start: { sel: '#plain-a', text: 'assistant passage' }, end: { sel: '#plain-a', text: 'assistant passage', which: 'end' } }, '');
  const aNative = await page.evaluate(() => getSelection().toString());
  assert.equal(aNative, 'assistant passage');
  assert.equal(await waitAdd(page, 1), 1, 'plain assistant drag offers Add');
  const aInfo = await assertPopup(page, { feature: false, label: 'plain assistant' });
  assert.ok(aInfo.visible, 'plain assistant uses visibleAnchor');
  const aOpened = await openEditor(page);
  assert.equal(aOpened.editor.quote, aNative);
  assert.equal(aOpened.editor.source, null);
  assert.equal(aOpened.baseline.count, 0);
  await cancelEditor(page);
  await dragSpec(page, { start: { sel: '#plain-m', text: 'second phrase' }, end: { sel: '#plain-m', text: 'second phrase', which: 'end' } }, '');
  const mNative = await page.evaluate(() => getSelection().toString());
  assert.equal(mNative, 'second phrase');
  assert.equal(await waitAdd(page, 1), 1, 'plain Markdown drag offers Add');
  const mInfo = await assertPopup(page, { feature: false, label: 'plain markdown' });
  assert.ok(mInfo.visible, 'plain Markdown uses visibleAnchor');
  const mOpened = await openEditor(page);
  assert.equal(mOpened.editor.quote, mNative);
  assert.equal(mOpened.editor.source, 'Source: preserve.md');
  assert.equal(mOpened.baseline.count, 0);
  await cancelEditor(page);
  const preserveState = await fixtureState(page);
  assert.equal(preserveState.count, 0);
  assert.equal(preserveState.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-030-preserve-plain',
    expected: 'plain assistant and non-math Markdown selections keep native quote, visibleAnchor geometry, attribution and zero writes',
    actual: { assistant: { native: aNative, quote: aOpened.editor.quote, source: aOpened.editor.source, anchor: 'visible' }, markdown: { native: mNative, quote: mOpened.editor.quote, source: mOpened.editor.source, anchor: 'visible' }, writes: 0 },
  }));
  await h.close();

  // INT-004 pinned link glyph behavior remains: exact native quote, text-fragment anchor, Save response source.
  const lh = await openFixture(t, {
    label: 'preserve-link-glyph',
    assistant: `<p id="ga-link">Lead ${linkGA('GitHub link')} tail</p>`,
    sidebarHtml: sidebar([markdownPane({ id: 'md-link', file: 'docs/links.md', label: 'links.md', body: `<p id="md-link-p">Intro ${linkX3('Preview link')} tail</p>` })]),
  });
  await dragSpec(lh.page, { start: { sel: '#ga-link', text: 'Lead' }, end: { sel: '#ga-link', text: 'tail', which: 'end' } }, '');
  const linkNative = await lh.page.evaluate(() => getSelection().toString());
  assert.equal(linkNative, 'Lead GitHub link tail');
  assert.equal(await waitAdd(lh.page, 1), 1, 'link glyph drag offers Add');
  const linkInfo = await assertPopup(lh.page, { feature: true, label: 'link glyph' });
  assert.ok(linkInfo.textAnchor, 'link glyph uses SD-015 text anchor');
  const linkOpened = await openEditor(lh.page);
  assert.equal(linkOpened.editor.quote, linkNative);
  assert.equal(linkOpened.editor.source, null);
  const linkSaved = await fillNoteAndSave(lh.page, 'Link note.');
  assert.equal(linkSaved.beforeClick.count, 0);
  assert.equal(linkSaved.after.count, 1);
  assert.equal(linkSaved.after.chips.length, 1);
  assert.equal(linkSaved.after.sends, 0);
  const linkRef = linkSaved.after.writes[0].value.ref;
  assert.match(linkRef, /^<dsh-response-comment version="1" [^>]*message-id="A-message" seq="12\.125"/);
  assert.ok(linkRef.includes('<quote>Lead GitHub link tail</quote>'));
  await lh.page.evaluate(() => window.__i006.clear());
  await settle(lh.page);
  await dragSpec(lh.page, { start: { sel: '#md-link-p', text: 'Intro' }, end: { sel: '#md-link-p', text: 'tail', which: 'end' } }, '');
  const mdLinkNative = await lh.page.evaluate(() => getSelection().toString());
  assert.equal(mdLinkNative, 'Intro Preview link tail');
  assert.equal(await waitAdd(lh.page, 1), 1, 'markdown link glyph drag offers Add');
  await assertPopup(lh.page, { feature: true, label: 'markdown link glyph' });
  const mdLinkOpened = await openEditor(lh.page);
  assert.equal(mdLinkOpened.editor.quote, mdLinkNative);
  assert.equal(mdLinkOpened.editor.source, 'Source: links.md');
  assert.equal(mdLinkOpened.baseline.count, 1, 'existing saved response chip does not change on Markdown editor open');
  await cancelEditor(lh.page);
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-030-preserve-link-glyph',
    expected: 'INT-004 link glyph tolerance preserved in assistant and Markdown: exact native quote, text anchor, assistant response ref, filename-only Markdown source',
    actual: { assistant: { native: linkNative, quote: linkOpened.editor.quote, ref: linkRef, anchor: 'text', writes: linkSaved.after.count }, markdown: { native: mdLinkNative, quote: mdLinkOpened.editor.quote, source: mdLinkOpened.editor.source, anchor: 'text' } },
  }));
  await lh.close();

  // Code / Plain preservation.
  const codeHandle = await openFixture(t, { label: 'preserve-code', sidebarHtml: sidebar([pane({ id: 'code-pane', kind: 'code', marker: PREVIEW + 'code', url: 'dsh-resource://file/session/A/src/demo.ts', label: 'demo.ts', title: 'src/demo.ts', content: codeBody })]) });
  const codeNative = await dragAcross(codeHandle.page, { sel: '#code-pane [data-code-block-content] code', text: 'alpha' }, { sel: '#code-pane [data-code-block-content] code', text: 'alpha', which: 'end' });
  assert.equal(codeNative, 'alpha');
  assert.equal(await waitAdd(codeHandle.page, 1), 1, 'Code selection offers Add');
  await assertPopup(codeHandle.page, { feature: false, label: 'code' });
  const codeOpened = await openEditor(codeHandle.page);
  assert.equal(codeOpened.editor.quote, 'alpha');
  assert.equal(codeOpened.editor.source, 'Source: src/demo.ts:1');
  assert.equal(codeOpened.baseline.count, 0);
  const codeSaved = await fillNoteAndSave(codeHandle.page, 'Code note.');
  assert.equal(codeSaved.beforeClick.count, 0);
  assert.equal(codeSaved.after.count, 1);
  const codeRef = codeSaved.after.writes[0].value.ref;
  assert.match(codeRef, /^<dsh-sidebar-comment version="2" /);
  assert.ok(codeRef.includes('<source renderer="code" file-kind="workspace-relative" first-line="1" last-line="1">src/demo.ts</source>'));
  assert.equal(codeSaved.after.chips.length, 1);
  assert.equal(codeSaved.after.sends, 0);
  await codeHandle.close();

  const plainHandle = await openFixture(t, { label: 'preserve-plain-preview', sidebarHtml: sidebar([pane({ id: 'plain-pane', kind: 'text', marker: PREVIEW + 'text', url: 'dsh-resource://file/session/A/data/notes.txt', label: 'notes.txt', title: 'data/notes.txt', content: plainBody })]) });
  const plainNative = await dragAcross(plainHandle.page, { sel: '#plain-pane [data-textpreview-line="2"]', text: 'second' }, { sel: '#plain-pane [data-textpreview-line="2"]', text: 'second', which: 'end' });
  assert.equal(plainNative, 'second');
  assert.equal(await waitAdd(plainHandle.page, 1), 1, 'Plain selection offers Add');
  await assertPopup(plainHandle.page, { feature: false, label: 'plain' });
  const plainOpened = await openEditor(plainHandle.page);
  assert.equal(plainOpened.editor.quote, 'second');
  assert.equal(plainOpened.editor.source, 'Source: data/notes.txt:2');
  assert.equal(plainOpened.baseline.count, 0);
  await cancelEditor(plainHandle.page);
  await plainHandle.close();

  for (const entry of [
    { name: 'pdf', kind: 'pdf', file: 'docs/report.pdf', text: '<span role="presentation">Page one alpha.</span>', quote: 'Page one alpha.' },
    { name: 'office', kind: 'office', file: 'docs/report.docx', text: '<span role="presentation">Office line beta.</span>', quote: 'Office line beta.' },
  ]) {
    const docHandle = await openFixture(t, { label: 'preserve-' + entry.name, sidebarHtml: sidebar([livePdfPane({ id: 'doc-' + entry.kind, kind: entry.kind, file: entry.file, text: entry.text })]) });
    const native = await dragAcross(docHandle.page, { sel: `#doc-${entry.kind} .textLayer`, text: entry.quote }, { sel: `#doc-${entry.kind} .textLayer`, text: entry.quote, which: 'end' });
    assert.equal(native, entry.quote);
    assert.equal(await waitAdd(docHandle.page, 1), 1, entry.name + ' selection offers Add');
    await assertPopup(docHandle.page, { feature: false, label: entry.name });
    const opened = await openEditor(docHandle.page);
    assert.equal(opened.editor.quote, entry.quote);
    assert.equal(opened.editor.source, 'Source: ' + entry.file.split('/').pop());
    assert.equal(opened.baseline.count, 0);
    await cancelEditor(docHandle.page);
    assert.equal((await fixtureState(docHandle.page)).count, 0);
    console.log('I006_CASE', JSON.stringify({
      case: 'UC-030-preserve-' + entry.name,
      expected: entry.name + ' selection keeps filename-only source, Add/editor and zero writes',
      actual: { native, quote: opened.editor.quote, source: opened.editor.source, writes: 0 },
    }));
    await docHandle.close();
  }
  console.log('I006_CASE', JSON.stringify({
    case: 'UC-030-preserve-code-plain',
    expected: 'Code/Plain selections keep workspace-relative sources with lines, visibleAnchor, Save chip and zero writes before Save',
    actual: { code: { native: codeNative, quote: codeOpened.editor.quote, source: codeOpened.editor.source, writes: codeSaved.after.count, chips: codeSaved.after.chips.length, ref: codeRef }, plain: { native: plainNative, quote: plainOpened.editor.quote, source: plainOpened.editor.source, writes: 0 } },
  }));
});

test('SD-019 geometry: chip and math selections anchor on clipped visible-text slices, excluding icon and math glyph rects', async (t) => {
  const h = await openFixture(t, {
    label: 'sd019-geometry',
    assistant: `<p id="tall-chip">Lead ${linkChip('Tall')} tail</p><p id="tall-math">Before ${SQRT} after</p>`,
    sidebarHtml: sidebar([markdownPane({ id: 'md-tall', file: 'docs/tall.md', label: 'tall.md', body: `<p id="tall-md">Before ${SQRT} after</p>` })]),
  });
  const { page } = h;
  await page.addStyleTag({ content: '#tall-chip button svg{width:72px;height:72px;vertical-align:top}#tall-chip button{vertical-align:top}#tall-math{position:relative;margin-top:170px}#tall-math .katex-mathml{font-size:72px;top:-80px}#tall-md{position:relative;margin-top:150px}#tall-md .katex-mathml{font-size:72px;top:-70px}' });
  await dragSpec(page, { start: { sel: '#tall-chip', text: 'Lead' }, end: { sel: '#tall-chip', text: 'tail', which: 'end' } }, '');
  assert.equal(await waitAdd(page, 1), 1, 'tall chip drag offers Add');
  const chipInfo = await assertPopup(page, { feature: true, label: 'tall chip' });
  assert.ok(chipInfo.textAnchor && chipInfo.visible, 'tall chip computes both anchors');
  assert.ok((chipInfo.range.bottom - chipInfo.range.top) > (chipInfo.textAnchor.bottom - chipInfo.textAnchor.top) + 10, 'chip icon height inflates the range rect but not the text anchor');
  assert.ok(Math.abs(chipInfo.popup.expectedText.top - chipInfo.popup.expectedVisible.top) > 1, 'chip text anchor differs from range-visible anchor');
  assert.ok(Math.abs(chipInfo.popup.styleTop - chipInfo.popup.expectedVisible.top) > 1, 'Add is not positioned from the glyph-inclusive range rect');
  const chipOpened = await openEditor(page);
  assert.equal(chipOpened.editor.quote, 'Lead Tall tail');
  assert.equal(chipOpened.baseline.count, 0);
  await cancelEditor(page);

  await dragSpec(page, { start: { sel: '#tall-math', text: 'Before' }, end: { sel: '#tall-math', text: 'after', which: 'end' } }, '');
  assert.equal(await waitAdd(page, 1), 1, 'tall math drag offers Add');
  const mathInfo = await assertPopup(page, { feature: true, label: 'tall math' });
  assert.ok(mathInfo.textAnchor && mathInfo.visible, 'tall math computes both anchors');
  assert.ok((mathInfo.range.bottom - mathInfo.range.top) > (mathInfo.textAnchor.bottom - mathInfo.textAnchor.top) + 10, 'math svg height inflates the range rect but not the text anchor');
  assert.ok(Math.abs(mathInfo.popup.expectedText.top - mathInfo.popup.expectedVisible.top) > 1, 'math text anchor differs from range-visible anchor');
  assert.ok(Math.abs(mathInfo.popup.styleTop - mathInfo.popup.expectedVisible.top) > 1, 'math Add is not positioned from the glyph-inclusive range rect');
  const mathOpened = await openEditor(page);
  assert.equal(mathOpened.editor.quote, 'Before x after');
  assert.equal(mathOpened.editor.source, null);
  assert.equal(mathOpened.baseline.count, 0);
  await cancelEditor(page);

  await dragSpec(page, { start: { sel: '#tall-md', text: 'Before' }, end: { sel: '#tall-md', text: 'after', which: 'end' } }, '');
  assert.equal(await waitAdd(page, 1), 1, 'tall markdown math drag offers Add');
  const mdInfo = await assertPopup(page, { feature: true, label: 'tall markdown math' });
  assert.ok(mdInfo.textAnchor && mdInfo.visible, 'tall markdown math computes both anchors');
  assert.ok((mdInfo.range.bottom - mdInfo.range.top) > (mdInfo.textAnchor.bottom - mdInfo.textAnchor.top) + 10, 'markdown math svg inflates range but not text anchor');
  assert.ok(Math.abs(mdInfo.popup.expectedText.top - mdInfo.popup.expectedVisible.top) > 1, 'markdown math text anchor differs from range-visible anchor');
  assert.ok(Math.abs(mdInfo.popup.styleTop - mdInfo.popup.expectedVisible.top) > 1, 'markdown math Add uses the text anchor');
  const mdOpened = await openEditor(page);
  assert.equal(mdOpened.editor.quote, 'Before x after');
  assert.equal(mdOpened.editor.source, 'Source: tall.md');
  assert.equal(mdOpened.baseline.count, 0);
  await cancelEditor(page);
  const state = await fixtureState(page);
  assert.equal(state.count, 0);
  assert.equal(state.sends, 0);
  console.log('I006_CASE', JSON.stringify({
    case: 'SD-019-geometry',
    expected: 'chip/math selections use the clipped text-slice anchor (excluding icon/MathML/svg rects), never the glyph-inclusive range anchor; non-affected selections keep visibleAnchor',
    actual: {
      chip: { textAnchor: chipInfo.textAnchor, visible: chipInfo.visible, rangeHeight: chipInfo.range.height, popup: [chipInfo.popup.styleLeft, chipInfo.popup.styleTop], expectedText: chipInfo.popup.expectedText, expectedVisible: chipInfo.popup.expectedVisible },
      assistantMath: { textAnchor: mathInfo.textAnchor, visible: mathInfo.visible, rangeHeight: mathInfo.range.height, popup: [mathInfo.popup.styleLeft, mathInfo.popup.styleTop], expectedText: mathInfo.popup.expectedText, expectedVisible: mathInfo.popup.expectedVisible },
      markdownMath: { textAnchor: mdInfo.textAnchor, visible: mdInfo.visible, rangeHeight: mdInfo.range.height, popup: [mdInfo.popup.styleLeft, mdInfo.popup.styleTop], expectedText: mdInfo.popup.expectedText, expectedVisible: mdInfo.popup.expectedVisible },
    },
  }));
  await h.close();
});
