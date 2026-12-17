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
  return { $, select, all, nodes, cwd, addressed, read, record, address, quote: () => read()?.quote ?? null };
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
