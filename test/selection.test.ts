import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, before, test } from 'node:test';
import type { TestContext } from 'node:test';
import { buildSync } from 'esbuild';
import type { Browser, BrowserContext } from '../.hai/node_modules/playwright/index.mjs';

assert.ok(existsSync(new URL('../.hai/node_modules/playwright/index.mjs', import.meta.url)), 'Install the repository test tooling: npm --prefix .hai ci');
const { chromium } = await import('../.hai/node_modules/playwright/index.mjs');

declare const capture: typeof import('../src/selection.ts');
declare const probe: ReturnType<typeof helpers>;
const renderer = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/';
const md = '<div data-document-markdown><p>Choose <strong>second</strong> phrase now.</p><p>Another paragraph.</p></div>';
const code = '<div data-code-preview><div data-line-numbers="true"><div data-code-block-banner>TypeScript <button>Copy</button></div><div data-code-block-content><pre><code><span class="line">const <i>alpha</i> = 1;</span>\n<span class="line">  return <i>alpha</i> + 2;</span></code></pre></div></div></div>';
const plain = '<div data-textpreview-plain><pre data-textpreview-page="1"><div data-textpreview-line="1">prefix middle\n</div><div data-textpreview-line="2">  second tail\n</div></pre></div>';
function pane(id: string, kind: string, content: string, float = false) {
  const marker = `data-sidebar-right-tab="tab-${id}" data-sidebar-right-occurrence="occ-${id}"`;
  return `<div data-dockkit-host="${float ? 'float' : 'dock'}"><section id="${id}" data-dockkit-${float ? 'float' : 'pane'}="${id}" data-dockkit-content="tab-${id}">
    <div ${float ? 'data-dockkit-float-title' : `role="tab" aria-selected="true" data-dockkit-tab="tab-${id}"`}><span ${marker}>Title</span></div>
    <div ${marker}><div data-document-preview="${renderer + kind}" data-textpreview-url="file:${id}"><div data-textpreview-body>${content}<p>Loading more…</p></div></div></div>
  </section></div>`;
}
const shell = `<style>body{font:16px/20px sans-serif;margin:0}main,aside,[data-rightbar-col]{display:inline-block;vertical-align:top}p,pre{margin:0}
  [data-code-block-content] code{display:block;counter-reset:line;white-space:normal}.line{display:block;position:relative;padding-left:3ch;white-space:pre-wrap;counter-increment:line}.line::before{position:absolute;left:0;content:counter(line);user-select:none}[data-sidebar-right-panel]:not([data-sidebar-right-open]) [data-dockkit-host=dock]{visibility:hidden;transform:translateX(100vw)}</style>
  <div><aside>second phrase</aside><main>${['A','B'].map(id => `<section data-conversation-content data-conversation-session="${id}" ${id === 'B' ? 'hidden' : ''}><div data-chat-flow-kind="assistant-step" data-chat-node-key="done">Finished!</div><div data-inline-comments-dock id="dock-${id}" hidden></div></section>`).join('')}</main>
  <div data-rightbar-col>${['A','B'].map(id => `<div data-sidebar-right-session="${id}" ${id === 'B' ? 'hidden' : ''}><div data-sidebar-right-session="${id}" data-sidebar-right-panel="push" data-sidebar-right-open>${pane(id+'-md','markdown',md)}${pane(id+'-float','markdown',md,true)}${id === 'A' ? pane('code','code',code) + pane('plain','text',plain) : ''}</div></div>`).join('')}</div><div data-shell-overlay></div></div>`;

function helpers() {
  const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!;
  const select = (a: Node, from: number, b: Node, to: number) => getSelection()!.setBaseAndExtent(a, from, b, to);
  const all = (el: Element) => getSelection()!.selectAllChildren(el);
  const nodes = new Map([['done', { kind: 'assistant-step', data: { status: 'done', finalNode: { messageId: 'm1', seq: 2.125 } } }]]);
  const cwd = new Map([['A', '/fixture/project'], ['B', '/fixture/origin']]);
  const addressed: string[] = [];
  const read = (session = 'A') => capture.resolveSelection(getSelection(), capture.foregroundConversation($('#dock-' + session), session), nodes,
    id => { addressed.push(id); return cwd.get(id); });
  const record = () => {
    const value = read();
    return value ? { quote: value.quote, location: 'origin' in value.source ? value.source.location ?? null : null } : null;
  };
  const address = (pane: string, path: string, id = 'A') => {
    const owner = $(`#${pane} [data-document-preview]`);
    owner.dataset.textpreviewUrl = `dsh-resource://file/session/${encodeURIComponent(id)}/${path}`;
    return owner;
  };
  const rendered = (kind: 'pdf' | 'office', pages: string[], id = 'A-md') => {
    const owner = address(id, kind === 'pdf' ? 'docs/report.pdf' : 'docs/report.docx');
    owner.dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/' + kind;
    const body = owner.querySelector('[data-textpreview-body]')!;
    const frame = `<section data-document-zoom-frame data-document-zoom-mode="fit-width" style="--document-zoom:1"><div data-document-zoom-scrollport><section data-pdf-preview>${pages.map((text, i) => `<div data-pdf-page="${i + 1}"><div data-document-zoom-surface><canvas role="img"></canvas><div data-pdf-text><div class="textLayer">${text}<div class="endOfContent"></div></div></div></div></div>`).join('')}</section></div><button>Zoom</button></section>`;
    body.innerHTML = kind === 'office' ? `<div>${frame}</div>` : frame;
    const style = document.createElement('style');
    style.textContent = `[data-document-zoom-scrollport]{width:280px;height:180px;overflow:auto}
      [data-pdf-preview]{display:flex;flex-direction:column;gap:8px}
      [data-document-zoom-surface]{position:relative;height:58px}
      [data-document-zoom-surface] > canvas,[data-pdf-text]{position:absolute;inset:0;width:100%;height:100%}
      [data-pdf-text],.textLayer{overflow:clip}.textLayer{height:100%;white-space:pre}
      .textLayer [role=presentation]{user-select:text}.textLayer .markedContent{display:contents}.endOfContent{position:absolute;user-select:none}`;
    document.head.append(style);
    const port = body.querySelector<HTMLElement>('[data-document-zoom-scrollport]')!;
    const root = port.firstElementChild as HTMLElement;
    return { owner, body, port, root, frame: port.parentElement!, pages: [...root.children] as HTMLElement[],
      layers: [...root.querySelectorAll<HTMLElement>('.textLayer')], glyphs: [...root.querySelectorAll<HTMLElement>('span[role=presentation]')] };
  };
  return { $, select, all, nodes, cwd, addressed, read, record, address, rendered, quote: () => read()?.quote ?? null };
}

// Resolver component tests use native DOM offsets/layout, not a mock CSS selector engine or a clipboard.
// The separate integration gate drives actual pointer gestures and the built editor/bridge.
let browser: Browser, context: BrowserContext;
after(() => browser?.close());
const source = buildSync({ entryPoints: ['src/selection.ts'], bundle: true, write: false, format: 'iife', globalName: 'capture' }).outputFiles[0].text;
before(async () => {
  const executablePath = process.env.CHROME_BIN ?? (existsSync(chromium.executablePath()) ? chromium.executablePath() : undefined);
  browser = await chromium.launch({ headless: true, executablePath, channel: executablePath ? undefined : 'chrome',
    args: ['--enable-caret-browsing', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--host-resolver-rules=MAP * ~NOTFOUND'] });
  context = await browser.newContext({ offline: true, serviceWorkers: 'block' });
  await context.route('**/*', route => route.abort());
});
async function fixturePage(t: TestContext) {
  const page = await context.newPage();
  t.after(() => page.close());
  await page.setContent(shell);
  await page.addScriptTag({ content: source + `\nconst probe = (${helpers.toString()})();` });
  return page;
}
async function inDOM<T>(t: TestContext, run: () => T): Promise<T> {
  return (await fixturePage(t)).evaluate(run);
}
async function inDOMArg<T, A>(t: TestContext, arg: A, run: (arg: A) => T): Promise<T> {
  return (await fixturePage(t)).evaluate(run, arg);
}
// Exact shapes of the two pinned link glyph variants: GA favicon (path d/fill) and X3 fallback (stroke-width/stroke/stroke-linecap).
const iconGA = '<svg width="14" height="14" class="_linkIcon_1ypvv_94" viewBox="-2 -2 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8 1C4.13401 1 1 4.13401 1 8C1 11.866 4.13401 15 8 15C11.866 15 15 11.866 15 8C15 4.13401 11.866 1 8 1Z" fill="currentColor"></path></svg>';
const iconX3 = '<svg width="14" height="14" class="_linkIcon_1ypvv_94" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.5"><path d="M7.99986 14.0887C11.3626 14.0887 14.0886 11.3627 14.0886 7.99998C14.0886 4.63727 11.3626 1.91125 7.99986 1.91125C4.63715 1.91125 1.91113 4.63727 1.91113 7.99998C1.91113 11.3627 4.63715 14.0887 7.99986 14.0887Z" stroke="currentColor"></path><path d="M2.34619 8H13.6538" stroke="currentColor" stroke-linecap="square"></path><path d="M7.99976 14.0889C9.23509 14.0889 10.1743 11.3629 10.1743 8.00006C10.1743 4.63739 9.23509 1.91138 7.99976 1.91138" stroke="currentColor"></path><path d="M7.99973 14.0889C6.76445 14.0889 5.8252 11.3629 5.8252 8.00006C5.8252 4.63739 6.76445 1.91138 7.99973 1.91138" stroke="currentColor"></path></svg>';

// Exact DSH 0.3.0-rc.5 LinkIcon shapes: fallback globe, known-host site mark and non-URL category artworks.
const iconV3Fallback = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M7.99986 14.0887C11.3626 14.0887 14.0886 11.3627 14.0886 7.99998C14.0886 4.63727 11.3626 1.91125 7.99986 1.91125C4.63715 1.91125 1.91113 4.63727 1.91113 7.99998C1.91113 11.3627 4.63715 14.0887 7.99986 14.0887Z" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M2.34619 8H13.6538" stroke="currentColor" stroke-linecap="square"></path><path vector-effect="non-scaling-stroke" d="M7.99976 14.0889C9.23509 14.0889 10.1743 11.3629 10.1743 8.00006C10.1743 4.63739 9.23509 1.91138 7.99976 1.91138" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M7.99973 14.0889C6.76445 14.0889 5.8252 11.3629 5.8252 8.00006C5.8252 4.63739 6.76445 1.91138 7.99973 1.91138" stroke="currentColor"></path></svg>';
const iconV3Site = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="-2 -2 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8 1C4.13401 1 1 4.13401 1 8C1 11.866 4.13401 15 8 15C11.866 15 15 11.866 15 8C15 4.13401 11.866 1 8 1Z" fill="currentColor"></path></svg>';
const iconV3Code = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M4.67398 4.25061L1.36094 7.86484C1.29085 7.9413 1.29085 8.05866 1.36094 8.13513L4.67398 11.7494" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M11.3262 4.25061L14.6392 7.86484C14.7093 7.9413 14.7093 8.05866 14.6392 8.13513L11.3262 11.7494" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M9.56222 3.62573L6.43774 12.3743" stroke="currentColor"></path></svg>';
const iconV3Folder = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M1.50439 3.11059C1.50439 2.55831 1.95211 2.1106 2.50439 2.1106H5.43389C5.67773 2.1106 5.91318 2.19969 6.09593 2.36113L7.71649 3.79265C7.89924 3.95409 8.1347 4.04319 8.3785 4.04319H13.4958C14.0481 4.04319 14.4958 4.4909 14.4958 5.04319V12.8894C14.4958 13.4417 14.0481 13.8894 13.4958 13.8894H2.50439C1.95211 13.8894 1.50439 13.4417 1.50439 12.8894V4.04319V3.11059Z" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M3.63501 7.66614H12.3647" stroke="currentColor"></path></svg>';
const iconV3Photo = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M12.4326 2.38086H3.56763C2.46306 2.38086 1.56763 3.27629 1.56763 4.38086V11.6192C1.56763 12.7237 2.46306 13.6192 3.56763 13.6192H12.4326C13.5372 13.6192 14.4326 12.7237 14.4326 11.6192V4.38086C14.4326 3.27629 13.5372 2.38086 12.4326 2.38086Z" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M10.536 7.03286C11.1948 7.03286 11.7288 6.49884 11.7288 5.8401C11.7288 5.18136 11.1948 4.64734 10.536 4.64734C9.87728 4.64734 9.34326 5.18136 9.34326 5.8401C9.34326 6.49884 9.87728 7.03286 10.536 7.03286Z" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M1.5979 9.28409L4.17738 7.37514C4.57462 7.08117 5.12701 7.12145 5.47741 7.46992L8.3322 10.309C8.6572 10.6323 9.1605 10.6931 9.5532 10.4566L10.8859 9.65399C11.2531 9.43289 11.7205 9.47039 12.0477 9.74729L14.2823 11.6379" stroke="currentColor"></path></svg>';
const iconV3Document = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M3.51919 14.5069H12.4807C13.0679 14.5069 13.5438 14.031 13.5438 13.4438V5.97499C13.5438 5.68818 13.428 5.41352 13.2226 5.21341L9.71251 1.79459C9.51402 1.60124 9.24781 1.49304 8.97075 1.49304H3.51919C2.93204 1.49304 2.45605 1.96902 2.45605 2.55618V13.4438C2.45605 14.031 2.93203 14.5069 3.51919 14.5069Z" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M8.90454 1.6095V4.87091C8.90454 5.45806 9.38051 5.93405 9.96768 5.93405H13.4953" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M4.31152 8.7561H7.83046" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M4.31152 11.3651H9.36598" stroke="currentColor"></path></svg>';
const iconV3Paper = '<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"><path vector-effect="non-scaling-stroke" d="M3.75275 14.271H12.2473C12.7749 14.271 13.2027 13.8433 13.2027 13.3156V5.91732C13.2027 5.65958 13.0985 5.41276 12.9139 5.23293L9.59477 2.00011C9.4164 1.82636 9.17717 1.72913 8.9282 1.72913H3.75275C3.22511 1.72913 2.79736 2.15686 2.79736 2.68451V13.3156C2.79736 13.8433 3.22511 14.271 3.75275 14.271Z" stroke="currentColor"></path><path vector-effect="non-scaling-stroke" d="M8.84888 1.83838V4.94133C8.84888 5.46896 9.2766 5.89671 9.80426 5.89671H13.157" stroke="currentColor"></path></svg>';
const iconsV3 = { fallback: iconV3Fallback, site: iconV3Site, code: iconV3Code, folder: iconV3Folder, photo: iconV3Photo, document: iconV3Document, paper: iconV3Paper };

test('Markdown: exact inline slice, backward paragraph break and element child offsets', async t => {
  const quotes = await inDOM(t, () => {
    const { $, select, quote } = probe, p = $('#A-md p'), strong = $('strong'), next = p.nextElementSibling!;
    select(strong.firstChild!, 0, p.lastChild!, 7); const inline = quote();
    select(next.firstChild!, 7, p.lastChild!, 8); const reverse = quote();
    select(p, 1, p, 2); return [inline, reverse, quote()];
  });
  assert.deepEqual(quotes, ['second phrase', 'now.\n\nAnother', 'second']);
});

test('Reopening a retained range is not a new selection; a fresh drag of the same words and backward keyboard extension are', async t => {
  const page = await fixturePage(t);
  await page.evaluate(() => {
    const { $, quote } = probe, file = document.createElement('button');
    file.textContent = 'Open preview'; $('aside').append(file); file.onclick = () => { $('#A-md').hidden = false; };
    capture.observeSelection(() => { const text = quote(); if (text) document.body.dataset.quotes = JSON.stringify([...JSON.parse(document.body.dataset.quotes!), text]); }, () => {});
    document.body.dataset.quotes = '[]';
    $('#A-md p').tabIndex = 0; $('#A-md').hidden = true;
    const text = $('#A-md strong').firstChild!; probe.select(text, 0, text, 6);
  });
  const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const quotes = () => page.evaluate(() => JSON.parse(document.body.dataset.quotes!));
  await settle(); await page.getByRole('button', { name: 'Open preview' }).click(); await settle();
  assert.equal(await page.evaluate(() => getSelection()!.getRangeAt(0).toString()), 'second');
  assert.deepEqual(await quotes(), []);

  // Start a new selection, not a browser drag-and-drop of the existing highlight.
  await page.locator('#A-md p').last().click();
  const points = await page.evaluate(() => {
    const el = probe.$('#A-md strong'), r = document.createRange();
    r.selectNodeContents(el); const b = r.getBoundingClientRect();
    return { left:b.left + .2, right:b.right - .2, y:b.top + b.height / 2 };
  });
  await page.mouse.move(points.left, points.y); await page.mouse.down(); await page.mouse.move(points.left + 6, points.y); await page.mouse.move(points.right, points.y);
  await settle(); await page.mouse.up(); await settle();
  assert.equal(await page.evaluate(() => getSelection()!.toString()), 'second');
  assert.deepEqual(await quotes(), ['second']);
  await page.evaluate(() => { const text = probe.$('#A-md strong').firstChild!; getSelection()!.collapse(text, 6); });
  await page.keyboard.press('Shift+ArrowLeft'); await settle();
  assert.deepEqual(await quotes(), ['second', 'd']);
});

test('Numbered syntax and plain text: partial source, Unicode, indentation and no gutter', async t => {
  const quotes = await inDOM(t, () => {
    const { $, select, quote } = probe, tokens = document.querySelectorAll('#code i');
    select(tokens[0].firstChild!, 0, tokens[1].firstChild!, 5); const syntax = quote();
    const lines = document.querySelectorAll('[data-textpreview-line]');
    select(lines[1].firstChild!, 8, lines[0].firstChild!, 7); const plain = quote();
    lines[1].textContent = '\t雪 <q>  tail\n'; select(lines[1].firstChild!, 0, lines[1].firstChild!, 8);
    const literal = quote(); probe.all($('#code [data-code-block-banner]')); return [syntax, plain, literal, quote()];
  });
  assert.deepEqual(quotes, ['alpha = 1;\n  return alpha', 'middle\n  second', '\t雪 <q>  ', null]);
});

test('Reject caret, blank, offscreen, mixed panes, chrome and nested imitation owners', async t => {
  const results = await inDOM(t, () => {
    const { $, select, all, quote } = probe, p = $('#A-md p'), first = p.firstChild!, results = [];
    select(first, 1, first, 1); results.push(quote()); select(first, 6, first, 7); results.push(quote());
    select(first, 1, $('#A-float strong').firstChild!, 2); results.push(quote());
    for (const el of [$('aside'), $('#A-md [role=tab]'), $('#A-md [data-textpreview-body] > p')]) { all(el); results.push(quote()); }
    const forged = $('#A-md').cloneNode(true) as HTMLElement; $('main').append(forged); all(forged.querySelector('strong')!); results.push(quote());
    p.append(forged); all(forged.querySelector('strong')!); results.push(quote()); forged.remove();
    all(p); $('#A-md').style.transform = 'translateX(200vw)'; results.push(quote());
    return results;
  });
  assert.deepEqual(results, Array(9).fill(null));
});

test('Validate all selected material, but do not reject an unselected sibling control', async t => {
  const results = await inDOM(t, () => {
    const { $, select, quote } = probe, p = $('#A-md p'), results = [];
    for (const middle of ['<button>Copy</button>', '<span hidden>hidden</span>', '<span aria-hidden="true">aria</span>', '<span inert>inert</span>', '<span style="opacity:0">invisible</span>', '<span style="user-select:none">not selectable</span>', '<span data-document-markdown>nested</span>']) {
      p.innerHTML = 'before' + middle + 'after'; select(p.firstChild!, 2, p.lastChild!, 2); results.push(quote());
    }
    p.innerHTML = '<b>yes</b><button>Copy</button>'; select(p, 0, p, 1); return [...results, quote()];
  });
  assert.deepEqual(results, [...Array(7).fill(null), 'yes']);
});

test('Require matching live tab, occurrence, renderer, document and foreground dock', async t => {
  const results = await inDOM(t, () => {
    const { $, all, read, quote } = probe; all($('#A-md strong'));
    const original = read()!, title = $('#A-md span[data-sidebar-right-tab]'), body = $('#A-md div[data-sidebar-right-tab]'), preview = $('#A-md [data-document-preview]');
    const initial = capture.sameSelection(original, read()); title.dataset.sidebarRightOccurrence = 'new'; const stale = quote();
    body.dataset.sidebarRightOccurrence = 'new'; const replaced = capture.sameSelection(original, read());
    const beforeNavigation = read()!; preview.dataset.textpreviewUrl = 'file:new'; const navigated = capture.sameSelection(beforeNavigation, read());
    preview.dataset.documentPreview += '-other'; const wrongRenderer = quote(); preview.dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown';
    $('#A-md [role=tab]').setAttribute('aria-selected', 'false'); const inactive = quote(); $('#A-md [role=tab]').setAttribute('aria-selected','true');
    const wrongDock = read('B') ?? null; $('[data-conversation-session=B]').hidden = false; const ambiguous = quote();
    $('[data-conversation-session=A]').hidden = true; const hiddenDock = quote(), other = read('B') ?? null;
    return [initial, stale, replaced, navigated, wrongRenderer, inactive, wrongDock, ambiguous, hiddenDock, other];
  });
  assert.deepEqual(results, [true, null, false, false, null, null, null, null, null, null]);
});

test('Collapsed panel: exempt only its current visible float, never the dock, retained session or another hidden boundary', async t => {
  const results = await inDOM(t, () => {
    const { $, all, quote } = probe, float = $('#A-float'), panel = float.closest<HTMLElement>('[data-sidebar-right-panel]')!, right = panel.parentElement!;
    panel.removeAttribute('data-sidebar-right-open'); panel.setAttribute('aria-hidden','true');
    const results = []; for (const el of [$('#A-float strong'), $('#A-md strong'), $('#B-float strong'), $('aside')]) { all(el); results.push(quote()); }
    // Programmatic ranges must still reject the dock if a stylesheet makes it look on-screen.
    $('#A-md').parentElement!.style.cssText = 'visibility:visible;transform:none'; all($('#A-md strong')); results.push(quote());
    for (const [el, attr] of [[float,'inert'],[float,'hidden'],[float,'aria-hidden'],[right,'aria-hidden'],[panel,'inert']] as const) {
      el.setAttribute(attr,'true'); all($('#A-float strong')); results.push(quote()); el.removeAttribute(attr);
    }
    float.parentElement!.dataset.dockkitHost = 'dock'; float.parentElement!.style.cssText = 'visibility:visible;transform:none'; all($('#A-float strong')); results.push(quote()); float.parentElement!.dataset.dockkitHost = 'float';
    float.style.visibility = 'hidden'; all($('#A-float strong')); results.push(quote()); float.style.visibility = '';
    panel.setAttribute('data-sidebar-right-open',''); all($('#A-float strong')); results.push(quote()); // no collapse exception when open
    return results;
  });
  assert.deepEqual(results, ['second', ...Array(12).fill(null)]);
});

test('A positive native rect is not enough outside the preview scrollport; zero-area ranges are refused', async t => {
  const results = await inDOM(t, () => {
    const { $, all, quote } = probe, body = $('#A-md [data-textpreview-body]'), p = $('#A-md p'), word = $('#A-md strong');
    body.style.cssText = 'height:25px;overflow:auto'; p.style.marginTop = '80px'; all(word);
    const r = getSelection()!.getRangeAt(0).getBoundingClientRect();
    const visibleInWindow = r.width > 0 && r.height > 0 && r.top > 0 && r.bottom < innerHeight, clipped = quote();
    body.scrollTop = 80; const revealed = quote(); word.style.cssText = 'font-size:0;line-height:0';
    return [visibleInWindow, clipped, revealed, quote()];
  });
  assert.deepEqual(results, [true, null, 'second', null]);
});

test('Ambiguous visible bodies or sidebar session owners cannot stand in for the current document', async t => {
  const results = await inDOM(t, () => {
    const { $, all, quote } = probe, body = $('#A-md div[data-sidebar-right-tab]'); all($('#A-md strong'));
    const twin = body.cloneNode(true) as HTMLElement; body.after(twin); const ambiguous = quote();
    twin.hidden = true; const onlyVisible = quote();
    const pane = $('#A-md'), duplicatePane = pane.cloneNode(true) as HTMLElement; pane.after(duplicatePane); const duplicateOccurrence = quote(); duplicatePane.remove();
    $('[data-rightbar-col] > [data-sidebar-right-session=B]').hidden = false;
    return [ambiguous, onlyVisible, duplicateOccurrence, quote()];
  });
  assert.deepEqual(results, [null, 'second', null, null]);
});

test('Completed assistant rows use native coordinates; refuse running, reasoning, hidden or unrelated rows', async t => {
  const results = await inDOM(t, () => {
    const { $, all, read, nodes, quote } = probe, row = $('[data-conversation-session=A] [data-chat-flow-kind]'); all(row);
    const source = read()?.source, node = nodes.get('done')!; node.data.status = 'running'; const running = quote(); node.data.status = 'done';
    row.dataset.chatGroupPart = 'reasoning'; const reasoning = quote(); delete row.dataset.chatGroupPart;
    row.hidden = true; const hidden = quote(); row.hidden = false; row.dataset.chatFlowKind = 'user'; const other = quote();
    row.dataset.chatFlowKind = 'assistant-step'; delete (node.data.finalNode as {messageId?: string}).messageId; all(row); return [source,running,reasoning,hidden,other,read()?.source];
  });
  assert.deepEqual(results, [{ messageId:'m1', seq:2.125 }, null, null, null, null, { messageId:'done', seq:2.125 }]);
});

function located(quote: string, renderer: 'code' | 'text' | 'markdown', value: string, first?: number, last = first,
  kind = renderer === 'markdown' ? 'filename' : 'workspace-relative') {
  return { quote, location: { renderer, file: { kind, value }, ...(first === undefined ? {} : { lines: { first, last } }) } };
}

test('Code locations count a continuous prefix and use half-open text and element endpoints', async t => {
  const results = await inDOM(t, () => {
    const { $, address, select, record } = probe, code = $('#code code');
    address('code', 'src/steps.ts');
    const intro = document.createElement('span'); intro.className = 'line'; intro.textContent = '// intro'; code.prepend(intro, '\n');
    const rows = code.querySelectorAll('.line'), a = rows[1].querySelector('i')!.firstChild!, b = rows[2].querySelector('i')!.firstChild!;
    select(a, 0, b, 5); const forward = record();
    select(b, 5, a, 0); const reverse = record();
    select(a, 0, rows[2].firstChild!, 0); const atTextStart = record();
    select(a, 0, code, 4); const atChildGap = record();
    select(code, 3, b, 5); const fromSeparator = record();
    select(rows[2], 0, rows[2], 3); const later = record();
    return [forward, reverse, atTextStart, atChildGap, fromSeparator, later];
  });
  const path = 'src/steps.ts';
  const both = located('alpha = 1;\n  return alpha', 'code', path, 2, 3);
  const prefix = located('alpha = 1;\n', 'code', path, 2);
  assert.deepEqual(results, [both, both, prefix, prefix, located('\n  return alpha', 'code', path, 2, 3), located('  return alpha + 2;', 'code', path, 3)]);
});

test('Code wraps, blank rows, and empty nodes never invent additional source lines', async t => {
  const result = await inDOM(t, () => {
    const { $, address, all, record, select } = probe, code = $('#code code');
    address('code', 'src/steps.ts');
    const [one, two] = code.querySelectorAll<HTMLElement>('.line');
    code.style.width = '9ch'; one.style.overflowWrap = 'anywhere';
    all(one);
    const rects = [...getSelection()!.getRangeAt(0).getClientRects()].filter(r => r.width > 0 && r.height > 0);
    const wrapped = new Set(rects.map(r => r.top)).size > 1, slice = record();
    const blank = document.createElement('span'); blank.className = 'line';
    two.before(blank, document.createComment('empty marker'), document.createTextNode(''), '\n');
    code.append(document.createElement('br'));
    select(one, 0, code, code.childNodes.length);
    return { wrapped, slice, across: record() };
  });
  assert.deepEqual(result, { wrapped: true, slice: located('const alpha = 1;', 'code', 'src/steps.ts', 1),
    across: located('const alpha = 1;\n\n  return alpha + 2;', 'code', 'src/steps.ts', 1, 3) });
});

test('Code without reliable numbered-row evidence preserves the quote and file only', async t => {
  const results = await inDOM(t, () => {
    const { $, address, select, record } = probe, code = $('#code code'), block = $('#code [data-line-numbers]');
    address('code', 'src/steps.ts');
    const [one, two] = code.querySelectorAll('.line'), word = two.querySelector('i')!.firstChild!;
    select(word, 0, word, 5);
    block.removeAttribute('data-line-numbers'); const unnumbered = record(); block.dataset.lineNumbers = 'true';
    const twin = code.parentElement!.cloneNode(true); code.parentElement!.after(twin);
    const ambiguous = record(); twin.parentNode!.removeChild(twin);
    const gap = one.nextSibling!; gap.textContent = ' '; const noLF = record(); gap.textContent = '\n';
    one.firstChild!.textContent = 'one\ntwo'; const fusedRows = record(); one.firstChild!.textContent = 'const ';
    one.classList.remove('line'); const missing = record();
    return [unnumbered, ambiguous, noLF, fusedRows, missing];
  });
  assert.deepEqual(results, Array(5).fill(located('alpha', 'code', 'src/steps.ts')));
});

test('Plain source lines survive backward page crossing, column-zero endpoints, and later-page wrapping', async t => {
  const result = await inDOM(t, () => {
    const { $, address, select, record } = probe, surface = $('#plain [data-textpreview-plain]');
    address('plain', 'data/review.txt');
    surface.innerHTML = '<pre data-textpreview-page="1"><div data-textpreview-line="1">intro\n</div><div data-textpreview-line="2">prefix middle\n</div></pre><pre data-textpreview-page="3"><div data-textpreview-line="3">  second tail\n</div></pre>';
    const lines = surface.querySelectorAll('[data-textpreview-line]');
    const a = lines[1].firstChild!, b = lines[2].firstChild!, later = lines[2].parentElement!;
    select(b, 8, a, 7); const reverse = record();
    select(a, 7, later, 0); const atPageStart = record();
    select(a, 7, b, 0); const atTextStart = record();
    later.previousElementSibling!.remove();
    later.style.cssText = 'width:6ch;white-space:pre-wrap;overflow-wrap:anywhere';
    select(b, 0, b, 13);
    const rects = [...getSelection()!.getRangeAt(0).getClientRects()].filter(r => r.width && r.height);
    return { reverse, atPageStart, atTextStart, later: record(), wrapped: new Set(rects.map(r => r.top)).size > 1 };
  });
  const path = 'data/review.txt';
  assert.deepEqual(result, { reverse: located('middle\n  second', 'text', path, 2, 3), atPageStart: located('middle\n', 'text', path, 2),
    atTextStart: located('middle\n', 'text', path, 2), later: located('  second tail', 'text', path, 3), wrapped: true });
});

test('Plain numbers must be safe page-relative integers and contiguous across contributing pages', async t => {
  const result = await inDOM(t, () => {
    const { $, address, select, record } = probe, surface = $('#plain [data-textpreview-plain]');
    address('plain', 'data/review.txt');
    surface.firstElementChild!.outerHTML = '<pre data-textpreview-page="10"><div data-textpreview-line="10">prefix middle\n</div></pre><pre data-textpreview-page="11"><div data-textpreview-line="11">  second tail\n</div></pre>';
    const [one, two] = surface.querySelectorAll<HTMLElement>('[data-textpreview-line]');
    const page = two.parentElement!, a = one.firstChild!, b = two.firstChild!;
    select(a, 7, b, 8);
    const valid = record(), invalid = [];
    for (const [start, line] of [['12', '12'], ['10', '10'], ['8', '8'], ['11', '12'], ['11', ''], ['11', '11\n'], ['11.5', '11'], ['9007199254740992', '9007199254740992']]) {
      page.dataset.textpreviewPage = start; two.dataset.textpreviewLine = line; invalid.push(record());
    }
    select(a, 7, b, 0); const excluded = record();
    select(a, 7, b, 8); page.dataset.textpreviewPage = '11'; delete two.dataset.textpreviewLine; const lostEligibility = record();
    page.dataset.textpreviewPage = two.dataset.textpreviewLine = '9007199254740991';
    select(b, 2, b, 8); const later = record();
    return { valid, invalid, excluded, lostEligibility, later };
  });
  const path = 'data/review.txt';
  assert.deepEqual(result, { valid: located('middle\n  second', 'text', path, 10, 11), invalid: Array(8).fill(located('middle\n  second', 'text', path)),
    excluded: located('middle\n', 'text', path, 10), lostEligibility: null, later: located('second', 'text', path, Number.MAX_SAFE_INTEGER) });
});

test('Rendered Markdown never numbers prose or code fences; the raw view follows plain rules', async t => {
  const results = await inDOM(t, () => {
    const { $, address, select, record } = probe;
    address('A-md', 'docs/review.md'); address('plain', 'docs/review.md');
    const p = $('#A-md p');
    select(p.querySelector('strong')!.firstChild!, 0, p.lastChild!, 7); const prose = record();
    $('#A-md [data-document-markdown]').insertAdjacentHTML('beforeend', '<div data-line-numbers="true"><div data-code-block-content><pre><code><span class="line">let alpha</span>\n<span class="line">beta</span></code></pre></div></div>');
    const fence = $('#A-md code .line').firstChild!;
    select(fence, 4, fence, 9); const codeFence = record();
    const raw = $('#plain [data-textpreview-line="2"]').firstChild!;
    select(raw, 2, raw, 8); return [prose, codeFence, record()];
  });
  assert.deepEqual(results, [located('second phrase', 'markdown', 'review.md'), located('alpha', 'markdown', 'review.md'),
    located('second', 'text', 'docs/review.md', 2)]);
});

test('Only the owned address and addressed cwd supply provenance; only its unique PathLabel can veto', async t => {
  const result = await inDOM(t, () => {
    const { $, address, select, record, cwd, addressed } = probe, word = $('#code i').firstChild!;
    const owner = address('code', '/fixture/origin/src/steps.ts', 'B');
    $('#code [role=tab]').setAttribute('title', '/wrong/src/steps.ts');
    owner.insertAdjacentHTML('afterbegin', '<div class="dhJKeW_header"><span data-textpreview-path data-path-label title="/fixture/origin/src/steps.ts">title</span></div>');
    $('[data-rightbar-col]').insertAdjacentHTML('afterbegin', '<span data-textpreview-path data-path-label title="/wrong/file.ts"></span>');
    select(word, 0, word, 5);
    const exact = record(), lookups = [...addressed], label = $('#code .dhJKeW_header span');
    label.title = '/fixture/origin/other/steps.ts'; const veto = record();
    label.after(label.cloneNode(true)); const ambiguous = record(); label.nextElementSibling!.remove();
    label.title = '/fixture/origin/src/steps.ts'; cwd.delete('B'); const unknown = record();
    address('code', '/fixture/project/src/steps.ts', 'B'); const foreground = record();
    owner.dataset.textpreviewUrl = 'file:fixture'; const foreign = record();
    address('code', 'src/bad%0Aparent/steps.ts'); const unsafeParent = record();
    address('code', 'src/steps%0A.ts'); const unsafeName = record();
    return { exact, lookups, veto, ambiguous, unknown, foreground, foreign, unsafeParent, unsafeName };
  });
  const relative = located('alpha', 'code', 'src/steps.ts', 1), name = located('alpha', 'code', 'steps.ts', 1, 1, 'filename');
  assert.deepEqual(result, { exact: relative, lookups: ['B'], veto: name, ambiguous: relative, unknown: name, foreground: name,
    foreign: { quote: 'alpha', location: null }, unsafeParent: name, unsafeName: { quote: 'alpha', location: null } });
});

test('Preview header veto uses stable PathLabel markers, never labels in the document body', async t => {
  const result = await inDOM(t, () => {
    const { $, address, select, record } = probe, word = $('#code i').firstChild!;
    const owner = address('code', 'src/steps.ts');
    const body = owner.querySelector('[data-textpreview-body]')!;
    const label = '<span data-textpreview-path data-path-label title="/fixture/project/other/steps.ts"></span>';
    const header = document.createElement('div');
    header.className = 'new-preview-header-hash';
    header.innerHTML = label;
    owner.insertBefore(header, body);
    body.insertAdjacentHTML('beforeend', label);
    select(word, 0, word, 5);
    const renamedHeader = record();
    header.removeAttribute('class'); const unstyledHeader = record();
    header.remove(); const documentBodyOnly = record();
    return { renamedHeader, unstyledHeader, documentBodyOnly };
  });
  const file = located('alpha', 'code', 'steps.ts', 1, 1, 'filename');
  assert.deepEqual(result, { renamedHeader: file, unstyledHeader: file,
    documentBodyOnly: located('alpha', 'code', 'src/steps.ts', 1) });
});

test('Pending located selection rechecks value, Range and owner; captured data is independent of later previews', async t => {
  const result = await inDOM(t, () => {
    const { $, address, read, all, select } = probe, row = $('#plain [data-textpreview-line="2"]');
    const owner = address('plain', 'data/one.txt'); all(row);
    const initial = read()!, same = capture.sameSelection(initial, read());
    row.dataset.textpreviewLine = '3'; const changedMarker = capture.sameSelection(initial, read()); row.dataset.textpreviewLine = '2';
    address('plain', 'other/one.txt'); const changedAddress = capture.sameSelection(initial, read()); address('plain', 'data/one.txt');
    const text = row.firstChild!; select(text, 1, text, 8); const changedRange = capture.sameSelection(initial, read());
    const clone = owner.cloneNode(true) as HTMLElement; owner.replaceWith(clone); all(clone.querySelector('[data-textpreview-line="2"]')!);
    const replacedOwner = capture.sameSelection(initial, read()); clone.hidden = true;
    const hiddenOwner = read() ?? null;
    return { same, changedMarker, changedAddress, changedRange, replacedOwner, hiddenOwner, quote: initial.quote, source: initial.source };
  });
  assert.deepEqual(result, { same: true, changedMarker: false, changedAddress: false, changedRange: false, replacedOwner: false, hiddenOwner: null,
    quote: '  second tail\n', source: { origin: 'sidebar', location: { renderer: 'text', file: { kind: 'workspace-relative', value: 'data/one.txt' }, lines: { first: 2, last: 2 } } } });
});

const glyph = (text: string) => `<span role="presentation">${text}</span>`;
const filename = (quote: string, renderer: 'pdf' | 'office', value: string) => ({ quote, location: { renderer, file: { kind: 'filename', value } } });

test('Ready PDF and converted Office use native partial quotes and only the original owner basename', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(([left, right]) => {
    const { $, rendered, select, record, address, addressed } = probe;
    const content = `<span class="markedContent"><span class="markedContent">${left}</span>${right}</span>`;
    const pdf = rendered('pdf', [content]);
    address('A-md', '/fixture/project/docs/%E9%9B%AA%20Q%25%23%3F%40.PDF?view=1');
    const [a, b] = pdf.glyphs.map(el => el.firstChild!);
    select(a, 7, b, 7); const forward = record();
    select(b, 7, a, 7); const reverse = record();
    const office = rendered('office', [content], 'A-float');
    const owner = address('A-float', 'nested/Team%20%252F.pptx', 'external-origin');
    owner.insertAdjacentHTML('afterbegin', '<div><span data-textpreview-path data-path-label title="/private/cache/converted.pdf">converted.pdf</span></div>');
    const panel = office.owner.closest('[data-sidebar-right-panel]')!;
    panel.removeAttribute('data-sidebar-right-open'); panel.setAttribute('aria-hidden', 'true');
    const [c, d] = office.glyphs.map(el => el.firstChild!);
    select(c, 7, d, 7); const converted = record();
    address('A-float', 'nested/bad%2Fcache.docx'); const unsafe = record();
    delete owner.dataset.textpreviewUrl; const absent = record();
    office.root.hidden = true; const hidden = record(); office.root.hidden = false;
    owner.dataset.documentPreview += '-other'; const wrongRenderer = record();
    $('#A-float').style.opacity = '0'; const muted = record();
    return { forward, reverse, converted, unsafe, absent, hidden, wrongRenderer, muted, addressed };
  }, [glyph('Choose second'), glyph(' phrase now.')]);
  const pdf = filename('second phrase', 'pdf', '雪 Q%#?@.PDF');
  const generic = { quote: 'second phrase', location: null };
  assert.deepEqual(result, { forward: pdf, reverse: pdf, converted: filename('second phrase', 'office', 'Team %2F.pptx'),
    unsafe: generic, absent: generic, hidden: null, wrongRenderer: null, muted: null, addressed: [] });
});

test('PDF cross-page and half-open edges preserve native separators and whitespace, not Range.toString or scaffolding', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(pages => {
    const { rendered, select, record } = probe, pdf = rendered('pdf', pages);
    const [a, b, c, d] = pdf.glyphs.map(el => el.firstChild! as Text);
    const sentinel = pdf.layers[0].querySelector('.endOfContent')!;
    b.parentElement!.before(sentinel); // older Chromium's PDF.js path can move this into markedContent
    select(a, 0, c, c.length); const forward = record();
    const native = getSelection()!.toString(), raw = getSelection()!.getRangeAt(0).toString();
    select(c, c.length, a, 0); const reverse = record();
    pdf.layers[2].hidden = true;
    select(a, 0, d, 0); const zeroChar = record(); const zeroNative = getSelection()!.toString();
    select(a, 0, pdf.pages[2], 0); const zeroElement = record(); const zeroElementNative = getSelection()!.toString();
    select(b, b.length, c, c.length); const fromEnd = record(); const fromEndNative = getSelection()!.toString();
    select(a, 0, a, 2); const blank = record();
    select(a, 0, d, 1); const hidden = record();
    return { native, raw, forward, reverse, zeroChar, zeroNative, zeroElement, zeroElementNative, fromEnd, fromEndNative, blank, hidden };
  }, [`<span class="markedContent">${glyph('  lead  ')}<br role="presentation">${glyph('  tail  ')}</span>`, glyph('  next \tline  '), glyph('Unready')]);
  assert.match(result.native, /^  lead  \n+  tail  \n+  next \tline  $/);
  assert.notEqual(result.native, result.raw);
  assert.deepEqual(result.forward, filename(result.native, 'pdf', 'report.pdf'));
  assert.deepEqual(result.reverse, result.forward);
  assert.deepEqual(result.zeroChar, filename(result.zeroNative, 'pdf', 'report.pdf'));
  assert.deepEqual(result.zeroElement, filename(result.zeroElementNative, 'pdf', 'report.pdf'));
  assert.deepEqual(result.fromEnd, filename(result.fromEndNative, 'pdf', 'report.pdf'));
  assert.equal(result.blank, null);
  assert.equal(result.hidden, null);
});

test('PDF rejects ambiguous, mixed, nonconsecutive, unready and hidden selected page content', async t => {
  const page = await fixturePage(t);
  const rejected = await page.evaluate(glyphs => {
    const { $, rendered, select, quote } = probe, pdf = rendered('pdf', glyphs);
    const [a, b, c] = pdf.glyphs.map(el => el.firstChild!);
    const out: (string | null)[] = [];
    select(a, 0, c, 4);
    const middle = pdf.pages[1], layer = pdf.layers[1];
    for (const number of ['4', '0', '2.0', '1', '3']) {
      middle.dataset.pdfPage = number; out.push(quote());
    }
    middle.dataset.pdfPage = '2'; middle.hidden = true; out.push(quote()); middle.hidden = false;
    layer.hidden = true; out.push(quote()); layer.hidden = false;
    const pages = [...pdf.pages];
    for (const [parent, html] of [[middle, '<div role="alert">Failed</div>'], [middle, '<div role="status">Loading</div>'],
      [pdf.body, '<p data-textpreview-failed="read">Failed</p>'], [pdf.body, '<div role="status">Pending</div>'],
      [pdf.root, '<div data-pdf-page="3" hidden></div>'], [middle, '<div data-document-zoom-surface hidden></div>'],
      [pdf.frame, '<div data-document-zoom-scrollport></div>'], [pdf.body, '<section data-pdf-preview hidden></section>']] as const) {
      parent.insertAdjacentHTML('beforeend', html); out.push(quote()); parent.lastElementChild!.remove();
    }
    const sentinel = layer.querySelector('.endOfContent')!;
    sentinel.remove(); out.push(quote()); layer.append(sentinel);
    for (const html of ['<button>Copy</button>', '<span>Fake glyph</span>', 'literal page chrome', '<span data-textpreview-body/>',
      '<span role="presentation" aria-hidden="true">artifact</span>', '<span role="presentation" style="user-select:none">locked</span>']) {
      layer.insertAdjacentHTML('beforeend', html); out.push(quote());
      while (layer.lastChild !== sentinel) layer.lastChild!.remove();
    }
    const fallback = document.createTextNode('canvas fallback'); middle.querySelector('canvas')!.append(fallback);
    out.push(quote()); fallback.remove();
    layer.removeChild(b.parentElement!); out.push(quote()); // image-only intermediate page, not just missing coordinates
    pages[1].remove(); out.push(quote());
    const foreign = $('#A-float strong').firstChild!;
    select(a, 1, foreign, 2); out.push(quote());
    const button = pdf.frame.querySelector('button')!.firstChild!;
    select(a, 1, button, 2); out.push(quote());
    const mode = pdf.owner.dataset.documentPreview!;
    for (const name of ['html', 'image', 'sheet']) {
      pdf.owner.dataset.documentPreview = mode.replace(/pdf$/, name);
      select(a, 1, a, 4); out.push(quote());
    }
    return out;
  }, [glyph('First page'), glyph('Middle page'), glyph('Last page')]);
  assert.deepEqual(rejected, Array(30).fill(null));
});

test('PDF anchors to a finite visible glyph fragment, not the full range, canvas or offscreen page', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(pages => {
    const { rendered, select, read } = probe, pdf = rendered('pdf', pages);
    const [a, b] = pdf.glyphs.map(el => el.firstChild! as Text);
    pdf.port.style.height = '36px'; pdf.port.scrollTop = 66;
    pdf.glyphs[1].style.cssText = 'position:relative;left:-10px';
    select(a, 0, b, b.length); const candidate = read();
    const glyph = document.createRange(); glyph.selectNodeContents(b);
    const rect = glyph.getBoundingClientRect(), surface = pdf.layers[1].closest('[data-document-zoom-surface]')!.getBoundingClientRect();
    const port = pdf.port.getBoundingClientRect();
    const expected = { left: Math.max(rect.left, surface.left, port.left), top: Math.max(rect.top, surface.top, port.top),
      right: Math.min(rect.right, surface.right, port.right), bottom: Math.min(rect.bottom, surface.bottom, port.bottom) };
    pdf.port.scrollTop = 0; const different = capture.sameSelection(candidate!, read());
    select(b, 0, b, b.length); const outsidePort = read() ?? null;
    pdf.port.scrollTop = 66; pdf.glyphs[1].style.left = '-200px';
    const outsideSurface = read() ?? null;
    pdf.glyphs[1].style.cssText = 'font-size:0;line-height:0';
    return { anchor: candidate?.anchor, expected, different, outsidePort, outsideSurface, zero: read() ?? null };
  }, [glyph('First page'), glyph('Second page')]);
  assert.deepEqual(result.anchor, result.expected);
  assert.ok(result.anchor!.right > result.anchor!.left);
  assert.deepEqual([result.different, result.outsidePort, result.outsideSurface, result.zero], [false, null, null, null]);
});

test('PDF pending identity checks reject retained zoom, page, content, visibility, and owner changes', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(content => {
    const { $, rendered, select, read } = probe, pdf = rendered('pdf', [content]);
    const layer = pdf.layers[0], text = pdf.glyphs[0].firstChild!;
    $('aside').style.width = '160px';
    select(text, 0, pdf.glyphs[1].firstChild!, 7);
    const pending = read()!;
    const observer = new MutationObserver(() => {});
    observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeOldValue: true,
      characterData: true, characterDataOldValue: true });
    const stale = () => capture.invalidatedPdf(pending, observer.takeRecords()) || !capture.sameSelection(pending, read());
    $('aside').textContent = 'unrelated update';
    layer.prepend(layer.querySelector('.endOfContent')!); layer.classList.add('selecting');
    const sentinel = stale();
    $('aside').style.width = '180px'; const movedPane = stale();
    $('aside').style.width = '160px'; observer.takeRecords();
    pdf.frame.dataset.documentZoomMode = 'fixed'; const zoom = stale();
    pdf.frame.dataset.documentZoomMode = 'fit-width'; observer.takeRecords();
    pdf.frame.style.setProperty('--document-zoom', '1.2'); pdf.frame.style.setProperty('--document-zoom', '1'); const restoredZoom = stale();
    pdf.owner.hidden = true; pdf.owner.hidden = false; const restoredVisibility = stale();
    pdf.owner.dataset.textpreviewUrl += '.changed'; pdf.owner.dataset.textpreviewUrl = 'dsh-resource://file/session/A/docs/report.pdf'; const restoredFile = stale();
    const status = document.createElement('div'); status.setAttribute('role', 'alert'); pdf.pages[0].append(status); status.remove(); const failure = stale();
    text.nodeValue = 'Changed'; text.nodeValue = 'First'; const restoredText = stale();
    const originalPage = pdf.pages[0]; originalPage.remove(); pdf.root.append(originalPage);
    const retired = capture.invalidatedPdf(pending, observer.takeRecords());
    select(text, 0, text, 5); const fresh = read()?.quote;
    observer.disconnect();
    return { sentinel, movedPane, zoom, restoredZoom, restoredVisibility, restoredFile, failure, restoredText, retired, fresh };
  }, glyph('First') + glyph(' second'));
  assert.deepEqual(result, { sentinel: false, movedPane: true, zoom: true, restoredZoom: true, restoredVisibility: true, restoredFile: true,
    failure: true, restoredText: true, retired: true, fresh: 'First' });
});

test('Assistant rendered links: glyph-spanning selections keep the exact quote and assistant attribution', async t => {
  const result = await inDOMArg(t, iconX3, icon => {
    const { $, select, read } = probe, row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const link = (body: string, href = 'https://example.invalid/page') => `<a href="${href}" target="_blank" rel="noopener noreferrer">${icon}${body}</a>`;
    row.innerHTML = `<p id="p">Lead ${link('Docs link')} tail</p><p id="auto">${link('https://example.invalid/auto')}</p>
      <ul><li>${link('List link')}</li></ul><table><tbody><tr><td>${link('Table link')}</td></tr></tbody></table>
      <blockquote><p>${link('Quote link')}</p></blockquote><h4>${link('Heading link')}</h4>
      <p id="fmt">${link('<strong>Bold</strong> and <em>italic</em>')}</p>`;
    const pick = (c: ReturnType<typeof read>) => c ? { quote: c.quote, source: c.source } : null;
    const p = document.getElementById('p')!, a = p.querySelector('a')!, lead = p.firstChild!, tail = p.lastChild!, text = a.lastChild!;
    const pickAt = (from: Node, start: number, to: Node, end: number) => { select(from, start, to, end); return pick(read()); };
    const beforeAfter = pickAt(lead, 0, tail, 2);
    const beforeOnly = pickAt(lead, 0, text, 4);
    const afterOnly = pickAt(text, 5, tail, 2);
    const partial = pickAt(text, 0, text, 4);
    const remainder = pickAt(text, 5, text, 9);
    const full = pickAt(text, 0, text, text.length);
    const anchorOffsets = pickAt(a, 0, a, 2);
    const afterIconBoundary = pickAt(a, 1, text, 4);
    const insideGlyph = pickAt(a.firstElementChild!, 0, text, text.length);
    const insideShape = pickAt(a.querySelector('path')!, 0, text, text.length);
    const endAtAnchorBoundary = pickAt(lead, 0, a, 1);
    const endInsideGlyph = pickAt(lead, 0, a.querySelector('path')!, 0);
    const reverse = pickAt(text, text.length, lead, 0);
    const fmt = document.getElementById('fmt')!.querySelector('a')!, strong = fmt.querySelector('strong')!.firstChild!, em = fmt.querySelector('em')!.firstChild!;
    const formatting = pickAt(fmt, 0, em, 6);
    const insideFormatting = pickAt(strong, 0, em, 4);
    const auto = document.getElementById('auto')!.querySelector('a')!;
    const contexts = [...row.querySelectorAll('ul a, table a, blockquote a, h4 a')].map(el => {
      select(el, 0, el, el.childNodes.length);
      return { name: el.textContent, candidate: pick(read()) };
    });
    select(auto, 0, auto, auto.childNodes.length);
    return { beforeAfter, beforeOnly, afterOnly, partial, remainder, full, anchorOffsets, afterIconBoundary, insideGlyph, insideShape,
      endAtAnchorBoundary, endInsideGlyph, reverse, formatting, insideFormatting, auto: pick(read()), contexts };
  });
  const source = { messageId: 'm1', seq: 2.125 };
  const at = (quote: string) => ({ quote, source });
  assert.deepEqual(result, {
    beforeAfter: at('Lead Docs link t'), beforeOnly: at('Lead Docs'), afterOnly: at('link t'),
    partial: at('Docs'), remainder: at('link'), full: at('Docs link'),
    anchorOffsets: at('Docs link'), afterIconBoundary: at('Docs'), insideGlyph: at('Docs link'), insideShape: at('Docs link'),
    endAtAnchorBoundary: at('Lead'), endInsideGlyph: at('Lead'),
    reverse: at('Lead Docs link'), formatting: at('Bold and italic'), insideFormatting: at('Bold and ital'),
    auto: at('https://example.invalid/auto'),
    contexts: ['List link', 'Table link', 'Quote link', 'Heading link'].map(name => ({ name, candidate: at(name) })),
  });
});

test('Rendered Markdown preview links: filename-only location without lines, in the active dock and visible float', async t => {
  const result = await inDOMArg(t, iconX3, icon => {
    const { $, address, select, record } = probe;
    const link = (text: string) => `<a href="https://example.invalid/page" target="_blank" rel="noopener noreferrer">${icon}${text}</a>`;
    const dock = $('#A-md [data-document-markdown]'), float = $('#A-float [data-document-markdown]');
    dock.innerHTML = `<p>Intro ${link('Preview link')} tail</p>`;
    float.innerHTML = `<p>${link('Float link')}</p>`;
    address('A-md', 'docs/review.md'); address('A-float', 'docs/float.md');
    const p = dock.querySelector('p')!, a = p.querySelector('a')!, lead = p.firstChild!, tail = p.lastChild!;
    select(lead, 0, tail, 2); const across = record();
    select(a, 0, a, 2); const whole = record();
    const fa = float.querySelector('a')!;
    select(fa, 0, fa, 2); const floating = record();
    return { across, whole, floating };
  });
  const located = (quote: string, file: string) => ({ quote, location: { renderer: 'markdown', file: { kind: 'filename', value: file } } });
  assert.deepEqual(result, { across: located('Intro Preview link t', 'review.md'), whole: located('Preview link', 'review.md'),
    floating: located('Float link', 'float.md') });
});

test('Tolerated glyph allowlist: pinned GA and X3 icons, all listed shapes, shape-only g and listed attributes', async t => {
  const result = await inDOMArg(t, { x3: iconX3, ga: iconGA }, ({ x3, ga }) => {
    const { $, select, read } = probe, row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const svg = (attrs: string, children: string) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"${attrs ? ` ${attrs}` : ''}>${children}</svg>`;
    const cases: [string, string][] = [
      ['path', svg('', '<path d="M1 1L15 15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-miterlimit="4" fill-rule="evenodd" clip-rule="evenodd" transform="translate(1 1)"></path>')],
      ['circle', svg('', '<circle cx="8" cy="8" r="5" fill="currentColor"></circle>')],
      ['ellipse', svg('', '<ellipse cx="8" cy="8" rx="6" ry="3" stroke="currentColor"></ellipse>')],
      ['line', svg('', '<line x1="1" y1="1" x2="15" y2="15" stroke="currentColor"></line>')],
      ['polyline', svg('', '<polyline points="1,1 8,8 15,1" fill="none" stroke="currentColor"></polyline>')],
      ['polygon', svg('', '<polygon points="8,1 15,15 1,15" fill="currentColor"></polygon>')],
      ['rect', svg('', '<rect x="1" y="1" width="14" height="14" rx="2" fill="currentColor"></rect>')],
      ['group', svg('', '<g transform="translate(1 1)" fill="currentColor" stroke="currentColor" stroke-width="1"><path d="M1 1H4"></path><circle cx="8" cy="8" r="2"></circle><rect x="1" y="2" width="3" height="4"></rect></g>')],
      ['all-svg-attributes', svg('class="icon" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke-miterlimit="4" fill-rule="evenodd" clip-rule="evenodd"', '<path d="M1 1L15 15"></path>')],
      ['pinned-ga', ga], ['pinned-x3', x3],
    ];
    row.innerHTML = cases.map(([name, icon]) => `<p><a href="https://example.invalid/${name}">${icon}${name}</a></p>`).join('')
      + `<p><a id="comment" href="https://example.invalid/comment"><!--note-->${svg('', '<path d="M0 0H4"></path>')}comment-leading</a></p>`
      + `<p><a id="empty" href="https://example.invalid/empty">${svg('', '<path d="M0 0H4"></path>')}empty-leading</a></p>`;
    const empty = document.getElementById('empty')!;
    empty.insertBefore(document.createTextNode(''), empty.firstChild);
    const results: { name: string; quote: string | null }[] = [];
    for (const a of row.querySelectorAll('a')) {
      select(a, 0, a, a.childNodes.length);
      results.push({ name: a.textContent!, quote: read()?.quote ?? null });
    }
    return results;
  });
  assert.deepEqual(result, ['path', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'rect', 'group', 'all-svg-attributes',
    'pinned-ga', 'pinned-x3', 'comment-leading', 'empty-leading'].map(name => ({ name, quote: name })));
});

test('Glyph predicate fails closed for placement, named disallowed children, attributes and concealed wrappers', async t => {
  const result = await inDOM(t, () => {
    const { $, select, read } = probe, row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const raw = (attrs: string, children: string) => `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"${attrs ? ` ${attrs}` : ''}>${children}</svg>`;
    const shape = '<path d="M0 0H4" fill="currentColor"></path>';
    const allowed = raw('aria-hidden="true"', shape);
    const anchor = (inner: string) => `<a href="https://example.invalid/x" target="_blank" rel="noopener noreferrer">${inner}</a>`;
    const cases: [string, string][] = [
      ['not-leading-text', `<p>${anchor('Text' + allowed + 'More')}</p>`],
      ['leading-whitespace', `<p>${anchor('\n' + allowed + 'Link')}</p>`],
      ['not-leading-element', `<p>${anchor('<b>Before</b>' + allowed + 'Link')}</p>`],
      ['not-direct-child', `<p>${anchor('<span>' + allowed + '</span>Link')}</p>`],
      ['missing-href', `<p><a>${allowed}Link</a></p>`],
      ['missing-aria-hidden', `<p>${anchor(raw('', shape) + 'Link')}</p>`],
      ['aria-hidden-false', `<p>${anchor(raw('aria-hidden="false"', shape) + 'Link')}</p>`],
      ['use', `<p>${anchor(raw('aria-hidden="true"', '<use href="#x"></use>') + 'Link')}</p>`],
      ['title', `<p>${anchor(raw('aria-hidden="true"', '<title>icon</title>' + shape) + 'Link')}</p>`],
      ['image', `<p>${anchor(raw('aria-hidden="true"', '<image href="x"></image>') + 'Link')}</p>`],
      ['foreignObject', `<p>${anchor(raw('aria-hidden="true"', '<foreignObject><div>foreign</div></foreignObject>') + 'Link')}</p>`],
      ['text', `<p>${anchor(raw('aria-hidden="true"', '<text>icon</text>') + 'Link')}</p>`],
      ['script', `<p>${anchor(raw('aria-hidden="true"', '<script>void 0</script>') + 'Link')}</p>`],
      ['style-child', `<p>${anchor(raw('aria-hidden="true"', '<style>path{fill:red}</style>') + 'Link')}</p>`],
      ['nested-svg', `<p>${anchor(raw('aria-hidden="true"', '<svg><path d="M0 0"></path></svg>') + 'Link')}</p>`],
      ['nested-g', `<p>${anchor(raw('aria-hidden="true"', '<g><g>' + shape + '</g></g>') + 'Link')}</p>`],
      ['defs', `<p>${anchor(raw('aria-hidden="true"', '<defs><path d="M0 0"></path></defs>') + 'Link')}</p>`],
      ['nonempty-text-child', `<p>${anchor(raw('aria-hidden="true"', 'icon' + shape) + 'Link')}</p>`],
      ['whitespace-text-child', `<p>${anchor(raw('aria-hidden="true"', ' ' + shape) + 'Link')}</p>`],
      ['shape-text-child', `<p>${anchor(raw('aria-hidden="true"', '<path d="M0 0H4">icon</path>') + 'Link')}</p>`],
      ['group-text', `<p>${anchor(raw('aria-hidden="true"', '<g><text>x</text></g>') + 'Link')}</p>`],
      ['root-role', `<p>${anchor(raw('aria-hidden="true" role="img"', shape) + 'Link')}</p>`],
      ['root-tabindex', `<p>${anchor(raw('aria-hidden="true" tabindex="0"', shape) + 'Link')}</p>`],
      ['root-event-handler', `<p>${anchor(raw('aria-hidden="true" onclick="void 0"', shape) + 'Link')}</p>`],
      ['root-style', `<p>${anchor(raw('aria-hidden="true" style="color:red"', shape) + 'Link')}</p>`],
      ['root-unlisted-attr', `<p>${anchor(raw('aria-hidden="true" focusable="false"', shape) + 'Link')}</p>`],
      ['shape-role', `<p>${anchor(raw('aria-hidden="true"', '<path d="M0 0H4" role="img"></path>') + 'Link')}</p>`],
      ['shape-tabindex', `<p>${anchor(raw('aria-hidden="true"', '<path d="M0 0H4" tabindex="0"></path>') + 'Link')}</p>`],
      ['shape-event-handler', `<p>${anchor(raw('aria-hidden="true"', '<path d="M0 0H4" onclick="void 0"></path>') + 'Link')}</p>`],
      ['shape-style', `<p>${anchor(raw('aria-hidden="true"', '<path d="M0 0H4" style="color:red"></path>') + 'Link')}</p>`],
      ['shape-class-unlisted', `<p>${anchor(raw('aria-hidden="true"', '<path d="M0 0H4" class="x"></path>') + 'Link')}</p>`],
      ['group-unlisted-attr', `<p>${anchor(raw('aria-hidden="true"', '<g opacity="0.5">' + shape + '</g>') + 'Link')}</p>`],
      ['mixed-extra-svg', `<p>${anchor(allowed + '<span>' + raw('aria-hidden="true"', shape) + '</span>Link')}</p>`],
      ['mixed-aria-hidden', `<p>${anchor(allowed + '<span aria-hidden="true">hidden</span>Link')}</p>`],
      ['aria-hidden-wrapper', `<p><span aria-hidden="true">${anchor(allowed + 'Link')}</span></p>`],
      ['hidden-wrapper', `<p><span hidden>${anchor(allowed + 'Link')}</span></p>`],
      ['transparent-wrapper', `<p><span style="opacity:0">${anchor(allowed + 'Link')}</span></p>`],
    ];
    const results: { name: string; quote: string | null }[] = [];
    for (const [name, html] of cases) {
      row.innerHTML = html;
      const a = row.querySelector('a')!;
      select(a, 0, a, a.childNodes.length);
      results.push({ name, quote: read()?.quote ?? null });
    }
    return results;
  });
  assert.deepEqual(result, ['not-leading-text', 'leading-whitespace', 'not-leading-element', 'not-direct-child', 'missing-href',
    'missing-aria-hidden', 'aria-hidden-false', 'use', 'title', 'image', 'foreignObject', 'text', 'script', 'style-child', 'nested-svg',
    'nested-g', 'defs', 'nonempty-text-child', 'whitespace-text-child', 'shape-text-child', 'group-text', 'root-role', 'root-tabindex',
    'root-event-handler',
    'root-style', 'root-unlisted-attr', 'shape-role', 'shape-tabindex', 'shape-event-handler', 'shape-style', 'shape-class-unlisted',
    'group-unlisted-attr', 'mixed-extra-svg', 'mixed-aria-hidden', 'aria-hidden-wrapper', 'hidden-wrapper', 'transparent-wrapper']
    .map(name => ({ name, quote: null })));
});

test('Image-only links, anchor images, excluded elements mixed in and icon-only, blank or empty selections stay rejected', async t => {
  const result = await inDOMArg(t, iconX3, icon => {
    const { $, select, read } = probe, row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const link = (body: string) => `<a href="https://example.invalid/page" target="_blank" rel="noopener noreferrer">${icon}${body}</a>`;
    const img = '<img alt="preview" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">';
    const quote = () => read()?.quote ?? null;
    row.innerHTML = `<p id="imageOnly">Before <a href="https://example.invalid/img" target="_blank">${img}</a> after</p>
      <p id="withIcon">${link('Docs')} ${img} tail</p>
      <p id="mixed">${link('Docs')} <button type="button" data-ref-chip="file">src/app.ts</button> tail</p>
      <p id="anchorNoGlyph"><a href="https://example.invalid/img">${img}After</a></p>
      <p id="anchorImage">${link(img + 'After')}</p>
      <p id="iconOnly">${link('Rest')}</p>
      <p id="blank">${link('   ')}</p>`;
    const p = (id: string) => document.getElementById(id)!;
    const imageOnly = p('imageOnly'), imageOnlyLink = imageOnly.querySelector('a')!;
    select(imageOnly.firstChild!, 0, imageOnly.lastChild!, 6); const throughImageLink = quote();
    select(imageOnlyLink, 0, imageOnlyLink, 1); const imageLinkOnly = quote();
    const withIcon = p('withIcon'), iconLink = withIcon.querySelector('a')!;
    select(iconLink.lastChild!, 0, withIcon.lastChild!, 2); const imageAfterValidGlyph = quote();
    const mixed = p('mixed'), mixedLink = mixed.querySelector('a')!;
    select(mixedLink.lastChild!, 0, mixed.lastChild!, 2); const chipMixed = quote();
    const anchorNoGlyph = p('anchorNoGlyph'), noGlyphLink = anchorNoGlyph.querySelector('a')!;
    select(noGlyphLink, 0, noGlyphLink, noGlyphLink.childNodes.length); const anchorImageNoGlyph = quote();
    const anchorImage = p('anchorImage'), anchorImageLink = anchorImage.querySelector('a')!;
    select(anchorImageLink, 0, anchorImageLink, anchorImageLink.childNodes.length); const anchorImageWithGlyph = quote();
    const iconOnly = p('iconOnly'), iconOnlyLink = iconOnly.querySelector('a')!;
    select(iconOnlyLink, 0, iconOnlyLink, 1); const iconOnlySelection = quote();
    const blank = p('blank'), blankLink = blank.querySelector('a')!, blankText = blankLink.lastChild!;
    select(blankLink, 0, blankLink, 2); const blankWhole = quote();
    select(blankText, 0, blankText, 3); const blankTextOnly = quote();
    getSelection()!.removeAllRanges(); const empty = quote();
    select(blankText, 0, blankText, 0); const collapsed = quote();
    return { throughImageLink, imageLinkOnly, imageAfterValidGlyph, chipMixed, anchorImageNoGlyph, anchorImageWithGlyph,
      iconOnlySelection, blankWhole, blankTextOnly, empty, collapsed };
  });
  assert.deepEqual(result, { throughImageLink: null, imageLinkOnly: null, imageAfterValidGlyph: null, chipMixed: null,
    anchorImageNoGlyph: null, anchorImageWithGlyph: null, iconOnlySelection: null, blankWhole: null, blankTextOnly: null,
    empty: null, collapsed: null });
});

test('Non-glyph Code, Plain, assistant and Markdown selections keep visibleAnchor geometry unchanged', async t => {
  const result = await inDOM(t, () => {
    const { $, select, read } = probe;
    const measure = (node: Node, from: number, end: Node, to: number) => {
      select(node, from, end, to);
      const candidate = read(), range = getSelection()!.getRangeAt(0).getBoundingClientRect();
      return candidate && candidate.anchor.left === range.left && candidate.anchor.top === range.top
        && candidate.anchor.right === range.right && candidate.anchor.bottom === range.bottom && candidate.quote;
    };
    const code = $('#code i').firstChild!, plain = $('#plain [data-textpreview-line="2"]').firstChild!;
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]'), markdown = $('#A-md strong').firstChild!;
    return {
      code: measure(code, 0, code, 5),
      plain: measure(plain, 2, plain, 8),
      assistant: measure(row.firstChild!, 0, row.firstChild!, 9),
      markdown: measure(markdown, 0, markdown, 6),
    };
  });
  assert.deepEqual(result, { code: 'alpha', plain: 'second', assistant: 'Finished!', markdown: 'second' });
});

test('Glyph-spanning selections get the SD-015 text-slice anchor, never the glyph rect, and require a visible text rect', async t => {
  const result = await inDOMArg(t, iconX3, icon => {
    const { $, select, read } = probe;
    const style = document.createElement('style');
    style.textContent = 'a svg{vertical-align:top}.farText{position:absolute;left:-9999px}';
    document.head.append(style);
    const big = icon.replace('width="14" height="14"', 'width="80" height="80"');
    const sliceUnion = (range: Range) => {
      const common = range.commonAncestorContainer;
      const root = common.nodeType === Node.ELEMENT_NODE ? common as Element : common.parentElement!;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: node => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
      });
      const slice = document.createRange();
      let union: typeof box;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node as Text;
        if (text.parentElement?.closest('svg')) continue;
        const from = text === range.startContainer ? range.startOffset : 0;
        const to = text === range.endContainer ? range.endOffset : text.length;
        if (from >= to) continue;
        slice.setStart(text, from); slice.setEnd(text, to);
        for (const r of slice.getClientRects()) {
          union = union
            ? { left: Math.min(union.left, r.left), top: Math.min(union.top, r.top), right: Math.max(union.right, r.right), bottom: Math.max(union.bottom, r.bottom) }
            : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
        }
      }
      return union;
    };
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    row.innerHTML = `<p id="arow"><span id="abefore">Lead </span><a href="https://example.invalid/big">${big}Link</a></p>`;
    const ap = document.getElementById('arow')!, abefore = document.getElementById('abefore')!.firstChild!, alink = ap.querySelector('a')!.lastChild!;
    select(abefore, 0, alink, alink.textContent!.length);
    const arange = getSelection()!.getRangeAt(0);
    const assistant = read();
    const assistantExpected = sliceUnion(arange);
    const assistantRangeHeight = arange.getBoundingClientRect().height, assistantAnchorHeight = assistant!.anchor.bottom - assistant!.anchor.top;
    const md = $('#A-md [data-document-markdown]');
    md.innerHTML = `<p id="mrow">See <a href="https://example.invalid/big">${big}Read</a></p>`;
    const mp = document.getElementById('mrow')!, mlink = mp.querySelector('a')!.lastChild!, mfirst = mp.firstChild!;
    select(mfirst, 0, mlink, mlink.textContent!.length);
    const mrange = getSelection()!.getRangeAt(0);
    const markdown = read();
    const markdownExpected = sliceUnion(mrange);
    row.innerHTML = `<p><a id="farA" href="https://example.invalid/far">${icon}<span class="farText">Far</span></a></p>`;
    const far = document.getElementById('farA')!;
    select(far, 0, far, far.childNodes.length);
    const farRange = getSelection()!.getRangeAt(0), farRects = [...farRange.getClientRects()];
    const svgBox = far.querySelector('svg')!.getBoundingClientRect();
    const glyphVisible = svgBox.width > 0 && svgBox.height > 0 && svgBox.right > 0 && svgBox.bottom > 0 && svgBox.left < innerWidth && svgBox.top < innerHeight;
    const farVisibleRangeRect = farRects.some(r => r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight);
    return {
      assistant: assistant ? { anchor: assistant.anchor, quote: assistant.quote } : null, assistantExpected,
      assistantRangeHeight, assistantAnchorHeight,
      markdown: markdown ? { anchor: markdown.anchor, quote: markdown.quote } : null, markdownExpected,
      far: read() ?? null, farQuote: getSelection()!.toString(), glyphVisible, farVisibleRangeRect,
    };
  });
  assert.ok(result.assistant && result.markdown);
  assert.deepEqual(result.assistant.anchor, result.assistantExpected);
  assert.deepEqual(result.markdown.anchor, result.markdownExpected);
  assert.equal(result.assistant.quote, 'Lead Link');
  assert.equal(result.markdown.quote, 'See Read');
  assert.ok(result.assistantRangeHeight > result.assistantAnchorHeight, 'glyph height must not contribute to the text anchor');
  assert.equal(result.far, null);
  assert.equal(result.farQuote, 'Far');
  assert.equal(result.glyphVisible, true);
  assert.equal(result.farVisibleRangeRect, true);
});

test('Glyph tolerance never reaches PDF, Office, plain, code, rendered HTML, plugin UI or other surfaces', async t => {
  const result = await inDOMArg(t, iconX3, icon => {
    const { $, select, read, rendered, address } = probe;
    const quote = () => read()?.quote ?? null;
    const anchor = (text: string) => `<a href="https://example.invalid/scope" target="_blank" rel="noopener noreferrer">${icon}${text}</a>`;
    const pick = (el: Element) => {
      select(el, 0, el, el.childNodes.length);
      return quote();
    };
    const md = $('#A-md [data-document-markdown]'), owner = $('#A-md [data-document-preview]');
    md.innerHTML = `<p>${anchor('Markdown link')}</p>`;
    const markdown = pick(md.querySelector('a')!);
    md.innerHTML = `<div data-inline-comments-ui><p>${anchor('Plugin link')}</p></div>`;
    const pluginUi = pick(md.querySelector('a')!);
    md.innerHTML = `<p>${anchor('HTML link')}</p>`;
    owner.dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/html';
    const renderedHtml = pick(md.querySelector('a')!);
    owner.dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown';
    const plain = $('#plain [data-textpreview-plain]');
    plain.innerHTML = `<pre data-textpreview-page="1"><div data-textpreview-line="1">${anchor('Plain link')}\n</div></pre>`;
    address('plain', 'data/scope.txt');
    const plainSurface = pick(plain.querySelector('a')!);
    const code = $('#code code');
    code.innerHTML = `<span class="line">${anchor('Code link')}</span>\n`;
    address('code', 'src/scope.ts');
    const codeSurface = pick(code.querySelector('a')!);
    const pageContent = `<span role="presentation">${anchor('PDF link')}</span>`;
    const pdf = rendered('pdf', [pageContent]);
    const pdfSurface = pick(pdf.root.querySelector('a')!);
    const office = rendered('office', [pageContent], 'A-float');
    const officeSurface = pick(office.root.querySelector('a')!);
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    row.innerHTML = `<p>${anchor('Tool link')}</p>`;
    row.dataset.chatFlowKind = 'tool-call';
    const toolCall = pick(row.querySelector('a')!);
    row.dataset.chatFlowKind = 'assistant-step';
    const main = $('main');
    main.insertAdjacentHTML('beforeend', `<div>${anchor('Unowned link')}</div>`);
    const unowned = pick(main.lastElementChild!.querySelector('a')!);
    return { markdown, pluginUi, renderedHtml, plainSurface, codeSurface, pdfSurface, officeSurface, toolCall, unowned,
      pdfPages: pdf.pages.length, officePages: office.pages.length };
  });
  assert.deepEqual(result, { markdown: 'Markdown link', pluginUi: null, renderedHtml: null, plainSurface: null, codeSurface: null,
    pdfSurface: null, officeSurface: null, toolCall: null, unowned: null, pdfPages: 1, officePages: 1 });
});

test('Glyph-spanning anchor clips the text-slice union to the same bounds visibleAnchor uses', async t => {
  const result = await inDOMArg(t, iconX3, icon => {
    const { $, select, read } = probe;
    const style = document.createElement('style');
    style.textContent = '#clip{width:50px;overflow:hidden;white-space:nowrap}';
    document.head.append(style);
    const md = $('#A-md [data-document-markdown]');
    md.innerHTML = `<div id="clip"><span id="before">Lead </span><a href="https://example.invalid/clip">${icon}Link</a></div>`;
    const clip = document.getElementById('clip')!, before = document.getElementById('before')!.firstChild!, link = clip.querySelector('a')!.lastChild!;
    select(before, 0, link, link.textContent!.length);
    const range = getSelection()!.getRangeAt(0), candidate = read();
    const slice = document.createRange();
    let union: { left: number; top: number; right: number; bottom: number } | undefined;
    const walker = document.createTreeWalker(clip, NodeFilter.SHOW_TEXT, {
      acceptNode: node => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
    });
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node as Text;
      if (text.parentElement?.closest('svg')) continue;
      const from = text === range.startContainer ? range.startOffset : 0;
      const to = text === range.endContainer ? range.endOffset : text.length;
      if (from >= to) continue;
      slice.setStart(text, from); slice.setEnd(text, to);
      for (const r of slice.getClientRects()) {
        union = union
          ? { left: Math.min(union.left, r.left), top: Math.min(union.top, r.top), right: Math.max(union.right, r.right), bottom: Math.max(union.bottom, r.bottom) }
          : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      }
    }
    const box = clip.getBoundingClientRect();
    const bounds = { left: Math.max(0, box.left), top: Math.max(0, box.top), right: Math.min(innerWidth, box.right), bottom: Math.min(innerHeight, box.bottom) };
    const expected = union && { left: Math.max(bounds.left, union.left), top: Math.max(bounds.top, union.top),
      right: Math.min(bounds.right, union.right), bottom: Math.min(bounds.bottom, union.bottom) };
    return { quote: candidate?.quote ?? null, anchor: candidate?.anchor, expected, union, bounds };
  });
  assert.notEqual(result.quote, null);
  assert.ok(result.union && result.expected && result.anchor);
  assert.deepEqual(result.anchor, result.expected);
  assert.ok(result.union.right > result.bounds.right, 'the text union must be wider than the clip for this case');
  assert.ok(result.anchor.right <= result.bounds.right);
});

test('PDF and Office accept the shipped host slot and OfficeBody wrapper chains', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { rendered, select, record } = probe;
    const content = (text: string) => `<span role="presentation">${text}</span>`;
    const slot = (name: string) => {
      const el = document.createElement('div');
      el.dataset.slot = name;
      el.style.display = 'contents';
      return el;
    };
    const pick = (p: any) => {
      const text = p.glyphs[0].firstChild!;
      select(text, 0, text, text.textContent!.length);
      return record();
    };
    const pdfSimple = pick(rendered('pdf', [content('second phrase')]));
    const pdf = rendered('pdf', [content('second phrase')]);
    const pdfSlot = slot('sidebar.right.tab.document');
    pdf.body.appendChild(pdfSlot);
    pdfSlot.appendChild(pdf.frame);
    const pdfLive = pick(pdf);
    const officeSimple = pick(rendered('office', [content('converted passage')]));
    const office = rendered('office', [content('converted passage')]);
    const container = office.frame.parentElement!;
    const outer = slot('sidebar.right.tab.document'), inner = slot('sidebar.right.tab.document.office.pdf');
    office.body.appendChild(outer);
    outer.appendChild(container);
    container.appendChild(inner);
    inner.appendChild(office.frame);
    const officeLive = pick(office);
    const officeOuter = rendered('office', [content('converted passage')]);
    const outerOnly = slot('sidebar.right.tab.document');
    officeOuter.body.appendChild(outerOnly);
    outerOnly.appendChild(officeOuter.frame.parentElement!);
    const officeOuterPick = pick(officeOuter);
    const officeInner = rendered('office', [content('converted passage')]);
    const innerOnly = slot('sidebar.right.tab.document.office.pdf');
    const innerContainer = officeInner.frame.parentElement!;
    innerContainer.appendChild(innerOnly);
    innerOnly.appendChild(officeInner.frame);
    const officeInnerPick = pick(officeInner);
    return { pdfSimple, pdfLive, officeSimple, officeLive, officeOuter: officeOuterPick, officeInner: officeInnerPick };
  });
  const pdf = filename('second phrase', 'pdf', 'report.pdf'), office = filename('converted passage', 'office', 'report.docx');
  assert.deepEqual(result, { pdfSimple: pdf, pdfLive: pdf, officeSimple: office, officeLive: office, officeOuter: office, officeInner: office });
});

test('PDF and Office reject extra, wrong-slot, imitation, control and missing-container wrappers', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { rendered, select, read } = probe;
    const content = (text: string) => `<span role="presentation">${text}</span>`;
    const slot = (name: string) => {
      const el = document.createElement('div');
      el.dataset.slot = name;
      el.style.display = 'contents';
      return el;
    };
    const pick = (p: any) => {
      const text = p.glyphs[0].firstChild!;
      select(text, 0, text, text.textContent!.length);
      return read()?.quote ?? null;
    };
    const pdf = (mutate: (p: any) => void) => {
      const p = rendered('pdf', [content('second phrase')]);
      mutate(p);
      return pick(p);
    };
    const office = (mutate: (p: any) => void) => {
      const p = rendered('office', [content('converted passage')]);
      mutate(p);
      return pick(p);
    };
    return {
      pdfExtraDiv: pdf(p => { const d = document.createElement('div'); p.body.appendChild(d); d.appendChild(p.frame); }),
      pdfWrongSlot: pdf(p => { const s = slot('sidebar.right.tab.document.other'); p.body.appendChild(s); s.appendChild(p.frame); }),
      pdfNestedSlot: pdf(p => {
        const a = slot('sidebar.right.tab.document'), b = slot('sidebar.right.tab.document');
        p.body.appendChild(a); a.appendChild(b); b.appendChild(p.frame);
      }),
      pdfImitationOwner: pdf(p => {
        const s = slot('sidebar.right.tab.document'), o = document.createElement('div');
        o.dataset.documentPreview = 'x'; p.body.appendChild(s); s.appendChild(o); o.appendChild(p.frame);
      }),
      pdfImitationSlot: pdf(p => {
        const s = slot('sidebar.right.tab.document'); s.dataset.documentPreview = 'x'; p.body.appendChild(s); s.appendChild(p.frame);
      }),
      pdfImitationBody: pdf(p => {
        const s = slot('sidebar.right.tab.document'), b = document.createElement('div');
        b.dataset.textpreviewBody = ''; p.body.appendChild(s); s.appendChild(b); b.appendChild(p.frame);
      }),
      pdfControl: pdf(p => {
        const c = document.createElement('div'); c.dataset.inlineCommentsUi = ''; p.body.appendChild(c); c.appendChild(p.frame);
      }),
      pdfNonDivSlot: pdf(p => {
        const s = document.createElement('span'); s.dataset.slot = 'sidebar.right.tab.document'; p.body.appendChild(s); s.appendChild(p.frame);
      }),
      officeExtraBelowBody: office(p => {
        const c = p.frame.parentElement!, d = document.createElement('div'); p.body.appendChild(d); d.appendChild(c);
      }),
      officeExtraAboveFrame: office(p => {
        const c = p.frame.parentElement!, d = document.createElement('div'); c.appendChild(d); d.appendChild(p.frame);
      }),
      officeWrongOuterSlot: office(p => {
        const c = p.frame.parentElement!, s = slot('sidebar.right.tab.document.other'); p.body.appendChild(s); s.appendChild(c);
      }),
      officeWrongInnerSlot: office(p => {
        const c = p.frame.parentElement!, outer = slot('sidebar.right.tab.document'), inner = slot('sidebar.right.tab.document.office.other');
        p.body.appendChild(outer); outer.appendChild(c); c.appendChild(inner); inner.appendChild(p.frame);
      }),
      officeNestedOuterSlot: office(p => {
        const c = p.frame.parentElement!, a = slot('sidebar.right.tab.document'), b = slot('sidebar.right.tab.document');
        p.body.appendChild(a); a.appendChild(b); b.appendChild(c);
      }),
      officeImitationOwner: office(p => { p.frame.parentElement!.dataset.documentPreview = 'x'; }),
      officeImitationOuterSlot: office(p => {
        const c = p.frame.parentElement!, s = slot('sidebar.right.tab.document');
        s.dataset.documentPreview = 'x'; p.body.appendChild(s); s.appendChild(c);
      }),
      officeControl: office(p => { p.frame.parentElement!.dataset.inlineCommentsUi = ''; }),
      officeMissingContainer: office(p => {
        const outer = slot('sidebar.right.tab.document'), inner = slot('sidebar.right.tab.document.office.pdf');
        p.body.appendChild(outer); outer.appendChild(inner); inner.appendChild(p.frame);
      }),
      officeMissingContainerOuter: office(p => {
        const outer = slot('sidebar.right.tab.document'); p.body.appendChild(outer); outer.appendChild(p.frame);
      }),
      officeMissingContainerInner: office(p => {
        const inner = slot('sidebar.right.tab.document.office.pdf'); p.body.appendChild(inner); inner.appendChild(p.frame);
      }),
      officeNonDivInner: office(p => {
        const c = p.frame.parentElement!, inner = document.createElement('span');
        inner.dataset.slot = 'sidebar.right.tab.document.office.pdf'; c.appendChild(inner); inner.appendChild(p.frame);
      }),
    };
  });
  const names = ['pdfExtraDiv', 'pdfWrongSlot', 'pdfNestedSlot', 'pdfImitationOwner', 'pdfImitationSlot', 'pdfImitationBody',
    'pdfControl', 'pdfNonDivSlot', 'officeExtraBelowBody', 'officeExtraAboveFrame', 'officeWrongOuterSlot', 'officeWrongInnerSlot',
    'officeNestedOuterSlot', 'officeImitationOwner', 'officeImitationOuterSlot', 'officeControl', 'officeMissingContainer',
    'officeMissingContainerOuter', 'officeMissingContainerInner', 'officeNonDivInner'];
  assert.deepEqual(result, Object.fromEntries(names.map(name => [name, null])));
});

// Pinned KaTeX 0.18.7 post-React DOM (CSSOM-serialized styles) from logs/hai-spec-loop/INT-005/pins/katex-0.18.7-post-react.json.
const katexPost = {
  "x^2 | display=false": "<span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\"><semantics><mrow><msup><mi>x</mi><mn>2</mn></msup></mrow><annotation encoding=\"application/x-tex\">x^2</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 0.8141em;\"></span><span class=\"mord\"><span class=\"mord mathnormal\">x</span><span class=\"msupsub\"><span class=\"vlist-t\"><span class=\"vlist-r\"><span class=\"vlist\" style=\"height: 0.8141em;\"><span style=\"top: -3.063em; margin-right: 0.05em;\"><span class=\"pstrut\" style=\"height: 2.7em;\"></span><span class=\"katex-sizing reset-size6 size3 mtight\"><span class=\"mord mtight\">2</span></span></span></span></span></span></span></span></span></span></span>",
  "x^2 | display=true": "<span class=\"katex-display\"><span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\" display=\"block\"><semantics><mrow><msup><mi>x</mi><mn>2</mn></msup></mrow><annotation encoding=\"application/x-tex\">x^2</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 0.8641em;\"></span><span class=\"mord\"><span class=\"mord mathnormal\">x</span><span class=\"msupsub\"><span class=\"vlist-t\"><span class=\"vlist-r\"><span class=\"vlist\" style=\"height: 0.8641em;\"><span style=\"top: -3.113em; margin-right: 0.05em;\"><span class=\"pstrut\" style=\"height: 2.7em;\"></span><span class=\"katex-sizing reset-size6 size3 mtight\"><span class=\"mord mtight\">2</span></span></span></span></span></span></span></span></span></span></span></span>",
  "\\frac{1}{2} | display=false": "<span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\"><semantics><mrow><mfrac><mn>1</mn><mn>2</mn></mfrac></mrow><annotation encoding=\"application/x-tex\">\\frac{1}{2}</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 1.1901em; vertical-align: -0.345em;\"></span><span class=\"mord\"><span class=\"mopen nulldelimiter\"></span><span class=\"mfrac\"><span class=\"vlist-t vlist-t2\"><span class=\"vlist-r\"><span class=\"vlist\" style=\"height: 0.8451em;\"><span style=\"top: -2.655em;\"><span class=\"pstrut\" style=\"height: 3em;\"></span><span class=\"katex-sizing reset-size6 size3 mtight\"><span class=\"mord mtight\"><span class=\"mord mtight\">2</span></span></span></span><span style=\"top: -3.23em;\"><span class=\"pstrut\" style=\"height: 3em;\"></span><span class=\"frac-line\" style=\"border-bottom-width: 0.04em;\"></span></span><span style=\"top: -3.394em;\"><span class=\"pstrut\" style=\"height: 3em;\"></span><span class=\"katex-sizing reset-size6 size3 mtight\"><span class=\"mord mtight\"><span class=\"mord mtight\">1</span></span></span></span></span><span class=\"vlist-s\">\u200b</span></span><span class=\"vlist-r\"><span class=\"vlist\" style=\"height: 0.345em;\"><span></span></span></span></span></span><span class=\"mclose nulldelimiter\"></span></span></span></span></span>",
  "a\\\\b | display=false": "<span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\"><semantics><mrow><mi>a</mi><mspace linebreak=\"newline\"></mspace><mi>b</mi></mrow><annotation encoding=\"application/x-tex\">a\\\\b</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 0.4306em;\"></span><span class=\"mord mathnormal\">a</span></span><span class=\"mspace katex-newline\"></span><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 0.6944em;\"></span><span class=\"mord mathnormal\">b</span></span></span></span>",
  "a\\\\b | display=true": "<span class=\"katex-display\"><span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\" display=\"block\"><semantics><mrow><mi>a</mi><mspace linebreak=\"newline\"></mspace><mi>b</mi></mrow><annotation encoding=\"application/x-tex\">a\\\\b</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 0.4306em;\"></span><span class=\"mord mathnormal\">a</span></span><span class=\"mspace katex-newline\"></span><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 0.6944em;\"></span><span class=\"mord mathnormal\">b</span></span></span></span></span>",
  "a\\newline b | display=false": "<span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\"><semantics><mrow><mi>a</mi><mspace linebreak=\"newline\"></mspace><mi>b</mi></mrow><annotation encoding=\"application/x-tex\">a\\newline b</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 0.4306em;\"></span><span class=\"mord mathnormal\">a</span></span><span class=\"mspace katex-newline\"></span><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 0.6944em;\"></span><span class=\"mord mathnormal\">b</span></span></span></span>",
  "\\smallint | display=false": "<span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\"><semantics><mrow><mo largeop=\"false\">\u222b</mo></mrow><annotation encoding=\"application/x-tex\">\\smallint</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 1.1111em; vertical-align: -0.3061em;\"></span><span class=\"mop op-symbol small-op\" style=\"margin-right: 0.1945em; position: relative; top: -0.0006em;\">\u222b</span></span></span></span>",
  "\\pmb{x} | display=false": "<span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\"><semantics><mrow><mstyle style=\"text-shadow: 0.02em 0.01em 0.04px;\"><mi>x</mi></mstyle></mrow><annotation encoding=\"application/x-tex\">\\pmb{x}</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 0.4306em;\"></span><span class=\"mord\" style=\"text-shadow: 0.02em 0.01em 0.04px;\"><span class=\"mord mathnormal\">x</span></span></span></span></span>",
  "\\fcolorbox{red}{blue}{x} | display=false": "<span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\"><semantics><mrow><mpadded width=\"+6pt\" height=\"+6pt\" lspace=\"3pt\" voffset=\"3pt\" mathbackground=\"blue\" style=\"border: 0.04em solid red;\"><mstyle scriptlevel=\"0\" displaystyle=\"false\"><mtext>x</mtext></mstyle></mpadded></mrow><annotation encoding=\"application/x-tex\">\\fcolorbox{red}{blue}{x}</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 1.1106em; vertical-align: -0.34em;\"></span><span class=\"mord\" style=\"\"><span class=\"vlist-t vlist-t2\"><span class=\"vlist-r\"><span class=\"vlist\" style=\"height: 0.7706em;\"><span style=\"top: -2.7706em;\"><span class=\"pstrut\" style=\"height: 3.1106em;\"></span><span class=\"katex-stretchy fcolorbox\" style=\"height: 1.1106em; border-style: solid; border-width: 0.04em; background-color: blue; border-color: red;\"></span></span><span style=\"top: -3.1106em;\"><span class=\"pstrut\" style=\"height: 3.1106em;\"></span><span class=\"boxpad\"><span class=\"mord\"><span class=\"mord\">x</span></span></span></span></span><span class=\"vlist-s\">\u200b</span></span><span class=\"vlist-r\"><span class=\"vlist\" style=\"height: 0.34em;\"><span></span></span></span></span></span></span></span></span>",
  "\\sqrt{x} | display=false": "<span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\"><semantics><mrow><msqrt><mi>x</mi></msqrt></mrow><annotation encoding=\"application/x-tex\">\\sqrt{x}</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 1.04em; vertical-align: -0.2397em;\"></span><span class=\"mord sqrt\" style=\"\"><span class=\"vlist-t vlist-t2\"><span class=\"vlist-r\"><span class=\"vlist\" style=\"height: 0.8003em;\"><span style=\"top: -3em;\" class=\"svg-align\"><span class=\"pstrut\" style=\"height: 3em;\"></span><span class=\"mord\" style=\"padding-left: 0.833em;\"><span class=\"mord mathnormal\">x</span></span></span><span style=\"top: -2.7603em;\"><span class=\"pstrut\" style=\"height: 3em;\"></span><span class=\"hide-tail\" style=\"min-width: 0.853em; height: 1.08em;\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"400em\" height=\"1.08em\" viewBox=\"0 0 400000 1080\" preserveAspectRatio=\"xMinYMin slice\"><path d=\"M95,702\nc-2.7,0,-7.17,-2.7,-13.5,-8c-5.8,-5.3,-9.5,-10,-9.5,-14\nc0,-2,0.3,-3.3,1,-4c1.3,-2.7,23.83,-20.7,67.5,-54\nc44.2,-33.3,65.8,-50.3,66.5,-51c1.3,-1.3,3,-2,5,-2c4.7,0,8.7,3.3,12,10\ns173,378,173,378c0.7,0,35.3,-71,104,-213c68.7,-142,137.5,-285,206.5,-429\nc69,-144,104.5,-217.7,106.5,-221\nl0 -0\nc5.3,-9.3,12,-14,20,-14\nH400000v40H845.2724\ns-225.272,467,-225.272,467s-235,486,-235,486c-2.7,4.7,-9,7,-19,7\nc-6,0,-10,-1,-12,-3s-194,-422,-194,-422s-65,47,-65,47z\nM834 80h400000v40h-400000z\"></path></svg></span></span></span><span class=\"vlist-s\">\u200b</span></span><span class=\"vlist-r\"><span class=\"vlist\" style=\"height: 0.2397em;\"><span></span></span></span></span></span></span></span></span>",
  "\\phantom{x} | display=false": "<span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\"><semantics><mrow><mphantom><mi>x</mi></mphantom></mrow><annotation encoding=\"application/x-tex\">\\phantom{x}</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 0.4306em;\"></span><span class=\"mord mathnormal\" style=\"color: transparent;\">x</span></span></span></span>",
  "\\href{https://x}{y} | display=false": "<span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\"><semantics><mrow><mstyle mathcolor=\"#cc0000\"><mtext>\\href</mtext></mstyle></mrow><annotation encoding=\"application/x-tex\">\\href{https://x}{y}</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 1em; vertical-align: -0.25em;\"></span><span class=\"mord text\" style=\"color: rgb(204, 0, 0);\"><span class=\"mord\" style=\"color: rgb(204, 0, 0);\">\\href</span></span></span></span></span>",
  "\\includegraphics{x} | display=false": "<span class=\"katex\"><span class=\"katex-mathml\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\"><semantics><mrow><mstyle mathcolor=\"#cc0000\"><mtext>\\includegraphics</mtext></mstyle></mrow><annotation encoding=\"application/x-tex\">\\includegraphics{x}</annotation></semantics></math></span><span class=\"katex-html\" aria-hidden=\"true\"><span class=\"katex-base\"><span class=\"katex-strut\" style=\"height: 1em; vertical-align: -0.25em;\"></span><span class=\"mord text\" style=\"color: rgb(204, 0, 0);\"><span class=\"mord\" style=\"color: rgb(204, 0, 0);\">\\includegraphics</span></span></span></span></span>",
} as const;

test('Math: pinned KaTeX output quotes the simplified visible text in assistant and Markdown surfaces', async t => {
  const result = await inDOMArg(t, katexPost, k => {
    const { $, read, all, address } = probe;
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const md = $('#A-md [data-document-markdown]');
    address('A-md', 'docs/review.md');
    const fixture = (part: string) => Object.entries(k).find(([key]) => key.includes(part))![1];
    const x2 = fixture('x^2 | display=false'), display = fixture('x^2 | display=true'), frac = fixture('\\frac'), phantom = fixture('\\phantom');
    const cases: [string, string, string][] = [
      ['inline prose', `See ${x2} here`, 'See x2 here'],
      ['inline only', x2, 'x2'],
      ['display only', display, 'x2'],
      ['display between paragraphs', `<p>Before para.</p>${display}<p>After para.</p>`, 'Before para.\n\nx2\nAfter para.'],
      ['fraction', `<p>Before ${frac} after</p>`, 'Before 21 after'],
      ['phantom', `<p>Before ${phantom} after</p>`, 'Before x after'],
      ['sqrt', `<p>Before ${fixture('\\sqrt')} after</p>`, 'Before x after'],
      ['top-level newline', fixture('newline'), 'ab'],
      ['top-level backslash', fixture('a\\\\b | display=false'), 'ab'],
      ['display backslash', fixture('a\\\\b | display=true'), 'ab'],
      ['smallint', fixture('smallint'), '∫'],
      ['pmb', fixture('pmb'), 'x'],
      ['fcolorbox', fixture('fcolorbox'), 'x'],
      ['default-trust href', fixture('href'), '\\href'],
      ['default-trust includegraphics', fixture('includegraphics'), '\\includegraphics'],
      ['strong', `<p><strong>See ${x2}</strong></p>`, 'See x2'],
      ['em and del', `<p><em>a ${x2}</em> <del>b</del></p>`, 'a x2 b'],
      ['link', `<p><a href="https://example.invalid/page">${x2}</a> tail</p>`, 'x2 tail'],
      ['tight list', `<ul><li>a ${x2}</li><li>b</li></ul>`, 'a x2\nb'],
      ['table', `<table><tbody><tr><td>a</td><td>${x2}</td></tr><tr><td>c</td><td>d</td></tr></tbody></table>`, 'a\tx2\nc\td'],
      ['heading and paragraph', `<h2>a</h2><p>${x2} b</p>`, 'a\nx2 b'],
      ['blockquote', `<blockquote><p>a ${x2}</p></blockquote>`, 'a x2'],
      ['display in blockquote', `<blockquote><p>a</p>${display}<p>b</p></blockquote>`, 'a\n\nx2\nb'],
      ['math fence shape', `<p>Before</p>${display}<p>After</p>`, 'Before\n\nx2\nAfter'],
      ['surrounding whitespace', `<p> ${x2} </p>`, ' x2 '],
    ];
    return cases.map(([name, html, markdownExpected]) => {
      row.innerHTML = html; all(row);
      const assistant = read();
      md.innerHTML = html; all(md);
      const markdown = read();
      return { name, markdownExpected,
        assistant: assistant ? { quote: assistant.quote, source: assistant.source } : null,
        markdown: markdown ? { quote: markdown.quote, location: 'origin' in markdown.source ? markdown.source.location ?? null : null } : null,
      };
    });
  });
  for (const { name, assistant, markdown, markdownExpected } of result) {
    assert.deepEqual(assistant, { quote: markdownExpected.trim(), source: { messageId: 'm1', seq: 2.125 } }, name);
    assert.deepEqual(markdown, { quote: markdownExpected, location: { renderer: 'markdown', file: { kind: 'filename', value: 'review.md' } } }, name);
  }
});

test('Math: SD-016 renderer scaffolding, structural edges and display transitions quote the simplified visible text', async t => {
  const result = await inDOMArg(t, katexPost, k => {
    const { $, read, all, address } = probe;
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const md = $('#A-md [data-document-markdown]');
    address('A-md', 'docs/scaffold.md');
    const fixture = (part: string) => Object.entries(k).find(([key]) => key.includes(part))![1];
    const x2 = fixture('x^2 | display=false'), display = fixture('x^2 | display=true');
    const scaffold = (inner: string) => `<div class="_markdown_1ypvv_5">${inner}</div>`;
    const cases: [string, string, string][] = [
      ['top inline math', scaffold(`<p>a ${x2} end</p>\n<p>b</p>`), 'a x2 end\n\nb'],
      ['streaming frozen tail', scaffold(`<p>frozen1</p>\n<p>frozen2</p>\n<p>tail ${x2}</p>`), 'frozen1\n\nfrozen2\n\ntail x2'],
      ['blockquote newline', scaffold(`<blockquote>\n<p>a ${x2}</p>\n<p>b</p>\n</blockquote>`), 'a x2\n\nb'],
      ['br', scaffold(`<p>a<br>\n${x2} b</p>`), 'a\nx2 b'],
      ['br run', scaffold(`<p>a<br>\n<br>\n${x2}</p>`), 'a\n\nx2'],
      ['loose list', scaffold(`<ul><li>\n<p>a ${x2}</p>\n</li><li>\n<p>b</p>\n</li></ul>`), 'a x2\n\nb'],
      ['tight list', scaffold(`<ul><li>a ${x2}</li><li>b</li></ul>`), 'a x2\nb'],
      ['heading and paragraph', scaffold(`<h2>a</h2>\n<p>${x2} b</p>`), 'a\nx2 b'],
      ['table empty middle cell', scaffold(`<table><tbody><tr><td>a</td><td></td><td>${x2}</td></tr></tbody></table>`), 'a\tx2'],
      ['table trailing empty row', scaffold(`<table><tbody><tr><td>${x2}</td></tr><tr><td></td><td></td></tr></tbody></table>`), 'x2'],
      ['table leading empty cell', scaffold(`<table><tbody><tr><td></td><td>${x2}</td></tr></tbody></table>`), 'x2'],
      ['trailing br run', scaffold(`<p>a ${x2}<br>\n<br>\n</p>`), 'a x2'],
      ['empty list edges', scaffold(`<ul><li></li><li>a ${x2}</li><li></li></ul>`), 'a x2'],
      ['trailing hr', scaffold(`<p>a ${x2}</p><hr>`), 'a x2'],
      ['leading br', scaffold(`<p><br>\n${x2} b</p>`), 'x2 b'],
      ['nested blockquote list', scaffold(`<blockquote>\n<ul><li>\n<p>a ${x2}</p>\n</li><li>\n<p>b</p>\n</li></ul>\n</blockquote>`), 'a x2\n\nb'],
      ['display to paragraph', scaffold(`${display}<p>b</p>`), 'x2\nb'],
      ['paragraph to display', scaffold(`<p>a</p>${display}`), 'a\n\nx2'],
      ['display to heading', scaffold(`${display}<h2>b</h2>`), 'x2\nb'],
      ['display to list', scaffold(`${display}<ul><li>b</li><li>c</li></ul>`), 'x2\nb\nc'],
      ['display to blockquote', scaffold(`${display}<blockquote><p>b</p></blockquote>`), 'x2\nb'],
      ['display to table', scaffold(`${display}<table><tbody><tr><td>b</td></tr></tbody></table>`), 'x2\nb'],
      ['display to pre', scaffold(`${display}<pre><code>b</code></pre>`), 'x2\nb'],
      ['heading to display', scaffold(`<h2>a</h2>${display}<p>b</p>`), 'a\nx2\nb'],
      ['list to display', scaffold(`<ul><li>a</li></ul>${display}<p>b</p>`), 'a\nx2\nb'],
      ['table to display', scaffold(`<table><tbody><tr><td>a</td></tr></tbody></table>${display}<p>b</p>`), 'a\nx2\nb'],
      ['blockquote to display', scaffold(`<blockquote><p>a</p></blockquote>${display}<p>b</p>`), 'a\n\nx2\nb'],
      ['paragraph display paragraph', scaffold(`<p>a</p>${display}<p>b</p>`), 'a\n\nx2\nb'],
      ['paragraph display list', scaffold(`<p>a</p>${display}<ul><li>b</li></ul>`), 'a\n\nx2\nb'],
      ['blockquote display paragraph', scaffold(`<blockquote><p>a</p>${display}<p>b</p></blockquote>`), 'a\n\nx2\nb'],
      ['tight list to display', scaffold(`<ul><li>a ${x2}</li></ul>${display}<p>b</p>`), 'a x2\nx2\nb'],
    ];
    const math = cases.map(([name, html, expected]) => {
      row.innerHTML = html; all(row);
      const assistant = read();
      md.innerHTML = html; all(md);
      const markdown = read();
      return { name, expected,
        assistant: assistant ? { quote: assistant.quote, source: assistant.source } : null,
        markdown: markdown ? { quote: markdown.quote, location: 'origin' in markdown.source ? markdown.source.location ?? null : null } : null,
      };
    });
    const nonMath = [
      scaffold(`<p>a</p>\n<p>b</p>`),
      scaffold(`<p>a<br>\nb</p>`),
      scaffold(`<ul><li>a</li><li>b</li></ul>`),
      scaffold(`<table><tbody><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></tbody></table>`),
      scaffold(`<blockquote>\n<p>a</p>\n<p>b</p>\n</blockquote>`),
      scaffold(`<h2>a</h2>\n<p>b</p>`),
    ].map(html => {
      row.innerHTML = html; all(row);
      const assistant = read(), assistantNative = getSelection()!.toString();
      md.innerHTML = html; all(md);
      const markdown = read(), markdownNative = getSelection()!.toString();
      return { assistant: assistant?.quote ?? null, assistantNative: assistantNative.trim(), markdown: markdown?.quote ?? null, markdownNative };
    });
    return { math, nonMath };
  });
  for (const { name, expected, assistant, markdown } of result.math) {
    assert.deepEqual(assistant, { quote: expected, source: { messageId: 'm1', seq: 2.125 } }, name);
    assert.deepEqual(markdown, { quote: expected, location: { renderer: 'markdown', file: { kind: 'filename', value: 'scaffold.md' } } }, name);
  }
  for (const pair of result.nonMath) {
    assert.equal(pair.assistant, pair.assistantNative);
    assert.equal(pair.markdown, pair.markdownNative);
    assert.ok(pair.markdown);
  }
});

test('Math: endpoint semantics cover .katex, .katex-display, .katex-html and hidden MathML edges', async t => {
  const result = await inDOMArg(t, katexPost, k => {
    const { $, select, read, address } = probe;
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const md = $('#A-md [data-document-markdown]');
    address('A-md', 'docs/endpoints.md');
    const fixture = (part: string) => Object.entries(k).find(([key]) => key.includes(part))![1];
    const x2 = fixture('x^2 | display=false'), display = fixture('x^2 | display=true');
    const textNode = (el: Element, test: (value: string) => boolean) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) if (test((node as Text).data)) return node as Text;
      throw new Error('text node not found');
    };
    const run = (root: HTMLElement) => {
      const results: [string, string | null][] = [];
      const check = (name: string, html: string, pick: (root: HTMLElement) => void) => {
        root.innerHTML = html; pick(root); results.push([name, read()?.quote ?? null]);
      };
      check('katex whole', `<p>${x2}</p>`, root => { const el = root.querySelector('.katex')!; select(el, 0, el, 2); });
      check('katex visible start', `<p>${x2}</p>`, root => { const el = root.querySelector('.katex')!; select(el, 1, el, 2); });
      check('katex hidden only', `<p>${x2}</p>`, root => { const el = root.querySelector('.katex')!; select(el, 0, el, 1); });
      check('mathml hidden only', `<p>${x2}</p>`, root => { const el = root.querySelector('.katex-mathml')!; select(el, 0, el, 1); });
      check('math hidden only', `<p>${x2}</p>`, root => { const el = root.querySelector('.katex-mathml math')!; select(el, 0, el, el.childNodes.length); });
      check('math text hidden only', `<p>${x2}</p>`, root => {
        const text = textNode(root.querySelector('.katex-mathml')!, value => value.includes('x')); select(text, 0, text, 1);
      });
      check('html root contents', `<p>${x2}</p>`, root => {
        const el = root.querySelector('.katex-html')!; select(el, 0, el, el.childNodes.length);
      });
      check('html text partial x', `<p>${x2}</p>`, root => {
        const text = textNode(root.querySelector('.katex-html')!, value => value.includes('x')); select(text, 0, text, 1);
      });
      check('html text partial 2', `<p>${x2}</p>`, root => {
        const text = textNode(root.querySelector('.katex-html')!, value => value === '2'); select(text, 0, text, 1);
      });
      check('katex visible end excludes math', `<p>Before${x2}</p>`, root => {
        const el = root.querySelector('.katex')!, before = root.querySelector('p')!.firstChild!; select(before, 0, el, 0);
      });
      check('katex offset one end excludes math', `<p>Before${x2}</p>`, root => {
        const el = root.querySelector('.katex')!, before = root.querySelector('p')!.firstChild!; select(before, 0, el, 1);
      });
      check('katex offset zero start includes math', `<p>${x2}after</p>`, root => {
        const el = root.querySelector('.katex')!, after = root.querySelector('p')!.lastChild!; select(el, 0, after, after.textContent!.length);
      });
      check('katex offset one start includes math', `<p>${x2}after</p>`, root => {
        const el = root.querySelector('.katex')!, after = root.querySelector('p')!.lastChild!; select(el, 1, after, after.textContent!.length);
      });
      check('katex trailing edge start excludes own math', `<p>${x2}after</p>`, root => {
        const el = root.querySelector('.katex')!, after = root.querySelector('p')!.lastChild!; select(el, 2, after, after.textContent!.length);
      });
      check('trailing edge start into visible math', `<p>${x2} ${x2}</p>`, root => {
        const math = root.querySelectorAll('.katex'); select(math[0], 2, math[1], 2);
      });
      check('trailing edge start into partial math', `<p>${x2} ${x2}</p>`, root => {
        const math = root.querySelectorAll('.katex'), text = textNode(math[1].querySelector('.katex-html')!, value => value.includes('x'));
        select(math[0], 2, text, 1);
      });
      check('hidden endpoint with visible math', `<p>${x2}</p>`, root => {
        const katex = root.querySelector('.katex')!;
        const hidden = textNode(katex.querySelector('.katex-mathml')!, value => value.includes('x'));
        const visible = textNode(katex.querySelector('.katex-html')!, value => value.includes('x'));
        select(hidden, 0, visible, 1);
      });
      check('display whole', `<p>a</p>${display}<p>b</p>`, root => {
        const el = root.querySelector('.katex-display')!; select(el, 0, el, 1);
      });
      check('display start offsets exclude display', `<p>a</p>${display}<p>b</p>`, root => {
        const el = root.querySelector('.katex-display')!, p = root.querySelectorAll('p')[1].firstChild!; select(el, 1, p, 1);
      });
      check('display end zero excludes display', `<p>a</p>${display}<p>b</p>`, root => {
        const el = root.querySelector('.katex-display')!, p = root.querySelector('p')!.firstChild!; select(p, 0, el, 0);
      });
      check('display end one includes display', `<p>a</p>${display}<p>b</p>`, root => {
        const el = root.querySelector('.katex-display')!, p = root.querySelector('p')!.firstChild!; select(p, 0, el, 1);
      });
      check('display start zero includes display', `<p>a</p>${display}<p>b</p>`, root => {
        const el = root.querySelector('.katex-display')!, p = root.querySelectorAll('p')[1].firstChild!; select(el, 0, p, 1);
      });
      return results;
    };
    const assistant = run(row);
    const markdown = run(md);
    return { assistant, markdown };
  });
  const expected: Record<string, string | null> = {
    'katex whole': 'x2', 'katex visible start': 'x2', 'katex hidden only': null, 'mathml hidden only': null,
    'math hidden only': null, 'math text hidden only': null, 'html root contents': 'x2', 'html text partial x': 'x',
    'html text partial 2': '2', 'katex visible end excludes math': 'Before', 'katex offset one end excludes math': null,
    'katex offset zero start includes math': 'x2after', 'katex offset one start includes math': 'x2after',
    'katex trailing edge start excludes own math': 'after', 'trailing edge start into visible math': 'x2',
    'trailing edge start into partial math': ' x', 'hidden endpoint with visible math': 'x', 'display whole': 'x2',
    'display start offsets exclude display': '\nb', 'display end zero excludes display': 'a\n\n',
    'display end one includes display': 'a\n\nx2', 'display start zero includes display': 'x2\nb',
  };
  expected['trailing edge start into visible math'] = ' x2';
  const assistantExpected = Object.fromEntries(Object.entries(expected).map(([name, quote]) => [name, quote === null ? null : quote.trim()]));
  assert.deepEqual(Object.fromEntries(result.assistant), assistantExpected);
  assert.deepEqual(Object.fromEntries(result.markdown), expected);
});

test('Math allowlist fails closed for katex-error, wrapper structure, MathML and katex-html attributes, styles and children', async t => {
  const result = await inDOMArg(t, katexPost, k => {
    const { $, select, read, all, address } = probe;
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const md = $('#A-md [data-document-markdown]');
    address('A-md', 'docs/negative.md');
    const fixture = (part: string) => Object.entries(k).find(([key]) => key.includes(part))![1];
    const x2 = fixture('x^2 | display=false'), display = fixture('x^2 | display=true'), frac = fixture('\\frac');
    const pmb = fixture('pmb'), fcolorbox = fixture('fcolorbox'), sqrt = fixture('\\sqrt'), aBackslash = fixture('a\\\\b | display=false');
    const smallint = fixture('smallint');
    const MML = 'http://www.w3.org/1998/Math/MathML', SVG = 'http://www.w3.org/2000/svg';
    const wrap = (inner: string) => `<p>Before ${inner} after</p>`;
    const withDOM = (base: string, mutate: (host: HTMLElement) => void) => {
      const host = document.createElement('div'); host.innerHTML = base; mutate(host); return host.innerHTML;
    };
    const mutated = (base: string, mutate: (host: HTMLElement) => void) => wrap(withDOM(base, mutate));
    const cases: [string, string][] = [];
    const add = (name: string, html: string) => cases.push([name, html]);
    const addMutated = (name: string, base: string, mutate: (host: HTMLElement) => void) => add(name, mutated(base, mutate));
    add('katex-error', wrap('<span class="katex-error" style="color:#cc0000" title="bad">x</span>'));
    add('katex-error inside html', mutated(x2, host => { host.querySelector('.katex-html .mord')!.setAttribute('class', 'katex-error'); }));
    add('math form ancestor', `<form><p>Before ${x2} after</p></form>`);
    add('math hidden wrapper', wrap(`<span hidden>${x2}</span>`));
    addMutated('display extra text', display, host => host.querySelector('.katex-display')!.appendChild(document.createTextNode(' ')));
    addMutated('display two katex', display, host => host.querySelector('.katex-display')!.appendChild(host.querySelector('.katex')!.cloneNode(true)));
    addMutated('display extra class', display, host => host.querySelector('.katex-display')!.classList.add('extra'));
    addMutated('display extra attr', display, host => host.querySelector('.katex-display')!.setAttribute('id', 'x'));
    addMutated('katex extra class', x2, host => host.querySelector('.katex')!.classList.add('extra'));
    addMutated('katex extra attr', x2, host => host.querySelector('.katex')!.setAttribute('id', 'x'));
    addMutated('katex missing mathml', x2, host => host.querySelector('.katex')!.removeChild(host.querySelector('.katex-mathml')!));
    addMutated('katex misordered wrappers', x2, host => { const root = host.querySelector('.katex')!; root.appendChild(root.querySelector('.katex-mathml')!); });
    addMutated('katex whitespace between wrappers', x2, host => {
      const root = host.querySelector('.katex')!; root.insertBefore(document.createTextNode(' '), root.querySelector('.katex-html'));
    });
    addMutated('katex extra child', x2, host => host.querySelector('.katex')!.appendChild(document.createElement('span')));
    addMutated('mathml extra text', x2, host => host.querySelector('.katex-mathml')!.appendChild(document.createTextNode(' ')));
    addMutated('mathml extra element', x2, host => host.querySelector('.katex-mathml')!.appendChild(document.createElement('span')));
    addMutated('mathml missing math', x2, host => host.querySelector('.katex-mathml')!.removeChild(host.querySelector('.katex-mathml math')!));
    addMutated('mathml extra attr', x2, host => host.querySelector('.katex-mathml')!.setAttribute('data-x', '1'));
    addMutated('mathml extra class', x2, host => host.querySelector('.katex-mathml')!.classList.add('extra'));
    addMutated('mathml wrong class', x2, host => host.querySelector('.katex-mathml')!.setAttribute('class', 'katex-mathm'));
    addMutated('html missing aria-hidden', x2, host => host.querySelector('.katex-html')!.removeAttribute('aria-hidden'));
    addMutated('html aria-hidden false', x2, host => host.querySelector('.katex-html')!.setAttribute('aria-hidden', 'false'));
    addMutated('html extra attr', x2, host => host.querySelector('.katex-html')!.setAttribute('id', 'x'));
    addMutated('html extra class', x2, host => host.querySelector('.katex-html')!.classList.add('extra'));
    addMutated('html wrong class', x2, host => host.querySelector('.katex-html')!.setAttribute('class', 'katex-htm'));
    addMutated('html root invalid style', x2, host => host.querySelector('.katex-html')!.setAttribute('style', 'display: none;'));
    addMutated('annotation wrong encoding', x2, host => host.querySelector('annotation')!.setAttribute('encoding', 'text/plain'));
    addMutated('annotation extra attr', x2, host => host.querySelector('annotation')!.setAttribute('id', 'x'));
    addMutated('annotation missing encoding', x2, host => host.querySelector('annotation')!.removeAttribute('encoding'));
    addMutated('annotation element child', x2, host => host.querySelector('annotation')!.appendChild(document.createElementNS(MML, 'mi')));
    addMutated('annotation comment', x2, host => host.querySelector('annotation')!.appendChild(document.createComment('x')));
    addMutated('mathml class attr', x2, host => host.querySelector('mi')!.setAttribute('class', 'x'));
    addMutated('mathml id attr', x2, host => host.querySelector('mrow')!.setAttribute('id', 'x'));
    addMutated('mathml href attr', x2, host => host.querySelector('mi')!.setAttribute('href', 'https://example.invalid'));
    addMutated('mathml role attr', x2, host => host.querySelector('mi')!.setAttribute('role', 'img'));
    addMutated('mathml tabindex attr', x2, host => host.querySelector('mi')!.setAttribute('tabindex', '0'));
    addMutated('mathml event attr', x2, host => host.querySelector('mi')!.setAttribute('onclick', 'void 0'));
    addMutated('mathml unlisted attr', x2, host => host.querySelector('mi')!.setAttribute('focusable', 'false'));
    addMutated('linebreak on mi', x2, host => host.querySelector('mi')!.setAttribute('linebreak', 'newline'));
    addMutated('linebreak wrong value', aBackslash, host => host.querySelector('mspace')!.setAttribute('linebreak', 'other'));
    addMutated('largeop on mi', x2, host => host.querySelector('mi')!.setAttribute('largeop', 'false'));
    addMutated('largeop wrong value', smallint, host => host.querySelector('mo')!.setAttribute('largeop', 'true'));
    addMutated('display inline', x2, host => host.querySelector('math')!.setAttribute('display', 'inline'));
    addMutated('display on mrow', x2, host => host.querySelector('mrow')!.setAttribute('display', 'block'));
    addMutated('xmlns wrong', x2, host => host.querySelector('math')!.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml'));
    addMutated('xmlns on mrow', x2, host => host.querySelector('mrow')!.setAttribute('xmlns', MML));
    addMutated('missing xmlns', x2, host => host.querySelector('math')!.removeAttribute('xmlns'));
    addMutated('nested math', x2, host => host.querySelector('mi')!.replaceWith(document.createElementNS(MML, 'math')));
    addMutated('encoding on mi', x2, host => host.querySelector('mi')!.setAttribute('encoding', 'application/x-tex'));
    addMutated('mstyle second declaration', pmb, host => host.querySelector('mstyle')!.setAttribute('style', 'text-shadow: 0.02em 0.01em 0.04px; color: red;'));
    addMutated('mstyle url declaration', pmb, host => host.querySelector('mstyle')!.setAttribute('style', 'background: url(x);'));
    addMutated('mstyle unlisted property', pmb, host => host.querySelector('mstyle')!.setAttribute('style', 'color: red;'));
    addMutated('mstyle style wrong element', pmb, host => { const style = host.querySelector('mstyle')!.getAttribute('style')!; host.querySelector('mstyle')!.removeAttribute('style'); host.querySelector('mrow')!.setAttribute('style', style); });
    addMutated('mpadded invalid length', fcolorbox, host => host.querySelector('mpadded')!.setAttribute('style', 'border: 1px solid red;'));
    addMutated('mpadded invalid color', fcolorbox, host => host.querySelector('mpadded')!.setAttribute('style', 'border: 0.04em solid rgb(1,2,3);'));
    addMutated('mpadded second declaration', fcolorbox, host => host.querySelector('mpadded')!.setAttribute('style', 'border: 0.04em solid red; color: red;'));
    addMutated('style on mi', x2, host => host.querySelector('mi')!.setAttribute('style', 'color: red;'));
    addMutated('style on math', x2, host => host.querySelector('math')!.setAttribute('style', 'color: red;'));
    addMutated('mathml foreign child', x2, host => { const div = document.createElement('div'); div.textContent = 'x'; host.querySelector('mi')!.replaceWith(div); });
    addMutated('mathml mglyph', x2, host => { const glyph = document.createElementNS(MML, 'mglyph'); glyph.setAttribute('src', 'x'); host.querySelector('mi')!.replaceWith(glyph); });
    addMutated('mathml comment', x2, host => host.querySelector('mrow')!.appendChild(document.createComment('x')));
    const htmlSpan = (host: HTMLElement) => host.querySelector('.katex-html .katex-base')!;
    for (const [name, attr, value] of [
      ['span role', 'role', 'img'], ['span tabindex', 'tabindex', '0'], ['span href', 'href', 'x'], ['span xlink href', 'xlink:href', 'x'],
      ['span event', 'onclick', 'void 0'], ['span aria-hidden', 'aria-hidden', 'true'], ['span id', 'id', 'x'],
    ] as [string, string, string][]) {
      addMutated(`html ${name}`, x2, host => htmlSpan(host).setAttribute(attr, value));
    }
    addMutated('html reserved class katex', x2, host => htmlSpan(host).setAttribute('class', 'katex'));
    addMutated('html reserved class katex-error', x2, host => htmlSpan(host).setAttribute('class', 'katex-error'));
    addMutated('html reserved class katex-display', x2, host => htmlSpan(host).setAttribute('class', 'katex-display'));
    for (const [name, style] of [
      ['html style unlisted', 'height: 1em; display: none;'], ['html style url', 'height: 1em; background-color: url(x);'],
      ['html style five tokens', 'height: 1em 2em 3em 4em 5em;'], ['html style bad unit', 'height: 1rem;'],
      ['html style absolute', 'position: absolute;'], ['html style dashed', 'border-style: dashed;'],
      ['html style two colors', 'color: red blue;'], ['html style empty declaration', 'height: 1em;;'],
      ['html style leading semicolon', ';height: 1em;'], ['html style opacity', 'opacity: 0;'],
      ['html style border shorthand', 'border: 0.04em solid red;'], ['html style text-shadow tokens', 'text-shadow: 0.02em 0.01em;'],
    ] as [string, string][]) {
      addMutated(name, x2, host => host.querySelector('.katex-html .katex-strut')!.setAttribute('style', style));
    }
    for (const tag of ['img', 'a', 'button', 'input', 'select', 'textarea', 'iframe', 'object', 'embed', 'canvas', 'video', 'audio', 'foreignObject', 'script', 'style', 'use', 'title']) {
      addMutated(`html child ${tag}`, x2, host => {
        const child = document.createElement(tag);
        if (tag === 'a') child.setAttribute('href', 'https://example.invalid');
        htmlSpan(host).appendChild(child);
      });
    }
    addMutated('html comment child', x2, host => htmlSpan(host).appendChild(document.createComment('x')));
    addMutated('html nonempty text in svg', sqrt, host => host.querySelector('.katex-html svg')!.appendChild(document.createTextNode('x')));
    addMutated('svg nested svg', sqrt, host => host.querySelector('.katex-html svg')!.appendChild(document.createElementNS(SVG, 'svg')));
    addMutated('svg use child', sqrt, host => host.querySelector('.katex-html svg')!.appendChild(document.createElementNS(SVG, 'use')));
    addMutated('svg circle child', sqrt, host => host.querySelector('.katex-html svg')!.appendChild(document.createElementNS(SVG, 'circle')));
    addMutated('svg foreignObject child', sqrt, host => host.querySelector('.katex-html svg')!.appendChild(document.createElementNS(SVG, 'foreignObject')));
    addMutated('svg comment child', sqrt, host => host.querySelector('.katex-html svg')!.appendChild(document.createComment('x')));
    addMutated('svg path child', sqrt, host => host.querySelector('.katex-html svg path')!.appendChild(document.createElementNS(SVG, 'line')));
    addMutated('svg aria-hidden', sqrt, host => host.querySelector('.katex-html svg')!.setAttribute('aria-hidden', 'true'));
    addMutated('svg role', sqrt, host => host.querySelector('.katex-html svg')!.setAttribute('role', 'img'));
    addMutated('svg tabindex', sqrt, host => host.querySelector('.katex-html svg')!.setAttribute('tabindex', '0'));
    addMutated('svg href', sqrt, host => host.querySelector('.katex-html svg')!.setAttribute('href', 'x'));
    addMutated('svg event', sqrt, host => host.querySelector('.katex-html svg')!.setAttribute('onclick', 'void 0'));
    addMutated('svg unlisted attr', sqrt, host => host.querySelector('.katex-html svg')!.setAttribute('focusable', 'false'));
    addMutated('svg invalid style', sqrt, host => host.querySelector('.katex-html svg')!.setAttribute('style', 'opacity: 0;'));
    addMutated('svg invalid style url', sqrt, host => host.querySelector('.katex-html svg')!.setAttribute('style', 'height: 1em; background-color: url(x);'));
    addMutated('svg shape invalid style', sqrt, host => host.querySelector('.katex-html svg path')!.setAttribute('style', 'position: absolute;'));
    addMutated('svg shape unlisted attr', sqrt, host => host.querySelector('.katex-html svg path')!.setAttribute('focusable', 'false'));
    addMutated('svg shape aria-hidden', sqrt, host => host.querySelector('.katex-html svg path')!.setAttribute('aria-hidden', 'true'));
    const results: Record<string, string | null> = {};
    for (const [name, html] of cases) {
      row.innerHTML = html; all(row); const assistant = read()?.quote ?? null;
      md.innerHTML = html; all(md); const markdown = read()?.quote ?? null;
      results[name] = assistant ?? markdown;
      if (assistant !== null || markdown !== null) results[name] = `assistant=${assistant} markdown=${markdown}`;
    }
    for (const [name, root] of [['assistant', row], ['markdown', md]] as [string, HTMLElement][]) {
      root.innerHTML = wrap(x2);
      root.querySelector('.katex-html .katex-base')!.appendChild(document.createElement('form'));
      all(root); results[`html child form ${name}`] = read()?.quote ?? null;
      root.innerHTML = wrap(frac);
      const zero = root.querySelector('.katex-html .vlist-s')!.firstChild!;
      select(zero, 0, zero, zero.textContent!.length);
      results[`u+200b only ${name}`] = read()?.quote ?? null;
    }
    return results;
  });
  const names = Object.keys(result);
  assert.ok(names.length > 100);
  assert.deepEqual(names.map(name => [name, result[name]]).filter(([, quote]) => quote !== null), []);
});

test('Assistant file chips: both shipped shapes, recursive labels, icon variants, contexts and endpoints quote the visible label', async t => {
  const result = await inDOMArg(t, { katex: katexPost, x3: iconX3, ga: iconGA }, ({ katex, x3, ga }) => {
    const { $, select, read } = probe;
    const style = document.createElement('style');
    style.textContent = '.katex svg{width:14px;height:14px}';
    document.head.append(style);
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const fixture = (part: string) => Object.entries(katex).find(([key]) => key.includes(part))![1];
    const sqrt = fixture('\\sqrt');
    const svgG = '<svg width="14" height="14" class="_linkIcon_1ypvv_94" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g fill="currentColor"><path d="M1 1H4"></path><circle cx="8" cy="8" r="2"></circle><rect x="1" y="2" width="3" height="4"></rect></g></svg>';
    const codeButton = (label: string, inner = label, attrs = '', before = '') =>
      `<code><button type="button" class="_fileMention_1ypvv_85" title="src/app.ts" aria-label="src/app.ts"${attrs}>${before}${x3}${inner}</button></code>`;
    const linkButton = (label: string, inner = label, attrs = '', before = '', cls = '_fileMention_1ypvv_85 _fileLink_1ypvv_59') =>
      `<button type="button" class="${cls}" title="docs/guide.md"${attrs}>${before}${x3}${inner}</button>`;
    const results: Record<string, { quote: string; source: unknown } | null> = {};
    const check = (name: string, html: string, pick: (root: HTMLElement) => void) => {
      row.innerHTML = html; pick(row);
      const candidate = read();
      results[name] = candidate ? { quote: candidate.quote, source: candidate.source } : null;
    };
    check('code before after', `<p>Lead ${codeButton('src/app.ts')} tail</p>`, root => {
      const p = root.querySelector('p')!; select(p.firstChild!, 0, p.lastChild!, p.lastChild!.textContent!.length);
    });
    check('code whole code element', `<p>${codeButton('src/app.ts')}</p>`, root => {
      const code = root.querySelector('code')!; select(code, 0, code, 1);
    });
    check('code label only', `<p>${codeButton('src/app.ts')}</p>`, root => {
      const button = root.querySelector('button')!; select(button, 1, button, 2);
    });
    check('code partial label', `<p>${codeButton('src/app.ts')}</p>`, root => {
      const text = root.querySelector('button')!.lastChild!; select(text, 0, text, 3);
    });
    check('code reverse', `<p>Lead ${codeButton('src/app.ts')} tail</p>`, root => {
      const p = root.querySelector('p')!; select(p.lastChild!, p.lastChild!.textContent!.length, p.firstChild!, 0);
    });
    check('code title not label', `<p><code><button type="button" class="_fileMention_1ypvv_85" title="title text" aria-label="aria text"><!--note-->${x3}label text</button></code></p>`, root => {
      const button = root.querySelector('button')!; select(button, 0, button, button.childNodes.length);
    });
    check('link before after', `<p>Lead ${linkButton('Guide')} tail</p>`, root => {
      const p = root.querySelector('p')!; select(p.firstChild!, 0, p.lastChild!, p.lastChild!.textContent!.length);
    });
    check('link whole', `<p>${linkButton('Guide')}</p>`, root => {
      const button = root.querySelector('button')!; select(button, 0, button, button.childNodes.length);
    });
    check('link partial', `<p>${linkButton('Guide')}</p>`, root => {
      const text = root.querySelector('button')!.lastChild!; select(text, 1, text, 4);
    });
    check('link reverse', `<p>Lead ${linkButton('Guide')} tail</p>`, root => {
      const p = root.querySelector('p')!; select(p.lastChild!, p.lastChild!.textContent!.length, p.firstChild!, 0);
    });
    check('link class order', `<p>${linkButton('Guide', 'Guide', '', '', '_fileLink_1ypvv_59 _fileMention_1ypvv_85')}</p>`, root => {
      const button = root.querySelector('button')!; select(button, 0, button, button.childNodes.length);
    });
    check('link nested grammar', `<p>${linkButton('Bold inner old snippet', '<strong>Bold <em>inner</em></strong> <del>old</del> <code>snippet</code>')}</p>`, root => {
      const button = root.querySelector('button')!; select(button, 0, button, button.childNodes.length);
    });
    check('link br label', `<p>${linkButton('one', 'one<br>two')}</p>`, root => {
      const button = root.querySelector('button')!; select(button, 0, button, button.childNodes.length);
      results['link br label native'] = { quote: getSelection()!.toString(), source: {} };
    });
    check('link inline math label', `<p>${linkButton('Root x', `Root ${sqrt}`)}</p>`, root => {
      const button = root.querySelector('button')!; select(button, 0, button, button.childNodes.length);
    });
    check('code shape icon g and comment', `<p><code><button type="button" class="_fileMention_1ypvv_85" title="src/app.ts" aria-label="src/app.ts"><!--note-->${svgG}label</button></code></p>`, root => {
      const button = root.querySelector('button')!; select(button, 0, button, button.childNodes.length);
    });
    check('code shape GA icon', `<p><code><button type="button" class="_fileMention_1ypvv_85" title="src/app.ts" aria-label="src/app.ts">${ga}label</button></code></p>`, root => {
      const button = root.querySelector('button')!; select(button, 0, button, button.childNodes.length);
    });
    row.innerHTML = `<ul><li>${linkButton('List')}</li></ul><table><tbody><tr><td>${linkButton('Table')}</td></tr></tbody></table><blockquote><p>${linkButton('Quote')}</p></blockquote><h4>${linkButton('Heading')}</h4>`;
    const contextButtons = [...row.querySelectorAll('ul button, table button, blockquote button, h4 button')];
    results['contexts'] = contextButtons.length === 4
      ? { quote: contextButtons.map(button => { select(button, 0, button, button.childNodes.length); return read()?.quote ?? 'null'; }).join('|'), source: {} }
      : null;
    return results;
  });
  const source = { messageId: 'm1', seq: 2.125 };
  const at = (quote: string) => ({ quote, source });
  assert.deepEqual(result, {
    'code before after': at('Lead src/app.ts tail'), 'code whole code element': at('src/app.ts'),
    'code label only': at('src/app.ts'), 'code partial label': at('src'), 'code reverse': at('Lead src/app.ts tail'),
    'code title not label': at('label text'), 'link before after': at('Lead Guide tail'), 'link whole': at('Guide'),
    'link partial': at('uid'), 'link reverse': at('Lead Guide tail'), 'link class order': at('Guide'),
    'link nested grammar': at('Bold inner old snippet'), 'link br label': at('one\ntwo'),
    'link br label native': { quote: 'one\ntwo', source: {} },
    'link inline math label': at('Root x'), 'code shape icon g and comment': at('label'), 'code shape GA icon': at('label'),
    contexts: { quote: 'List|Table|Quote|Heading', source: {} },
  });
});

test('Assistant file chips fail closed for ordinary controls, images, forms, previews and every malformed chip shape', async t => {
  const result = await inDOMArg(t, { katex: katexPost, x3: iconX3 }, ({ katex, x3 }) => {
    const { $, select, read, all, address } = probe;
    const style = document.createElement('style');
    style.textContent = '.katex svg{width:14px;height:14px}';
    document.head.append(style);
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const md = $('#A-md [data-document-markdown]');
    address('A-md', 'docs/negative.md');
    const fixture = (part: string) => Object.entries(katex).find(([key]) => key.includes(part))![1];
    const display = fixture('x^2 | display=true'), sqrt = fixture('\\sqrt');
    const MML = 'http://www.w3.org/1998/Math/MathML';
    const wrap = (inner: string) => `<p>Before ${inner} after</p>`;
    const validA = `<code><button type="button" class="_fileMention_1ypvv_85" title="t" aria-label="l">${x3}label</button></code>`;
    const validB = `<button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t">${x3}label</button>`;
    const mutate = (base: string, fn: (host: HTMLElement) => void) => {
      const host = document.createElement('div'); host.innerHTML = base; fn(host); return host.innerHTML;
    };
    const cases: [string, string][] = [];
    const add = (name: string, html: string) => cases.push([name, html]);
    const addMutated = (name: string, base: string, fn: (host: HTMLElement) => void) => add(name, wrap(mutate(base, fn)));
    add('ordinary button', wrap('<button type="button">Plain</button>'));
    add('toolbar copy', wrap('<div data-code-block-banner><button type="button">Copy</button></div><pre><code>code</code></pre>'));
    add('code toolbar copy', wrap('<button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t" data-code-block-banner>Copy</button>'));
    add('image button', wrap('<button type="button"><img alt="preview" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"></button>'));
    add('image chip', wrap(`<button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t"><img alt="preview" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">label</button>`));
    add('image only link', wrap('<a href="https://example.invalid/img"><img alt="preview" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"></a>'));
    add('reference chip', wrap('<button type="button" data-ref-chip="file">src/app.ts</button>'));
    add('form controls', wrap('<form><input value="x"><select><option>x</option></select><textarea>x</textarea><button type="button">Submit</button></form>'));
    add('concealed node', wrap('<span aria-hidden="true">hidden</span>'));
    add('other svg', wrap('<svg width="14" height="14" viewBox="0 0 16 16"><path d="M0 0H4"></path></svg>'));
    add('valid chip mixed with button', wrap(`${validB} <button type="button">Copy</button>`));
    add('valid chip mixed with aria hidden', wrap(`${validB} <span aria-hidden="true">hidden</span>`));
    add('valid chip mixed with img', wrap(`${validB} <img alt="x" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">`));
    add('hidden wrapper', wrap(`<span hidden>${validB}</span>`));
    add('form ancestor', wrap(`<form>${validB}</form>`));
    add('anchor ancestor', wrap(`<a href="https://example.invalid">${validB}</a>`));
    addMutated('code wrapper attrs', validA, host => host.querySelector('code')!.setAttribute('data-x', '1'));
    addMutated('code wrapper extra text', validA, host => host.querySelector('code')!.appendChild(document.createTextNode(' ')));
    addMutated('code wrapper extra element', validA, host => host.querySelector('code')!.appendChild(document.createElement('span')));
    addMutated('code wrapper extra comment', validA, host => host.querySelector('code')!.appendChild(document.createComment('x')));
    addMutated('code button missing aria-label', validA, host => host.querySelector('button')!.removeAttribute('aria-label'));
    addMutated('code button empty aria-label', validA, host => host.querySelector('button')!.setAttribute('aria-label', ''));
    addMutated('code button missing title', validA, host => host.querySelector('button')!.removeAttribute('title'));
    addMutated('code button empty title', validA, host => host.querySelector('button')!.setAttribute('title', ''));
    addMutated('code button wrong type', validA, host => host.querySelector('button')!.setAttribute('type', 'submit'));
    addMutated('code button missing type', validA, host => host.querySelector('button')!.removeAttribute('type'));
    addMutated('code button extra attr', validA, host => host.querySelector('button')!.setAttribute('style', 'color:red'));
    addMutated('code button extra role', validA, host => host.querySelector('button')!.setAttribute('role', 'button'));
    addMutated('code button extra onclick', validA, host => host.querySelector('button')!.setAttribute('onclick', 'void 0'));
    addMutated('code button data-ref-chip', validA, host => host.querySelector('button')!.setAttribute('data-ref-chip', 'file'));
    addMutated('code class wrong token', validA, host => host.querySelector('button')!.setAttribute('class', '_fileMention_1ypvv_84'));
    addMutated('code class extra token', validA, host => host.querySelector('button')!.setAttribute('class', '_fileMention_1ypvv_85 extra'));
    addMutated('code class missing', validA, host => host.querySelector('button')!.removeAttribute('class'));
    addMutated('code icon missing', validA, host => host.querySelector('button')!.removeChild(host.querySelector('button svg')!));
    addMutated('code icon wrapped', validA, host => { const button = host.querySelector('button')!, span = document.createElement('span'); span.appendChild(host.querySelector('button svg')!); button.insertBefore(span, button.firstChild); });
    addMutated('code icon wrong class', validA, host => host.querySelector('button svg')!.setAttribute('class', '_linkIcon_1ypvv_95'));
    addMutated('code icon missing aria-hidden', validA, host => host.querySelector('button svg')!.removeAttribute('aria-hidden'));
    addMutated('code icon aria-hidden false', validA, host => host.querySelector('button svg')!.setAttribute('aria-hidden', 'false'));
    addMutated('code icon extra role', validA, host => host.querySelector('button svg')!.setAttribute('role', 'img'));
    addMutated('code icon extra tabindex', validA, host => host.querySelector('button svg')!.setAttribute('tabindex', '0'));
    addMutated('code icon extra style', validA, host => host.querySelector('button svg')!.setAttribute('style', 'color:red'));
    addMutated('code icon extra event', validA, host => host.querySelector('button svg')!.setAttribute('onclick', 'void 0'));
    addMutated('code icon extra attr', validA, host => host.querySelector('button svg')!.setAttribute('focusable', 'false'));
    addMutated('code icon use child', validA, host => host.querySelector('button svg')!.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'use')));
    addMutated('code icon title child', validA, host => host.querySelector('button svg')!.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'title')));
    addMutated('code icon style child', validA, host => host.querySelector('button svg')!.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'style')));
    addMutated('code icon text child', validA, host => host.querySelector('button svg')!.appendChild(document.createTextNode('x')));
    addMutated('code icon nested svg', validA, host => host.querySelector('button svg')!.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg')));
    addMutated('code icon non-leading text', validA, host => host.querySelector('button')!.insertBefore(document.createTextNode('x'), host.querySelector('button svg')!));
    addMutated('code label element', validA, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); const strong = document.createElement('strong'); strong.textContent = 'label'; button.appendChild(strong); });
    addMutated('code icon only', validA, host => host.querySelector('button')!.removeChild(host.querySelector('button')!.lastChild!));
    addMutated('link missing class token', validB, host => host.querySelector('button')!.setAttribute('class', '_fileMention_1ypvv_85'));
    addMutated('link wrong class token', validB, host => host.querySelector('button')!.setAttribute('class', '_fileMention_1ypvv_85 _fileLink_1ypvv_60'));
    addMutated('link extra class token', validB, host => host.querySelector('button')!.setAttribute('class', '_fileMention_1ypvv_85 _fileLink_1ypvv_59 extra'));
    addMutated('link duplicate class token', validB, host => host.querySelector('button')!.setAttribute('class', '_fileMention_1ypvv_85 _fileMention_1ypvv_85'));
    addMutated('link class prefix', validB, host => host.querySelector('button')!.setAttribute('class', 'x_fileMention_1ypvv_85 _fileLink_1ypvv_59'));
    addMutated('link missing title', validB, host => host.querySelector('button')!.removeAttribute('title'));
    addMutated('link empty title', validB, host => host.querySelector('button')!.setAttribute('title', ''));
    addMutated('link extra aria-label', validB, host => host.querySelector('button')!.setAttribute('aria-label', 'label'));
    addMutated('link extra button attr', validB, host => host.querySelector('button')!.setAttribute('id', 'x'));
    addMutated('link data-ref-chip', validB, host => host.querySelector('button')!.setAttribute('data-ref-chip', 'file'));
    addMutated('link inside code', validB, host => { const button = host.querySelector('button')!; const code = document.createElement('code'); button.replaceWith(code); code.appendChild(button); });
    addMutated('link label span child', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); const span = document.createElement('span'); span.textContent = 'label'; button.appendChild(span); });
    addMutated('link label u child', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); const u = document.createElement('u'); u.textContent = 'label'; button.appendChild(u); });
    addMutated('link label img child', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); const img = document.createElement('img'); img.alt = 'x'; button.appendChild(img); });
    addMutated('link label a child', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); const a = document.createElement('a'); a.href = 'https://example.invalid'; a.textContent = 'label'; button.appendChild(a); });
    addMutated('link label nested button', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); const inner = document.createElement('button'); inner.type = 'button'; inner.textContent = 'label'; button.appendChild(inner); });
    addMutated('link label form control', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); const input = document.createElement('input'); button.appendChild(input); });
    addMutated('link label svg child', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); button.appendChild(svg); });
    addMutated('link label strong attr', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); const strong = document.createElement('strong'); strong.className = 'x'; strong.textContent = 'label'; button.appendChild(strong); });
    addMutated('link label strong nested a', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); const strong = document.createElement('strong'), a = document.createElement('a'); a.href = 'https://example.invalid'; a.textContent = 'label'; strong.appendChild(a); button.appendChild(strong); });
    addMutated('link label code attr', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); const code = document.createElement('code'); code.className = 'x'; code.textContent = 'label'; button.appendChild(code); });
    addMutated('link label code element child', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); const code = document.createElement('code'), strong = document.createElement('strong'); strong.textContent = 'label'; code.appendChild(strong); button.appendChild(code); });
    addMutated('link label br attr', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); const br = document.createElement('br'); br.className = 'x'; button.append('label', br); });
    addMutated('link label del attr', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); const del = document.createElement('del'); del.className = 'x'; del.textContent = 'label'; button.appendChild(del); });
    addMutated('link label comment', validB, host => host.querySelector('button')!.appendChild(document.createComment('x')));
    addMutated('link label katex display', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); button.insertAdjacentHTML('beforeend', `label${display}`); });
    addMutated('link label malformed katex', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); button.insertAdjacentHTML('beforeend', `label${sqrt.replace('</span><span class="katex-html"', ' <!--x--><span class="katex-html"')}`); });
    addMutated('link label strong malformed katex', validB, host => { const button = host.querySelector('button')!; button.removeChild(button.lastChild!); button.insertAdjacentHTML('beforeend', `label<strong>${sqrt.replace('class="katex"', 'class="katex extra"')}</strong>`); });
    addMutated('link icon only', validB, host => host.querySelector('button')!.removeChild(host.querySelector('button')!.lastChild!));
    const results: Record<string, string | null> = {};
    const test = (name: string, root: HTMLElement, html: string) => {
      root.innerHTML = html; all(root); results[name] = read()?.quote ?? null;
    };
    for (const [name, html] of cases) {
      test(`assistant ${name}`, row, html);
      test(`markdown ${name}`, md, html);
    }
    for (const [name, html] of [
      ['preview synthetic code chip', `<p>${validA}</p>`], ['preview synthetic link chip', `<p>${validB}</p>`],
    ]) test(name, md, html);
    row.dataset.chatFlowKind = 'tool-call';
    test('tool-call surface chip', row, wrap(validB));
    row.dataset.chatFlowKind = 'assistant-step';
    const userRow = document.createElement('div');
    userRow.setAttribute('data-chat-flow-kind', 'user-step'); userRow.setAttribute('data-chat-node-key', 'done');
    userRow.innerHTML = wrap(validB);
    $('[data-conversation-session=A]').appendChild(userRow);
    test('user-row surface chip', userRow, wrap(validB));
    userRow.remove();
    const main = $('main');
    main.insertAdjacentHTML('beforeend', `<div id="unowned-chip">${wrap(validB)}</div>`);
    test('unowned surface chip', $('#unowned-chip'), wrap(validB));
    $('#unowned-chip').remove();
    // Live-DOM-only shapes that the HTML parser would restructure.
    row.innerHTML = wrap(validB);
    row.querySelector('button')!.appendChild(document.createElement('button'));
    all(row); results['assistant live nested button'] = read()?.quote ?? null;
    row.innerHTML = wrap(validA);
    row.querySelector('button')!.appendChild(document.createTextNode('x'));
    all(row); results['assistant live code label extra text node'] = read()?.quote ?? null;
    row.innerHTML = wrap(validB);
    {
      const chip = row.querySelector('button')!;
      chip.removeChild(chip.lastChild!);
      const br = document.createElement('br'); br.appendChild(document.createTextNode('x'));
      chip.append('label', br);
      all(row); results['assistant live link br child'] = read()?.quote ?? null;
    }
    row.innerHTML = wrap(validB);
    row.querySelector('.katex')?.remove();
    const button = row.querySelector('button')!;
    const innerButton = document.createElement('button'); innerButton.type = 'button'; button.appendChild(innerButton);
    const innerForm = document.createElement('form'); button.appendChild(innerForm);
    const innerAnchor = document.createElement('a'); innerAnchor.href = 'https://example.invalid'; button.appendChild(innerAnchor);
    all(row); results['assistant live nested controls'] = read()?.quote ?? null;
    md.innerHTML = wrap(validB);
    md.querySelector('button')!.appendChild(document.createElement('button'));
    all(md); results['markdown live nested button'] = read()?.quote ?? null;
    row.innerHTML = wrap(validA);
    const iconOnly = row.querySelector('button')!;
    select(iconOnly, 0, iconOnly, 1); results['assistant icon-only selection'] = read()?.quote ?? null;
    row.innerHTML = wrap(validA);
    const labelText = row.querySelector('button')!.lastChild!;
    const collapsed = getSelection()!; collapsed.setBaseAndExtent(labelText, 0, labelText, 0);
    results['assistant collapsed selection'] = read()?.quote ?? null;
    results['assistant empty selection'] = (() => { getSelection()!.removeAllRanges(); return read()?.quote ?? null; })();
    return results;
  });
  const names = Object.keys(result);
  assert.ok(names.length > 150);
  assert.deepEqual(names.map(name => [name, result[name]]).filter(([, quote]) => quote !== null), []);
});

test('Math and chip tolerance never reaches PDF, Office, plain, code, rendered HTML, plugin UI, user rows or unowned surfaces', async t => {
  const result = await inDOMArg(t, { katex: katexPost, x3: iconX3 }, ({ katex, x3 }) => {
    const { $, select, read, all, rendered, address } = probe;
    const renderer = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/';
    const quote = () => read()?.quote ?? null;
    const record = () => {
      const candidate = read();
      return candidate ? { quote: candidate.quote, location: 'origin' in candidate.source ? candidate.source.location ?? null : null } : null;
    };
    const fixture = (part: string) => Object.entries(katex).find(([key]) => key.includes(part))![1];
    const x2 = fixture('x^2 | display=false');
    const chip = `<code><button type="button" class="_fileMention_1ypvv_85" title="src/app.ts" aria-label="src/app.ts">${x3}src/app.ts</button></code>`;
    const md = $('#A-md [data-document-markdown]'), owner = $('#A-md [data-document-preview]');
    const float = $('#A-float [data-document-markdown]');
    address('A-md', 'docs/scope.md'); address('A-float', 'docs/float.md');
    md.innerHTML = `<p>See ${x2}</p>`; all(md); const markdown = record();
    float.innerHTML = `<p>See ${x2}</p>`; all(float); const floating = record();
    md.innerHTML = `<div data-inline-comments-ui><p>See ${x2}</p></div>`; all(md.querySelector('p')!); const pluginUiMath = quote();
    md.innerHTML = `<div data-inline-comments-ui><p>${chip}</p></div>`; all(md.querySelector('p')!); const pluginUiChip = quote();
    owner.dataset.documentPreview = renderer + 'html';
    md.innerHTML = `<p>See ${x2}</p>`; all(md); const renderedHtmlMath = quote();
    md.innerHTML = `<p>${chip}</p>`; all(md); const renderedHtmlChip = quote();
    owner.dataset.documentPreview = renderer + 'markdown';
    const plain = $('#plain [data-textpreview-plain]');
    plain.innerHTML = `<pre data-textpreview-page="1"><div data-textpreview-line="1">See ${x2}\n</div></pre>`;
    address('plain', 'data/scope.txt');
    const plainLine = plain.querySelector('[data-textpreview-line]')!;
    select(plainLine, 0, plainLine, plainLine.childNodes.length); const plainMath = quote();
    plain.innerHTML = `<pre data-textpreview-page="1"><div data-textpreview-line="1">${chip}\n</div></pre>`;
    const plainChipLine = plain.querySelector('[data-textpreview-line]')!;
    all(plainChipLine); const plainChip = quote();
    const code = $('#code code');
    code.innerHTML = `<span class="line">See ${x2}</span>\n`;
    address('code', 'src/scope.ts');
    const codeLine = code.querySelector('.line')!;
    select(codeLine, 0, codeLine, codeLine.childNodes.length); const codeMath = quote();
    code.innerHTML = `<span class="line">${chip}</span>\n`;
    all(code.querySelector('.line')!); const codeChip = quote();
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    row.innerHTML = `<p>See ${x2}</p>`;
    row.dataset.chatFlowKind = 'tool-call'; all(row); const toolCallMath = quote();
    row.innerHTML = `<p>${chip}</p>`; all(row); const toolCallChip = quote();
    row.dataset.chatFlowKind = 'assistant-step';
    const userRow = document.createElement('div');
    userRow.setAttribute('data-chat-flow-kind', 'user-step'); userRow.setAttribute('data-chat-node-key', 'done');
    userRow.innerHTML = `<p>See ${x2}</p>`;
    $('[data-conversation-session=A]').appendChild(userRow);
    all(userRow); const userMessageMath = quote();
    userRow.innerHTML = `<p>${chip}</p>`;
    all(userRow); const userMessageChip = quote();
    userRow.remove();
    const main = $('main');
    main.insertAdjacentHTML('beforeend', `<div id="scope-unowned"><p>See ${x2}</p><p>${chip}</p></div>`);
    const unowned = $('#scope-unowned');
    all(unowned.firstElementChild!); const unownedMath = quote();
    all(unowned.lastElementChild!); const unownedChip = quote();
    unowned.remove();
    const page = `<span role="presentation">See ${x2}</span>`;
    const pdf = rendered('pdf', [page]);
    const pdfMath = pdf.root.querySelector('.katex')!;
    select(pdfMath, 0, pdfMath, 2); const pdfSurface = quote();
    const pdfChipPage = rendered('pdf', [`<span role="presentation">${chip}</span>`]);
    const pdfChip = pdfChipPage.root.querySelector('button')!;
    select(pdfChip, 0, pdfChip, pdfChip.childNodes.length); const pdfChipSurface = quote();
    const office = rendered('office', [page], 'A-float');
    const officeMath = office.root.querySelector('.katex')!;
    select(officeMath, 0, officeMath, 2); const officeSurface = quote();
    const officeChipPage = rendered('office', [`<span role="presentation">${chip}</span>`], 'A-float');
    const officeChip = officeChipPage.root.querySelector('button')!;
    select(officeChip, 0, officeChip, officeChip.childNodes.length); const officeChipSurface = quote();
    return { markdown, floating, pluginUiMath, pluginUiChip, renderedHtmlMath, renderedHtmlChip, plainMath, plainChip,
      codeMath, codeChip, toolCallMath, toolCallChip, userMessageMath, userMessageChip, unownedMath, unownedChip,
      pdfSurface, pdfChipSurface, officeSurface, officeChipSurface };
  });
  assert.deepEqual(result, {
    markdown: { quote: 'See x2', location: { renderer: 'markdown', file: { kind: 'filename', value: 'scope.md' } } },
    floating: { quote: 'See x2', location: { renderer: 'markdown', file: { kind: 'filename', value: 'float.md' } } },
    pluginUiMath: null, pluginUiChip: null, renderedHtmlMath: null, renderedHtmlChip: null, plainMath: null, plainChip: null,
    codeMath: null, codeChip: null, toolCallMath: null, toolCallChip: null, userMessageMath: null, userMessageChip: null,
    unownedMath: null, unownedChip: null, pdfSurface: null, pdfChipSurface: null, officeSurface: null, officeChipSurface: null,
  });
});

test('SD-019 geometry: chip and math selections use the clipped text-slice anchor, non-affected selections keep visibleAnchor', async t => {
  const result = await inDOMArg(t, { katex: katexPost, x3: iconX3 }, ({ katex, x3 }) => {
    const { $, select, read, all, address } = probe;
    const fixture = (part: string) => Object.entries(katex).find(([key]) => key.includes(part))![1];
    const x2 = fixture('x^2 | display=false'), frac = fixture('\\frac');
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const md = $('#A-md [data-document-markdown]');
    address('A-md', 'docs/geometry.md');
    const doc = document;
    const unionOf = (range: Range, root: Element, math: boolean) => {
      const walker = doc.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode: node => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
      });
      let union: { left: number; top: number; right: number; bottom: number } | undefined, brSince = 0;
      const add = (text: Text, from: number, to: number) => {
        const slice = doc.createRange(); slice.setStart(text, from); slice.setEnd(text, to);
        for (const rect of slice.getClientRects()) {
          union = union
            ? { left: Math.min(union.left, rect.left), top: Math.min(union.top, rect.top), right: Math.max(union.right, rect.right), bottom: Math.max(union.bottom, rect.bottom) }
            : { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
        }
      };
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as Element;
          if (math && el.namespaceURI === 'http://www.w3.org/1999/xhtml' && el.localName === 'br' && range.intersectsNode(el)) brSince++;
          continue;
        }
        const text = node as Text;
        if (text.parentElement?.closest('svg')) continue;
        let from = text === range.startContainer ? range.startOffset : 0;
        const to = text === range.endContainer ? range.endOffset : text.length;
        if (from >= to) continue;
        if (math) {
          if (text.parentElement?.closest('.katex-mathml')) continue;
          const parent = text.parentElement;
          if (text.data === '\n' && parent && (parent.localName === 'blockquote' || parent.localName === 'li' || parent.matches('div._markdown_1ypvv_5'))) continue;
          if (brSince > 0 && text.data.startsWith('\n', from)) from++;
          if (from >= to) continue;
          if (text.parentElement?.closest('.katex-html')) {
            let run = from, kept = false;
            for (let i = from; i < to; i++) {
              if (text.data.charCodeAt(i) !== 0x200b) continue;
              if (i > run) { add(text, run, i); kept = true; }
              run = i + 1;
            }
            if (to > run) { add(text, run, to); kept = true; }
            if (kept) brSince = 0;
          } else { add(text, from, to); brSince = 0; }
        } else add(text, from, to);
      }
      return union;
    };
    const record = () => {
      return read();
    };
    const plainNonAffected = (() => {
      row.innerHTML = `<p id="plain">Plain words</p><p><button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t">${x3}Chip</button></p><p>${x2}</p>`;
      const text = $('#plain').firstChild!;
      select(text, 0, text, 11);
      const candidate = record(), range = getSelection()!.getRangeAt(0).getBoundingClientRect();
      return candidate ? { quote: candidate.quote, anchor: candidate.anchor, range: { left: range.left, top: range.top, right: range.right, bottom: range.bottom } } : null;
    })();
    const markdownNonAffected = (() => {
      md.innerHTML = `<p id="plain-md">Plain words</p><p>${x2}</p>`;
      const text = $('#plain-md').firstChild!;
      select(text, 0, text, 11);
      const candidate = record(), range = getSelection()!.getRangeAt(0).getBoundingClientRect();
      return candidate ? { quote: candidate.quote, anchor: candidate.anchor, range: { left: range.left, top: range.top, right: range.right, bottom: range.bottom } } : null;
    })();
    const bigIcon = x3.replace('width="14" height="14"', 'width="80" height="80"');
    row.innerHTML = `<p id="chip-row"><span id="chip-lead">Lead </span><button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t">${bigIcon}Chip</button><span id="chip-tail"> tail</span></p>`;
    select($('#chip-lead').firstChild!, 0, $('#chip-tail').firstChild!, 5);
    const chipCandidate = record(), chipRange = getSelection()!.getRangeAt(0);
    const chipExpected = unionOf(chipRange, row, false);
    const chipRangeHeight = chipRange.getBoundingClientRect().height;
    const chipAnchorHeight = chipCandidate ? chipCandidate.anchor.bottom - chipCandidate.anchor.top : 0;
    md.innerHTML = `<div class="_markdown_1ypvv_5"><p>Lead <br>\n${frac} tail</p>\n<p>Next</p></div>`;
    all(md);
    const mathCandidate = record(), mathRange = getSelection()!.getRangeAt(0);
    const mathExpected = unionOf(mathRange, md, true);
    row.innerHTML = `<p id="math-row">See ${x2} here</p>`;
    all(row);
    const assistantMathCandidate = record(), assistantMathRange = getSelection()!.getRangeAt(0);
    const assistantMathExpected = unionOf(assistantMathRange, row, true);
    const offscreenStyle = doc.createElement('style');
    offscreenStyle.textContent = '#offscreen-chip strong{position:absolute;left:-9999px}';
    doc.head.append(offscreenStyle);
    row.innerHTML = `<p><button id="offscreen-chip" type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t">${x3}<strong>Far</strong></button></p>`;
    all($('#offscreen-chip'));
    const offscreenRange = getSelection()!.getRangeAt(0).getBoundingClientRect();
    const offscreen = record() ?? null;
    return {
      plainNonAffected, markdownNonAffected,
      chip: chipCandidate ? { quote: chipCandidate.quote, anchor: chipCandidate.anchor } : null,
      chipExpected, chipRangeHeight, chipAnchorHeight,
      math: mathCandidate ? { quote: mathCandidate.quote, anchor: mathCandidate.anchor } : null, mathExpected,
      assistantMath: assistantMathCandidate ? { quote: assistantMathCandidate.quote, anchor: assistantMathCandidate.anchor } : null,
      assistantMathExpected, offscreen, offscreenRangePositive: offscreenRange.width > 0 && offscreenRange.height > 0,
    };
  });
  assert.ok(result);
  assert.deepEqual(result.plainNonAffected?.anchor, result.plainNonAffected?.range);
  assert.deepEqual(result.markdownNonAffected?.anchor, result.markdownNonAffected?.range);
  assert.equal(result.plainNonAffected?.quote, 'Plain words');
  assert.equal(result.markdownNonAffected?.quote, 'Plain words');
  assert.equal(result.chip?.quote, 'Lead Chip tail');
  assert.deepEqual(result.chip?.anchor, result.chipExpected);
  assert.ok(result.chipRangeHeight > result.chipAnchorHeight, 'the 80px icon must not contribute to the text anchor');
  assert.equal(result.math?.quote, 'Lead \n21 tail\n\nNext');
  assert.deepEqual(result.math?.anchor, result.mathExpected);
  assert.equal(result.assistantMath?.quote, 'See x2 here');
  assert.deepEqual(result.assistantMath?.anchor, result.assistantMathExpected);
  assert.equal(result.offscreen, null);
  assert.equal(result.offscreenRangePositive, true);
});

test('Reference chips, form elements and whitespace-only chip labels fail closed in assistant and Markdown surfaces', async t => {
  const result = await inDOMArg(t, { katex: katexPost, x3: iconX3 }, ({ katex, x3 }) => {
    const { $, select, read, all, address } = probe;
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const md = $('#A-md [data-document-markdown]');
    address('A-md', 'docs/rejected.md');
    const fixture = (part: string) => Object.entries(katex).find(([key]) => key.includes(part))![1];
    const x2 = fixture('x^2 | display=false');
    const validChip = `<button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t">${x3}label</button>`;
    const wrap = (inner: string) => `<p>Lead ${inner} tail</p>`;
    const results: Record<string, string | null> = {};
    const record = (name: string, assistant: string | null, markdown: string | null) => {
      results[name] = assistant ?? markdown;
      if (assistant !== null || markdown !== null) results[name] = `assistant=${assistant} markdown=${markdown}`;
    };
    const check = (name: string, html: string) => {
      row.innerHTML = html; all(row); const assistant = read()?.quote ?? null;
      md.innerHTML = html; all(md); const markdown = read()?.quote ?? null;
      record(name, assistant, markdown);
    };
    check('standalone span reference chip', wrap('<span data-ref-chip="file">skillName</span>'));
    check('standalone skill reference chip', wrap('<span data-ref-chip="skill">skillName</span>'));
    check('nested strong inside reference chip', wrap('<span data-ref-chip="file"><strong>nested ref</strong></span>'));
    check('nested em data-ref-chip', wrap('<em data-ref-chip="file">emref</em>'));
    check('strong wrapping reference chip', wrap('<strong><span data-ref-chip="file">nested</span></strong>'));
    check('reference chip mixed with valid chip', wrap(`${validChip} <span data-ref-chip="file">skillName</span>`));
    check('reference chip mixed with math', wrap(`${x2} <span data-ref-chip="file">skillName</span>`));
    check('standalone form text', '<form>plain form text</form>');
    check('form with span text', '<form><span>formtext</span></form>');
    check('valid chip mixed with form', wrap(`${validChip}<form><span>formtext</span></form>`));
    check('math mixed with form', wrap(`${x2}<form><span>formtext</span></form>`));
    check('valid chip inside form', `<form>${wrap(validChip)}</form>`);
    check('math inside form', `<form>${wrap(x2)}</form>`);
    check('whitespace code chip label', wrap(`<code><button type="button" class="_fileMention_1ypvv_85" title="t" aria-label="l">${x3} </button></code>`));
    check('whitespace link chip label', wrap(`<button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t">${x3} <strong> </strong></button>`));
    const targeted: [string, string, (root: HTMLElement) => void][] = [
      ['selection inside nested strong reference chip', wrap('<span data-ref-chip="file"><strong>nested</strong></span>'), root => {
        const text = root.querySelector('strong')!.firstChild!; select(text, 0, text, text.textContent!.length);
      }],
      ['selection inside reference chip em', wrap('<em data-ref-chip="file">emref</em>'), root => {
        const text = root.querySelector('em')!.firstChild!; select(text, 0, text, text.textContent!.length);
      }],
      ['selection inside form text', '<form><span>formtext</span></form>', root => {
        const text = root.querySelector('span')!.firstChild!; select(text, 0, text, text.textContent!.length);
      }],
    ];
    for (const [name, html, pick] of targeted) {
      row.innerHTML = html; pick(row); const assistant = read()?.quote ?? null;
      md.innerHTML = html; pick(md); const markdown = read()?.quote ?? null;
      record(name, assistant, markdown);
    }
    return results;
  });
  assert.ok(Object.keys(result).length >= 18);
  assert.deepEqual(Object.keys(result).map(name => [name, result[name]]).filter(([, quote]) => quote !== null), []);
});

test('DSH 0.3 assistant rendered links: fallback/site glyphs keep exact quotes and attribution', async t => {
  const result = await inDOMArg(t, iconsV3, icons => {
    const { $, select, read } = probe, row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const link = (inner: string, href = 'https://example.invalid/page') =>
      `<a href="${href}" tabindex="0" target="_blank" rel="noopener noreferrer">${inner}</a>`;
    row.innerHTML = `<p id="p">Lead ${link(icons.fallback + 'Docs link')} tail</p>
      <p id="site">See ${link(icons.site + 'GitHub link', 'https://github.com/RohanAwhad/dsh-inline-comments')} tail</p>
      <p id="auto">${link(icons.fallback + 'https://example.invalid/auto')}</p>
      <ul><li>${link(icons.fallback + 'List link')}</li></ul><table><tbody><tr><td>${link(icons.fallback + 'Table link')}</td></tr></tbody></table>
      <blockquote><p>${link(icons.site + 'Quote link', 'https://github.com/x')}</p></blockquote><h4>${link(icons.fallback + 'Heading link')}</h4>
      <p id="fmt">${link(icons.fallback + '<strong>Bold</strong> and <em>italic</em>')}</p>`;
    const pick = (c: ReturnType<typeof read>) => c ? { quote: c.quote, source: c.source } : null;
    const p = document.getElementById('p')!, a = p.querySelector('a')!, lead = p.firstChild!, tail = p.lastChild!, text = a.lastChild!;
    const pickAt = (from: Node, start: number, to: Node, end: number) => { select(from, start, to, end); return pick(read()); };
    const beforeAfter = pickAt(lead, 0, tail, 2);
    const beforeOnly = pickAt(lead, 0, text, 4);
    const afterOnly = pickAt(text, 5, tail, 2);
    const partial = pickAt(text, 0, text, 4);
    const remainder = pickAt(text, 5, text, 9);
    const full = pickAt(text, 0, text, text.length);
    const anchorOffsets = pickAt(a, 0, a, 2);
    const afterIconBoundary = pickAt(a, 1, text, 4);
    const insideGlyph = pickAt(a.firstElementChild!, 0, text, text.length);
    const insideShape = pickAt(a.querySelector('path')!, 0, text, text.length);
    const reverse = pickAt(text, text.length, lead, 0);
    const siteP = document.getElementById('site')!, siteA = siteP.querySelector('a')!, siteLead = siteP.firstChild!, siteTail = siteP.lastChild!, siteText = siteA.lastChild!;
    const siteAcross = pickAt(siteLead, 0, siteTail, 2);
    const siteWhole = pickAt(siteA, 0, siteA, siteA.childNodes.length);
    const sitePartial = pickAt(siteText, 0, siteText, 6);
    const auto = document.getElementById('auto')!.querySelector('a')!;
    const fmt = document.getElementById('fmt')!.querySelector('a')!, strong = fmt.querySelector('strong')!.firstChild!, em = fmt.querySelector('em')!.firstChild!;
    const formatting = pickAt(fmt, 0, em, 6);
    const contexts = [...row.querySelectorAll('ul a, table a, blockquote a, h4 a')].map(el => {
      select(el, 0, el, el.childNodes.length);
      return { name: el.textContent, candidate: pick(read()) };
    });
    select(auto, 0, auto, auto.childNodes.length);
    const attrs = (el: Element, names: string[]) => Object.fromEntries(names.map(name => [name, el.getAttribute(name)]));
    const fallback = { svgClass: a.querySelector('svg')!.getAttribute('class'), svgAttrs: [...a.querySelector('svg')!.attributes].map(attr => attr.name).sort(),
      pathAttrs: [...a.querySelector('path')!.attributes].map(attr => attr.name).sort(), pathVector: a.querySelector('path')!.getAttribute('vector-effect'),
      anchor: attrs(a, ['href', 'tabindex', 'target', 'rel']) };
    const site = { svgClass: siteA.querySelector('svg')!.getAttribute('class'), viewBox: siteA.querySelector('svg')!.getAttribute('viewBox'),
      pathAttrs: [...siteA.querySelector('path')!.attributes].map(attr => attr.name).sort(), anchor: attrs(siteA, ['href', 'tabindex', 'target', 'rel']) };
    return { beforeAfter, beforeOnly, afterOnly, partial, remainder, full, anchorOffsets, afterIconBoundary, insideGlyph, insideShape,
      reverse, siteAcross, siteWhole, sitePartial, formatting, auto: pick(read()), contexts, fallback, site };
  });
  const source = { messageId: 'm1', seq: 2.125 };
  const at = (quote: string) => ({ quote, source });
  assert.deepEqual(result, {
    beforeAfter: at('Lead Docs link t'), beforeOnly: at('Lead Docs'), afterOnly: at('link t'),
    partial: at('Docs'), remainder: at('link'), full: at('Docs link'),
    anchorOffsets: at('Docs link'), afterIconBoundary: at('Docs'), insideGlyph: at('Docs link'), insideShape: at('Docs link'),
    reverse: at('Lead Docs link'), siteAcross: at('See GitHub link t'), siteWhole: at('GitHub link'), sitePartial: at('GitHub'),
    formatting: at('Bold and italic'), auto: at('https://example.invalid/auto'),
    contexts: ['List link', 'Table link', 'Quote link', 'Heading link'].map(name => ({ name, candidate: at(name) })),
    fallback: { svgClass: 'G5Nw3G_linkIcon', svgAttrs: ['aria-hidden', 'class', 'fill', 'height', 'stroke-width', 'viewBox', 'width', 'xmlns'],
      pathAttrs: ['d', 'stroke', 'vector-effect'], pathVector: 'non-scaling-stroke',
      anchor: { href: 'https://example.invalid/page', tabindex: '0', target: '_blank', rel: 'noopener noreferrer' } },
    site: { svgClass: 'G5Nw3G_linkIcon', viewBox: '-2 -2 28 28', pathAttrs: ['d', 'fill'],
      anchor: { href: 'https://github.com/RohanAwhad/dsh-inline-comments', tabindex: '0', target: '_blank', rel: 'noopener noreferrer' } },
  });
});

test('DSH 0.3 rendered Markdown preview links: 0.3 glyphs, no anchor tabindex and filename-only location', async t => {
  const result = await inDOMArg(t, iconsV3, icons => {
    const { $, address, select, record } = probe;
    const link = (inner: string, href = 'https://example.invalid/page') =>
      `<a href="${href}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
    const dock = $('#A-md [data-document-markdown]'), float = $('#A-float [data-document-markdown]');
    dock.innerHTML = `<div class="G5Nw3G_markdown"><p>Intro ${link(icons.fallback + 'Preview link')} tail</p><p>Site ${link(icons.site + 'Site link', 'https://github.com/x')} end</p></div>`;
    float.innerHTML = `<div class="G5Nw3G_markdown"><p>${link(icons.fallback + 'Float link')}</p></div>`;
    address('A-md', 'docs/review.md'); address('A-float', 'docs/float.md');
    const p = dock.querySelector('p')!, a = p.querySelector('a')!, lead = p.firstChild!, tail = p.lastChild!;
    select(lead, 0, tail, 2); const across = record();
    select(a, 0, a, 2); const whole = record();
    const siteA = dock.querySelectorAll('p')[1].querySelector('a')!;
    select(siteA, 0, siteA, siteA.childNodes.length); const siteWhole = record();
    const fa = float.querySelector('a')!;
    select(fa, 0, fa, fa.childNodes.length); const floating = record();
    const anchors = [...dock.querySelectorAll('a'), fa];
    return { across, whole, siteWhole, floating, anchorTabindex: anchors.map(el => el.hasAttribute('tabindex')),
      anchorAttrs: anchors.map(el => ['href', 'target', 'rel'].map(name => el.getAttribute(name))) };
  });
  const located = (quote: string, file: string) => ({ quote, location: { renderer: 'markdown', file: { kind: 'filename', value: file } } });
  assert.deepEqual(result, {
    across: located('Intro Preview link t', 'review.md'), whole: located('Preview link', 'review.md'),
    siteWhole: located('Site link', 'review.md'), floating: located('Float link', 'float.md'),
    anchorTabindex: [false, false, false],
    anchorAttrs: [['https://example.invalid/page', '_blank', 'noopener noreferrer'], ['https://github.com/x', '_blank', 'noopener noreferrer'],
      ['https://example.invalid/page', '_blank', 'noopener noreferrer']],
  });
});

test('DSH 0.3 assistant file chips: both shapes, new tokens, vector-effect category icons and recursive labels', async t => {
  const result = await inDOMArg(t, { icons: iconsV3, katex: katexPost, oldX3: iconX3 }, ({ icons, katex, oldX3 }) => {
    const { $, select, read } = probe;
    const style = document.createElement('style');
    style.textContent = '.katex svg{width:14px;height:14px}';
    document.head.append(style);
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const fixture = (part: string) => Object.entries(katex).find(([key]) => key.includes(part))![1];
    const sqrt = fixture('\\sqrt');
    const codeButton = (label: string, icon: string, inner = label, attrs = ' tabindex="0"') =>
      `<code><button type="button" class="G5Nw3G_fileMention" title="src/${label}" aria-label="${label}"${attrs}>${icon}${inner}</button></code>`;
    const linkButton = (label: string, icon: string, inner = label, attrs = ' tabindex="0"', cls = 'G5Nw3G_fileMention G5Nw3G_fileLink') =>
      `<button type="button" class="${cls}" title="docs/${label}"${attrs}>${icon}${inner}</button>`;
    const results: Record<string, { quote: string; source: unknown } | null> = {};
    const check = (name: string, html: string, pick: (root: HTMLElement) => void) => {
      row.innerHTML = html; pick(row);
      const candidate = read();
      results[name] = candidate ? { quote: candidate.quote, source: candidate.source } : null;
    };
    const whole = (selector: string) => (root: HTMLElement) => {
      const button = root.querySelector(selector)!; select(button, 0, button, button.childNodes.length);
    };
    check('code before after', `<p>Lead ${codeButton('gateway.py', icons.code)} tail</p>`, root => {
      const p = root.querySelector('p')!; select(p.firstChild!, 0, p.lastChild!, p.lastChild!.textContent!.length);
    });
    check('code whole code element', `<p>${codeButton('gateway.py', icons.code)}</p>`, root => {
      const code = root.querySelector('code')!; select(code, 0, code, 1);
    });
    check('code label only', `<p>${codeButton('gateway.py', icons.code)}</p>`, root => {
      const button = root.querySelector('button')!; select(button, 1, button, 2);
    });
    check('code partial label', `<p>${codeButton('gateway.py', icons.code)}</p>`, root => {
      const text = root.querySelector('button')!.lastChild!; select(text, 0, text, 3);
    });
    check('code reverse', `<p>Lead ${codeButton('gateway.py', icons.code)} tail</p>`, root => {
      const p = root.querySelector('p')!; select(p.lastChild!, p.lastChild!.textContent!.length, p.firstChild!, 0);
    });
    check('code title not label', `<p><code><button type="button" class="G5Nw3G_fileMention" title="title text" aria-label="aria text" tabindex="0">${icons.paper}label text</button></code></p>`, root => whole('button')(root));
    check('code paper icon', `<p>${codeButton('INT-027', icons.paper)}</p>`, root => {
      const button = root.querySelector('button')!; select(button, 0, button, 2);
    });
    check('code folder icon', `<p>${codeButton('src/', icons.folder)}</p>`, root => {
      const button = root.querySelector('button')!; select(button, 0, button, 2);
    });
    check('code photo icon', `<p>${codeButton('image.png', icons.photo)}</p>`, root => {
      const button = root.querySelector('button')!; select(button, 0, button, 2);
    });
    check('code document icon', `<p>${codeButton('report.pdf', icons.document)}</p>`, root => {
      const button = root.querySelector('button')!; select(button, 0, button, 2);
    });
    check('link before after', `<p>Lead ${linkButton('INT-027', icons.paper)} tail</p>`, root => {
      const p = root.querySelector('p')!; select(p.firstChild!, 0, p.lastChild!, p.lastChild!.textContent!.length);
    });
    check('link whole', `<p>${linkButton('INT-027', icons.paper)}</p>`, root => whole('button')(root));
    check('link partial', `<p>${linkButton('INT-027', icons.paper)}</p>`, root => {
      const text = root.querySelector('button')!.lastChild!; select(text, 1, text, 4);
    });
    check('link reverse', `<p>Lead ${linkButton('INT-027', icons.paper)} tail</p>`, root => {
      const p = root.querySelector('p')!; select(p.lastChild!, p.lastChild!.textContent!.length, p.firstChild!, 0);
    });
    check('link class order', `<p>${linkButton('INT-027', icons.paper, 'INT-027', ' tabindex="0"', 'G5Nw3G_fileLink G5Nw3G_fileMention')}</p>`, root => whole('button')(root));
    check('link no tabindex', `<p>${linkButton('INT-027', icons.paper, 'INT-027', '')}</p>`, root => whole('button')(root));
    check('link nested grammar', `<p>${linkButton('Bold inner old snippet', icons.code, '<strong>Bold <em>inner</em></strong> <del>old</del> <code>snippet</code>')}</p>`, root => whole('button')(root));
    check('link br label', `<p>${linkButton('one', icons.paper, 'one<br>two')}</p>`, root => {
      const button = root.querySelector('button')!; select(button, 0, button, button.childNodes.length);
      results['link br label native'] = { quote: getSelection()!.toString(), source: {} };
    });
    check('link inline math label', `<p>${linkButton('Root x', icons.paper, `Root ${sqrt}`)}</p>`, root => whole('button')(root));
    row.innerHTML = `<ul><li>${linkButton('List', icons.paper)}</li></ul><table><tbody><tr><td>${linkButton('Table', icons.paper)}</td></tr></tbody></table><blockquote><p>${linkButton('Quote', icons.paper)}</p></blockquote><h4>${linkButton('Heading', icons.paper)}</h4>`;
    const contextButtons = [...row.querySelectorAll('ul button, table button, blockquote button, h4 button')];
    results.contexts = contextButtons.length === 4
      ? { quote: contextButtons.map(button => { select(button, 0, button, button.childNodes.length); return read()?.quote ?? 'null'; }).join('|'), source: {} }
      : null;
    check('old code chip', `<p>Lead <code><button type="button" class="_fileMention_1ypvv_85" title="t" aria-label="l">${oldX3}old.py</button></code> tail</p>`, root => {
      const p = root.querySelector('p')!; select(p.firstChild!, 0, p.lastChild!, p.lastChild!.textContent!.length);
    });
    check('old link chip with tabindex', `<p>Lead <button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t" tabindex="0">${oldX3}Old guide</button> tail</p>`, root => {
      const p = root.querySelector('p')!; select(p.firstChild!, 0, p.lastChild!, p.lastChild!.textContent!.length);
    });
    row.innerHTML = `<p>${codeButton('gateway.py', icons.code)}</p>`;
    const codeButtonEl = row.querySelector('button')!, codeSvg = codeButtonEl.querySelector('svg')!;
    const codeShape = { buttonClass: codeButtonEl.getAttribute('class'), tabindex: codeButtonEl.getAttribute('tabindex'),
      svgClass: codeSvg.getAttribute('class'), svgAttrs: [...codeSvg.attributes].map(attr => attr.name).sort(),
      pathAttrs: [...codeSvg.querySelector('path')!.attributes].map(attr => attr.name).sort(), vector: codeSvg.querySelector('path')!.getAttribute('vector-effect') };
    row.innerHTML = `<p>${linkButton('INT-027', icons.paper)}</p>`;
    const linkButtonEl = row.querySelector('button')!, linkSvg = linkButtonEl.querySelector('svg')!;
    const linkShape = { buttonClass: linkButtonEl.getAttribute('class'), tabindex: linkButtonEl.getAttribute('tabindex'),
      svgClass: linkSvg.getAttribute('class'), svgAttrs: [...linkSvg.attributes].map(attr => attr.name).sort(),
      pathAttrs: [...linkSvg.querySelector('path')!.attributes].map(attr => attr.name).sort(), vector: linkSvg.querySelector('path')!.getAttribute('vector-effect') };
    return { results, shapes: { code: codeShape, link: linkShape } };
  });
  const source = { messageId: 'm1', seq: 2.125 };
  const at = (quote: string) => ({ quote, source });
  assert.deepEqual(result.results, {
    'code before after': at('Lead gateway.py tail'), 'code whole code element': at('gateway.py'),
    'code label only': at('gateway.py'), 'code partial label': at('gat'), 'code reverse': at('Lead gateway.py tail'),
    'code title not label': at('label text'), 'code paper icon': at('INT-027'), 'code folder icon': at('src/'),
    'code photo icon': at('image.png'), 'code document icon': at('report.pdf'),
    'link before after': at('Lead INT-027 tail'), 'link whole': at('INT-027'), 'link partial': at('NT-'),
    'link reverse': at('Lead INT-027 tail'), 'link class order': at('INT-027'), 'link no tabindex': at('INT-027'),
    'link nested grammar': at('Bold inner old snippet'), 'link br label': at('one\ntwo'),
    'link br label native': { quote: 'one\ntwo', source: {} }, 'link inline math label': at('Root x'),
    contexts: { quote: 'List|Table|Quote|Heading', source: {} },
    'old code chip': at('Lead old.py tail'), 'old link chip with tabindex': at('Lead Old guide tail'),
  });
  const svgAttrs = ['aria-hidden', 'class', 'fill', 'height', 'stroke-width', 'viewBox', 'width', 'xmlns'];
  assert.deepEqual(result.shapes, {
    code: { buttonClass: 'G5Nw3G_fileMention', tabindex: '0', svgClass: 'G5Nw3G_linkIcon', svgAttrs,
      pathAttrs: ['d', 'stroke', 'vector-effect'], vector: 'non-scaling-stroke' },
    link: { buttonClass: 'G5Nw3G_fileMention G5Nw3G_fileLink', tabindex: '0', svgClass: 'G5Nw3G_linkIcon', svgAttrs,
      pathAttrs: ['d', 'stroke', 'vector-effect'], vector: 'non-scaling-stroke' },
  });
});

test('DSH 0.3 math scaffold: G5Nw3G_markdown root keeps prior SD-016 quotes and the old root stays accepted', async t => {
  const result = await inDOMArg(t, katexPost, k => {
    const { $, read, all, address } = probe;
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const md = $('#A-md [data-document-markdown]');
    address('A-md', 'docs/math-root.md');
    const fixture = (part: string) => Object.entries(k).find(([key]) => key.includes(part))![1];
    const x2 = fixture('x^2 | display=false'), display = fixture('x^2 | display=true');
    const root = (cls: string, inner: string) => `<div class="${cls}">${inner}</div>`;
    const cases: [string, string, string][] = [
      ['root newline', `<p>Before ${x2}</p>\n<p>After</p>`, 'Before x2\n\nAfter'],
      ['top inline newline', `<p>a ${x2} end</p>\n<p>b</p>`, 'a x2 end\n\nb'],
      ['blockquote newline', `<blockquote>\n<p>a ${x2}</p>\n<p>b</p>\n</blockquote>`, 'a x2\n\nb'],
      ['br', `<p>a<br>\n${x2} b</p>`, 'a\nx2 b'],
      ['loose list', `<ul><li>\n<p>a ${x2}</p>\n</li><li>\n<p>b</p>\n</li></ul>`, 'a x2\n\nb'],
      ['display', `<p>a</p>${display}<p>b</p>`, 'a\n\nx2\nb'],
    ];
    const math = cases.map(([name, inner, expected]) => {
      const old = root('_markdown_1ypvv_5', inner), next = root('G5Nw3G_markdown', inner);
      row.innerHTML = old; all(row); const oldAssistant = read();
      md.innerHTML = old; all(md); const oldMarkdown = read();
      row.innerHTML = next; all(row); const newAssistant = read();
      md.innerHTML = next; all(md); const newMarkdown = read();
      return { name, expected,
        oldAssistant: oldAssistant ? { quote: oldAssistant.quote, source: oldAssistant.source } : null,
        oldMarkdown: oldMarkdown ? { quote: oldMarkdown.quote, location: 'origin' in oldMarkdown.source ? oldMarkdown.source.location ?? null : null } : null,
        newAssistant: newAssistant ? { quote: newAssistant.quote, source: newAssistant.source } : null,
        newMarkdown: newMarkdown ? { quote: newMarkdown.quote, location: 'origin' in newMarkdown.source ? newMarkdown.source.location ?? null : null } : null };
    });
    const nonMath = [`<p>a</p>\n<p>b</p>`, `<p>a<br>\nb</p>`, `<ul><li>a</li><li>b</li></ul>`,
      `<table><tbody><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></tbody></table>`].map(inner => {
      const html = root('G5Nw3G_markdown', inner);
      row.innerHTML = html; all(row); const assistant = read()?.quote ?? null, assistantNative = getSelection()!.toString().trim();
      md.innerHTML = html; all(md); const markdown = read()?.quote ?? null, markdownNative = getSelection()!.toString();
      return { assistant, assistantNative, markdown, markdownNative };
    });
    return { math, nonMath };
  });
  for (const { name, expected, oldAssistant, oldMarkdown, newAssistant, newMarkdown } of result.math) {
    const assistant = { quote: expected, source: { messageId: 'm1', seq: 2.125 } };
    const markdown = { quote: expected, location: { renderer: 'markdown', file: { kind: 'filename', value: 'math-root.md' } } };
    assert.deepEqual(oldAssistant, assistant, `${name} old assistant`);
    assert.deepEqual(newAssistant, assistant, `${name} new assistant`);
    assert.deepEqual(oldMarkdown, markdown, `${name} old markdown`);
    assert.deepEqual(newMarkdown, markdown, `${name} new markdown`);
  }
  for (const pair of result.nonMath) {
    assert.equal(pair.assistant, pair.assistantNative);
    assert.equal(pair.markdown, pair.markdownNative);
    assert.ok(pair.markdown);
  }
});

test('DSH 0.3 geometry: new glyph/chip selections use the clipped text-slice anchor; unaffected selections keep visibleAnchor', async t => {
  const result = await inDOMArg(t, iconsV3, icons => {
    const { $, select, read, address } = probe;
    const style = document.createElement('style');
    style.textContent = 'a svg{vertical-align:top}';
    document.head.append(style);
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const md = $('#A-md [data-document-markdown]');
    address('A-md', 'docs/geometry.md');
    const unionOf = (range: Range, root: Element) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: node => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
      });
      const slice = document.createRange();
      let union: { left: number; top: number; right: number; bottom: number } | undefined;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node as Text;
        if (text.parentElement?.closest('svg')) continue;
        const from = text === range.startContainer ? range.startOffset : 0;
        const to = text === range.endContainer ? range.endOffset : text.length;
        if (from >= to) continue;
        slice.setStart(text, from); slice.setEnd(text, to);
        for (const r of slice.getClientRects()) {
          union = union
            ? { left: Math.min(union.left, r.left), top: Math.min(union.top, r.top), right: Math.max(union.right, r.right), bottom: Math.max(union.bottom, r.bottom) }
            : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
        }
      }
      return union;
    };
    const bigFallback = icons.fallback.replace('width="14" height="14"', 'width="80" height="80"');
    const bigPaper = icons.paper.replace('width="14" height="14"', 'width="80" height="80"');
    row.innerHTML = `<p id="arow"><span id="abefore">Lead </span><a href="https://example.invalid/big" tabindex="0" target="_blank" rel="noopener noreferrer">${bigFallback}Link</a><span id="atail"> tail</span></p>`;
    const abefore = $('#abefore').firstChild!, atail = $('#atail').firstChild!;
    select(abefore, 0, atail, atail.textContent!.length);
    const arange = getSelection()!.getRangeAt(0), assistant = read();
    const assistantExpected = unionOf(arange, row);
    const assistantGlyphHeight = $('#arow svg')!.getBoundingClientRect().height;
    const assistantAnchorHeight = assistant ? assistant.anchor.bottom - assistant.anchor.top : 0;
    md.innerHTML = `<div class="G5Nw3G_markdown"><p id="mrow"><span id="mbefore">See </span><a href="https://example.invalid/big">${bigFallback}Read</a></p></div>`;
    const mbefore = $('#mbefore').firstChild!, mlink = $('#mrow a')!.lastChild!;
    select(mbefore, 0, mlink, mlink.textContent!.length);
    const mrange = getSelection()!.getRangeAt(0), markdown = read();
    const markdownExpected = unionOf(mrange, md);
    row.innerHTML = `<p id="chip-row"><span id="chip-lead">Lead </span><button type="button" class="G5Nw3G_fileMention G5Nw3G_fileLink" title="INT-027" tabindex="0">${bigPaper}Chip</button><span id="chip-tail"> tail</span></p>`;
    select($('#chip-lead').firstChild!, 0, $('#chip-tail').firstChild!, 5);
    const chipRange = getSelection()!.getRangeAt(0), chip = read();
    const chipExpected = unionOf(chipRange, row);
    const chipRangeHeight = chipRange.getBoundingClientRect().height, chipAnchorHeight = chip ? chip.anchor.bottom - chip.anchor.top : 0;
    row.innerHTML = `<p id="plain">Plain words</p>`;
    const plainText = $('#plain').firstChild!;
    select(plainText, 0, plainText, 11);
    const plainCandidate = read(), plainRange = getSelection()!.getRangeAt(0).getBoundingClientRect();
    md.innerHTML = `<div class="G5Nw3G_markdown"><p id="plain-md">Plain words</p></div>`;
    const plainMdText = $('#plain-md').firstChild!;
    select(plainMdText, 0, plainMdText, 11);
    const plainMdCandidate = read(), plainMdRange = getSelection()!.getRangeAt(0).getBoundingClientRect();
    return {
      assistant: assistant ? { quote: assistant.quote, source: assistant.source, anchor: assistant.anchor } : null,
      assistantExpected, assistantGlyphHeight, assistantAnchorHeight,
      markdown: markdown ? { quote: markdown.quote, location: 'origin' in markdown.source ? markdown.source.location ?? null : null, anchor: markdown.anchor } : null,
      markdownExpected,
      chip: chip ? { quote: chip.quote, source: chip.source, anchor: chip.anchor } : null, chipExpected, chipRangeHeight, chipAnchorHeight,
      plain: plainCandidate ? { quote: plainCandidate.quote, anchor: plainCandidate.anchor,
        range: { left: plainRange.left, top: plainRange.top, right: plainRange.right, bottom: plainRange.bottom } } : null,
      plainMd: plainMdCandidate ? { quote: plainMdCandidate.quote, anchor: plainMdCandidate.anchor,
        range: { left: plainMdRange.left, top: plainMdRange.top, right: plainMdRange.right, bottom: plainMdRange.bottom } } : null,
    };
  });
  assert.ok(result.assistant && result.markdown && result.chip && result.plain && result.plainMd);
  assert.equal(result.assistant.quote, 'Lead Link tail');
  assert.deepEqual(result.assistant.anchor, result.assistantExpected);
  assert.deepEqual(result.assistant.source, { messageId: 'm1', seq: 2.125 });
  assert.equal(result.markdown.quote, 'See Read');
  assert.deepEqual(result.markdown.anchor, result.markdownExpected);
  assert.deepEqual(result.markdown.location, { renderer: 'markdown', file: { kind: 'filename', value: 'geometry.md' } });
  assert.equal(result.chip.quote, 'Lead Chip tail');
  assert.deepEqual(result.chip.anchor, result.chipExpected);
  assert.deepEqual(result.chip.source, { messageId: 'm1', seq: 2.125 });
  assert.ok(result.assistantGlyphHeight > result.assistantAnchorHeight,
    `new glyph height must not contribute to the text anchor: glyph=${result.assistantGlyphHeight} anchor=${result.assistantAnchorHeight}`);
  assert.ok(result.chipRangeHeight > result.chipAnchorHeight,
    `new chip icon height must not contribute to the text anchor: range=${result.chipRangeHeight} anchor=${result.chipAnchorHeight}`);
  assert.equal(result.plain.quote, 'Plain words');
  assert.deepEqual(result.plain.anchor, result.plain.range);
  assert.equal(result.plainMd.quote, 'Plain words');
  assert.deepEqual(result.plainMd.anchor, result.plainMd.range);
});

test('DSH 0.3 LinkIcon glyph allowlist fails closed for vector-effect variants and malformed glyphs', async t => {
  const result = await inDOMArg(t, { katex: katexPost }, ({ katex }) => {
    const { $, read, all, address } = probe;
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const md = $('#A-md [data-document-markdown]');
    address('A-md', 'docs/glyph-negative.md');
    const results: Record<string, string | null> = {};
    const check = (name: string, html: string) => {
      row.innerHTML = html; all(row); const assistant = read()?.quote ?? null;
      md.innerHTML = html; all(md); const markdown = read()?.quote ?? null;
      results[`assistant ${name}`] = assistant;
      results[`markdown ${name}`] = markdown;
    };
    const wrap = (inner: string) => `<p>Before ${inner} after</p>`;
    const anchor = (inner: string, attrs = ' tabindex="0" target="_blank" rel="noopener noreferrer"') =>
      `<a href="https://example.invalid/x"${attrs}>${inner}</a>`;
    const svg = (attrs = '', children = '<path vector-effect="non-scaling-stroke" d="M1 1H4" stroke="currentColor"></path>') =>
      `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.3"${attrs ? ` ${attrs}` : ''}>${children}</svg>`;
    const site = (attrs = '', pathAttrs = '') =>
      `<svg width="14" height="14" class="G5Nw3G_linkIcon" viewBox="-2 -2 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"${attrs ? ` ${attrs}` : ''}><path d="M8 1C4.13401 1 1 4.13401 1 8C1 11.866 4.13401 15 8 15C11.866 15 15 11.866 15 8C15 4.13401 11.866 1 8 1Z" fill="currentColor"${pathAttrs ? ` ${pathAttrs}` : ''}></path></svg>`;
    const img = '<img alt="preview" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">';
    check('glyph wrong vector value', wrap(anchor(svg('', '<path vector-effect="stroke" d="M1 1H4" stroke="currentColor"></path>'))));
    check('glyph empty vector value', wrap(anchor(svg('', '<path vector-effect="" d="M1 1H4" stroke="currentColor"></path>'))));
    check('glyph vector on svg', wrap(anchor(svg('vector-effect="non-scaling-stroke"'))));
    check('glyph vector on g', wrap(anchor(svg('', '<g vector-effect="non-scaling-stroke"><path vector-effect="non-scaling-stroke" d="M1 1H4" stroke="currentColor"></path></g>'))));
    for (const [name, shape] of [
      ['circle', '<circle cx="8" cy="8" r="5" vector-effect="non-scaling-stroke"></circle>'],
      ['ellipse', '<ellipse cx="8" cy="8" rx="6" ry="3" vector-effect="non-scaling-stroke"></ellipse>'],
      ['line', '<line x1="1" y1="1" x2="15" y2="15" vector-effect="non-scaling-stroke"></line>'],
      ['polyline', '<polyline points="1,1 8,8 15,1" vector-effect="non-scaling-stroke"></polyline>'],
      ['polygon', '<polygon points="8,1 15,15 1,15" vector-effect="non-scaling-stroke"></polygon>'],
      ['rect', '<rect x="1" y="1" width="14" height="14" vector-effect="non-scaling-stroke"></rect>'],
    ] as [string, string][]) check(`glyph vector on ${name}`, wrap(anchor(svg('', shape))));
    for (const [name, attrs] of [
      ['svg role', 'role="img"'], ['svg tabindex', 'tabindex="0"'], ['svg style', 'style="color:red"'],
      ['svg focusable', 'focusable="false"'], ['svg event', 'onclick="void 0"'],
    ]) check(`glyph ${name}`, wrap(anchor(svg(attrs))));
    for (const [name, pathAttrs] of [
      ['path role', 'role="img"'], ['path tabindex', 'tabindex="0"'], ['path style', 'style="color:red"'],
      ['path focusable', 'focusable="false"'], ['path class', 'class="x"'], ['path event', 'onclick="void 0"'],
    ]) check(`glyph ${name}`, wrap(anchor(svg('', `<path vector-effect="non-scaling-stroke" d="M1 1H4" stroke="currentColor" ${pathAttrs}></path>`))));
    check('glyph site extra svg attr', wrap(anchor(site('role="img"'))));
    check('glyph site extra path attr', wrap(anchor(site('', 'opacity="0.5"'))));
    check('glyph site missing aria-hidden', wrap(anchor(site().replace(' aria-hidden="true"', ''))));
    check('glyph site aria-hidden false', wrap(anchor(site().replace('aria-hidden="true"', 'aria-hidden="false"'))));
    check('glyph missing aria-hidden', wrap(anchor(svg().replace(' aria-hidden="true"', ''))));
    check('glyph aria-hidden false', wrap(anchor(svg().replace('aria-hidden="true"', 'aria-hidden="false"'))));
    check('glyph not leading text', wrap(anchor('Text' + svg())));
    check('glyph leading whitespace', wrap(anchor('\n' + svg())));
    check('glyph not leading element', wrap(anchor('<b>Before</b>' + svg())));
    check('glyph not direct child', wrap(anchor('<span>' + svg() + '</span>Link')));
    check('glyph missing href', wrap('<a tabindex="0">' + svg() + 'Link</a>'));
    check('glyph outside anchor', wrap(svg()));
    check('glyph inside span', wrap('<span>' + svg() + '</span>'));
    check('glyph inside button', wrap('<button type="button">' + svg() + 'label</button>'));
    check('glyph mixed other svg', wrap(anchor(svg()) + '<svg width="14" height="14"><path d="M0 0H4"></path></svg>'));
    check('glyph mixed aria-hidden', wrap(anchor(svg()) + '<span aria-hidden="true">hidden</span>'));
    for (const [name, children] of [
      ['use', '<use href="#x"></use>'], ['title', '<title>icon</title>'], ['image', '<image href="x"></image>'],
      ['foreignObject', '<foreignObject><div>foreign</div></foreignObject>'], ['text', '<text>icon</text>'],
      ['script', '<script>void 0</script>'], ['style', '<style>path{fill:red}</style>'], ['defs', '<defs><path d="M0 0"></path></defs>'],
      ['nested svg', '<svg><path d="M0 0"></path></svg>'], ['nested g', '<g><g><path d="M1 1H4"></path></g></g>'],
      ['nonempty text', 'icon<path d="M0 0H4"></path>'], ['whitespace text', ' <path d="M0 0H4"></path>'],
      ['shape text', '<path d="M0 0H4">icon</path>'], ['group text', '<g><text>x</text></g>'],
    ] as [string, string][]) check(`glyph child ${name}`, wrap(anchor(svg('', children))));
    check('glyph nested control', wrap(anchor(svg() + '<button type="button">Copy</button>')));
    check('glyph image-only link', wrap('<a href="https://example.invalid/img">' + img + '</a>'));
    check('glyph anchor image with glyph', wrap(anchor(svg() + img + 'After')));
    for (const [name, html] of [
      ['hidden wrapper', `<span hidden>${anchor(svg())}</span>`],
      ['aria-hidden wrapper', `<span aria-hidden="true">${anchor(svg())}</span>`],
      ['opacity wrapper', `<span style="opacity:0">${anchor(svg())}</span>`],
      ['user-select wrapper', `<span style="user-select:none">${anchor(svg())}</span>`],
    ]) check(`glyph ${name}`, wrap(html));
    const fixture = (part: string) => Object.entries(katex).find(([key]) => key.includes(part))![1];
    const sqrt = fixture('\\sqrt');
    const mutated = (base: string, fn: (host: HTMLElement) => void) => {
      const host = document.createElement('div'); host.innerHTML = base; fn(host); return host.innerHTML;
    };
    check('math svg path vector-effect', mutated(wrap(sqrt), h => h.querySelector('.katex-html svg path')!.setAttribute('vector-effect', 'non-scaling-stroke')));
    check('math svg vector-effect', mutated(wrap(sqrt), h => h.querySelector('.katex-html svg')!.setAttribute('vector-effect', 'non-scaling-stroke')));
    return results;
  });
  assert.ok(Object.keys(result).length > 100);
  assert.deepEqual(Object.keys(result).map(name => [name, result[name]]).filter(([, quote]) => quote !== null), []);
});

test('DSH 0.3 file-chip allowlist fails closed for mixed tokens, tabindex, icons and malformed shapes', async t => {
  const result = await inDOMArg(t, { icons: iconsV3, katex: katexPost, oldX3: iconX3 }, ({ icons, katex, oldX3 }) => {
    const { $, select, read, all, address } = probe;
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const md = $('#A-md [data-document-markdown]');
    address('A-md', 'docs/chip-negative.md');
    const fixture = (part: string) => Object.entries(katex).find(([key]) => key.includes(part))![1];
    const display = fixture('x^2 | display=true'), sqrt = fixture('\\sqrt');
    const results: Record<string, string | null> = {};
    const check = (name: string, html: string) => {
      row.innerHTML = html; all(row); const assistant = read()?.quote ?? null;
      md.innerHTML = html; all(md); const markdown = read()?.quote ?? null;
      results[`assistant ${name}`] = assistant;
      results[`markdown ${name}`] = markdown;
    };
    const wrap = (inner: string) => `<p>Before ${inner} after</p>`;
    const img = '<img alt="preview" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">';
    const newCode = `<code><button type="button" class="G5Nw3G_fileMention" title="t" aria-label="l" tabindex="0">${icons.code}label</button></code>`;
    const newLink = `<button type="button" class="G5Nw3G_fileMention G5Nw3G_fileLink" title="t" tabindex="0">${icons.paper}label</button>`;
    const oldCode = `<code><button type="button" class="_fileMention_1ypvv_85" title="t" aria-label="l">${oldX3}label</button></code>`;
    const oldLink = `<button type="button" class="_fileMention_1ypvv_85 _fileLink_1ypvv_59" title="t">${oldX3}label</button>`;
    const mutate = (base: string, fn: (host: HTMLElement) => void) => {
      const host = document.createElement('div'); host.innerHTML = base; fn(host); return host.innerHTML;
    };
    const addChip = (name: string, base: string, fn: (host: HTMLElement) => void) => check(`chip ${name}`, wrap(mutate(base, fn)));
    const button = (host: HTMLElement) => host.querySelector('button')!;
    const icon = (host: HTMLElement) => host.querySelector('button svg')!;
    addChip('code mixed old class new icon', newCode, h => button(h).setAttribute('class', '_fileMention_1ypvv_85'));
    addChip('code mixed new class old icon', newCode, h => icon(h).setAttribute('class', '_linkIcon_1ypvv_94'));
    addChip('link mixed old mention new link', newLink, h => button(h).setAttribute('class', '_fileMention_1ypvv_85 G5Nw3G_fileLink'));
    addChip('link mixed new mention old link', newLink, h => button(h).setAttribute('class', 'G5Nw3G_fileMention _fileLink_1ypvv_59'));
    addChip('link old class new icon', oldLink, h => icon(h).setAttribute('class', 'G5Nw3G_linkIcon'));
    addChip('link new class old icon', newLink, h => icon(h).setAttribute('class', '_linkIcon_1ypvv_94'));
    addChip('old code vector icon', oldCode, h => [...h.querySelectorAll('button svg path')].forEach(p => p.setAttribute('vector-effect', 'non-scaling-stroke')));
    addChip('old link vector icon', oldLink, h => [...h.querySelectorAll('button svg path')].forEach(p => p.setAttribute('vector-effect', 'non-scaling-stroke')));
    for (const [name, cls] of [
      ['code extra token', 'G5Nw3G_fileMention extra'], ['code duplicate token', 'G5Nw3G_fileMention G5Nw3G_fileMention'],
      ['code wrong token', 'G5Nw3G_fileMention2'], ['link extra token', 'G5Nw3G_fileMention G5Nw3G_fileLink extra'],
      ['link duplicate token', 'G5Nw3G_fileMention G5Nw3G_fileLink G5Nw3G_fileMention'], ['link missing mention', 'G5Nw3G_fileLink'],
      ['link missing link', 'G5Nw3G_fileMention'], ['link wrong token', 'G5Nw3G_fileMention G5Nw3G_fileLink2'],
      ['link old pair plus new mention', 'G5Nw3G_fileMention _fileMention_1ypvv_85 _fileLink_1ypvv_59'],
    ] as [string, string][]) addChip(name, name.startsWith('code') ? newCode : newLink, h => button(h).setAttribute('class', cls));
    addChip('code missing class', newCode, h => button(h).removeAttribute('class'));
    addChip('link missing class', newLink, h => button(h).removeAttribute('class'));
    for (const [label, cls] of [['wrong', 'G5Nw3G_linkIcon2'], ['old', '_linkIcon_1ypvv_94']] as [string, string][]) {
      addChip(`code icon ${label} class`, newCode, h => icon(h).setAttribute('class', cls));
      addChip(`link icon ${label} class`, newLink, h => icon(h).setAttribute('class', cls));
    }
    addChip('code icon missing class', newCode, h => icon(h).removeAttribute('class'));
    addChip('link icon missing class', newLink, h => icon(h).removeAttribute('class'));
    addChip('code icon missing', newCode, h => button(h).removeChild(icon(h)));
    addChip('link icon missing', newLink, h => button(h).removeChild(icon(h)));
    for (const [name, base] of [['code', newCode], ['link', newLink]] as [string, string][]) {
      addChip(`${name} icon wrapped`, base, h => {
        const btn = button(h), svg = icon(h), span = document.createElement('span');
        span.appendChild(svg); btn.insertBefore(span, btn.firstChild);
      });
      addChip(`${name} icon non-leading text`, base, h => button(h).insertBefore(document.createTextNode('x'), icon(h)));
      addChip(`${name} icon missing aria-hidden`, base, h => icon(h).removeAttribute('aria-hidden'));
      addChip(`${name} icon aria-hidden false`, base, h => icon(h).setAttribute('aria-hidden', 'false'));
      addChip(`${name} icon vector on svg`, base, h => icon(h).setAttribute('vector-effect', 'non-scaling-stroke'));
      addChip(`${name} icon vector on g`, base, h => {
        const svg = icon(h), g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('vector-effect', 'non-scaling-stroke');
        while (svg.firstChild) g.appendChild(svg.firstChild);
        svg.appendChild(g);
      });
    }
    for (const [name, attr, value] of [
      ['role', 'role', 'img'], ['tabindex', 'tabindex', '0'], ['style', 'style', 'color:red'],
      ['event', 'onclick', 'void 0'], ['extra', 'focusable', 'false'],
    ] as [string, string, string][]) {
      addChip(`code icon ${name}`, newCode, h => icon(h).setAttribute(attr, value));
    }
    for (const [name, attr, value] of [
      ['role', 'role', 'img'], ['style', 'style', 'color:red'], ['extra', 'focusable', 'false'],
    ] as [string, string, string][]) addChip(`link icon ${name}`, newLink, h => icon(h).setAttribute(attr, value));
    for (const shape of ['circle', 'ellipse', 'line', 'polyline', 'polygon', 'rect']) {
      for (const [name, base] of [['code', newCode], ['link', newLink]] as [string, string][]) {
        addChip(`${name} icon vector on ${shape}`, base, h => {
          const svg = icon(h); svg.replaceChildren();
          const child = document.createElementNS('http://www.w3.org/2000/svg', shape);
          child.setAttribute('vector-effect', 'non-scaling-stroke');
          svg.appendChild(child);
        });
      }
    }
    for (const [name, value] of [['wrong value', 'stroke'], ['empty value', '']] as [string, string][]) {
      addChip(`code icon vector ${name}`, newCode, h => h.querySelector('button svg path')!.setAttribute('vector-effect', value));
    }
    addChip('link icon vector wrong value', newLink, h => h.querySelector('button svg path')!.setAttribute('vector-effect', 'stroke'));
    addChip('code icon vector path extra attr', newCode, h => h.querySelector('button svg path')!.setAttribute('focusable', 'false'));
    for (const tag of ['use', 'title', 'style', 'script', 'foreignObject']) {
      addChip(`code icon child ${tag}`, newCode, h => {
        const child = document.createElementNS('http://www.w3.org/2000/svg', tag);
        if (tag === 'use') child.setAttribute('href', '#x');
        if (tag === 'foreignObject') child.textContent = 'foreign';
        icon(h).appendChild(child);
      });
    }
    addChip('code icon text child', newCode, h => icon(h).appendChild(document.createTextNode('x')));
    addChip('code icon nested svg', newCode, h => icon(h).appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg')));
    addChip('code icon path text child', newCode, h => h.querySelector('button svg path')!.appendChild(document.createTextNode('x')));
    for (const [label, value] of [['tabindex 1', '1'], ['tabindex negative', '-1'], ['tabindex empty', ''],
      ['tabindex zero-padded', '00'], ['tabindex spaced', '0 0']] as [string, string][]) {
      addChip(`code ${label}`, newCode, h => button(h).setAttribute('tabindex', value));
      addChip(`link ${label}`, newLink, h => button(h).setAttribute('tabindex', value));
    }
    addChip('old code tabindex wrong', oldCode, h => button(h).setAttribute('tabindex', '1'));
    addChip('old link tabindex wrong', oldLink, h => button(h).setAttribute('tabindex', '1'));
    for (const [name, attr, value] of [
      ['code button extra style', 'style', 'color:red'], ['code button extra role', 'role', 'button'],
      ['code button extra event', 'onclick', 'void 0'], ['code button extra ref', 'data-ref-chip', 'file'],
      ['code button extra id', 'id', 'x'],
    ] as [string, string, string][]) addChip(name, newCode, h => button(h).setAttribute(attr, value));
    for (const [name, attr, value] of [
      ['link button extra aria-label', 'aria-label', 'label'], ['link button extra id', 'id', 'x'],
      ['link button extra ref', 'data-ref-chip', 'file'], ['link button extra style', 'style', 'color:red'],
    ] as [string, string, string][]) addChip(name, newLink, h => button(h).setAttribute(attr, value));
    for (const [name, base, attr] of [
      ['code button missing title', newCode, 'title'], ['code button missing aria-label', newCode, 'aria-label'],
      ['code button missing type', newCode, 'type'], ['link button missing title', newLink, 'title'],
      ['link button missing type', newLink, 'type'],
    ] as [string, string, string][]) addChip(name, base, h => button(h).removeAttribute(attr));
    addChip('code button empty title', newCode, h => button(h).setAttribute('title', ''));
    addChip('code button empty aria-label', newCode, h => button(h).setAttribute('aria-label', ''));
    addChip('code button wrong type', newCode, h => button(h).setAttribute('type', 'submit'));
    addChip('link button empty title', newLink, h => button(h).setAttribute('title', ''));
    addChip('link button wrong type', newLink, h => button(h).setAttribute('type', 'submit'));
    addChip('code wrapper attrs', newCode, h => h.querySelector('code')!.setAttribute('data-x', '1'));
    addChip('code wrapper extra text', newCode, h => h.querySelector('code')!.appendChild(document.createTextNode(' ')));
    addChip('code wrapper extra element', newCode, h => h.querySelector('code')!.appendChild(document.createElement('span')));
    addChip('code wrapper extra comment', newCode, h => h.querySelector('code')!.appendChild(document.createComment('x')));
    addChip('link inside code', newLink, h => {
      const btn = button(h), code = document.createElement('code');
      btn.replaceWith(code); code.appendChild(btn);
    });
    addChip('code button wrapped in span', newCode, h => {
      const btn = button(h), span = document.createElement('span');
      btn.replaceWith(span); span.appendChild(btn);
    });
    addChip('code label strong', newCode, h => {
      const btn = button(h); btn.removeChild(btn.lastChild!);
      const strong = document.createElement('strong'); strong.textContent = 'label'; btn.appendChild(strong);
    });
    addChip('code label img', newCode, h => {
      const btn = button(h); btn.removeChild(btn.lastChild!);
      const el = document.createElement('img'); el.alt = 'x'; btn.appendChild(el);
    });
    addChip('code label empty', newCode, h => { button(h).lastChild!.textContent = ''; });
    addChip('code label whitespace', newCode, h => { button(h).lastChild!.textContent = ' '; });
    addChip('code missing label', newCode, h => button(h).removeChild(button(h).lastChild!));
    const labelMut = (name: string, fn: (btn: Element) => void) => addChip(`link label ${name}`, newLink, h => fn(button(h)));
    labelMut('span', btn => { btn.removeChild(btn.lastChild!); const el = document.createElement('span'); el.textContent = 'label'; btn.appendChild(el); });
    labelMut('u', btn => { btn.removeChild(btn.lastChild!); const el = document.createElement('u'); el.textContent = 'label'; btn.appendChild(el); });
    labelMut('img', btn => { btn.removeChild(btn.lastChild!); const el = document.createElement('img'); el.alt = 'x'; btn.appendChild(el); });
    labelMut('a', btn => { btn.removeChild(btn.lastChild!); const el = document.createElement('a'); el.href = 'https://example.invalid'; el.textContent = 'label'; btn.appendChild(el); });
    labelMut('nested button', btn => { btn.removeChild(btn.lastChild!); const el = document.createElement('button'); el.type = 'button'; el.textContent = 'label'; btn.appendChild(el); });
    labelMut('input', btn => { btn.removeChild(btn.lastChild!); btn.appendChild(document.createElement('input')); });
    labelMut('svg', btn => { btn.removeChild(btn.lastChild!); btn.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg')); });
    labelMut('strong attr', btn => {
      btn.removeChild(btn.lastChild!); const el = document.createElement('strong'); el.className = 'x'; el.textContent = 'label'; btn.appendChild(el);
    });
    labelMut('strong nested a', btn => {
      btn.removeChild(btn.lastChild!); const el = document.createElement('strong'), a = document.createElement('a');
      a.href = 'https://example.invalid'; a.textContent = 'label'; el.appendChild(a); btn.appendChild(el);
    });
    labelMut('code attr', btn => {
      btn.removeChild(btn.lastChild!); const el = document.createElement('code'); el.className = 'x'; el.textContent = 'label'; btn.appendChild(el);
    });
    labelMut('code element child', btn => {
      btn.removeChild(btn.lastChild!); const el = document.createElement('code'), strong = document.createElement('strong');
      strong.textContent = 'label'; el.appendChild(strong); btn.appendChild(el);
    });
    labelMut('br attr', btn => {
      btn.removeChild(btn.lastChild!); const el = document.createElement('br'); el.className = 'x'; btn.append('label', el);
    });
    labelMut('del attr', btn => {
      btn.removeChild(btn.lastChild!); const el = document.createElement('del'); el.className = 'x'; el.textContent = 'label'; btn.appendChild(el);
    });
    labelMut('comment', btn => btn.appendChild(document.createComment('x')));
    labelMut('katex display', btn => { btn.removeChild(btn.lastChild!); btn.insertAdjacentHTML('beforeend', `label${display}`); });
    labelMut('malformed katex', btn => {
      btn.removeChild(btn.lastChild!);
      btn.insertAdjacentHTML('beforeend', `label${sqrt.replace('</span><span class="katex-html"', ' <!--x--><span class="katex-html"')}`);
    });
    labelMut('strong malformed katex', btn => {
      btn.removeChild(btn.lastChild!);
      btn.insertAdjacentHTML('beforeend', `label<strong>${sqrt.replace('class="katex"', 'class="katex extra"')}</strong>`);
    });
    labelMut('whitespace', btn => { btn.lastChild!.textContent = ' '; });
    labelMut('empty', btn => { btn.lastChild!.textContent = ''; });
    labelMut('missing', btn => btn.removeChild(btn.lastChild!));
    check('chip image chip', wrap(`<button type="button" class="G5Nw3G_fileMention G5Nw3G_fileLink" title="t" tabindex="0">${icons.paper}${img}</button>`));
    check('chip button image only', wrap(`<button type="button" class="G5Nw3G_fileMention G5Nw3G_fileLink" title="t" tabindex="0">${img}</button>`));
    check('chip ordinary button', wrap('<button type="button">Plain</button>'));
    check('chip code toolbar copy', `<div data-code-block-banner><button type="button" class="G5Nw3G_fileMention G5Nw3G_fileLink" title="t" tabindex="0">${icons.paper}Copy</button></div><pre><code>code</code></pre>`);
    check('chip reference chip', wrap(`<span data-ref-chip="file">${newLink}</span>`));
    check('chip form ancestor', wrap(`<form>${newLink}</form>`));
    check('chip mixed other svg', wrap(`${newLink}<svg width="14" height="14"><path d="M0 0H4"></path></svg>`));
    check('chip mixed aria-hidden', wrap(`${newLink}<span aria-hidden="true">hidden</span>`));
    for (const [name, html] of [
      ['hidden wrapper', `<span hidden>${newLink}</span>`],
      ['aria-hidden wrapper', `<span aria-hidden="true">${newLink}</span>`],
      ['opacity wrapper', `<span style="opacity:0">${newLink}</span>`],
    ] as [string, string][]) check(`chip ${name}`, wrap(html));
    row.innerHTML = wrap(`<code><button type="button" class="G5Nw3G_fileMention" title="t" aria-label="l" tabindex="0">${icons.code}gateway.py</button></code>`);
    const codeButton = row.querySelector('button')!;
    select(codeButton, 0, codeButton, 1); results['assistant code icon-only selection'] = read()?.quote ?? null;
    const codeText = codeButton.lastChild!;
    const collapsed = getSelection()!; collapsed.setBaseAndExtent(codeText, 0, codeText, 0);
    results['assistant code collapsed selection'] = read()?.quote ?? null;
    getSelection()!.removeAllRanges(); results['assistant code empty selection'] = read()?.quote ?? null;
    row.innerHTML = wrap(`<button type="button" class="G5Nw3G_fileMention G5Nw3G_fileLink" title="t" tabindex="0">${icons.paper}INT-027</button>`);
    const linkButton = row.querySelector('button')!;
    select(linkButton, 0, linkButton, 1); results['assistant link icon-only selection'] = read()?.quote ?? null;
    const linkIcon = linkButton.querySelector('svg')!;
    select(linkIcon, 0, linkIcon, 1); results['assistant link icon shape selection'] = read()?.quote ?? null;
    row.innerHTML = wrap(`<a href="https://example.invalid/blank" tabindex="0">${icons.fallback}   </a>`);
    const blankA = row.querySelector('a')!; all(blankA);
    results['assistant blank glyph selection'] = read()?.quote ?? null;
    row.innerHTML = wrap(`<a href="https://example.invalid/icon" tabindex="0">${icons.fallback}Link</a>`);
    const iconA = row.querySelector('a')!; select(iconA, 0, iconA, 1);
    results['assistant glyph icon-only selection'] = read()?.quote ?? null;
    row.innerHTML = wrap(newCode);
    row.querySelector('button')!.appendChild(document.createTextNode('x'));
    all(row); results['assistant live code label extra text node'] = read()?.quote ?? null;
    return results;
  });
  assert.ok(Object.keys(result).length > 250);
  assert.deepEqual(Object.keys(result).map(name => [name, result[name]]).filter(([, quote]) => quote !== null), []);
});

test('DSH 0.3 glyph, chip and math tolerance stays scoped to assistant rows and sidebar Markdown', async t => {
  const result = await inDOMArg(t, { icons: iconsV3, katex: katexPost }, ({ icons, katex }) => {
    const { $, select, read, all, rendered, address } = probe;
    const quote = () => read()?.quote ?? null;
    const pick = (el: Element) => {
      select(el, 0, el, el.childNodes.length);
      return quote();
    };
    const row = $('[data-conversation-session=A] [data-chat-flow-kind]');
    const md = $('#A-md [data-document-markdown]');
    address('A-md', 'docs/scope.md');
    const fixture = (part: string) => Object.entries(katex).find(([key]) => key.includes(part))![1];
    const x2 = fixture('x^2 | display=false');
    const assistantLink = (text: string) => `<a href="https://example.invalid/scope" tabindex="0" target="_blank" rel="noopener noreferrer">${icons.fallback}${text}</a>`;
    const previewLink = (text: string) => `<a href="https://example.invalid/scope" target="_blank" rel="noopener noreferrer">${icons.fallback}${text}</a>`;
    const newCode = `<code><button type="button" class="G5Nw3G_fileMention" title="t" aria-label="l" tabindex="0">${icons.code}label</button></code>`;
    const newLink = `<button type="button" class="G5Nw3G_fileMention G5Nw3G_fileLink" title="t" tabindex="0">${icons.paper}label</button>`;
    const results: Record<string, string | null> = {};
    md.innerHTML = `<p>${newCode}</p>`; all(md); results['sidebar synthetic code chip'] = quote();
    md.innerHTML = `<p>${newLink}</p>`; all(md); results['sidebar synthetic link chip'] = quote();
    row.innerHTML = `<p>${assistantLink('Tool link')} ${newLink} ${x2}</p>`;
    row.dataset.chatFlowKind = 'tool-call'; all(row); results['tool-call surface'] = quote();
    row.dataset.chatFlowKind = 'assistant-step';
    const userRow = document.createElement('div');
    userRow.setAttribute('data-chat-flow-kind', 'user-step'); userRow.setAttribute('data-chat-node-key', 'done');
    userRow.innerHTML = `<p>${assistantLink('User link')} ${newLink} ${x2}</p>`;
    $('[data-conversation-session=A]').appendChild(userRow);
    all(userRow); results['user-row surface'] = quote(); userRow.remove();
    const main = $('main');
    main.insertAdjacentHTML('beforeend', `<div id="unowned-03"><p>${assistantLink('Unowned link')} ${newLink} ${x2}</p></div>`);
    all($('#unowned-03')); results['unowned surface'] = quote(); $('#unowned-03').remove();
    md.innerHTML = `<div data-inline-comments-ui><p>${previewLink('Plugin link')} ${newCode} ${x2}</p></div>`;
    all(md); results['plugin UI surface'] = quote();
    md.innerHTML = `<p>${previewLink('Markdown link')}</p>`;
    const owner = $('#A-md [data-document-preview]');
    owner.dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/html';
    all(md); results['rendered HTML surface'] = quote();
    owner.dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown';
    const plain = $('#plain [data-textpreview-plain]');
    plain.innerHTML = `<pre data-textpreview-page="1"><div data-textpreview-line="1">${previewLink('Plain link')} ${newCode} ${x2}\n</div></pre>`;
    address('plain', 'data/scope.txt');
    all(plain); results['plain surface'] = quote();
    const code = $('#code code');
    code.innerHTML = `<span class="line">${previewLink('Code link')} ${newCode} ${x2}</span>\n`;
    address('code', 'src/scope.ts');
    all(code); results['code surface'] = quote();
    const pageContent = `<span role="presentation">${previewLink('PDF link')} ${newLink} ${x2}</span>`;
    const pdf = rendered('pdf', [pageContent]);
    all(pdf.root); results['pdf surface'] = quote();
    const office = rendered('office', [pageContent], 'A-float');
    all(office.root); results['office surface'] = quote();
    return { results, pdfPages: pdf.pages.length, officePages: office.pages.length };
  });
  assert.equal(result.pdfPages, 1);
  assert.equal(result.officePages, 1);
  assert.ok(Object.keys(result.results).length >= 9);
  assert.deepEqual(Object.keys(result.results).map(name => [name, result.results[name]]).filter(([, quote]) => quote !== null), []);
});

test('DSH 0.3 PDF/Office PreviewFrame content wrapper: old direct-body and wrapped shapes stay positive', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, rendered, select, read } = probe;
    const content = (text: string) => `<span role="presentation">${text}</span>`;
    const slot = (name: string) => {
      const el = document.createElement('div');
      el.dataset.slot = name;
      el.style.display = 'contents';
      return el;
    };
    const wrapBody = (id: string) => {
      const owner = $(`#${id} [data-document-preview]`);
      const body = owner.querySelector('[data-textpreview-body]')!;
      const wrapper = document.createElement('div');
      wrapper.className = 'dhJKeW_content';
      wrapper.dataset.textpreviewContent = 'true';
      body.replaceWith(wrapper);
      wrapper.appendChild(body);
      return wrapper;
    };
    const measure = (p: any) => {
      const text = p.glyphs[0].firstChild!;
      select(text, 0, text, text.textContent!.length);
      const candidate = read();
      const glyph = document.createRange();
      glyph.selectNodeContents(text);
      const rect = glyph.getBoundingClientRect();
      const surface = p.layers[0].closest('[data-document-zoom-surface]')!.getBoundingClientRect();
      const port = p.port.getBoundingClientRect();
      const expected = { left: Math.max(rect.left, surface.left, port.left), top: Math.max(rect.top, surface.top, port.top),
        right: Math.min(rect.right, surface.right, port.right), bottom: Math.min(rect.bottom, surface.bottom, port.bottom) };
      return {
        candidate: candidate ? { quote: candidate.quote, source: candidate.source, anchor: candidate.anchor,
          pdfPages: candidate.pdf ? candidate.pdf.pages.length : 0 } : null,
        expected,
        pages: p.pages.length, layers: p.layers.length,
        sentinels: p.root.querySelectorAll('.endOfContent').length,
      };
    };
    const oldPdf = measure(rendered('pdf', [content('second phrase')]));
    const oldOffice = measure(rendered('office', [content('converted passage')]));
    const wrapper = wrapBody('A-md');
    const owner = $('#A-md [data-document-preview]');
    const wrapperFacts = { count: owner.querySelectorAll('[data-textpreview-content]').length,
      bodyDirect: wrapper.firstElementChild?.hasAttribute('data-textpreview-body') ?? false,
      htmlDiv: wrapper.namespaceURI === 'http://www.w3.org/1999/xhtml' && wrapper.localName === 'div',
      marked: wrapper.hasAttribute('data-textpreview-content') };
    const newPdf = measure(rendered('pdf', [content('second phrase')]));
    const pdf = rendered('pdf', [content('second phrase')]);
    const pdfSlot = slot('sidebar.right.tab.document');
    pdf.body.appendChild(pdfSlot); pdfSlot.appendChild(pdf.frame);
    const pdfSlotPick = measure(pdf);
    const newOffice = measure(rendered('office', [content('converted passage')]));
    const office = rendered('office', [content('converted passage')]);
    const container = office.frame.parentElement!, outer = slot('sidebar.right.tab.document'), inner = slot('sidebar.right.tab.document.office.pdf');
    office.body.appendChild(outer); outer.appendChild(container); container.appendChild(inner); inner.appendChild(office.frame);
    const officeSlotPick = measure(office);
    const officeFloat = (() => {
      const floatOwner = $('#A-float [data-document-preview]');
      const body = floatOwner.querySelector('[data-textpreview-body]')!;
      const contentWrapper = document.createElement('div');
      contentWrapper.dataset.textpreviewContent = 'true';
      body.replaceWith(contentWrapper); contentWrapper.appendChild(body);
      return measure(rendered('office', [content('converted passage')], 'A-float'));
    })();
    return { oldPdf, oldOffice, newPdf, newOffice, pdfSlotPick, officeSlotPick, officeFloat, wrapperFacts };
  });
  const pdf = { renderer: 'pdf', file: { kind: 'filename', value: 'report.pdf' } };
  const office = { renderer: 'office', file: { kind: 'filename', value: 'report.docx' } };
  assert.deepEqual(result.wrapperFacts, { count: 1, bodyDirect: true, htmlDiv: true, marked: true });
  for (const [name, measured, quote, location] of [
    ['old pdf', result.oldPdf, 'second phrase', pdf],
    ['old office', result.oldOffice, 'converted passage', office],
    ['new pdf', result.newPdf, 'second phrase', pdf],
    ['new office', result.newOffice, 'converted passage', office],
    ['pdf slot', result.pdfSlotPick, 'second phrase', pdf],
    ['office slot', result.officeSlotPick, 'converted passage', office],
    ['office float', result.officeFloat, 'converted passage', office],
  ] as const) {
    assert.ok(measured.candidate, name);
    assert.equal(measured.candidate.quote, quote, name);
    assert.deepEqual(measured.candidate.source, { origin: 'sidebar', location }, name);
    assert.equal(measured.candidate.pdfPages, 1, `${name} pdf pages`);
    assert.deepEqual(measured.candidate.anchor, measured.expected, `${name} anchor`);
    assert.equal(measured.pages, 1, `${name} pages`);
    assert.equal(measured.layers, 1, `${name} layers`);
    assert.equal(measured.sentinels, 1, `${name} sentinels`);
  }
});

test('DSH 0.3 PDF/Office PreviewFrame content wrapper rejects malformed, multiple, nested and foreign structures', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, rendered, select, read } = probe;
    const content = (text: string) => `<span role="presentation">${text}</span>`;
    const baseline = $('#A-md [data-document-preview]').cloneNode(true) as HTMLElement;
    const reset = () => $('#A-md [data-document-preview]').replaceWith(baseline.cloneNode(true));
    const wrap = (p: any, attrs = '') => {
      const wrapper = document.createElement('div');
      wrapper.className = 'dhJKeW_content';
      wrapper.dataset.textpreviewContent = 'true';
      if (attrs) wrapper.setAttribute(attrs, '');
      p.body.replaceWith(wrapper);
      wrapper.appendChild(p.body);
      return wrapper;
    };
    const pick = (p: any) => {
      const text = p.glyphs[0].firstChild!;
      select(text, 0, text, text.textContent!.length);
      return read()?.quote ?? null;
    };
    const run = (kind: 'pdf' | 'office', mutate: (p: any) => void) => {
      reset();
      const p = rendered(kind, [content(kind === 'pdf' ? 'second phrase' : 'converted passage')]);
      mutate(p);
      return pick(p);
    };
    const addBody = (parent: Element) => {
      const extra = document.createElement('div');
      extra.setAttribute('data-textpreview-body', '');
      parent.appendChild(extra);
    };
    const addWrapper = (parent: Element) => {
      const extra = document.createElement('div');
      extra.setAttribute('data-textpreview-content', '');
      parent.appendChild(extra);
    };
    const cases: [string, (p: any) => void][] = [
      ['multiple direct bodies', p => addBody(p.owner)],
      ['multiple wrapped bodies', p => { const w = wrap(p); addBody(w); }],
      ['multiple sibling wrappers', p => { wrap(p); addWrapper(p.owner); }],
      ['multiple nested wrappers', p => { const w = wrap(p); const inner = document.createElement('div'); inner.setAttribute('data-textpreview-content', ''); w.appendChild(inner); }],
      ['missing wrapper unpermitted parent', p => { const parent = document.createElement('div'); p.body.replaceWith(parent); parent.appendChild(p.body); }],
      ['nested wrappers', p => {
        const outer = document.createElement('div');
        outer.setAttribute('data-textpreview-content', '');
        const inner = document.createElement('div');
        inner.setAttribute('data-textpreview-content', '');
        p.body.replaceWith(outer); outer.appendChild(inner); inner.appendChild(p.body);
      }],
      ['body nested inside wrapper', p => {
        const w = wrap(p);
        const inner = document.createElement('div');
        w.appendChild(inner); inner.appendChild(p.body);
      }],
      ['non-div span wrapper', p => {
        const w = document.createElement('span');
        w.setAttribute('data-textpreview-content', '');
        p.body.replaceWith(w); w.appendChild(p.body);
      }],
      ['non-div section wrapper', p => {
        const w = document.createElement('section');
        w.setAttribute('data-textpreview-content', '');
        p.body.replaceWith(w); w.appendChild(p.body);
      }],
      ['foreign namespace wrapper', p => {
        const w = document.createElementNS('http://www.w3.org/2000/svg', 'div');
        w.setAttribute('data-textpreview-content', '');
        p.body.replaceWith(w); w.appendChild(p.body);
      }],
      ['wrapper not direct child of owner', p => {
        const outer = document.createElement('div'), w = document.createElement('div');
        w.setAttribute('data-textpreview-content', '');
        p.body.replaceWith(outer); outer.appendChild(w); w.appendChild(p.body);
      }],
      ['old direct body plus content wrapper', p => addWrapper(p.owner)],
      ['wrapped body plus direct body', p => { wrap(p); addBody(p.owner); }],
      ['content wrapper inside direct body', p => addWrapper(p.body)],
      ['body marked as content wrapper', p => p.body.setAttribute('data-textpreview-content', '')],
    ];
    const results: Record<string, { pdf: string | null; office: string | null }> = {};
    for (const [name, mutate] of cases) results[name] = { pdf: run('pdf', mutate), office: run('office', mutate) };
    return results;
  });
  assert.ok(Object.keys(result).length >= 15);
  assert.deepEqual(Object.entries(result).flatMap(([name, pair]) => ([[`${name}:pdf`, pair.pdf], [`${name}:office`, pair.office]])
    .filter(([, quote]) => quote !== null)), []);
});

test('DSH 0.3 PreviewFrame content wrapper stays limited to PDF/Office surfaces', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, address, select, record, rendered, read } = probe;
    const wrapBody = (owner: Element) => {
      const body = owner.querySelector('[data-textpreview-body]')!;
      const wrapper = document.createElement('div');
      wrapper.className = 'dhJKeW_content';
      wrapper.dataset.textpreviewContent = 'true';
      body.replaceWith(wrapper);
      wrapper.appendChild(body);
      return wrapper;
    };
    const markdownOwner = $('#A-md [data-document-preview]');
    wrapBody(markdownOwner);
    address('A-md', 'docs/wrapped.md');
    const p = $('#A-md p');
    select(p.querySelector('strong')!.firstChild!, 0, p.lastChild!, 7);
    const markdown = record();
    const codeOwner = $('#code [data-document-preview]');
    wrapBody(codeOwner);
    address('code', 'src/wrapped.ts');
    const codeWord = $('#code code .line i').firstChild!;
    select(codeWord, 0, codeWord, 5);
    const code = record();
    const plainOwner = $('#plain [data-document-preview]');
    wrapBody(plainOwner);
    address('plain', 'data/wrapped.txt');
    const line = $('#plain [data-textpreview-line="2"]').firstChild!;
    select(line, 2, line, 8);
    const plain = record();
    markdownOwner.dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/html';
    select(p.querySelector('strong')!.firstChild!, 0, p.lastChild!, 7);
    const html = read()?.quote ?? null;
    rendered('pdf', ['<span role="presentation">second phrase</span>']);
    const pdfOwner = $('#A-md [data-document-preview]');
    pdfOwner.dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown';
    const pdfText = $('#A-md .textLayer [role="presentation"]').firstChild!;
    select(pdfText, 0, pdfText, pdfText.textContent!.length);
    const markdownPdf = read()?.quote ?? null;
    return { markdown, code, plain, html, markdownPdf };
  });
  assert.deepEqual(result, {
    markdown: { quote: 'second phrase', location: { renderer: 'markdown', file: { kind: 'filename', value: 'wrapped.md' } } },
    code: { quote: 'alpha', location: { renderer: 'code', file: { kind: 'workspace-relative', value: 'src/wrapped.ts' }, lines: { first: 1, last: 1 } } },
    plain: { quote: 'second', location: { renderer: 'text', file: { kind: 'workspace-relative', value: 'data/wrapped.txt' }, lines: { first: 2, last: 2 } } },
    html: null,
    markdownPdf: null,
  });
});

test('DSH 0.3 Office native-slot chain is accepted and old Office chains remain positive', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, rendered, select, read } = probe;
    const content = (text: string) => `<span role="presentation">${text}</span>`;
    const slot = (name: string) => {
      const el = document.createElement('div');
      el.dataset.slot = name;
      el.style.display = 'contents';
      return el;
    };
    const measure = (p: any) => {
      const text = p.glyphs[0].firstChild!;
      select(text, 0, text, text.textContent!.length);
      const candidate = read();
      const glyph = document.createRange();
      glyph.selectNodeContents(text);
      const rect = glyph.getBoundingClientRect();
      const surface = p.layers[0].closest('[data-document-zoom-surface]')!.getBoundingClientRect();
      const port = p.port.getBoundingClientRect();
      const expected = { left: Math.max(rect.left, surface.left, port.left), top: Math.max(rect.top, surface.top, port.top),
        right: Math.min(rect.right, surface.right, port.right), bottom: Math.min(rect.bottom, surface.bottom, port.bottom) };
      return {
        candidate: candidate ? { quote: candidate.quote, source: candidate.source, anchor: candidate.anchor,
          pdfPages: candidate.pdf ? candidate.pdf.pages.length : 0 } : null,
        expected, pages: p.pages.length, layers: p.layers.length,
        sentinels: p.root.querySelectorAll('.endOfContent').length,
      };
    };
    const oldSimple = measure(rendered('office', [content('converted passage')]));
    const outer = rendered('office', [content('converted passage')]);
    const outerContainer = outer.frame.parentElement!;
    const outerDoc = slot('sidebar.right.tab.document');
    outer.body.appendChild(outerDoc);
    outerDoc.appendChild(outerContainer);
    const oldOuter = measure(outer);
    const inner = rendered('office', [content('converted passage')]);
    const innerPdf = slot('sidebar.right.tab.document.office.pdf');
    inner.frame.parentElement!.appendChild(innerPdf);
    innerPdf.appendChild(inner.frame);
    const oldInner = measure(inner);
    const liveOld = rendered('office', [content('converted passage')]);
    const liveContainer = liveOld.frame.parentElement!;
    const liveDoc = slot('sidebar.right.tab.document'), livePdf = slot('sidebar.right.tab.document.office.pdf');
    liveOld.body.appendChild(liveDoc);
    liveDoc.appendChild(liveContainer);
    liveContainer.appendChild(livePdf);
    livePdf.appendChild(liveOld.frame);
    const oldLive = measure(liveOld);
    const native = rendered('office', [content('converted passage')]);
    const nativeContainer = native.frame.parentElement!;
    const nativeDoc = slot('sidebar.right.tab.document'), nativeSlot = slot('sidebar.right.tab.document.office.native'),
      nativePdf = slot('sidebar.right.tab.document.office.pdf');
    native.body.appendChild(nativeDoc);
    nativeDoc.appendChild(nativeSlot);
    nativeSlot.appendChild(nativeContainer);
    nativeContainer.appendChild(nativePdf);
    nativePdf.appendChild(native.frame);
    const nativeChain = measure(native);
    const nativeFacts = {
      slots: [...native.body.querySelectorAll('[data-slot]')].map(el => el.getAttribute('data-slot')),
      containerTag: nativeContainer.localName,
      containerSlot: nativeContainer.hasAttribute('data-slot'),
      containerOwner: nativeContainer.matches('[data-document-preview],[data-textpreview-body]'),
    };
    const wrapped = rendered('office', [content('converted passage')], 'A-float');
    const wrapper = document.createElement('div');
    wrapper.className = 'dhJKeW_content';
    wrapper.dataset.textpreviewContent = 'true';
    wrapped.body.replaceWith(wrapper);
    wrapper.appendChild(wrapped.body);
    const wrappedContainer = wrapped.frame.parentElement!;
    const wDoc = slot('sidebar.right.tab.document'), wNative = slot('sidebar.right.tab.document.office.native'),
      wPdf = slot('sidebar.right.tab.document.office.pdf');
    wrapped.body.appendChild(wDoc);
    wDoc.appendChild(wNative);
    wNative.appendChild(wrappedContainer);
    wrappedContainer.appendChild(wPdf);
    wPdf.appendChild(wrapped.frame);
    const wrappedNative = measure(wrapped);
    return { oldSimple, oldOuter, oldInner, oldLive, nativeChain, wrappedNative, nativeFacts };
  });
  const office = { renderer: 'office', file: { kind: 'filename', value: 'report.docx' } };
  for (const [name, measured] of [
    ['old simple', result.oldSimple], ['old outer slot', result.oldOuter], ['old inner slot', result.oldInner],
    ['old live chain without native', result.oldLive], ['native slot chain', result.nativeChain],
    ['wrapped native slot chain', result.wrappedNative],
  ] as const) {
    assert.ok(measured.candidate, name);
    assert.equal(measured.candidate.quote, 'converted passage', name);
    assert.deepEqual(measured.candidate.source, { origin: 'sidebar', location: office }, name);
    assert.equal(measured.candidate.pdfPages, 1, `${name} pdf pages`);
    assert.deepEqual(measured.candidate.anchor, measured.expected, `${name} anchor`);
    assert.equal(measured.pages, 1, `${name} pages`);
    assert.equal(measured.layers, 1, `${name} layers`);
    assert.equal(measured.sentinels, 1, `${name} sentinels`);
  }
  assert.deepEqual(result.nativeFacts, {
    slots: ['sidebar.right.tab.document', 'sidebar.right.tab.document.office.native', 'sidebar.right.tab.document.office.pdf'],
    containerTag: 'div', containerSlot: false, containerOwner: false,
  });
});

test('DSH 0.3 Office native-slot chain rejects malformed, duplicate, nested, wrong-name and foreign slots', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, rendered, select, read } = probe;
    const content = (text: string) => `<span role="presentation">${text}</span>`;
    const DOCUMENT_SLOT = 'sidebar.right.tab.document', NATIVE_SLOT = 'sidebar.right.tab.document.office.native',
      PDF_SLOT = 'sidebar.right.tab.document.office.pdf';
    const baseline = $('#A-md [data-document-preview]').cloneNode(true) as HTMLElement;
    const reset = () => $('#A-md [data-document-preview]').replaceWith(baseline.cloneNode(true));
    const slot = (name: string) => {
      const el = document.createElement('div');
      el.dataset.slot = name;
      el.style.display = 'contents';
      return el;
    };
    const tagAs = (el: Element, tag: string, foreign = false) => {
      const replacement = foreign
        ? document.createElementNS('http://www.w3.org/2000/svg', tag)
        : document.createElement(tag);
      for (const attr of [...el.attributes]) replacement.setAttribute(attr.name, attr.value);
      while (el.firstChild) replacement.appendChild(el.firstChild);
      el.replaceWith(replacement);
      return replacement;
    };
    const run = (mutate: (p: any, chain: any) => void) => {
      reset();
      const p = rendered('office', [content('converted passage')]);
      const container = p.frame.parentElement!;
      const doc = slot(DOCUMENT_SLOT), native = slot(NATIVE_SLOT), pdf = slot(PDF_SLOT);
      p.body.appendChild(doc); doc.appendChild(native); native.appendChild(container);
      container.appendChild(pdf); pdf.appendChild(p.frame);
      mutate(p, { container, doc, native, pdf });
      const text = p.glyphs[0].firstChild!;
      select(text, 0, text, text.textContent!.length);
      return read()?.quote ?? null;
    };
    const cases: [string, (p: any, chain: any) => void][] = [
      ['missing document slot with native present', (p, c) => c.doc.replaceWith(c.native)],
      ['missing office.pdf slot with native present', (p, c) => c.pdf.replaceWith(p.frame)],
      ['missing OfficeBody container with native present', (p, c) => { c.native.appendChild(c.pdf); c.container.remove(); }],
      ['duplicate document slot nested', (p, c) => { const extra = slot(DOCUMENT_SLOT); c.doc.replaceWith(extra); extra.appendChild(c.doc); }],
      ['duplicate document slot sibling', (p, c) => p.body.appendChild(slot(DOCUMENT_SLOT))],
      ['duplicate native slot sibling', (p, c) => c.doc.appendChild(slot(NATIVE_SLOT))],
      ['duplicate office.pdf slot sibling', (p, c) => c.container.appendChild(slot(PDF_SLOT))],
      ['nested native slot', (p, c) => { const inner = slot(NATIVE_SLOT); c.native.replaceChildren(inner); inner.appendChild(c.container); }],
      ['nested office.pdf slot', (p, c) => { const inner = slot(PDF_SLOT); c.pdf.replaceWith(inner); inner.appendChild(c.pdf); }],
      ['wrong document slot name', (p, c) => c.doc.setAttribute('data-slot', 'sidebar.right.tab.document.other')],
      ['wrong native slot name', (p, c) => c.native.setAttribute('data-slot', 'sidebar.right.tab.document.office.native.other')],
      ['wrong office.pdf slot name', (p, c) => c.pdf.setAttribute('data-slot', 'sidebar.right.tab.document.office.pdf.other')],
      ['non-div document slot', (p, c) => tagAs(c.doc, 'span')],
      ['non-div native slot', (p, c) => tagAs(c.native, 'span')],
      ['non-div office.pdf slot', (p, c) => tagAs(c.pdf, 'span')],
      ['foreign document slot', (p, c) => tagAs(c.doc, 'div', true)],
      ['foreign native slot', (p, c) => tagAs(c.native, 'div', true)],
      ['foreign office.pdf slot', (p, c) => tagAs(c.pdf, 'div', true)],
      ['extra slot sibling', (p, c) => {
        const extra = slot('sidebar.right.tab.document.office.spreadsheet'); c.container.appendChild(extra);
      }],
      ['extra div between native and container', (p, c) => { const extra = document.createElement('div'); c.native.insertBefore(extra, c.container); extra.appendChild(c.container); }],
      ['extra div between container and office.pdf', (p, c) => { const extra = document.createElement('div'); c.container.insertBefore(extra, c.pdf); extra.appendChild(c.pdf); }],
      ['extra div above document slot', (p, c) => { const extra = document.createElement('div'); c.doc.replaceWith(extra); extra.appendChild(c.doc); }],
      ['native before document slot', (p, c) => {
        p.body.replaceChildren(c.native); c.native.replaceChildren(c.doc); c.doc.replaceChildren(c.container);
      }],
      ['office.pdf slot around container', (p, c) => {
        p.body.replaceChildren(c.doc); c.doc.replaceChildren(c.native); c.native.replaceChildren(c.pdf);
        c.pdf.replaceChildren(c.container); c.container.replaceChildren(p.frame);
      }],
    ];
    const results: Record<string, string | null> = {};
    for (const [name, mutate] of cases) results[name] = run(mutate);
    return results;
  });
  assert.ok(Object.keys(result).length >= 24);
  assert.deepEqual(Object.entries(result).filter(([, quote]) => quote !== null), []);
});

test('DSH 0.3 Office native-slot chain stays limited to Office surfaces and leaves PDF unchanged', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, rendered, select, read } = probe;
    const content = (text: string) => `<span role="presentation">${text}</span>`;
    const slot = (name: string) => {
      const el = document.createElement('div');
      el.dataset.slot = name;
      el.style.display = 'contents';
      return el;
    };
    const buildOfficeChain = (p: any) => {
      const existing = p.frame.parentElement!;
      const container = existing === p.body ? document.createElement('div') : existing;
      if (existing === p.body) container.appendChild(p.frame);
      const doc = slot('sidebar.right.tab.document'), native = slot('sidebar.right.tab.document.office.native'),
        pdf = slot('sidebar.right.tab.document.office.pdf');
      p.body.replaceChildren(doc);
      doc.appendChild(native);
      native.appendChild(container);
      container.appendChild(pdf);
      pdf.appendChild(p.frame);
    };
    const pick = (p: any) => {
      const text = p.glyphs[0].firstChild!;
      select(text, 0, text, text.textContent!.length);
      return read()?.quote ?? null;
    };
    const office = rendered('office', [content('converted passage')]);
    buildOfficeChain(office);
    const officeQuote = pick(office);
    const pdfWithOfficeChain = rendered('pdf', [content('second phrase')]);
    buildOfficeChain(pdfWithOfficeChain);
    const pdfOfficeChain = pick(pdfWithOfficeChain);
    const pdfSimple = rendered('pdf', [content('second phrase')]);
    const pdfSimpleQuote = pick(pdfSimple);
    const prefix = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/';
    const otherSurfaces: Record<string, string | null> = {};
    for (const suffix of ['markdown', 'code', 'text', 'html']) {
      const p = rendered('office', [content('converted passage')]);
      buildOfficeChain(p);
      const owner = $('#A-md [data-document-preview]');
      owner.dataset.documentPreview = prefix + suffix;
      otherSurfaces[suffix] = pick(p);
    }
    return { officeQuote, pdfOfficeChain, pdfSimpleQuote, otherSurfaces };
  });
  assert.equal(result.officeQuote, 'converted passage');
  assert.equal(result.pdfOfficeChain, null);
  assert.equal(result.pdfSimpleQuote, 'second phrase');
  assert.deepEqual(result.otherSurfaces, { markdown: null, code: null, text: null, html: null });
});
