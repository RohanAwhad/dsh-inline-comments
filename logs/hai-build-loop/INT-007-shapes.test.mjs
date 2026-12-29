// Reviewer-owned offline integration runner for INT-007 I-009 (UC-032..UC-035),
// including the amended-spec DSH 0.3 PDF/Office PreviewFrame content-wrapper and
// Office native-slot chain cases (round 4 spec).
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
const ORIGIN = 'https://int007-shapes.invalid';
const PREVIEW = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/';
const SEALED_CLIENT_SHA256 = '6a8c718aa8f695e27f6b1c29bb3b5e56fada810d912743049fa544e9588568fa';
const PIN_FILE = 'logs/hai-spec-loop/INT-007/pins.sha256';
const EXPECTED_PIN_COUNT = 44;
const EXPECTED_SPEC_SHA = 'b9717407d793ec5de907741020ff78b18edb423fe0452d3ef6fe4a821c45edf3';
const EXPECTED_STATE_SHA = 'c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4';

assert.equal(process.version, 'v24.24.0', 'I-009 requires the bundled Node v24.24.0');
assert.equal(process.env.HAI_LEGACY_CLIENT, undefined, 'HAI_LEGACY_CLIENT must be unset');
assert.equal(resolve(ROOT), process.cwd(), 'runner must be executed from the INT-007 worktree root');

// Verify pins first; a missing or mismatched pin is a blocked gate, never invented evidence.
const pinCheck = spawnSync('sha256sum', ['-c', PIN_FILE], { cwd: ROOT, encoding: 'utf8' });
assert.equal(pinCheck.status, 0, 'renderer pins must verify:\n' + pinCheck.stdout + pinCheck.stderr);
const pinOk = pinCheck.stdout.split('\n').filter(line => /: OK$/.test(line));
assert.equal(pinOk.length, EXPECTED_PIN_COUNT, 'all pinned entries must verify:\n' + pinCheck.stdout);
const pinText = readFileSync(resolve(ROOT, PIN_FILE), 'utf8');
assert.equal(pinText.split('\n').filter(Boolean).length, EXPECTED_PIN_COUNT, 'pins file entries');
for (const expected of [
  'primitives-lib-class-map.txt: OK', 'primitives-lib-inline-mention.txt: OK', 'primitives-lib-file-link.txt: OK',
  'primitives-lib-anchor.txt: OK', 'primitives-lib-link-icon-artwork.txt: OK', 'primitives-lib-globe-outline.txt: OK',
  'primitives-lib-markdown-root.txt: OK', 'primitives-MarkdownText.tsx: OK', 'sidebar-MarkdownBody.tsx: OK',
  'previewframe-PreviewFrame.tsx: OK', 'previewframe-lib-content-wrapper.txt: OK', 'reviewer-i011-wrapper-evidence.txt: OK',
  'office-OfficeBody.tsx: OK', 'office-mount.ts: OK', 'office-Preview.tsx: OK',
  'office-lib-OfficeBody-native-slot.txt: OK', 'office-lib-native-slot-registration.txt: OK',
  'reviewer-i011-office-native-slot-evidence.txt: OK',
]) assert.ok(pinOk.some(line => line.includes(expected)), 'missing verified pin ' + expected);

const classMap = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-007/pins/primitives-lib-class-map.txt'), 'utf8');
for (const token of ['G5Nw3G_fileMention', 'G5Nw3G_fileLink', 'G5Nw3G_linkIcon', 'G5Nw3G_markdown']) {
  assert.ok(classMap.includes(token), 'pinned 0.3 class map missing token ' + token);
}
const markdownRootPin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-007/pins/primitives-lib-markdown-root.txt'), 'utf8');
assert.ok(markdownRootPin.includes('MarkdownText_module_css_default.markdown'), 'pinned root must use the module markdown class');
assert.ok(markdownRootPin.includes('data-text-interaction-source'), 'pinned root must carry the native interaction marker');
const inlineMentionPin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-007/pins/primitives-lib-inline-mention.txt'), 'utf8');
for (const token of ['fileMention', 'linkIcon', 'aria-label', 'contextMenuProps']) assert.ok(inlineMentionPin.includes(token), 'pinned inline mention missing ' + token);
const fileLinkPin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-007/pins/primitives-lib-file-link.txt'), 'utf8');
for (const token of ['fileMention', 'fileLink', 'linkIcon', 'getTriggerProps']) assert.ok(fileLinkPin.includes(token), 'pinned file link missing ' + token);
const anchorPin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-007/pins/primitives-lib-anchor.txt'), 'utf8');
for (const token of ['getTriggerProps', '_blank', 'noopener noreferrer', 'linkIcon']) assert.ok(anchorPin.includes(token), 'pinned anchor missing ' + token);
const artworkPin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-007/pins/primitives-shared-artwork.tsx'), 'utf8');
assert.ok(artworkPin.includes('vectorEffect="non-scaling-stroke"'), 'pinned 0.3 artwork must carry vectorEffect');
const oldAbsencePin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-007/pins/primitives-old-token-absence.txt'), 'utf8');
assert.ok(oldAbsencePin.includes('_markdown_1ypvv_5'), 'old-token absence pin provenance');
const previewFramePin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-007/pins/previewframe-PreviewFrame.tsx'), 'utf8');
assert.ok(previewFramePin.includes('data-textpreview-content'), 'pinned PreviewFrame must carry the content wrapper marker');
assert.ok(previewFramePin.includes('{children}'), 'pinned PreviewFrame must render children inside the content wrapper');
const previewWrapperPin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-007/pins/previewframe-lib-content-wrapper.txt'), 'utf8');
assert.ok(previewWrapperPin.includes('data-textpreview-content'), 'compiled PreviewFrame wrapper pin must carry the marker');
const officeBodyPin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-007/pins/office-OfficeBody.tsx'), 'utf8');
for (const token of ['sidebar.right.tab.document.office.native', 'sidebar.right.tab.document.office.pdf', 'fallback']) {
  assert.ok(officeBodyPin.includes(token), 'pinned OfficeBody missing ' + token);
}
const officeNativePin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-007/pins/office-lib-OfficeBody-native-slot.txt'), 'utf8');
assert.ok(officeNativePin.includes('sidebar.right.tab.document.office.native'), 'compiled OfficeBody pin must carry the native slot');
const officeRegistrationPin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-007/pins/office-lib-native-slot-registration.txt'), 'utf8');
assert.ok(officeRegistrationPin.includes('sidebar.right.tab.document.office.native'), 'compiled native-slot registration pin must carry the slot name');
const officeLiveEvidencePin = readFileSync(resolve(ROOT, 'logs/hai-spec-loop/INT-007/pins/reviewer-i011-office-native-slot-evidence.txt'), 'utf8');
assert.ok(officeLiveEvidencePin.includes('sidebar.right.tab.document.office.native'), 'live Office evidence pin must show the native slot chain');

const clientBytes = readFileSync(resolve(ROOT, 'client.js'));
const clientSha = createHash('sha256').update(clientBytes).digest('hex');
assert.equal(clientSha, SEALED_CLIENT_SHA256, 'loaded client.js must be the sealed T-010 artifact');
if (process.env.INT007_CLIENT_SHA256) assert.equal(process.env.INT007_CLIENT_SHA256, SEALED_CLIENT_SHA256, 'INT007_CLIENT_SHA256 must match the sealed digest');
const specSha = createHash('sha256').update(readFileSync(resolve(ROOT, 'spec.md'))).digest('hex');
const stateSha = createHash('sha256').update(readFileSync(resolve(ROOT, '.hai/state.yaml'))).digest('hex');
assert.equal(specSha, EXPECTED_SPEC_SHA, 'reviewed spec snapshot must match the amended round-4 spec');
assert.equal(stateSha, EXPECTED_STATE_SHA, 'reviewed state snapshot must match the accepted authority');

// Exact DSH 0.3.0-rc.5 LinkIcon shapes: fallback globe, known-host site mark and non-URL category artworks.
const iconV3Fallback = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M7.99986 14.0887C11.3626 14.0887 14.0886 11.3627 14.0886 7.99998C14.0886 4.63727 11.3626 1.91125 7.99986 1.91125C4.63715 1.91125 1.91113 4.63727 1.91113 7.99998C1.91113 11.3627 4.63715 14.0887 7.99986 14.0887Z" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M2.34619 8H13.6538" stroke="currentColor" stroke-linecap="square"></path><path vector-effect="non-scaling-stroke" d="M7.99976 14.0889C9.23509 14.0889 10.1743 11.3629 10.1743 8.00006C10.1743 4.63739 9.23509 1.91138 7.99976 1.91138" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M7.99973 14.0889C6.76445 14.0889 5.8252 11.3629 5.8252 8.00006C5.8252 4.63739 6.76445 1.91138 7.99973 1.91138" stroke="currentColor"></path></svg>';
const iconV3Site = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="-2 -2 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8 1C4.13401 1 1 4.13401 1 8C1 11.866 4.13401 15 8 15C11.866 15 15 11.866 15 8C15 4.13401 11.866 1 8 1Z" fill="currentColor"></path></svg>';
const iconV3Code = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M4.67398 4.25061L1.36094 7.86484C1.29085 7.9413 1.29085 8.05866 1.36094 8.13513L4.67398 11.7494" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M11.3262 4.25061L14.6392 7.86484C14.7093 7.9413 14.7093 8.05866 14.6392 8.13513L11.3262 11.7494" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M9.56222 3.62573L6.43774 12.3743" stroke="currentColor"></path></svg>';
const iconV3Folder = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M1.50439 3.11059C1.50439 2.55831 1.95211 2.1106 2.50439 2.1106H5.43389C5.67773 2.1106 5.91318 2.19969 6.09593 2.36113L7.71649 3.79265C7.89924 3.95409 8.1347 4.04319 8.3785 4.04319H13.4958C14.0481 4.04319 14.4958 4.4909 14.4958 5.04319V12.8894C14.4958 13.4417 14.0481 13.8894 13.4958 13.8894H2.50439C1.95211 13.8894 1.50439 13.4417 1.50439 12.8894V4.04319V3.11059Z" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M3.63501 7.66614H12.3647" stroke="currentColor"></path></svg>';
const iconV3Photo = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M12.4326 2.38086H3.56763C2.46306 2.38086 1.56763 3.27629 1.56763 4.38086V11.6192C1.56763 12.7237 2.46306 13.6192 3.56763 13.6192H12.4326C13.5372 13.6192 14.4326 12.7237 14.4326 11.6192V4.38086C14.4326 3.27629 13.5372 2.38086 12.4326 2.38086Z" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M10.536 7.03286C11.1948 7.03286 11.7288 6.49884 11.7288 5.8401C11.7288 5.18136 11.1948 4.64734 10.536 4.64734C9.87728 4.64734 9.34326 5.18136 9.34326 5.8401C9.34326 6.49884 9.87728 7.03286 10.536 7.03286Z" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M1.5979 9.28409L4.17738 7.37514C4.57462 7.08117 5.12701 7.12145 5.47741 7.46992L8.3322 10.309C8.6572 10.6323 9.1605 10.6931 9.5532 10.4566L10.8859 9.65399C11.2531 9.43289 11.7205 9.47039 12.0477 9.74729L14.2823 11.6379" stroke="currentColor"></path></svg>';
const iconV3Document = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M3.51919 14.5069H12.4807C13.0679 14.5069 13.5438 14.031 13.5438 13.4438V5.97499C13.5438 5.68818 13.428 5.41352 13.2226 5.21341L9.71251 1.79459C9.51402 1.60124 9.24781 1.49304 8.97075 1.49304H3.51919C2.93204 1.49304 2.45605 1.96902 2.45605 2.55618V13.4438C2.45605 14.031 2.93203 14.5069 3.51919 14.5069Z" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M8.90454 1.6095V4.87091C8.90454 5.45806 9.38051 5.93405 9.96768 5.93405H13.4953" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M4.31152 8.7561H7.83046" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M4.31152 11.3651H9.36598" stroke="currentColor"></path></svg>';
const iconV3Paper = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M3.75275 14.271H12.2473C12.7749 14.271 13.2027 13.8433 13.2027 13.3156V5.91732C13.2027 5.65958 13.0985 5.41276 12.9139 5.23293L9.59477 2.00011C9.4164 1.82636 9.17717 1.72913 8.9282 1.72913H3.75275C3.22511 1.72913 2.79736 2.15686 2.79736 2.68451V13.3156C2.79736 13.8433 3.22511 14.271 3.75275 14.271Z" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M8.84888 1.83838V4.94133C8.84888 5.46896 9.2766 5.89671 9.80426 5.89671H13.157" stroke="currentColor"></path></svg>';
const iconsV3 = { fallback: iconV3Fallback, site: iconV3Site, code: iconV3Code, folder: iconV3Folder, photo: iconV3Photo, document: iconV3Document, paper: iconV3Paper };

// Old pinned 0.2.1 shapes (no vector-effect, old CSS-module tokens).
const iconX3 = '<svg width="14" height="14" class="_linkIcon_1ypvv_94" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.5"><path d="M7.99986 14.0887C11.3626 14.0887 14.0886 11.3627 14.0886 7.99998C14.0886 4.63727 11.3626 1.91125 7.99986 1.91125C4.63715 1.91125 1.91113 4.63727 1.91113 7.99998C1.91113 11.3627 4.63715 14.0887 7.99986 14.0887Z" stroke="currentColor"></path><path d="M2.34619 8H13.6538" stroke="currentColor" stroke-linecap="square"></path><path d="M7.99976 14.0889C9.23509 14.0889 10.1743 11.3629 10.1743 8.00006C10.1743 4.63739 9.23509 1.91138 7.99976 1.91138" stroke="currentColor"></path><path d="M7.99973 14.0889C6.76445 14.0889 5.8252 11.3629 5.8252 8.00006C5.8252 4.63739 6.76445 1.91138 7.99973 1.91138" stroke="currentColor"></path></svg>';
const iconOldSite = '<svg width="14" height="14" class="_linkIcon_1ypvv_94" viewBox="-2 -2 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8 1C4.13401 1 1 4.13401 1 8C1 11.866 4.13401 15 8 15C11.866 15 15 11.866 15 8C15 4.13401 11.866 1 8 1Z" fill="currentColor"></path></svg>';

const anchorV3 = (href, inner) => `<a href="${href}" tabindex="0" target="_blank" rel="noopener noreferrer">${inner}</a>`;
const anchorSidebar = (href, inner) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
const anchorOld = (href, inner) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
const codeChipV3 = (label, icon, title = label, attrs = ' tabindex="0"') =>
  `<code><button type="button" class="G5Nw3G_fileMention" title="${title}" aria-label="${label}"${attrs}>${icon}${label}</button></code>`;
const linkChipV3 = (inner, icon, title = 'docs/guide.md', attrs = ' tabindex="0"') =>
  `<button type="button" class="G5Nw3G_fileMention G5Nw3G_fileLink" title="${title}"${attrs}>${icon}${inner}</button>`;
const codeChipOld = (label = 'old.py', attrs = '') =>
  `<code><button type="button" class="_fileMention_1ypvv_85" title="src/${label}" aria-label="${label}"${attrs}>${iconX3}${label}</button></code>`;
const linkChipOld = (inner = 'Old guide', attrs = '') =>
  `<button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="docs/old.md"${attrs}>${iconX3}${inner}</button>`;

// Minimal exact pinned KaTeX 0.18.7 post-React fixtures (from test/selection.test.ts, transcribed from the
// INT-005 post-React pin) for the R-024 root-scaffold and math vector-effect negatives.
const X2 = "<span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\"><semantics><mrow><msup><mi>x</mi><mn>2</mn></msup></mrow><annotation encoding=\"application/x-tex\">x^2</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 0.8141em;\"></span><span class=\"mord\"><span class=\"mord mathnormal\">x</span><span class=\"msupsub\"><span class=\"vlist-t\"><span class=\"vlist-r\"><span class=\"vlist\" style=\"height: 0.8141em;\"><span style=\"top: -3.063em; margin-right: 0.05em;\"><span class=\"pstrut\" style=\"height: 2.7em;\"></span><span class=\"katex-sizing reset-size6 size3 mtight\"><span class=\"mord mtight\">2</span></span></span></span></span></span></span></span></span></span></span>";
const SQRT = "<span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\"><semantics><mrow><msqrt><mi>x</mi></msqrt></mrow><annotation encoding=\"application/x-tex\">\\sqrt{x}</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 1.04em; vertical-align: -0.2397em;\"></span><span class=\"mord sqrt\" style=\"\"><span class=\"vlist-t vlist-t2\"><span class=\"vlist-r\"><span class=\"vlist\" style=\"height: 0.8003em;\"><span style=\"top: -3em;\" class=\"svg-align\"><span class=\"pstrut\" style=\"height: 3em;\"></span><span class=\"mord\" style=\"padding-left: 0.833em;\"><span class=\"mord mathnormal\">x</span></span></span><span style=\"top: -2.7603em;\"><span class=\"pstrut\" style=\"height: 3em;\"></span><span class=\"hide-tail\" style=\"min-width: 0.853em; height: 1.08em;\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"400em\" height=\"1.08em\" viewBox=\"0 0 400000 1080\" preserveAspectRatio=\"xMinYMin slice\"><path d=\"M95,702\nc-2.7,0,-7.17,-2.7,-13.5,-8c-5.8,-5.3,-9.5,-10,-9.5,-14\nc0,-2,0.3,-3.3,1,-4c1.3,-2.7,23.83,-20.7,67.5,-54\nc44.2,-33.3,65.8,-50.3,66.5,-51c1.3,-1.3,3,-2,5,-2c4.7,0,8.7,3.3,12,10\ns173,378,173,378c0.7,0,35.3,-71,104,-213c68.7,-142,137.5,-285,206.5,-429\nc69,-144,104.5,-217.7,106.5,-221\nl0 -0\nc5.3,-9.3,12,-14,20,-14\nH400000v40H845.2724\ns-225.272,467,-225.272,467s-235,486,-235,486c-2.7,4.7,-9,7,-19,7\nc-6,0,-10,-1,-12,-3s-194,-422,-194,-422s-65,47,-65,47z\nM834 80h400000v40h-400000z\"></path></svg></span></span></span><span class=\"vlist-s\">​</span></span><span class=\"vlist-r\"><span class=\"vlist\" style=\"height: 0.2397em;\"><span></span></span></span></span></span></span></span></span>";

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
const PSQRT = katexParts(SQRT);
const rebuild = (p, mathml = p.mathml, html = p.html) => p.open + mathml + html + p.close;

// Representative pinned layout CSS (fixture only; the vendor stylesheet is not loaded).
const CSS = `:root{--dsw-font-family:system-ui;--dsw-alias-bg-base:#fff;--dsw-alias-bg-overlay:#fff;--dsw-alias-label-primary:#132039;--dsw-alias-brand-primary:#14556e;--dsw-alias-label-secondary:#30455d;--dsw-alias-border-l2:#ccd3dd;--dsw-alias-bg-layer-1:#f7f8fa;--dsw-alias-bg-layer-2:#eef2f6;--dsw-alias-state-error-primary:#c00}
*{box-sizing:border-box}html,body{margin:0;height:100%;font:14px/1.4 system-ui;background:#fff}#shell{display:grid;grid-template-columns:minmax(0,1fr) 480px;height:100vh;position:relative;overflow:hidden}
main{padding:40px 20px;overflow:auto;min-width:0}aside[data-rightbar-col]{grid-column:2;grid-row:1;min-width:0;height:100vh;overflow:hidden;border-left:1px solid #ccc;background:#fff;position:relative}
aside [data-sidebar-right-session]{height:100%}aside [data-sidebar-right-panel]{height:100%}section[data-dockkit-pane],section[data-dockkit-float]{height:100%;display:flex;flex-direction:column;min-height:0;margin:0}
[role=tab]{flex:0 0 auto;height:32px;line-height:32px;padding:0 8px;border-bottom:1px solid #ddd}div[data-dockkit-float-title]{flex:0 0 auto;padding:4px 8px;border-bottom:1px solid #ddd}
div[data-sidebar-right-tab][data-sidebar-right-occurrence]{flex:1;min-height:0;display:flex;flex-direction:column}div[data-sidebar-right-tab][data-sidebar-right-occurrence]>[data-textpreview-url]{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}div[data-textpreview-url]>div:first-child{flex:0 0 auto}
[data-textpreview-body]{flex:1;min-height:0;position:relative;overflow:auto}[data-shell-overlay]{position:absolute;inset:0;pointer-events:none;z-index:10}[data-shell-overlay]>*{pointer-events:auto}
#dock-A{min-height:90px;border-top:1px solid #ddd;padding:8px}pre{white-space:pre-wrap;margin:0;padding:8px}button{font:inherit;text-align:left}
[data-code-block-content] code{display:block;counter-reset:line;white-space:normal}.line{display:block;position:relative;padding-left:3ch;white-space:pre-wrap;counter-increment:line}.line::before{position:absolute;left:0;content:counter(line);user-select:none}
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
    return parent.namespaceURI === 'http://www.w3.org/1999/xhtml'
      && (parent.localName === 'blockquote' || parent.localName === 'li'
        || parent.matches('div._markdown_1ypvv_5,div.G5Nw3G_markdown'));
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
  window.__i007 = {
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
    selectChildRange(selector, start, end) {
      const el = $(selector);
      getSelection().setBaseAndExtent(el, start, el, end);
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
      requireThat(id === '@rohanawhad/dsh-inline-comments', 'wrong client id ' + id);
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

const pane = ({ id, kind, content, float = false, url, label, title, marker, wrapped = false }) => {
  const tab = `data-sidebar-right-tab="tab-${id}" data-sidebar-right-occurrence="occ-${id}"`;
  const head = float
    ? `<div data-dockkit-float-title><span ${tab}>${label}</span></div>`
    : `<div role="tab" aria-selected="true" data-dockkit-tab="tab-${id}"><span ${tab}>${label}</span></div>`;
  const body = `<div data-textpreview-body>${content}</div>`;
  const preview = wrapped ? `<div class="dhJKeW_content" data-textpreview-content="true">${body}</div>` : body;
  return `<div data-dockkit-host="${float ? 'float' : 'dock'}"><section id="${id}" data-dockkit-${float ? 'float' : 'pane'}="${id}" data-dockkit-content="tab-${id}">${head}<div ${tab}><div data-document-preview="${marker}" data-textpreview-url="${url}"><div><span data-textpreview-path data-path-label title="${title}">${label}</span></div>${preview}</div></div></section></div>`;
};
const sidebar = (panes) => `<aside data-rightbar-col><div data-sidebar-right-session="A"><div data-sidebar-right-session="A" data-sidebar-right-panel="push" data-sidebar-right-open>${panes.join('')}</div></div></aside>`;
const markdownPane = ({ id, body, file = 'docs/review.md', label = 'review.md', kind = 'markdown', float = false, marker, rootClass = 'G5Nw3G_markdown', rootId }) => pane({
  id, kind, float, marker: marker ?? PREVIEW + kind, url: `dsh-resource://file/session/A/${file}`, label, title: file,
  content: `<div data-document-markdown><div class="${rootClass}" id="${rootId ?? id + '-root'}">${body}</div></div>`,
});
const codeBody = '<div data-code-preview><div data-line-numbers="true"><div data-code-block-banner>TypeScript <button type="button">Copy</button></div><div data-code-block-content><pre><code><span class="line">const alpha = 1;</span>\n<span class="line">  return alpha + 2;</span></code></pre></div></div></div>';
const plainBody = '<div data-textpreview-plain><pre data-textpreview-page="1"><div data-textpreview-line="1">prefix middle\n</div><div data-textpreview-line="2">  second tail\n</div></pre></div>';
const htmlBody = '<div data-document-markdown><div class="G5Nw3G_markdown" id="A-html-root"><p>Rendered HTML words.</p></div></div>';
const PDF_FIXTURE_CSS = `[data-document-zoom-scrollport]{width:280px;height:180px;overflow:auto}
[data-pdf-preview]{display:flex;flex-direction:column;gap:8px}
[data-document-zoom-surface]{position:relative;height:58px}
[data-document-zoom-surface] > canvas,[data-pdf-text]{position:absolute;inset:0;width:100%;height:100%}
[data-pdf-text],.textLayer{overflow:clip}.textLayer{height:100%;white-space:pre}
.textLayer [role=presentation]{user-select:text}.textLayer .markedContent{display:contents}.endOfContent{position:absolute;user-select:none}`;
const pdfFrameContent = (text, office = false) => {
  const frame = `<section data-document-zoom-frame data-document-zoom-mode="fit-width" style="--document-zoom:1"><div data-document-zoom-scrollport><section data-pdf-preview><div data-pdf-page="1"><div data-document-zoom-surface><canvas role="img"></canvas><div data-pdf-text><div class="textLayer"><span role="presentation">${text}</span><div class="endOfContent"></div></div></div></div></div></section></div><button type="button">Zoom</button></section>`;
  return office ? `<div>${frame}</div>` : frame;
};
const pdfPane = ({ id, kind, text, wrapped = false, float = false }) => {
  const file = kind === 'pdf' ? 'report.pdf' : 'report.docx';
  return pane({
    id, kind, float, wrapped, marker: PREVIEW + kind, url: `dsh-resource://file/session/A/docs/${file}`,
    label: file, title: `docs/${file}`, content: pdfFrameContent(text, kind === 'office'),
  });
};
const markdownRootId = (id) => id + '-root';
const fixtureSidebar = ({ mdBody, floatBody, extra = [] }) => sidebar([
  markdownPane({ id: 'A-md', body: mdBody, file: 'docs/review.md', label: 'review.md' }),
  markdownPane({ id: 'A-float', body: floatBody, file: 'docs/float.md', label: 'float.md', float: true }),
  pane({ id: 'A-code', kind: 'code', url: 'dsh-resource://file/session/A/src/demo.ts', label: 'demo.ts', title: 'src/demo.ts', marker: PREVIEW + 'code', content: codeBody }),
  pane({ id: 'A-plain', kind: 'text', url: 'dsh-resource://file/session/A/data/notes.txt', label: 'notes.txt', title: 'data/notes.txt', marker: PREVIEW + 'text', content: plainBody }),
  pane({ id: 'A-html', kind: 'markdown', url: 'dsh-resource://file/session/A/docs/page.html', label: 'page.html', title: 'docs/page.html', marker: PREVIEW + 'html', content: htmlBody }),
  ...extra,
]);

const fixtureHtml = ({ assistant = '<p id="plain-assistant">Plain assistant passage.</p>', sidebarHtml = '', rootClass = 'G5Nw3G_markdown', rootAttrs = ' data-text-interaction-source=""' } = {}) => `<!doctype html><html lang="en"><meta charset="utf-8"><link rel="icon" href="data:,"><title>INT-007 I-009 fixture</title><style>${CSS}</style><div id="shell"><main data-conversation-content data-conversation-session="A"><section id="assistant-row" data-chat-flow-kind="assistant-step" data-chat-node-key="A-done"><div class="${rootClass}" id="assistant-markdown"${rootAttrs}>${assistant}</div></section><section id="running-row" data-chat-flow-kind="assistant-step" data-chat-node-key="A-running"><div class="G5Nw3G_markdown"><p>Streaming assistant passage.</p></div></section><section id="tool-row" data-chat-flow-kind="tool-call" data-chat-node-key="A-tool"><div class="G5Nw3G_markdown"><p>Tool call passage.</p></div></section><div id="unowned"></div><div id="dock-A"></div></main><div hidden data-conversation-content data-conversation-session="B"><div id="dock-B"></div></div>${sidebarHtml}<div data-shell-overlay></div></div><script src="/fixture-host.js"></script><script src="/inline-comments.js"></script><script>fixture.mount({A:["Draft before. "]})</script></html>`;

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
  const dir = mkdtempSync(join(tmpdir(), 'int007-i009-deps-'));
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
    executablePath: process.env.CHROME_BIN ?? '/usr/bin/google-chrome',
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
  console.log('I009_ENV', JSON.stringify({
    node: process.version, chrome: chromeVersion, headlessArg, playwright: playwrightVersion, react: reactVersion, reactDom: reactDomVersion,
    clientSha, sealedClientSha: SEALED_CLIENT_SHA256, pins: pinOk.length, origin: ORIGIN, offline: true, serviceWorkers: 'block',
    servers: 0, fixtureDeps: fixtureDeps.source, envNames: Object.keys(process.env).filter((name) => /^(INT007_|CHROME_BIN$|npm_config_)/.test(name)).sort(),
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
  console.log('I009_CLEANUP', JSON.stringify({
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

async function openFixture(t, { label, assistant, sidebarHtml = '', rootClass, rootAttrs }) {
  assert.ok(browser, 'browser must be started');
  const html = fixtureHtml({ assistant, sidebarHtml, rootClass, rootAttrs });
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
        assistantMarker: document.querySelector('#assistant-markdown')?.getAttribute('data-text-interaction-source'),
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
      console.log('I009_PAGE', JSON.stringify({
        label, requests: audit.requests, unexpected: audit.unexpected, failed: audit.failed, sockets: audit.sockets,
        errors: audit.errors, console: audit.console, sends, serviceWorkersBlocked: 'block', host: beforeClose?.plugin ?? null,
        assistantMarker: beforeClose?.assistantMarker ?? null,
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

const settle = (page) => page.evaluate(() => window.__i007.settle());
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
  return page.evaluate((value) => window.__i007.point(value), args);
}
async function dragSpec(page, drag, rootSelector) {
  const from = await pointFor(page, drag.start, rootSelector);
  const to = await pointFor(page, drag.end, rootSelector);
  await dragBetween(page, from, to);
}
async function waitAdd(page, count = 1, timeout = 4000) {
  await page.waitForFunction((expected) => document.querySelectorAll('.dic-selection button').length === expected, count, { timeout }).catch(() => {});
  return page.locator('.dic-selection button').count();
}
async function waitNoPopup(page, timeout = 1800) {
  await page.waitForFunction(() => document.querySelectorAll('.dic-selection, [role=dialog]').length === 0, null, { timeout }).catch(() => {});
  return page.locator('.dic-selection, [role=dialog]').count();
}
async function clearSelection(page) {
  await page.evaluate(() => window.__i007.clear());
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
  const editor = await page.evaluate(() => window.__i007.editorState());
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
  const info = await page.evaluate(() => window.__i007.popupInfo());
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
  await page.waitForTimeout(100);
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

async function positiveCase(page, { label, start, end, expectedQuote, expectedSource = null, feature = false, checkPopup = false }) {
  await clearSelection(page);
  await dragSpec(page, { start, end }, '');
  const addCount = await waitAdd(page, 1);
  if (addCount !== 1) console.log('I009_DEBUG', label, JSON.stringify(await page.evaluate(() => ({ selection: getSelection()?.toString() ?? null, ranges: getSelection()?.rangeCount ?? null, collapsed: getSelection()?.isCollapsed ?? null, anchors: [...document.querySelectorAll('#assistant-markdown a, #A-md-root a, #A-float-root a')].map(a => a.outerHTML.slice(0, 200)) }))));
  assert.equal(addCount, 1, label + ': exactly one Add');
  if (checkPopup) await assertPopup(page, { feature, label });
  const native = await page.evaluate(() => getSelection().toString());
  const opened = await openEditor(page);
  assert.equal(opened.editor.title, 'Comment on selection', label + ': editor title');
  assert.equal(opened.editor.quote, expectedQuote, label + ': quote');
  assert.equal(opened.editor.source, expectedSource, label + ': editor source');
  assert.equal(opened.editor.ui, true, label + ': plugin UI');
  assert.equal(opened.editor.scrim, true, label + ': popover scrim');
  assert.equal(opened.editor.primary, 'Add comment', label + ': primary label');
  assert.equal(opened.baseline.count, 0, label + ': zero draft writes before Save');
  assert.equal(opened.baseline.sends, 0, label + ': zero sends before Save');
  await cancelEditor(page);
  return { quote: opened.editor.quote, native, source: opened.editor.source };
}

test('I-009 environment: pins verified, sealed client and 0.3 fixtures recorded', () => {
  assert.equal(pinOk.length, EXPECTED_PIN_COUNT);
  assert.equal(clientSha, SEALED_CLIENT_SHA256);
  console.log('I009_SEALS', JSON.stringify({
    pins: pinOk.length, clientSha, expectedClientSha: SEALED_CLIENT_SHA256,
    stateSha, expectedStateSha: EXPECTED_STATE_SHA,
    specSha, expectedSpecSha: EXPECTED_SPEC_SHA,
    fixtureShapes: 'G5Nw3G_markdown root + marker; G5Nw3G_linkIcon site/fallback vector-effect; assistant tabindex=0 vs sidebar none; G5Nw3G_fileMention token/token-pair chips with category artworks and tabindex=0; nested labels; old _markdown_1ypvv_5/_fileMention/_fileLink/_linkIcon shapes; real editor/draft overlay; PDF/Office old direct-body and 0.3 single div[data-textpreview-content]-wrapped body fixtures with ready text layers and sentinels',
  }));
});

test('UC-032 assistant rendered links and chips: real drags, one Add, exact quote/source, Save/reopen, no pre-Save write or Send', async (t) => {
  const assistant = `<p id="fallback"><span id="fallback-lead">Lead </span>${anchorV3('https://example.invalid/page', `${iconV3Fallback}Docs link`)}<span id="fallback-tail"> tail</span></p>
<p id="site"><span id="site-lead">See </span>${anchorV3('https://github.com/RohanAwhad/dsh-inline-comments', `${iconV3Site}GitHub link`)}<span id="site-tail"> end</span></p>
<p id="recording"><span id="recording-lead">See </span>${anchorV3('https://github.com/RohanAwhad/dsh-inline-comments', `${iconV3Site}WLP-8086`)}<span> for </span>${codeChipV3('INT-027', iconV3Paper, 'INT-027')}<span> and </span>${codeChipV3('state.yaml', iconV3Paper, 'state.yaml')}<span> plus </span>${codeChipV3('gateway.py', iconV3Code, 'src/gateway.py')}<span> and </span>${linkChipV3('<strong>review</strong>.py', iconV3Code, 'docs/review.py')}<span id="recording-tail">.</span></p>
<ul id="list"><li><span id="list-lead">Item </span>${codeChipV3('gateway.py', iconV3Code, 'src/gateway.py')}<span id="list-tail"> tail</span></li></ul>
<p id="old"><span id="old-lead">Old </span>${anchorOld('https://example.invalid/old', `${iconX3}Docs link`)}<span> </span>${codeChipOld('old.py')}<span> </span>${linkChipOld('Old guide')}<span id="old-tail"> tail</span></p>`;
  const h = await openFixture(t, { label: 'UC-032-assistant', assistant });
  const markerBefore = await h.page.getAttribute('#assistant-markdown', 'data-text-interaction-source');
  assert.equal(markerBefore, '', 'assistant root retains the native marker');
  const fallbackPos = await positiveCase(h.page, {
    label: 'assistant fallback glyph across', expectedQuote: 'Lead Docs link tail',
    start: { sel: '#fallback', text: 'Lead' }, end: { sel: '#fallback', text: 'tail', which: 'end' },
  });
  const intoPos = await positiveCase(h.page, {
    label: 'assistant drag into link label', expectedQuote: 'Lead Docs link',
    start: { sel: '#fallback', text: 'Lead' }, end: { sel: '#fallback a', text: 'Docs link', which: 'end' },
  });
  const sitePos = await positiveCase(h.page, {
    label: 'assistant site mark across', expectedQuote: 'See GitHub link end',
    start: { sel: '#site', text: 'See' }, end: { sel: '#site', text: 'end', which: 'end' },
  });
  const recording = await positiveCase(h.page, {
    label: 'assistant recording paragraph across both chip shapes', expectedQuote: 'See WLP-8086 for INT-027 and state.yaml plus gateway.py and review.py.',
    start: { sel: '#recording', text: 'See' }, end: { sel: '#recording-tail', text: '.', which: 'end' },
  });
  const reverse = await positiveCase(h.page, {
    label: 'assistant recording paragraph reverse', expectedQuote: 'See WLP-8086 for INT-027 and state.yaml plus gateway.py and review.py.',
    start: { sel: '#recording-tail', text: '.', which: 'end' }, end: { sel: '#recording', text: 'See' },
  });
  const list = await positiveCase(h.page, {
    label: 'assistant chip in list', expectedQuote: 'Item gateway.py tail',
    start: { sel: '#list', text: 'Item' }, end: { sel: '#list', text: 'tail', which: 'end' },
  });
  const old = await positiveCase(h.page, {
    label: 'assistant old 0.2.1 shapes', expectedQuote: 'Old Docs link old.py Old guide tail',
    start: { sel: '#old', text: 'Old' }, end: { sel: '#old', text: 'tail', which: 'end' },
  });
  assert.equal(await h.page.getAttribute('#assistant-markdown', 'data-text-interaction-source'), '', 'assistant marker unchanged after positives');

  // Save and inspect the native assistant reference and codec source; reopen the saved chip.
  await clearSelection(h.page);
  await dragSpec(h.page, { start: { sel: '#recording', text: 'See' }, end: { sel: '#recording-tail', text: '.', which: 'end' } }, '');
  assert.equal(await waitAdd(h.page, 1), 1, 'save case exactly one Add');
  const opened = await openEditor(h.page);
  assert.equal(opened.editor.quote, 'See WLP-8086 for INT-027 and state.yaml plus gateway.py and review.py.', 'save case quote');
  assert.equal(opened.baseline.count, 0, 'zero writes before Save');
  assert.equal(opened.baseline.sends, 0, 'zero sends before Save');
  const saved = await fillNoteAndSave(h.page, 'Assistant rendering note.');
  assert.equal(saved.beforeClick.count, 0, 'no write before Save click');
  assert.equal(saved.after.count, 1, 'Save writes exactly one native reference');
  assert.equal(saved.after.writes[0].kind, 'reference');
  assert.equal(saved.after.writes[0].accepted, true);
  assert.equal(saved.after.sends, 0);
  assert.equal(saved.after.occurrences.length, 1);
  assert.equal(saved.after.chips.length, 1);
  const ref = saved.after.writes[0].value.ref;
  assert.match(ref, /^<dsh-response-comment version="1" [^>]*message-id="A-message" seq="12\.125"/);
  assert.ok(ref.includes('<quote>See WLP-8086 for INT-027 and state.yaml plus gateway.py and review.py.</quote>'), 'saved native quote exact');
  assert.ok(ref.includes('<comment>Assistant rendering note.</comment>'), 'saved comment');
  const codec = await codecText(h.page, ref);
  assert.ok(codec.serialized.includes('Source: message A-message, sequence 12.125'), 'assistant source is message/sequence');
  await h.page.locator('[data-fixture-chip]').first().click();
  await h.page.getByRole('dialog').waitFor({ state: 'visible' });
  await settle(h.page);
  const edit = await h.page.evaluate(() => window.__i007.editorState());
  assert.equal(edit.title, 'Edit comment');
  assert.equal(edit.quote, 'See WLP-8086 for INT-027 and state.yaml plus gateway.py and review.py.');
  assert.equal(edit.source, null, 'assistant edit editor has no sidebar location');
  assert.equal(edit.note, 'Assistant rendering note.');
  assert.equal(edit.primary, 'Save comment');
  assert.equal((await fixtureState(h.page)).count, 1, 'reopening the chip does not write');
  await cancelEditor(h.page);
  console.log('I009_CASE', JSON.stringify({
    case: 'UC-032-assistant-links-chips', expected: 'one Add per real selection; exact native quotes with no icon characters; assistant message/sequence source; editor; zero pre-Save writes/sends; text-slice anchors',
    actual: { fallbackPos, intoPos, sitePos, recording, reverse, list, old, saved: { ref, codecHasMessageSeq: codec.serialized.includes('Source: message A-message, sequence 12.125'), chips: saved.after.chips.length }, edit: { title: edit.title, note: edit.note, source: edit.source, writes: 1 }, markerUnchanged: true },
  }));
  await h.close();
});

test('UC-033 sidebar Markdown preview links: real drags in dock and float, filename-only source, Save/reopen, sidebar chip rejection', async (t) => {
  const mdBody = `<p id="md-fallback"><span id="md-fallback-lead">Intro </span>${anchorSidebar('https://example.invalid/page', `${iconV3Fallback}Preview link`)}<span id="md-fallback-tail"> tail</span></p><p id="md-site"><span id="md-site-lead">Site </span>${anchorSidebar('https://github.com/x', `${iconV3Site}Site link`)}<span id="md-site-tail"> end</span></p>`;
  const floatBody = `<p id="float"><span id="float-lead">Float </span>${anchorSidebar('https://example.invalid/float', `${iconV3Fallback}link`)}</p>`;
  const h = await openFixture(t, { label: 'UC-033-sidebar', assistant: `<p id="assistant-anchor">${anchorV3('https://example.invalid/a', `${iconV3Fallback}Assistant link`)}</p>`, sidebarHtml: fixtureSidebar({ mdBody, floatBody }) });
  const attrs = await h.page.evaluate(() => ({
    assistantTab: document.querySelector('#assistant-markdown a')?.getAttribute('tabindex'),
    sidebarTab: document.querySelector('#A-md-root a')?.getAttribute('tabindex'),
    sidebarRootHasMarker: document.querySelector('#A-md-root')?.hasAttribute('data-text-interaction-source'),
    assistantRootMarker: document.querySelector('#assistant-markdown')?.getAttribute('data-text-interaction-source'),
    sidebarChips: document.querySelectorAll('#A-md-root code button, #A-md-root button.G5Nw3G_fileMention, #A-md-root button.G5Nw3G_fileLink').length,
  }));
  assert.equal(attrs.assistantTab, '0', 'assistant anchor carries native tabindex=0');
  assert.equal(attrs.sidebarTab, null, 'sidebar anchor has no tabindex');
  assert.equal(attrs.sidebarRootHasMarker, false, 'sidebar markdown root has no native assistant marker');
  assert.equal(attrs.assistantRootMarker, '', 'assistant root has the native marker');
  assert.equal(attrs.sidebarChips, 0, 'sidebar Markdown preview renders no file chips');

  const dockFallback = await positiveCase(h.page, {
    label: 'sidebar fallback link across', expectedQuote: 'Intro Preview link tail', expectedSource: 'Source: review.md',
    start: { sel: '#md-fallback', text: 'Intro' }, end: { sel: '#md-fallback-tail', text: 'tail', which: 'end' },
  });
  const dockSite = await positiveCase(h.page, {
    label: 'sidebar site mark across', expectedQuote: 'Site Site link end', expectedSource: 'Source: review.md',
    start: { sel: '#md-site', text: 'Site' }, end: { sel: '#md-site-tail', text: 'end', which: 'end' },
  });
  const floating = await positiveCase(h.page, {
    label: 'sidebar visible float link', expectedQuote: 'Float link', expectedSource: 'Source: float.md',
    start: { sel: '#float', text: 'Float' }, end: { sel: '#A-float-root a', text: 'link', which: 'end' },
  });

  // Save and inspect the located native sidebar reference and codec source; reopen the saved chip.
  await clearSelection(h.page);
  await dragSpec(h.page, { start: { sel: '#md-fallback', text: 'Intro' }, end: { sel: '#md-fallback-tail', text: 'tail', which: 'end' } }, '');
  assert.equal(await waitAdd(h.page, 1), 1, 'sidebar save case exactly one Add');
  const opened = await openEditor(h.page);
  assert.equal(opened.editor.quote, 'Intro Preview link tail', 'sidebar save quote');
  assert.equal(opened.editor.source, 'Source: review.md', 'sidebar editor source filename only');
  const saved = await fillNoteAndSave(h.page, 'Sidebar rendering note.');
  assert.equal(saved.beforeClick.count, 0, 'sidebar no write before Save click');
  assert.equal(saved.after.count, 1, 'sidebar Save writes exactly once');
  assert.equal(saved.after.writes[0].kind, 'reference');
  assert.equal(saved.after.writes[0].accepted, true);
  assert.equal(saved.after.sends, 0);
  const ref = saved.after.writes[0].value.ref;
  assert.match(ref, /^<dsh-sidebar-comment version="2" /);
  assert.ok(ref.includes('<source renderer="markdown" file-kind="filename">review.md</source>'), 'sidebar filename-only source, no lines');
  assert.ok(!ref.includes('first-line=') && !ref.includes('last-line='), 'rendered Markdown source carries no lines');
  assert.ok(ref.includes('<quote>Intro Preview link tail</quote>'), 'saved sidebar quote exact');
  const codec = await codecText(h.page, ref);
  assert.ok(codec.serialized.includes('Source: review.md'), 'sidebar codec source filename only');
  await h.page.locator('[data-fixture-chip]').first().click();
  await h.page.getByRole('dialog').waitFor({ state: 'visible' });
  await settle(h.page);
  const edit = await h.page.evaluate(() => window.__i007.editorState());
  assert.equal(edit.title, 'Edit comment');
  assert.equal(edit.quote, 'Intro Preview link tail');
  assert.equal(edit.source, 'Source: review.md', 'sidebar edit source filename only');
  assert.equal(edit.primary, 'Save comment');
  await cancelEditor(h.page);

  // A synthetic chip in the sidebar preview must remain rejected.
  const syntheticSidebarChip = `<p>Before ${codeChipV3('gateway.py', iconV3Code, 'src/gateway.py')} after</p>`;
  await h.page.evaluate(({ html }) => { document.querySelector('#A-md-root').innerHTML = html; }, { html: syntheticSidebarChip });
  await settle(h.page);
  await h.page.evaluate(() => window.__i007.selectContents('#A-md-root'));
  const sidebarWritesBefore = (await fixtureState(h.page)).count;
  await expectNoAdd(h.page, 'synthetic sidebar chip', { writes: sidebarWritesBefore });
  await clearSelection(h.page);

  console.log('I009_CASE', JSON.stringify({
    case: 'UC-033-sidebar-links', expected: 'one Add; exact quote; filename-only source with no lines; dock and float; no sidebar chips; no pre-Save writes/sends',
    actual: { dockFallback, dockSite, floating, saved: { ref, codecHasSource: codec.serialized.includes('Source: review.md') }, edit: { title: edit.title, source: edit.source }, attrs },
  }));
  await h.close();
});

test('R-024 math scaffold and old root: DSH 0.3 root and old root keep prior simplified quotes; non-math native quotes unchanged', async (t) => {
  const h = await openFixture(t, { label: 'R-024-math', assistant: `<p>Before ${X2}</p>\n<p>After</p>`, sidebarHtml: fixtureSidebar({ mdBody: `<p>Before ${X2}</p>\n<p>After</p>`, floatBody: `<p>Float math ${X2}</p>` }) });
  const assistantRoot = await h.page.locator('#assistant-markdown');
  const mdRoot = await h.page.locator('#A-md-root');
  const results = [];
  for (const rootClass of ['_markdown_1ypvv_5', 'G5Nw3G_markdown']) {
    // Assistant with this root class; keep/remove the native 0.3 marker only for the old rendering fixture.
    await h.page.evaluate(({ rootClass, x2 }) => {
      const root = document.querySelector('#assistant-markdown');
      root.className = rootClass;
      if (rootClass === '_markdown_1ypvv_5') root.removeAttribute('data-text-interaction-source');
      else root.setAttribute('data-text-interaction-source', '');
      root.innerHTML = '<p>Before ' + x2 + '</p>\n<p>After</p>';
    }, { rootClass, x2: X2 });
    await clearSelection(h.page);
    await dragSpec(h.page, { start: { sel: '#assistant-markdown', text: 'Before' }, end: { sel: '#assistant-markdown', text: 'After', which: 'end' } }, '');
    assert.equal(await waitAdd(h.page, 1), 1, `assistant ${rootClass} math one Add`);
    const aOpened = await openEditor(h.page);
    assert.equal(aOpened.editor.quote, 'Before x2\n\nAfter', `assistant ${rootClass} math quote`);
    assert.equal(aOpened.baseline.count, 0, 'assistant math zero writes before Save');
    assert.equal(aOpened.baseline.sends, 0, 'assistant math zero sends before Save');
    await cancelEditor(h.page);

    // Sidebar markdown root with this class.
    await h.page.evaluate(({ rootClass, x2 }) => {
      const root = document.querySelector('#A-md-root');
      root.className = rootClass;
      root.innerHTML = '<p>Before ' + x2 + '</p>\n<p>After</p>';
    }, { rootClass, x2: X2 });
    await clearSelection(h.page);
    await dragSpec(h.page, { start: { sel: '#A-md-root', text: 'Before' }, end: { sel: '#A-md-root', text: 'After', which: 'end' } }, '');
    assert.equal(await waitAdd(h.page, 1), 1, `markdown ${rootClass} math one Add`);
    const mOpened = await openEditor(h.page);
    assert.equal(mOpened.editor.quote, 'Before x2\n\nAfter', `markdown ${rootClass} math quote`);
    assert.equal(mOpened.editor.source, 'Source: review.md', 'markdown math source filename');
    assert.equal(mOpened.baseline.count, 0, 'markdown math zero writes before Save');
    await cancelEditor(h.page);
    results.push({ rootClass, assistant: aOpened.editor.quote, markdown: mOpened.editor.quote });
  }
  // Restore the 0.3 assistant marker before non-math exactness checks.
  await h.page.evaluate(() => {
    document.querySelector('#assistant-markdown').setAttribute('data-text-interaction-source', '');
    document.querySelector('#assistant-markdown').className = 'G5Nw3G_markdown';
    document.querySelector('#assistant-markdown').innerHTML = '<p>Alpha <strong>beta</strong></p>\n<p>Gamma</p>';
    document.querySelector('#A-md-root').className = 'G5Nw3G_markdown';
    document.querySelector('#A-md-root').innerHTML = '<p>Alpha <strong>beta</strong></p>\n<p>Gamma</p>';
  });
  await clearSelection(h.page);
  await dragSpec(h.page, { start: { sel: '#assistant-markdown', text: 'Alpha' }, end: { sel: '#assistant-markdown', text: 'Gamma', which: 'end' } }, '');
  const aNative = await h.page.evaluate(() => getSelection().toString());
  assert.equal(await waitAdd(h.page, 1), 1, 'assistant non-math one Add');
  const aStar = await openEditor(h.page);
  assert.equal(aStar.editor.quote, aNative.trim(), 'assistant non-math exact native quote, existing trim');
  await cancelEditor(h.page);
  await dragSpec(h.page, { start: { sel: '#A-md-root', text: 'Alpha' }, end: { sel: '#A-md-root', text: 'Gamma', which: 'end' } }, '');
  const mNative = await h.page.evaluate(() => getSelection().toString());
  assert.equal(await waitAdd(h.page, 1), 1, 'markdown non-math one Add');
  const mStar = await openEditor(h.page);
  assert.equal(mStar.editor.quote, mNative, 'markdown non-math exact native quote with no trim');
  await cancelEditor(h.page);

  // Math path with vector-effect remains rejected (the separate LinkIcon allowance never reaches KaTeX).
  await h.page.evaluate(({ html }) => {
    document.querySelector('#assistant-markdown').innerHTML = `<p>Before ${html} after</p>`;
  }, { html: SQRT.replace('<path d="', '<path vector-effect="non-scaling-stroke" d="') });
  await settle(h.page);
  await h.page.evaluate(() => window.__i007.selectContents('#assistant-markdown'));
  await expectNoAdd(h.page, 'math svg path vector-effect');
  await clearSelection(h.page);

  console.log('I009_CASE', JSON.stringify({
    case: 'R-024-math-and-old-root', expected: 'both root tokens keep prior SD-016 quotes; non-math exact native quotes; math vector-effect stays rejected',
    actual: { roots: results, assistantNativeExact: aStar.editor.quote === aNative.trim(), markdownNativeExact: mStar.editor.quote === mNative, mathSvgVectorRejected: true },
  }));
  await h.close();
});

test('UC-032/UC-035 PDF/Office PreviewFrame wrapper: old direct-body and 0.3 single-wrapper shapes offer one Add with filename-only source', async (t) => {
  const h = await openFixture(t, {
    label: 'PDF-Office-wrapper-positives',
    assistant: '<p id="wrapper-assistant">Plain assistant passage.</p>',
    sidebarHtml: sidebar([
      markdownPane({ id: 'A-md', body: '<p id="wrapper-md">Plain markdown passage.</p>', file: 'docs/review.md', label: 'review.md' }),
      pdfPane({ id: 'A-pdf-shape', kind: 'pdf', text: 'second phrase' }),
      pdfPane({ id: 'A-office-shape', kind: 'office', text: 'second phrase' }),
    ]),
  });
  await h.page.addStyleTag({ content: PDF_FIXTURE_CSS });
  await settle(h.page);
  const setWrapped = async (wrapped) => h.page.evaluate(({ wrapped }) => {
    for (const id of ['A-pdf-shape', 'A-office-shape']) {
      const owner = document.querySelector(`#${id} [data-document-preview]`);
      const body = owner.querySelector('[data-textpreview-body]');
      const parent = body.parentElement;
      if (wrapped && parent === owner) {
        const wrapper = document.createElement('div');
        wrapper.className = 'dhJKeW_content';
        wrapper.dataset.textpreviewContent = 'true';
        body.replaceWith(wrapper); wrapper.appendChild(body);
      } else if (!wrapped && parent !== owner) parent.replaceWith(body);
    }
  }, { wrapped });
  const factsOf = async () => h.page.evaluate(() => {
    const info = (id) => {
      const owner = document.querySelector(`#${id} [data-document-preview]`);
      const body = owner.querySelector('[data-textpreview-body]');
      const parent = body.parentElement;
      return {
        bodies: owner.querySelectorAll('[data-textpreview-body]').length,
        wrappers: owner.querySelectorAll('[data-textpreview-content]').length,
        bodyParentIsOwner: parent === owner,
        bodyParentIsDirectChildOfOwner: !!parent && parent !== owner && parent.parentElement === owner,
        bodyParentTag: parent?.tagName ?? null,
        bodyParentHtmlDiv: !!parent && parent.namespaceURI === 'http://www.w3.org/1999/xhtml' && parent.localName === 'div',
        bodyParentMarked: !!parent?.hasAttribute('data-textpreview-content'),
      };
    };
    return { pdf: info('A-pdf-shape'), office: info('A-office-shape') };
  });
  const oldShape = { bodies: 1, wrappers: 0, bodyParentIsOwner: true, bodyParentIsDirectChildOfOwner: false, bodyParentTag: 'DIV', bodyParentHtmlDiv: true, bodyParentMarked: false };
  const newShape = { bodies: 1, wrappers: 1, bodyParentIsOwner: false, bodyParentIsDirectChildOfOwner: true, bodyParentTag: 'DIV', bodyParentHtmlDiv: true, bodyParentMarked: true };
  assert.deepEqual(await factsOf(), { pdf: oldShape, office: oldShape }, 'old direct-body fixture shapes');
  const cases = [
    { id: 'A-pdf-shape', quote: 'second', source: 'Source: report.pdf' },
    { id: 'A-office-shape', quote: 'second', source: 'Source: report.docx' },
  ];
  const results = [];
  for (const shape of ['old direct-body', '0.3 content-wrapper']) {
    if (shape === '0.3 content-wrapper') await setWrapped(true);
    assert.deepEqual(await factsOf(), shape === 'old direct-body' ? { pdf: oldShape, office: oldShape } : { pdf: newShape, office: newShape }, `${shape} fixture shapes`);
    for (const { id, quote, source } of cases) {
      await clearSelection(h.page);
      await dragSpec(h.page, {
        start: { sel: `#${id} .textLayer`, text: 'second' },
        end: { sel: `#${id} .textLayer`, text: 'second', which: 'end' },
      }, '');
      assert.equal(await waitAdd(h.page, 1), 1, `${shape} ${id}: exactly one Add`);
      const info = await assertPopup(h.page, { feature: true, label: `${shape} ${id}` });
      const opened = await openEditor(h.page);
      assert.equal(opened.editor.title, 'Comment on selection', `${shape} ${id}: editor title`);
      assert.equal(opened.editor.quote, quote, `${shape} ${id}: quote`);
      assert.equal(opened.editor.source, source, `${shape} ${id}: filename-only source`);
      assert.equal(opened.baseline.count, 0, `${shape} ${id}: zero draft writes before Save`);
      assert.equal(opened.baseline.sends, 0, `${shape} ${id}: zero sends before Save`);
      await cancelEditor(h.page);
      results.push({ shape, id, quote: opened.editor.quote, source: opened.editor.source, textAnchor: info.textAnchor, visible: info.visible });
    }
  }

  // The wrapper predicate must not gate markdown: the same wrapper there keeps normal preview selection.
  await clearSelection(h.page);
  await h.page.evaluate(() => {
    const owner = document.querySelector('#A-md [data-document-preview]');
    const body = owner.querySelector('[data-textpreview-body]');
    const wrapper = document.createElement('div');
    wrapper.className = 'dhJKeW_content';
    wrapper.dataset.textpreviewContent = 'true';
    body.replaceWith(wrapper); wrapper.appendChild(body);
  });
  await settle(h.page);
  await dragSpec(h.page, { start: { sel: '#A-md', text: 'Plain' }, end: { sel: '#A-md', text: 'markdown', which: 'end' } }, '');
  assert.equal(await waitAdd(h.page, 1), 1, 'wrapped markdown preview still offers one Add');
  const mdOpened = await openEditor(h.page);
  assert.equal(mdOpened.editor.quote, 'Plain markdown', 'wrapped markdown quote');
  assert.equal(mdOpened.editor.source, 'Source: review.md', 'wrapped markdown filename-only source');
  await cancelEditor(h.page);

  console.log('I009_CASE', JSON.stringify({
    case: 'UC-032/UC-035-PDF-Office-PreviewFrame-wrapper',
    expected: 'old direct-body and 0.3 single content-wrapper PDF/Office shapes each offer one Add, exact quote, filename-only source, existing anchor; wrapper does not gate markdown',
    actual: { cases: results, facts: { old: { pdf: oldShape, office: oldShape }, wrapped: { pdf: newShape, office: newShape } }, markdownWrapped: { quote: mdOpened.editor.quote, source: mdOpened.editor.source } },
  }));
  await h.close();
});

test('UC-034 PDF/Office PreviewFrame wrapper negatives: malformed, multiple, nested, non-div, foreign, unpermitted and mixed structures stay rejected', async (t) => {
  const h = await openFixture(t, {
    label: 'PDF-Office-wrapper-negatives',
    assistant: '<p id="wrapper-neg-assistant">Plain assistant passage.</p>',
    sidebarHtml: fixtureSidebar({
      mdBody: '<p>Plain markdown passage.</p>',
      floatBody: '<p>Float plain.</p>',
      extra: [
        pdfPane({ id: 'A-pdf-neg', kind: 'pdf', text: 'second phrase' }),
        pdfPane({ id: 'A-office-neg', kind: 'office', text: 'second phrase' }),
      ],
    }),
  });
  await h.page.addStyleTag({ content: PDF_FIXTURE_CSS });
  await settle(h.page);
  const templates = await h.page.evaluate(() => Object.fromEntries(['pdf', 'office'].map(kind => [
    kind, document.querySelector(`#A-${kind}-neg [data-document-preview]`).innerHTML,
  ])));
  const mutations = [
    ['multiple direct bodies', owner => { const extra = document.createElement('div'); extra.setAttribute('data-textpreview-body', ''); owner.appendChild(extra); }],
    ['extra body nested inside body', owner => { const extra = document.createElement('div'); extra.setAttribute('data-textpreview-body', ''); owner.querySelector('[data-textpreview-body]').appendChild(extra); }],
    ['multiple wrapped bodies', owner => {
      const body = owner.querySelector('[data-textpreview-body]');
      const wrapper = document.createElement('div');
      wrapper.setAttribute('data-textpreview-content', '');
      body.replaceWith(wrapper); wrapper.appendChild(body);
      const extra = document.createElement('div');
      extra.setAttribute('data-textpreview-body', '');
      wrapper.appendChild(extra);
    }],
    ['multiple sibling wrappers', owner => {
      const body = owner.querySelector('[data-textpreview-body]');
      const wrapper = document.createElement('div');
      wrapper.setAttribute('data-textpreview-content', '');
      body.replaceWith(wrapper); wrapper.appendChild(body);
      const extra = document.createElement('div');
      extra.setAttribute('data-textpreview-content', '');
      owner.appendChild(extra);
    }],
    ['multiple nested wrappers', owner => {
      const body = owner.querySelector('[data-textpreview-body]');
      const wrapper = document.createElement('div');
      wrapper.setAttribute('data-textpreview-content', '');
      body.replaceWith(wrapper); wrapper.appendChild(body);
      const inner = document.createElement('div');
      inner.setAttribute('data-textpreview-content', '');
      wrapper.appendChild(inner);
    }],
    ['missing wrapper unpermitted parent', owner => {
      const body = owner.querySelector('[data-textpreview-body]');
      const parent = document.createElement('div');
      body.replaceWith(parent); parent.appendChild(body);
    }],
    ['nested wrappers', owner => {
      const body = owner.querySelector('[data-textpreview-body]');
      const outer = document.createElement('div');
      outer.setAttribute('data-textpreview-content', '');
      const inner = document.createElement('div');
      inner.setAttribute('data-textpreview-content', '');
      body.replaceWith(outer); outer.appendChild(inner); inner.appendChild(body);
    }],
    ['body nested inside wrapper', owner => {
      const body = owner.querySelector('[data-textpreview-body]');
      const wrapper = document.createElement('div');
      wrapper.setAttribute('data-textpreview-content', '');
      body.replaceWith(wrapper); wrapper.appendChild(body);
      const inner = document.createElement('div');
      wrapper.appendChild(inner); inner.appendChild(body);
    }],
    ['non-div span wrapper', owner => {
      const body = owner.querySelector('[data-textpreview-body]');
      const wrapper = document.createElement('span');
      wrapper.setAttribute('data-textpreview-content', '');
      body.replaceWith(wrapper); wrapper.appendChild(body);
    }],
    ['non-div section wrapper', owner => {
      const body = owner.querySelector('[data-textpreview-body]');
      const wrapper = document.createElement('section');
      wrapper.setAttribute('data-textpreview-content', '');
      body.replaceWith(wrapper); wrapper.appendChild(body);
    }],
    ['foreign namespace wrapper', owner => {
      const body = owner.querySelector('[data-textpreview-body]');
      const wrapper = document.createElementNS('http://www.w3.org/2000/svg', 'div');
      wrapper.setAttribute('data-textpreview-content', '');
      body.replaceWith(wrapper); wrapper.appendChild(body);
    }],
    ['wrapper not direct child of owner', owner => {
      const body = owner.querySelector('[data-textpreview-body]');
      const outer = document.createElement('div');
      const wrapper = document.createElement('div');
      wrapper.setAttribute('data-textpreview-content', '');
      body.replaceWith(outer); outer.appendChild(wrapper); wrapper.appendChild(body);
    }],
    ['old direct body plus content wrapper', owner => {
      const extra = document.createElement('div');
      extra.setAttribute('data-textpreview-content', '');
      owner.appendChild(extra);
    }],
    ['wrapped body plus direct body', owner => {
      const body = owner.querySelector('[data-textpreview-body]');
      const wrapper = document.createElement('div');
      wrapper.setAttribute('data-textpreview-content', '');
      body.replaceWith(wrapper); wrapper.appendChild(body);
      const extra = document.createElement('div');
      extra.setAttribute('data-textpreview-body', '');
      owner.appendChild(extra);
    }],
    ['content wrapper inside direct body', owner => {
      const body = owner.querySelector('[data-textpreview-body]');
      const inner = document.createElement('div');
      inner.setAttribute('data-textpreview-content', '');
      body.appendChild(inner);
    }],
    ['body marked as content wrapper', owner => {
      owner.querySelector('[data-textpreview-body]').setAttribute('data-textpreview-content', '');
    }],
  ];
  const results = [];
  for (const [name, mutation] of mutations) {
    for (const kind of ['pdf', 'office']) {
      await clearSelection(h.page);
      await h.page.evaluate(({ kind, template, fnSource }) => {
        const owner = document.querySelector(`#A-${kind}-neg [data-document-preview]`);
        owner.innerHTML = template;
        (0, eval)('(' + fnSource + ')')(owner);
        const text = owner.querySelector('.textLayer [role=presentation]').firstChild;
        getSelection().setBaseAndExtent(text, 0, text, 6);
      }, { kind, template: templates[kind], fnSource: mutation.toString() });
      await expectNoAdd(h.page, `${name}:${kind}`);
      results.push(`${name}:${kind}`);
    }
  }
  // Wrapping a rendered-HTML preview body still does not create an eligible surface.
  await clearSelection(h.page);
  await h.page.evaluate(() => {
    const owner = document.querySelector('#A-html [data-document-preview]');
    const body = owner.querySelector('[data-textpreview-body]');
    const wrapper = document.createElement('div');
    wrapper.setAttribute('data-textpreview-content', '');
    body.replaceWith(wrapper); wrapper.appendChild(body);
    window.__i007.selectContents('#A-html-root');
  });
  await settle(h.page);
  await expectNoAdd(h.page, 'wrapped rendered HTML');
  await clearSelection(h.page);
  results.push('wrapped rendered HTML');
  console.log('I009_CASE', JSON.stringify({
    case: 'UC-034-PDF-Office-PreviewFrame-wrapper-negatives',
    expected: 'no Add/editor/write/send for every malformed, multiple, nested, non-div, foreign, unpermitted-parent and mixed wrapper structure; rendered HTML stays ineligible',
    actual: { count: results.length, cases: results.length, writes: (await fixtureState(h.page)).count, sends: (await fixtureState(h.page)).sends },
  }));
  await h.close();
});

test('UC-032/UC-035 Office native-slot chain: old Office chains and the exact 0.3 live chain offer one Add with filename-only source', async (t) => {
  const h = await openFixture(t, {
    label: 'Office-native-slot-positives',
    assistant: '<p id="office-native-assistant">Plain assistant passage.</p>',
    sidebarHtml: sidebar([
      markdownPane({ id: 'A-md', body: '<p id="office-native-md">Plain markdown passage.</p>', file: 'docs/review.md', label: 'review.md' }),
      pdfPane({ id: 'A-office-native', kind: 'office', text: 'second phrase' }),
    ]),
  });
  await h.page.addStyleTag({ content: PDF_FIXTURE_CSS });
  await settle(h.page);
  const template = await h.page.evaluate(() => document.querySelector('#A-office-native [data-document-preview]').innerHTML);
  const DOC = 'sidebar.right.tab.document', NATIVE = 'sidebar.right.tab.document.office.native',
    PDF_SLOT = 'sidebar.right.tab.document.office.pdf';
  const shapes = [
    { name: 'old simple body > container > frame', shape: 'simple', slots: [], chain: ['body', 'div', 'section'] },
    { name: 'old document-slot chain', shape: 'document', slots: [DOC], chain: ['body', DOC, 'div', 'section'] },
    { name: 'old office.pdf-slot chain', shape: 'pdf', slots: [PDF_SLOT], chain: ['body', 'div', PDF_SLOT, 'section'] },
    { name: 'old document + office.pdf chain', shape: 'document+pdf', slots: [DOC, PDF_SLOT], chain: ['body', DOC, 'div', PDF_SLOT, 'section'] },
    { name: '0.3 live native-slot chain', shape: 'live', slots: [DOC, NATIVE, PDF_SLOT], chain: ['body', DOC, NATIVE, 'div', PDF_SLOT, 'section'] },
    { name: '0.3 live native-slot chain + PreviewFrame wrapper', shape: 'live', wrapped: true, slots: [DOC, NATIVE, PDF_SLOT],
      chain: ['wrapper', 'body', DOC, NATIVE, 'div', PDF_SLOT, 'section'] },
  ];
  const results = [];
  for (const item of shapes) {
    await clearSelection(h.page);
    await h.page.evaluate(({ template, shape, wrapped, DOC, NATIVE, PDF_SLOT }) => {
      const owner = document.querySelector('#A-office-native [data-document-preview]');
      owner.innerHTML = template;
      let body = owner.querySelector('[data-textpreview-body]');
      if (wrapped) {
        const wrapper = document.createElement('div');
        wrapper.className = 'dhJKeW_content';
        wrapper.dataset.textpreviewContent = 'true';
        body.replaceWith(wrapper);
        wrapper.appendChild(body);
      }
      const frame = body.querySelector('[data-document-zoom-frame]');
      const container = frame.parentElement;
      const slot = (name) => {
        const el = document.createElement('div');
        el.dataset.slot = name;
        el.style.display = 'contents';
        return el;
      };
      const doc = slot(DOC), native = slot(NATIVE), pdf = slot(PDF_SLOT);
      frame.remove();
      if (shape === 'simple') {
        container.appendChild(frame);
      } else if (shape === 'document') {
        body.replaceChildren(doc);
        doc.appendChild(container);
        container.appendChild(frame);
      } else if (shape === 'pdf') {
        container.appendChild(pdf);
        pdf.appendChild(frame);
      } else if (shape === 'document+pdf') {
        body.replaceChildren(doc);
        doc.appendChild(container);
        container.appendChild(pdf);
        pdf.appendChild(frame);
      } else if (shape === 'live') {
        body.replaceChildren(doc);
        doc.appendChild(native);
        native.appendChild(container);
        container.appendChild(pdf);
        pdf.appendChild(frame);
      } else {
        throw new Error('unknown Office chain shape ' + shape);
      }
    }, { template, shape: item.shape, wrapped: !!item.wrapped, DOC, NATIVE, PDF_SLOT });
    const facts = await h.page.evaluate(() => {
      const owner = document.querySelector('#A-office-native [data-document-preview]');
      const body = owner.querySelector('[data-textpreview-body]');
      const frame = owner.querySelector('[data-document-zoom-frame]');
      const chain = [];
      for (let el = frame; el && el !== owner; el = el.parentElement) {
        const slotName = el.getAttribute('data-slot');
        chain.push(slotName ?? (el.hasAttribute('data-textpreview-body') ? 'body'
          : el.hasAttribute('data-textpreview-content') ? 'wrapper' : el.localName));
      }
      chain.reverse();
      const wrapper = owner.querySelector(':scope > [data-textpreview-content]');
      const container = frame.parentElement?.getAttribute('data-slot') === 'sidebar.right.tab.document.office.pdf'
        ? frame.parentElement.parentElement
        : frame.parentElement;
      return {
        chain,
        slots: [...body.querySelectorAll('[data-slot]')].map(el => el.getAttribute('data-slot')),
        wrapper: wrapper ? {
          count: owner.querySelectorAll('[data-textpreview-content]').length,
          htmlDiv: wrapper.namespaceURI === 'http://www.w3.org/1999/xhtml' && wrapper.localName === 'div',
          marked: wrapper.hasAttribute('data-textpreview-content'),
          directChildOfOwner: wrapper.parentElement === owner,
        } : null,
        container: container ? {
          htmlDiv: container.namespaceURI === 'http://www.w3.org/1999/xhtml' && container.localName === 'div',
          noSlot: !container.hasAttribute('data-slot'),
          notOwner: !container.matches('[data-document-preview],[data-textpreview-body]'),
        } : null,
      };
    });
    assert.deepEqual(facts.chain, item.chain, `${item.name}: fixture ancestor chain`);
    assert.deepEqual(facts.slots, item.slots, `${item.name}: fixture slot order`);
    assert.equal(!!facts.wrapper, !!item.wrapped, `${item.name}: wrapper presence`);
    if (item.wrapped) assert.deepEqual(facts.wrapper, { count: 1, htmlDiv: true, marked: true, directChildOfOwner: true }, `${item.name}: wrapper facts`);
    assert.deepEqual(facts.container, { htmlDiv: true, noSlot: true, notOwner: true }, `${item.name}: OfficeBody container facts`);
    await dragSpec(h.page, {
      start: { sel: '#A-office-native .textLayer', text: 'second' },
      end: { sel: '#A-office-native .textLayer', text: 'second', which: 'end' },
    }, '');
    assert.equal(await waitAdd(h.page, 1), 1, `${item.name}: exactly one Add`);
    const info = await assertPopup(h.page, { feature: true, label: item.name });
    const opened = await openEditor(h.page);
    assert.equal(opened.editor.title, 'Comment on selection', `${item.name}: editor title`);
    assert.equal(opened.editor.quote, 'second', `${item.name}: quote`);
    assert.equal(opened.editor.source, 'Source: report.docx', `${item.name}: filename-only source`);
    assert.equal(opened.baseline.count, 0, `${item.name}: zero draft writes before Save`);
    assert.equal(opened.baseline.sends, 0, `${item.name}: zero sends before Save`);
    await cancelEditor(h.page);
    results.push({ name: item.name, quote: opened.editor.quote, source: opened.editor.source, chain: facts.chain,
      slots: facts.slots, textAnchor: info.textAnchor });
  }
  console.log('I009_CASE', JSON.stringify({
    case: 'UC-032/UC-035-Office-native-slot-chain-positives',
    expected: 'all old accepted Office chains and the exact 0.3 body > document > office.native > OfficeBody container > office.pdf > frame chain (with/without PreviewFrame wrapper) offer one Add, exact quote and filename-only source',
    actual: { cases: results },
  }));
  await h.close();
});

test('UC-034 Office native-slot chain rejects missing, duplicate, nested, wrong-name, non-div, foreign, extra and mixed slot wrappers; PDF stays unchanged', async (t) => {
  const h = await openFixture(t, {
    label: 'Office-native-slot-negatives',
    assistant: '<p id="office-native-neg-assistant">Plain assistant passage.</p>',
    sidebarHtml: fixtureSidebar({
      mdBody: '<p>Plain markdown passage.</p>',
      floatBody: '<p>Float plain.</p>',
      extra: [
        pdfPane({ id: 'A-office-neg', kind: 'office', text: 'second phrase' }),
        pdfPane({ id: 'A-pdf-neg', kind: 'pdf', text: 'second phrase' }),
      ],
    }),
  });
  await h.page.addStyleTag({ content: PDF_FIXTURE_CSS });
  await settle(h.page);
  const templates = await h.page.evaluate(() => Object.fromEntries(['office', 'pdf'].map(kind => [
    kind, document.querySelector(`#A-${kind}-neg [data-document-preview]`).innerHTML,
  ])));
  const DOC = 'sidebar.right.tab.document', NATIVE = 'sidebar.right.tab.document.office.native',
    PDF_SLOT = 'sidebar.right.tab.document.office.pdf';
  const mutations = [
    ['missing document slot with native present', p => p.doc.replaceWith(p.native)],
    ['missing office.pdf slot with native present', p => p.pdf.replaceWith(p.frame)],
    ['missing OfficeBody container with native present', p => { p.native.appendChild(p.pdf); p.container.remove(); }],
    ['duplicate document slot nested', p => { const extra = p.slot(DOC); p.doc.replaceWith(extra); extra.appendChild(p.doc); }],
    ['duplicate document slot sibling', p => p.body.appendChild(p.slot(DOC))],
    ['duplicate native slot sibling', p => p.doc.appendChild(p.slot(NATIVE))],
    ['duplicate office.pdf slot sibling', p => p.container.appendChild(p.slot(PDF_SLOT))],
    ['nested native slot', p => { const inner = p.slot(NATIVE); p.native.replaceChildren(inner); inner.appendChild(p.container); }],
    ['nested office.pdf slot', p => { const inner = p.slot(PDF_SLOT); p.pdf.replaceWith(inner); inner.appendChild(p.pdf); }],
    ['wrong document slot name', p => p.doc.setAttribute('data-slot', 'sidebar.right.tab.document.other')],
    ['wrong native slot name', p => p.native.setAttribute('data-slot', 'sidebar.right.tab.document.office.native.other')],
    ['wrong office.pdf slot name', p => p.pdf.setAttribute('data-slot', 'sidebar.right.tab.document.office.pdf.other')],
    ['non-div document slot', p => p.tagAs(p.doc, 'span')],
    ['non-div native slot', p => p.tagAs(p.native, 'span')],
    ['non-div office.pdf slot', p => p.tagAs(p.pdf, 'span')],
    ['non-div OfficeBody container', p => p.tagAs(p.container, 'span')],
    ['foreign document slot', p => p.tagAs(p.doc, 'div', true)],
    ['foreign native slot', p => p.tagAs(p.native, 'div', true)],
    ['foreign office.pdf slot', p => p.tagAs(p.pdf, 'div', true)],
    ['foreign OfficeBody container', p => p.tagAs(p.container, 'div', true)],
    ['OfficeBody container marked as slot', p => p.container.setAttribute('data-slot', DOC)],
    ['extra slot sibling', p => { const extra = p.slot('sidebar.right.tab.document.office.spreadsheet'); p.container.appendChild(extra); }],
    ['extra slot inside document slot', p => p.doc.appendChild(p.slot('sidebar.right.tab.document.office.spreadsheet'))],
    ['extra div between native and container', p => { const extra = document.createElement('div'); p.native.insertBefore(extra, p.container); extra.appendChild(p.container); }],
    ['extra div between container and office.pdf', p => { const extra = document.createElement('div'); p.container.insertBefore(extra, p.pdf); extra.appendChild(p.pdf); }],
    ['extra div above document slot', p => { const extra = document.createElement('div'); p.doc.replaceWith(extra); extra.appendChild(p.doc); }],
    ['native before document slot', p => {
      p.body.replaceChildren(p.native);
      p.native.replaceChildren(p.doc);
      p.doc.replaceChildren(p.container);
    }],
    ['office.pdf slot around container', p => {
      p.frame.remove();
      p.native.replaceChildren(p.pdf);
      p.pdf.replaceChildren(p.container);
      p.container.replaceChildren(p.frame);
    }],
    ['native slot below OfficeBody container', p => {
      p.native.replaceWith(p.container);
      p.pdf.replaceWith(p.native);
      p.native.appendChild(p.pdf);
    }],
  ];
  const results = [];
  for (const [name, mutation] of mutations) {
    await clearSelection(h.page);
    await h.page.evaluate(({ kind, template, fnSource, DOC, NATIVE, PDF_SLOT }) => {
      const owner = document.querySelector(`#A-${kind}-neg [data-document-preview]`);
      owner.innerHTML = template;
      const body = owner.querySelector('[data-textpreview-body]');
      const frame = body.querySelector('[data-document-zoom-frame]');
      const container = frame.parentElement;
      const slot = (slotName) => {
        const el = document.createElement('div');
        el.dataset.slot = slotName;
        el.style.display = 'contents';
        return el;
      };
      const tagAs = (el, tag, foreign = false) => {
        const replacement = foreign
          ? document.createElementNS('http://www.w3.org/2000/svg', tag)
          : document.createElement(tag);
        for (const attr of [...el.attributes]) replacement.setAttribute(attr.name, attr.value);
        while (el.firstChild) replacement.appendChild(el.firstChild);
        el.replaceWith(replacement);
        return replacement;
      };
      const doc = slot(DOC), native = slot(NATIVE), pdf = slot(PDF_SLOT);
      frame.remove();
      body.replaceChildren(doc);
      doc.appendChild(native);
      native.appendChild(container);
      container.replaceChildren(pdf);
      pdf.appendChild(frame);
      eval('(' + fnSource + ')')({ owner, body, frame, container, doc, native, pdf, slot, tagAs });
      const text = owner.querySelector('.textLayer [role=presentation]').firstChild;
      getSelection().setBaseAndExtent(text, 0, text, 6);
    }, { kind: 'office', template: templates.office, fnSource: mutation.toString(), DOC, NATIVE, PDF_SLOT });
    await expectNoAdd(h.page, name);
    results.push(name);
  }
  // The same Office-shaped slot chain around a PDF preview does not become eligible.
  await clearSelection(h.page);
  await h.page.evaluate(({ template, DOC, NATIVE, PDF_SLOT }) => {
    const owner = document.querySelector('#A-pdf-neg [data-document-preview]');
    owner.innerHTML = template;
    const body = owner.querySelector('[data-textpreview-body]');
    const frame = body.querySelector('[data-document-zoom-frame]');
    const slot = (slotName) => {
      const el = document.createElement('div');
      el.dataset.slot = slotName;
      el.style.display = 'contents';
      return el;
    };
    const container = document.createElement('div');
    const doc = slot(DOC), native = slot(NATIVE), pdf = slot(PDF_SLOT);
    frame.remove();
    pdf.appendChild(frame);
    container.appendChild(pdf);
    native.appendChild(container);
    doc.appendChild(native);
    body.appendChild(doc);
    const text = owner.querySelector('.textLayer [role=presentation]').firstChild;
    getSelection().setBaseAndExtent(text, 0, text, 6);
  }, { template: templates.pdf, DOC, NATIVE, PDF_SLOT });
  await expectNoAdd(h.page, 'PDF with Office native-slot chain');
  results.push('PDF with Office native-slot chain');
  console.log('I009_CASE', JSON.stringify({
    case: 'UC-034-Office-native-slot-chain-negatives',
    expected: 'no Add/editor/draft write/send for every missing, duplicate, nested, wrong-name, non-div, foreign, extra or mixed native-slot wrapper; PDF with the Office chain stays ineligible',
    actual: { count: results.length, cases: results, writes: (await fixtureState(h.page)).count, sends: (await fixtureState(h.page)).sends },
  }));
  await h.close();
});

test('UC-034 fail-closed: link glyph/chip token, icon, vector-effect, tabindex, wrapper, control, surface and empty cases', async (t) => {
  const h = await openFixture(t, { label: 'UC-034-negatives', assistant: '<p id="neg-plain">Plain assistant passage.</p>', sidebarHtml: fixtureSidebar({ mdBody: '<p id="neg-md">Plain markdown passage.</p>', floatBody: '<p>Float plain.</p>' }) });
  const page = h.page;
  const results = [];
  const setHtml = async (surface, html) => {
    await clearSelection(page);
    await page.evaluate(({ surface, html }) => {
      const root = surface === 'assistant' ? document.querySelector('#assistant-markdown')
        : surface === 'markdown' ? document.querySelector('#A-md-root')
          : surface === 'html' ? document.querySelector('#A-html-root')
            : surface === 'code' ? document.querySelector('#A-code [data-code-block-content]') : document.querySelector('#A-plain [data-textpreview-body]');
      root.innerHTML = html;
    }, { surface, html });
    await settle(page);
  };
  const selectCase = async (selector, kind = 'contents', start, end) => {
    await page.evaluate(({ selector, kind, start, end }) => {
      if (kind === 'contents') window.__i007.selectContents(selector);
      else if (kind === 'childRange') window.__i007.selectChildRange(selector, start, end);
      else if (kind === 'empty') window.__i007.clear();
      else if (kind === 'collapsed') window.__i007.selectCollapsed(selector, 0);
      else if (kind === 'selectText') window.__i007.selectText({ selector, text: start });
    }, { selector, kind, start, end });
  };
  const negative = async (name, { surface = 'assistant', html, selector, kind = 'contents', start, end, requireSelection = true }) => {
    await setHtml(surface, html);
    await selectCase(selector ?? '#assistant-markdown', kind, start, end);
    await expectNoAdd(page, name, { requireSelection });
    results.push(name);
  };
  const wrap = (inner) => `<p>Before ${inner} after</p>`;
  const img = '<img alt="preview" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">';
  const newCode = codeChipV3('label', iconV3Code, 'src/label');
  const newLink = linkChipV3('label', iconV3Paper, 'docs/label');
  const oldCode = codeChipOld('label');
  const oldLink = linkChipOld('label');
  const mutate = (base, fn, globals = {}) => ({ base, fn: fn.toString(), globals });
  const anchor = (inner, attrs = ' tabindex="0" target="_blank" rel="noopener noreferrer"') => anchorV3('https://example.invalid/x', inner).replace(' tabindex="0" target="_blank" rel="noopener noreferrer"', attrs);
  const svg = (attrs = '', children = '<path vector-effect="non-scaling-stroke" d="M1 1H4" stroke="currentColor"></path>') =>
    `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"${attrs ? ` ${attrs}` : ''}>${children}</svg>`;
  const site = (attrs = '', pathAttrs = '') =>
    `<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="-2 -2 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"${attrs ? ` ${attrs}` : ''}><path d="M8 1C4.13401 1 1 4.13401 1 8C1 11.866 4.13401 15 8 15C11.866 15 15 11.866 15 8C15 4.13401 11.866 1 8 1Z" fill="currentColor"${pathAttrs ? ` ${pathAttrs}` : ''}></path></svg>`;

  // Glyph vector-effect and malformed/foreign shapes.
  for (const [name, fragment] of [
    ['glyph vector wrong value', anchor(svg('', `<path vector-effect="stroke" d="M1 1H4" stroke="currentColor"></path>`))],
    ['glyph vector empty value', anchor(svg('', `<path vector-effect="" d="M1 1H4" stroke="currentColor"></path>`))],
    ['glyph vector on svg', anchor(svg('vector-effect="non-scaling-stroke"'))],
    ['glyph vector on g', anchor(svg('', '<g vector-effect="non-scaling-stroke"><path vector-effect="non-scaling-stroke" d="M1 1H4" stroke="currentColor"></path></g>'))],
    ['glyph vector on circle', anchor(svg('', '<circle cx="8" cy="8" r="5" vector-effect="non-scaling-stroke"></circle>'))],
    ['glyph vector on ellipse', anchor(svg('', '<ellipse cx="8" cy="8" rx="6" ry="3" vector-effect="non-scaling-stroke"></ellipse>'))],
    ['glyph vector on line', anchor(svg('', '<line x1="1" y1="1" x2="15" y2="15" vector-effect="non-scaling-stroke"></line>'))],
    ['glyph vector on polyline', anchor(svg('', '<polyline points="1,1 8,8 15,1" vector-effect="non-scaling-stroke"></polyline>'))],
    ['glyph vector on polygon', anchor(svg('', '<polygon points="8,1 15,15 1,15" vector-effect="non-scaling-stroke"></polygon>'))],
    ['glyph vector on rect', anchor(svg('', '<rect x="1" y="1" width="14" height="14" vector-effect="non-scaling-stroke"></rect>'))],
    ['glyph site mark extra attr', anchor(site('role="img"'))],
    ['glyph site mark path extra attr', anchor(site('', 'opacity="0.5"'))],
    ['glyph missing aria-hidden', anchor(svg().replace(' aria-hidden="true"', ''))],
    ['glyph aria-hidden false', anchor(svg().replace('aria-hidden="true"', 'aria-hidden="false"'))],
    ['glyph svg role', anchor(svg('role="img"'))],
    ['glyph path role', anchor(svg('', '<path vector-effect="non-scaling-stroke" d="M1 1H4" stroke="currentColor" role="img"></path>'))],
    ['glyph svg style', anchor(svg('style="color:red"'))],
    ['glyph path style', anchor(svg('', '<path vector-effect="non-scaling-stroke" d="M1 1H4" stroke="currentColor" style="color:red"></path>'))],
    ['glyph non-leading text', anchor('Text' + svg())],
    ['glyph not direct', anchor(`<span>${svg()}Link</span>`)],
    ['glyph missing href', `<a tabindex="0">${svg()}Link</a>`],
    ['glyph outside anchor', svg()],
    ['glyph inside button', `<button type="button">${svg()}label</button>`],
    ['glyph nested control', anchor(svg() + '<button type="button">Copy</button>')],
    ['glyph anchor image', anchor(svg() + img + 'After')],
    ['glyph image-only link', `<a href="https://example.invalid/img">${img}</a>`],
    ['glyph use child', anchor(svg('', '<use href="#x"></use>'))],
    ['glyph title child', anchor(svg('', '<title>icon</title>'))],
    ['glyph foreignObject child', anchor(svg('', '<foreignObject><div>foreign</div></foreignObject>'))],
    ['glyph defs child', anchor(svg('', '<defs><path d="M0 0"></path></defs>'))],
    ['glyph nested svg', anchor(svg('', '<svg><path d="M0 0"></path></svg>'))],
    ['glyph nested g', anchor(svg('', '<g><g><path d="M1 1H4"></path></g></g>'))],
    ['glyph shape text', anchor(svg('', '<path vector-effect="non-scaling-stroke" d="M1 1H4">icon</path>'))],
    ['glyph hidden wrapper', `<span hidden>${anchor(svg())}</span>`],
    ['glyph aria-hidden wrapper', `<span aria-hidden="true">${anchor(svg())}</span>`],
    ['glyph opacity wrapper', `<span style="opacity:0">${anchor(svg())}</span>`],
    ['glyph user-select wrapper', `<span style="user-select:none">${anchor(svg())}</span>`],
  ]) await negative(name, { html: wrap(fragment), selector: '#assistant-markdown' });

  // Chip vector-effect, token, icon, tabindex, wrapper and malformed cases.
  const chipFragments = [
    ['chip old code vector icon', mutate(oldCode, h => [...h.querySelectorAll('button svg path')].forEach(p => p.setAttribute('vector-effect', 'non-scaling-stroke')))],
    ['chip old link vector icon', mutate(oldLink, h => [...h.querySelectorAll('button svg path')].forEach(p => p.setAttribute('vector-effect', 'non-scaling-stroke')))],
    ['chip new code wrong icon class', mutate(newCode, h => h.querySelector('button svg').setAttribute('class', '_linkIcon_1ypvv_94'))],
    ['chip new link wrong icon class', mutate(newLink, h => h.querySelector('button svg').setAttribute('class', '_linkIcon_1ypvv_94'))],
    ['chip new code missing icon class', mutate(newCode, h => h.querySelector('button svg').removeAttribute('class'))],
    ['chip new link missing icon class', mutate(newLink, h => h.querySelector('button svg').removeAttribute('class'))],
    ['chip new code icon wrapped', mutate(newCode, h => { const b = h.querySelector('button'), svg = h.querySelector('button svg'), span = document.createElement('span'); span.appendChild(svg); b.insertBefore(span, b.firstChild); })],
    ['chip new link icon wrapped', mutate(newLink, h => { const b = h.querySelector('button'), svg = h.querySelector('button svg'), span = document.createElement('span'); span.appendChild(svg); b.insertBefore(span, b.firstChild); })],
    ['chip new code icon non-leading text', mutate(newCode, h => h.querySelector('button').insertBefore(document.createTextNode('x'), h.querySelector('button svg')))],
    ['chip new link icon non-leading text', mutate(newLink, h => h.querySelector('button').insertBefore(document.createTextNode('x'), h.querySelector('button svg')))],
    ['chip new code icon missing aria-hidden', mutate(newCode, h => h.querySelector('button svg').removeAttribute('aria-hidden'))],
    ['chip new link icon aria-hidden false', mutate(newLink, h => h.querySelector('button svg').setAttribute('aria-hidden', 'false'))],
    ['chip new code icon vector on svg', mutate(newCode, h => h.querySelector('button svg').setAttribute('vector-effect', 'non-scaling-stroke'))],
    ['chip new link icon vector on g', mutate(newLink, h => { const svg = h.querySelector('button svg'), g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('vector-effect', 'non-scaling-stroke'); while (svg.firstChild) g.appendChild(svg.firstChild); svg.appendChild(g); })],
    ['chip new code icon vector wrong value', mutate(newCode, h => h.querySelector('button svg path').setAttribute('vector-effect', 'stroke'))],
    ['chip new link icon vector empty value', mutate(newLink, h => h.querySelector('button svg path').setAttribute('vector-effect', ''))],
    ['chip new code icon vector on circle', mutate(newCode, h => { const svg = h.querySelector('button svg'); svg.replaceChildren(); const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('vector-effect', 'non-scaling-stroke'); svg.appendChild(c); })],
    ['chip new link icon vector on rect', mutate(newLink, h => { const svg = h.querySelector('button svg'); svg.replaceChildren(); const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); r.setAttribute('vector-effect', 'non-scaling-stroke'); svg.appendChild(r); })],
    ['chip new code icon role', mutate(newCode, h => h.querySelector('button svg').setAttribute('role', 'img'))],
    ['chip new link icon style', mutate(newLink, h => h.querySelector('button svg').setAttribute('style', 'color:red'))],
    ['chip new code path focusable', mutate(newCode, h => h.querySelector('button svg path').setAttribute('focusable', 'false'))],
    ['chip new link path class', mutate(newLink, h => h.querySelector('button svg path').setAttribute('class', 'x'))],
    ['chip new code icon use child', mutate(newCode, h => { const u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#x'); h.querySelector('button svg').appendChild(u); })],
    ['chip new link icon nested svg', mutate(newLink, h => h.querySelector('button svg').appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg')))],
    ['chip new code icon text', mutate(newCode, h => h.querySelector('button svg').appendChild(document.createTextNode('x')))],
    ['chip new link path text', mutate(newLink, h => h.querySelector('button svg path').appendChild(document.createTextNode('x')))],
    ['chip new code missing class', mutate(newCode, h => h.querySelector('button').removeAttribute('class'))],
    ['chip new link missing class', mutate(newLink, h => h.querySelector('button').removeAttribute('class'))],
    ['chip code extra token', mutate(newCode, h => h.querySelector('button').setAttribute('class', 'G5Nw3G_fileMention extra'))],
    ['chip code duplicate token', mutate(newCode, h => h.querySelector('button').setAttribute('class', 'G5Nw3G_fileMention G5Nw3G_fileMention'))],
    ['chip link extra token', mutate(newLink, h => h.querySelector('button').setAttribute('class', 'G5Nw3G_fileMention G5Nw3G_fileLink extra'))],
    ['chip link missing link', mutate(newLink, h => h.querySelector('button').setAttribute('class', 'G5Nw3G_fileMention'))],
    ['chip link missing mention', mutate(newLink, h => h.querySelector('button').setAttribute('class', 'G5Nw3G_fileLink'))],
    ['chip link mixed old mention', mutate(newLink, h => h.querySelector('button').setAttribute('class', '_fileMention_1ypvv_85 G5Nw3G_fileLink'))],
    ['chip link mixed old link', mutate(newLink, h => h.querySelector('button').setAttribute('class', 'G5Nw3G_fileMention _fileLink_1ypvv_59'))],
    ['chip old code new icon', mutate(oldCode, h => h.querySelector('button svg').setAttribute('class', 'G5Nw3G_linkIcon'))],
    ['chip old link new icon', mutate(oldLink, h => h.querySelector('button svg').setAttribute('class', 'G5Nw3G_linkIcon'))],
    ['chip new code button extra style', mutate(newCode, h => h.querySelector('button').setAttribute('style', 'color:red'))],
    ['chip new link button extra id', mutate(newLink, h => h.querySelector('button').setAttribute('id', 'x'))],
    ['chip new code button extra ref', mutate(newCode, h => h.querySelector('button').setAttribute('data-ref-chip', 'file'))],
    ['chip new link button extra aria-label', mutate(newLink, h => h.querySelector('button').setAttribute('aria-label', 'label'))],
    ['chip new code missing title', mutate(newCode, h => h.querySelector('button').removeAttribute('title'))],
    ['chip new link empty title', mutate(newLink, h => h.querySelector('button').setAttribute('title', ''))],
    ['chip new code missing aria-label', mutate(newCode, h => h.querySelector('button').removeAttribute('aria-label'))],
    ['chip new code wrong type', mutate(newCode, h => h.querySelector('button').setAttribute('type', 'submit'))],
    ['chip new link wrong type', mutate(newLink, h => h.querySelector('button').setAttribute('type', 'submit'))],
    ['chip old code tabindex wrong', mutate(oldCode, h => h.querySelector('button').setAttribute('tabindex', '1'))],
    ['chip old link tabindex wrong', mutate(oldLink, h => h.querySelector('button').setAttribute('tabindex', '1'))],
    ['chip new code tabindex 1', mutate(newCode, h => h.querySelector('button').setAttribute('tabindex', '1'))],
    ['chip new code tabindex negative', mutate(newCode, h => h.querySelector('button').setAttribute('tabindex', '-1'))],
    ['chip new code tabindex empty', mutate(newCode, h => h.querySelector('button').setAttribute('tabindex', ''))],
    ['chip new link tabindex zero-padded', mutate(newLink, h => h.querySelector('button').setAttribute('tabindex', '00'))],
    ['chip new link tabindex spaced', mutate(newLink, h => h.querySelector('button').setAttribute('tabindex', '0 0'))],
    ['chip code wrapper extra attr', mutate(newCode, h => h.querySelector('code').setAttribute('data-x', '1'))],
    ['chip code wrapper extra text', mutate(newCode, h => h.querySelector('code').appendChild(document.createTextNode(' ')))],
    ['chip code wrapper extra element', mutate(newCode, h => h.querySelector('code').appendChild(document.createElement('span')))],
    ['chip code wrapper extra comment', mutate(newCode, h => h.querySelector('code').appendChild(document.createComment('x')))],
    ['chip link inside code', mutate(newLink, h => { const b = h.querySelector('button'), code = document.createElement('code'); b.replaceWith(code); code.appendChild(b); })],
    ['chip code button wrapped in span', mutate(newCode, h => { const b = h.querySelector('button'), span = document.createElement('span'); b.replaceWith(span); span.appendChild(b); })],
    ['chip code label strong', mutate(newCode, h => { const b = h.querySelector('button'); b.removeChild(b.lastChild); const s = document.createElement('strong'); s.textContent = 'label'; b.appendChild(s); })],
    ['chip code label img', mutate(newCode, h => { const b = h.querySelector('button'); b.removeChild(b.lastChild); const e = document.createElement('img'); e.alt = 'x'; b.appendChild(e); })],
    ['chip code label empty', mutate(newCode, h => { h.querySelector('button').lastChild.textContent = ''; })],
    ['chip code label whitespace', mutate(newCode, h => { h.querySelector('button').lastChild.textContent = ' '; })],
    ['chip code missing label', mutate(newCode, h => h.querySelector('button').removeChild(h.querySelector('button').lastChild))],
    ['chip link label span', mutate(newLink, h => { const b = h.querySelector('button'); b.removeChild(b.lastChild); const e = document.createElement('span'); e.textContent = 'label'; b.appendChild(e); })],
    ['chip link label img', mutate(newLink, h => { const b = h.querySelector('button'); b.removeChild(b.lastChild); const e = document.createElement('img'); e.alt = 'x'; b.appendChild(e); })],
    ['chip link label anchor', mutate(newLink, h => { const b = h.querySelector('button'); b.removeChild(b.lastChild); const e = document.createElement('a'); e.href = 'https://example.invalid'; e.textContent = 'label'; b.appendChild(e); })],
    ['chip link label nested button', mutate(newLink, h => { const b = h.querySelector('button'); b.removeChild(b.lastChild); const e = document.createElement('button'); e.type = 'button'; e.textContent = 'label'; b.appendChild(e); })],
    ['chip link label input', mutate(newLink, h => { const b = h.querySelector('button'); b.removeChild(b.lastChild); b.appendChild(document.createElement('input')); })],
    ['chip link label svg', mutate(newLink, h => { const b = h.querySelector('button'); b.removeChild(b.lastChild); b.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg')); })],
    ['chip link strong attr', mutate(newLink, h => { const b = h.querySelector('button'); b.removeChild(b.lastChild); const e = document.createElement('strong'); e.className = 'x'; e.textContent = 'label'; b.appendChild(e); })],
    ['chip link code attr', mutate(newLink, h => { const b = h.querySelector('button'); b.removeChild(b.lastChild); const e = document.createElement('code'); e.className = 'x'; e.textContent = 'label'; b.appendChild(e); })],
    ['chip link br attr', mutate(newLink, h => { const b = h.querySelector('button'); b.removeChild(b.lastChild); const e = document.createElement('br'); e.className = 'x'; b.append('label', e); })],
    ['chip link comment', mutate(newLink, h => h.querySelector('button').appendChild(document.createComment('x')))],
    ['chip link image', mutate(newLink, h => h.querySelector('button').replaceChildren(img))],
    ['chip code image chip', mutate(codeChipV3('x', iconV3Code, 'x'), h => h.querySelector('button').replaceChildren(img))],
    ['chip ordinary button', '<button type="button">Plain</button>'],
    ['chip toolbar copy', `<div data-code-block-banner><button type="button" class="G5Nw3G_fileMention G5Nw3G_fileLink" title="t" tabindex="0">${iconV3Paper}Copy</button></div><pre><code>code</code></pre>`],
    ['chip reference chip', `<span data-ref-chip="file">${newLink}</span>`],
    ['chip form ancestor', `<form>${newLink}</form>`],
    ['chip mixed other svg', `${newLink}<svg width="14" height="14"><path d="M0 0H4"></path></svg>`],
    ['chip mixed aria-hidden', `${newLink}<span aria-hidden="true">hidden</span>`],
    ['chip hidden wrapper', `<span hidden>${newLink}</span>`],
    ['chip aria-hidden wrapper', `<span aria-hidden="true">${newLink}</span>`],
    ['chip opacity wrapper', `<span style="opacity:0">${newLink}</span>`],
  ];
  for (const shape of ['circle', 'ellipse', 'line', 'polyline', 'polygon', 'rect']) {
    for (const [kind, base] of [['code', newCode], ['link', newLink]]) {
      chipFragments.push([`chip new ${kind} icon vector on ${shape}`, mutate(base, h => {
        const svg = h.querySelector('button svg');
        svg.replaceChildren();
        const child = document.createElementNS('http://www.w3.org/2000/svg', shape);
        child.setAttribute('vector-effect', 'non-scaling-stroke');
        svg.appendChild(child);
      }, { shape })]);
    }
  }
  const resolvedChipFragments = [];
  for (const [name, fragment] of chipFragments) {
    if (typeof fragment === 'string') { resolvedChipFragments.push([name, fragment]); continue; }
    const html = await page.evaluate(({ base, fnSource, imgSource, shape }) => {
      window.img = imgSource;
      if (shape !== undefined) window.shape = shape;
      const host = document.createElement('div');
      host.innerHTML = base;
      (0, eval)('(' + fnSource + ')')(host);
      return host.innerHTML;
    }, { base: fragment.base, fnSource: fragment.fn, imgSource: img, shape: fragment.globals.shape });
    resolvedChipFragments.push([name, html]);
  }
  for (const [name, fragment] of resolvedChipFragments) await negative(name, { html: wrap(fragment), selector: '#assistant-markdown' });

  // Special empty, collapsed, icon-only and blank selections.
  await setHtml('assistant', wrap(newCode));
  await selectCase('#assistant-markdown', 'empty');
  await expectNoAdd(page, 'empty selection', { requireSelection: false });
  await setHtml('assistant', wrap(newCode));
  await selectCase('#assistant-markdown', 'collapsed');
  await expectNoAdd(page, 'collapsed selection', { requireSelection: false });
  await setHtml('assistant', wrap(newCode));
  await page.evaluate(({ selector }) => window.__i007.selectChildRange(selector, 0, 1), { selector: '#assistant-markdown button' });
  await expectNoAdd(page, 'chip icon-only selection');
  await setHtml('assistant', wrap(newLink));
  await page.evaluate(({ selector }) => window.__i007.selectChildRange(selector, 0, 1), { selector: '#assistant-markdown button' });
  await expectNoAdd(page, 'link chip icon-only selection');
  await setHtml('assistant', wrap(`<a href="https://example.invalid/blank" tabindex="0">${iconV3Fallback}   </a>`));
  await page.evaluate(({ selector }) => window.__i007.selectContents(selector), { selector: '#assistant-markdown a' });
  await expectNoAdd(page, 'blank glyph-only selection');
  await setHtml('assistant', wrap(`<a href="https://example.invalid/icon" tabindex="0">${iconV3Fallback}Link</a>`));
  await page.evaluate(({ selector }) => window.__i007.selectChildRange(selector, 0, 1), { selector: '#assistant-markdown a' });
  await expectNoAdd(page, 'glyph icon-only selection');
  results.push('empty selection', 'collapsed selection', 'chip icon-only selection', 'link chip icon-only selection', 'blank glyph-only selection', 'glyph icon-only selection');

  // Sidebar synthetic chips and all other eligible/ineligible surfaces.
  await setHtml('markdown', `<p>Before ${newCode} and ${newLink} after</p>`);
  await selectCase('#A-md-root');
  await expectNoAdd(page, 'sidebar synthetic chips');
  await negative('rendered HTML link/chip', { surface: 'html', html: `<p>Before ${anchorSidebar('https://example.invalid/x', `${iconV3Fallback}Link`)} ${newLink} after</p>`, selector: '#A-html-root' });
  await negative('plain preview link/chip', { surface: 'plain', html: `<pre data-textpreview-page="1"><div data-textpreview-line="1">${anchorSidebar('https://example.invalid/x', `${iconV3Fallback}Link`)} ${newLink}</div></pre>`, selector: '#A-plain [data-textpreview-body]' });
  await negative('code preview link/chip', { surface: 'code', html: `<pre><code>${anchorSidebar('https://example.invalid/x', `${iconV3Fallback}Link`)} ${newLink}</code></pre>`, selector: '#A-code [data-textpreview-body]' });
  // Use a page-evaluated literal chip for the unowned surface and helper-less tool/user rows.
  await page.evaluate(({ chip, link, icon }) => {
    const makeValid = () => `<p>Before <code><button type="button" class="G5Nw3G_fileMention" title="src/label" aria-label="label" tabindex="0">${icon}label</button></code> after</p>`;
    const unowned = document.querySelector('#unowned');
    if (unowned) unowned.innerHTML = makeValid();
    document.querySelector('#assistant-row').dataset.chatFlowKind = 'tool-call';
    document.querySelector('#assistant-markdown').innerHTML = makeValid();
    const user = document.createElement('div');
    user.id = 'scope-user';
    user.setAttribute('data-chat-flow-kind', 'user-step');
    user.innerHTML = makeValid();
    document.querySelector('main').appendChild(user);
  }, { chip: newCode, link: newLink, icon: '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M1 1H4" stroke="currentColor"></path></svg>' });
  await settle(page);
  await page.evaluate(() => window.__i007.selectContents('#assistant-markdown'));
  await expectNoAdd(page, 'tool-call surface');
  await clearSelection(page);
  await page.evaluate(() => window.__i007.selectContents('#scope-user'));
  await expectNoAdd(page, 'user-message surface');
  await clearSelection(page);
  await page.evaluate(() => window.__i007.selectContents('#unowned'));
  await expectNoAdd(page, 'unowned surface');
  await clearSelection(page);
  await page.evaluate(() => {
    document.querySelector('#assistant-row').dataset.chatFlowKind = 'assistant-step';
    document.querySelector('#assistant-markdown').innerHTML = '<p>Before <div data-inline-comments-ui><a href="https://example.invalid/x" tabindex="0">' + '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M1 1H4" stroke="currentColor"></path></svg>Link</a></div> after</p>';
  });
  await settle(page);
  await page.evaluate(() => window.__i007.selectContents('#assistant-markdown'));
  await expectNoAdd(page, 'plugin UI surface');
  await clearSelection(page);
  await page.evaluate(() => { document.querySelector('#scope-user')?.remove(); });
  results.push('sidebar synthetic chips', 'rendered HTML link/chip', 'plain preview link/chip', 'code preview link/chip', 'tool-call surface', 'user-message surface', 'unowned surface', 'plugin UI surface');

  console.log('I009_CASE', JSON.stringify({ case: 'UC-034-negatives', expected: 'no Add/editor/write/send for every fail-closed case', actual: { count: results.length, cases: results.length, writes: (await fixtureState(page)).count, sends: (await fixtureState(page)).sends } }));
  await h.close();
});

test('SD-019 geometry: link/chip selections use the clipped text-slice anchor, plain text keeps visibleAnchor', async (t) => {
  const bigFallback = iconV3Fallback.replace('width="14" height="14"', 'width="80" height="80"');
  const bigPaper = iconV3Paper.replace('width="14" height="14"', 'width="80" height="80"');
  const assistant = `<p id="geom-link"><span id="geom-lead">Lead </span>${anchorV3('https://example.invalid/big', `${bigFallback}Link`)}<span id="geom-tail"> tail</span></p>
<p id="geom-chip"><span id="geom-chip-lead">Lead </span><button type="button" class="G5Nw3G_fileMention G5Nw3G_fileLink" title="INT-027" tabindex="0">${bigPaper}Chip</button><span id="geom-chip-tail"> tail</span></p>
<p id="geom-plain">Plain words</p>`;
  const mdBody = `<p id="geom-md"><span id="geom-md-lead">See </span>${anchorSidebar('https://example.invalid/big', `${bigFallback}Read`)}</p>`;
  const h = await openFixture(t, { label: 'SD-019-geometry', assistant, sidebarHtml: fixtureSidebar({ mdBody, floatBody: '<p>Float</p>' }) });
  await h.page.addStyleTag({ content: 'a svg,button svg{vertical-align:top}' });
  await settle(h.page);

  const assistantLinkInfo = await (async () => {
    await clearSelection(h.page);
    await dragSpec(h.page, { start: { sel: '#geom-link', text: 'Lead' }, end: { sel: '#geom-tail', text: 'tail', which: 'end' } }, '');
    assert.equal(await waitAdd(h.page, 1), 1, 'geometry assistant link one Add');
    const info = await assertPopup(h.page, { feature: true, label: 'assistant link' });
    const opened = await openEditor(h.page);
    assert.equal(opened.editor.quote, 'Lead Link tail');
    await cancelEditor(h.page);
    return info;
  })();
  const assistantChipInfo = await (async () => {
    await clearSelection(h.page);
    await dragSpec(h.page, { start: { sel: '#geom-chip', text: 'Lead' }, end: { sel: '#geom-chip-tail', text: 'tail', which: 'end' } }, '');
    assert.equal(await waitAdd(h.page, 1), 1, 'geometry assistant chip one Add');
    const info = await assertPopup(h.page, { feature: true, label: 'assistant chip' });
    const opened = await openEditor(h.page);
    assert.equal(opened.editor.quote, 'Lead Chip tail');
    await cancelEditor(h.page);
    return info;
  })();
  const markdownInfo = await (async () => {
    await clearSelection(h.page);
    await dragSpec(h.page, { start: { sel: '#geom-md', text: 'See' }, end: { sel: '#geom-md', text: 'Read', which: 'end' } }, '');
    assert.equal(await waitAdd(h.page, 1), 1, 'geometry markdown link one Add');
    const info = await assertPopup(h.page, { feature: true, label: 'markdown link' });
    const opened = await openEditor(h.page);
    assert.equal(opened.editor.quote, 'See Read');
    assert.equal(opened.editor.source, 'Source: review.md');
    await cancelEditor(h.page);
    return info;
  })();
  const plainInfo = await (async () => {
    await clearSelection(h.page);
    await dragSpec(h.page, { start: { sel: '#geom-plain', text: 'Plain' }, end: { sel: '#geom-plain', text: 'words', which: 'end' } }, '');
    assert.equal(await waitAdd(h.page, 1), 1, 'geometry plain one Add');
    const info = await assertPopup(h.page, { feature: false, label: 'plain' });
    const opened = await openEditor(h.page);
    assert.equal(opened.editor.quote, 'Plain words');
    await cancelEditor(h.page);
    return info;
  })();
  console.log('I009_GEOM', JSON.stringify({ assistantLink: { textAnchor: assistantLinkInfo.textAnchor, visible: assistantLinkInfo.visible, expectedText: assistantLinkInfo.popup.expectedText, expectedVisible: assistantLinkInfo.popup.expectedVisible }, assistantChip: { textAnchor: assistantChipInfo.textAnchor, visible: assistantChipInfo.visible, expectedText: assistantChipInfo.popup.expectedText, expectedVisible: assistantChipInfo.popup.expectedVisible }, markdown: { textAnchor: markdownInfo.textAnchor, visible: markdownInfo.visible, expectedText: markdownInfo.popup.expectedText, expectedVisible: markdownInfo.popup.expectedVisible }, plain: { visible: plainInfo.visible, expectedVisible: plainInfo.popup.expectedVisible } }));
  const differs = (info) => info.textAnchor && info.visible
    && [['left'], ['top'], ['right'], ['bottom']].some(([edge]) => Math.abs(info.textAnchor[edge] - info.visible[edge]) > 1);
  assert.ok(assistantLinkInfo.textAnchor, 'assistant link has a clipped text-slice anchor');
  assert.ok(differs(assistantChipInfo), 'assistant chip text-slice anchor differs from icon-inclusive visible anchor');
  assert.ok(differs(markdownInfo), 'markdown link text-slice anchor differs from glyph-inclusive visible anchor');
  assert.ok(plainInfo.popup.expectedVisible, 'plain selection has visibleAnchor');
  console.log('I009_CASE', JSON.stringify({
    case: 'SD-019-geometry', expected: 'glyph/chip selections place Add from the clipped text-slice anchor; plain text keeps visibleAnchor',
    actual: {
      assistantLink: { textAnchor: assistantLinkInfo.textAnchor, visible: assistantLinkInfo.visible, expectedText: assistantLinkInfo.popup.expectedText, expectedVisible: assistantLinkInfo.popup.expectedVisible },
      assistantChip: { textAnchor: assistantChipInfo.textAnchor, visible: assistantChipInfo.visible, expectedText: assistantChipInfo.popup.expectedText, expectedVisible: assistantChipInfo.popup.expectedVisible },
      markdown: { textAnchor: markdownInfo.textAnchor, visible: markdownInfo.visible, expectedText: markdownInfo.popup.expectedText, expectedVisible: markdownInfo.popup.expectedVisible },
      plain: { visible: plainInfo.visible, expectedVisible: plainInfo.popup.expectedVisible },
    },
  }));
  await h.close();
});
