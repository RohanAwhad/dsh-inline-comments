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
