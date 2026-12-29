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
const iconX3 = '<svg width="14" height="14" class="_linkIcon_1ypvv_94" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-width="1.5"><path d="M7.99986 14.0887C11.3626 14.0887 14.0886 11.3627 14.0886 7.99998C14.0886 4.63727 11.3626 1.91125 7.99986 1.91125C4.63715 1.91125 1.91113 4.63727 1.91113 7.99998C1.91113 11.3627 4.63715 14.0887 7.99986 14.0887Z" stroke="currentColor"></path><path d="M2.34619 8H13.6538" stroke="currentColor" stroke-linecap="square"></path><path d="M7.99976 14.0889C9.23509 14.0889 10.1743 11.3629 10.1743 8.00006C10.1743 4.63739 9.23509 1.91138 7.99976 1.91138" stroke="currentColor"></path><path d="M7.99973 14.0889C6.76445 14.0889 5.8252 11.3629 5.8252 8.00006C5.8252 4.63739 6.76445 1.91138 7.99973 1.91138" stroke="currentColor"></path></svg>';
const katexX2 = '<span class="katex"><span class="katex-mathml"><math xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msup><mi>x</mi><mn>2</mn></msup></mrow><annotation encoding="application/x-tex">x^2</annotation></semantics></math></span><span class="katex-html" aria-hidden="true"><span class="katex-base"><span class="katex-strut" style="height: 0.8141em;"></span><span class="mord"><span class="mord mathnormal">x</span><span class="msupsub"><span class="vlist-t"><span class="vlist-r"><span class="vlist" style="height: 0.8141em;"><span style="top: -3.063em; margin-right: 0.05em;"><span class="pstrut" style="height: 2.7em;"></span><span class="katex-sizing reset-size6 size3 mtight"><span class="mord mtight">2</span></span></span></span></span></span></span></span></span></span></span>';
function pane(id: string, kind: string, content: string, float = false) {
  const marker = `data-sidebar-right-tab="tab-${id}" data-sidebar-right-occurrence="occ-${id}"`;
  return `<div data-dockkit-host="${float ? 'float' : 'dock'}"><section id="${id}" data-dockkit-${float ? 'float' : 'pane'}="${id}" data-dockkit-content="tab-${id}">
    <div ${float ? 'data-dockkit-float-title' : `role="tab" aria-selected="true" data-dockkit-tab="tab-${id}"`}><span ${marker}>Title</span></div>
    <div ${marker}><div data-document-preview="${renderer + kind}" data-textpreview-url="file:${id}"><div data-textpreview-body>${content}<p>Loading more…</p></div></div></div>
  </section></div>`;
}
const shell = `<style>body{font:16px/20px sans-serif;margin:0}main,aside,[data-rightbar-col]{display:inline-block;vertical-align:top}p,pre{margin:0}
  [data-code-block-content] code{display:block;counter-reset:line;white-space:normal}.line{display:block;position:relative;padding-left:3ch;white-space:pre-wrap;counter-increment:line}.line::before{position:absolute;left:0;content:counter(line);user-select:none}[data-sidebar-right-panel]:not([data-sidebar-right-open]) [data-dockkit-host=dock]{visibility:hidden;transform:translateX(100vw)}
  [data-conversation-content]{display:block;width:240px;height:80px;overflow:auto}</style>
  <div><aside>second phrase</aside><main>${['A','B'].map(id => `<section data-conversation-content data-conversation-session="${id}" ${id === 'B' ? 'hidden' : ''}><div data-chat-flow-kind="assistant-step" data-chat-node-key="done">Finished!</div><div data-inline-comments-dock id="dock-${id}" hidden></div></section>`).join('')}</main>
  <div data-rightbar-col>${['A','B'].map(id => `<div data-sidebar-right-session="${id}" ${id === 'B' ? 'hidden' : ''}><div data-sidebar-right-session="${id}" data-sidebar-right-panel="push" data-sidebar-right-open>${pane(id+'-md','markdown',md)}${pane(id+'-float','markdown',md,true)}${id === 'A' ? pane('code','code',code) + pane('plain','text',plain) : ''}</div></div>`).join('')}</div><div data-shell-overlay></div></div>`;

function helpers() {
  const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!;
  const select = (a: Node, from: number, b: Node, to: number) => getSelection()!.setBaseAndExtent(a, from, b, to);
  const all = (el: Element) => getSelection()!.selectAllChildren(el);
  const nodes = new Map([['done', { kind: 'assistant-step', data: { status: 'done', finalNode: { messageId: 'm1', seq: 2.125 } } }]]);
  const cwd = new Map([['A', '/fixture/project'], ['B', '/fixture/origin']]);
  const addressed: string[] = [];
  const cwdOf = (id: string) => { addressed.push(id); return cwd.get(id); };
  const room = (session = 'A') => capture.foregroundConversation($('#dock-' + session), session);
  const read = (session = 'A') => capture.resolveSelection(getSelection(), room(session), nodes, cwdOf);
  const refresh = (pending: any, session = 'A') => capture.refreshSelection(pending, getSelection(), room(session), nodes, cwdOf);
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
  const nativeGeometry = (owner: Element, width = 80) => {
    const selection = getSelection();
    if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return null;
    const range = selection.getRangeAt(0), view = owner.ownerDocument.defaultView!;
    const rootRect = owner.getBoundingClientRect();
    const bounds = { left: Math.max(0, rootRect.left), right: Math.min(view.innerWidth, rootRect.right), top: 0, bottom: view.innerHeight };
    const closest = (node: Node, selector: string): Element | null =>
      (node as Partial<Element>).closest?.(selector) ?? node.parentElement?.closest(selector) ?? null;
    const marked = closest(range.startContainer, '[data-text-interaction-source]');
    const markdown = closest(range.startContainer, '._markdown_1ypvv_5,.G5Nw3G_markdown');
    const source = marked && owner.contains(marked) ? marked : markdown && owner.contains(markdown) ? markdown : owner;
    for (let node: Element | null = source; node; node = node.parentElement) {
      const style = getComputedStyle(node), rect = node.getBoundingClientRect();
      if (/(auto|scroll|hidden|clip)/u.test(style.overflowX)) { bounds.left = Math.max(bounds.left, rect.left); bounds.right = Math.min(bounds.right, rect.right); }
      if (/(auto|scroll|hidden|clip)/u.test(style.overflowY)) { bounds.top = Math.max(bounds.top, rect.top); bounds.bottom = Math.min(bounds.bottom, rect.bottom); }
    }
    const scope = owner.closest('[data-conversation-scroll]') ?? owner.closest('[data-conversation-content][data-conversation-session]');
    const composer = scope?.querySelector('[data-composer-seat]')?.getBoundingClientRect();
    if (composer && composer.height > 0 && composer.right > bounds.left && composer.left < bounds.right) bounds.bottom = Math.min(bounds.bottom, composer.top);
    const rects = [...range.getClientRects()];
    if (!rects.length) rects.push(range.getBoundingClientRect());
    const intersects = (a: DOMRect | { left: number; top: number; right: number; bottom: number }, b: typeof bounds) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
    const fragments = rects.filter(rect => rect.width > 0 && rect.height > 0 && intersects(rect, bounds));
    const first = fragments.shift();
    if (!first) return { bounds, anchor: null, above: null, preferred: null, top: null, left: null, rect: null };
    const anchor = { left: first.left, top: first.top, right: first.right, bottom: first.bottom };
    for (const rect of fragments) {
      if ((Math.min(rect.bottom, first.bottom) - Math.max(rect.top, first.top)) * 2 <= Math.max(rect.height, first.height)) continue;
      anchor.left = Math.min(anchor.left, rect.left);
      anchor.right = Math.max(anchor.right, rect.right);
      anchor.top = Math.min(anchor.top, rect.top);
      anchor.bottom = Math.max(anchor.bottom, rect.bottom);
    }
    const above = anchor.top - 8 - 30;
    const preferred = above >= bounds.top ? above : anchor.bottom + 8;
    const top = Math.max(bounds.top, Math.min(preferred, bounds.bottom - 30));
    const left = Math.max(bounds.left, Math.min((Math.max(anchor.left, bounds.left) + Math.min(anchor.right, bounds.right) - width) / 2, bounds.right - width));
    return { bounds, anchor, above, preferred, top, left, rect: { left, top, right: left + width, bottom: top + 30 } };
  };
  const placeNative = (owner: Element, width = 80) => {
    const geometry = nativeGeometry(owner, width);
    let bar = document.querySelector<HTMLElement>('[data-selection-action-bar]');
    if (!bar) {
      bar = document.createElement('div');
      bar.setAttribute('data-selection-action-bar', '');
      bar.innerHTML = '<button type="button" aria-label="Quote text">Quote text</button>';
      bar.style.cssText = 'position:fixed;display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:80px;height:30px;background:#eee;color:#000;z-index:300;';
      document.body.append(bar);
    }
    if (geometry?.rect) {
      bar.hidden = false;
      bar.style.left = `${geometry.rect.left}px`;
      bar.style.top = `${geometry.rect.top}px`;
      bar.style.width = `${width}px`;
      bar.style.height = '30px';
    } else bar.hidden = true;
    return { geometry, bar };
  };
  return { $, select, all, nodes, cwd, addressed, room, read, refresh, record, address, rendered, nativeGeometry, placeNative, quote: () => read()?.quote ?? null };
}

// T-011: real native Ranges/geometry and observer decisions, no mocked selection engine.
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

const glyph = (text: string) => `<span role="presentation">${text}</span>`;
const near = (a: number, b: number, tolerance = 1.5) => Math.abs(a - b) <= tolerance;
const sameAnchor = (a: any, b: any) => near(a.left, b.left) && near(a.top, b.top) && near(a.right, b.right) && near(a.bottom, b.bottom);
const rectOf = (placement: { left: number; top: number }, size: { width: number; height: number }) => ({
  left: placement.left, top: placement.top, right: placement.left + size.width, bottom: placement.top + size.height,
});
const insideBounds = (rect: { left: number; right: number; top: number; bottom: number }, bounds: any) =>
  rect.left >= bounds.left && rect.right <= bounds.right && rect.top >= bounds.top && rect.bottom <= bounds.bottom;
const overlaps = (a: { left: number; right: number; top: number; bottom: number }, b: { left: number; right: number; top: number; bottom: number }) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

test('Scroll on owning chat and preview containers neither dismisses nor changes the selection', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(async () => {
    const { $, select } = probe;
    const frames = () => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const room = $('[data-conversation-session=A]'), body = $('#A-md [data-textpreview-body]');
    const row = $('[data-chat-flow-kind]');
    row.innerHTML = '<p id="chatPassage" style="width:180px;margin:0;line-height:20px;word-break:break-word">' + 'chat passage words '.repeat(30) + '</p><div style="height:400px"></div>';
    $('#A-md [data-document-markdown]').innerHTML = '<p id="mdPassage" style="width:180px;margin:0;line-height:20px;word-break:break-word">' + 'markdown passage words '.repeat(30) + '</p>';
    body.style.cssText = 'height:60px;width:240px;overflow:auto';
    body.insertAdjacentHTML('beforeend', '<div style="height:400px"></div>');
    const chat = document.getElementById('chatPassage')!.firstChild as Text;
    const markdown = document.getElementById('mdPassage')!.firstChild as Text;
    select(chat, 0, chat, 40);
    await frames();
    let changed = 0, dismissed = 0;
    const finalizers: { chat: boolean; body: boolean }[] = [];
    const off = capture.observeSelection(() => { changed++; }, () => { dismissed++; }, targets => {
      finalizers.push({ chat: targets.has(room), body: targets.has(body) });
    });
    const chatRange = getSelection()!.getRangeAt(0).cloneRange();
    const chatText = getSelection()!.toString();
    room.scrollTop = 40;
    await frames();
    const chatScroll = { changed, dismissed, selection: getSelection()!.toString() === chatText,
      bounds: (() => { const r = getSelection()!.getRangeAt(0); return r.startContainer === chatRange.startContainer && r.startOffset === chatRange.startOffset
        && r.endContainer === chatRange.endContainer && r.endOffset === chatRange.endOffset; })(),
      touched: finalizers.some(item => item.chat) };
    select(markdown, 0, markdown, 40);
    await frames();
    changed = 0;
    const markdownRange = getSelection()!.getRangeAt(0).cloneRange();
    const markdownText = getSelection()!.toString();
    body.scrollTop = 40;
    await frames();
    const previewScroll = { changed, dismissed, selection: getSelection()!.toString() === markdownText,
      bounds: (() => { const r = getSelection()!.getRangeAt(0); return r.startContainer === markdownRange.startContainer && r.startOffset === markdownRange.startOffset
        && r.endContainer === markdownRange.endContainer && r.endOffset === markdownRange.endOffset; })(),
      touched: finalizers.some(item => item.body) };
    const beforeCleanup = finalizers.length;
    off();
    room.scrollTop = 70; body.scrollTop = 70;
    await frames();
    const afterCleanup = { changed, dismissed, finalizers: finalizers.length === beforeCleanup };
    // The legacy two-argument observer must also ignore scroll.
    let legacyChanged = 0, legacyDismissed = 0;
    const legacy = capture.observeSelection(() => { legacyChanged++; }, () => { legacyDismissed++; });
    const legacyRange = getSelection()!.getRangeAt(0).cloneRange();
    room.scrollTop = 10;
    room.dispatchEvent(new Event('scroll'));
    await frames();
    legacy();
    const legacyChecks = { legacyChanged, legacyDismissed, same: (() => { const r = getSelection()!.getRangeAt(0);
      return r.startContainer === legacyRange.startContainer && r.startOffset === legacyRange.startOffset
        && r.endContainer === legacyRange.endContainer && r.endOffset === legacyRange.endOffset; })() };
    return { chatScroll, previewScroll, afterCleanup, legacyChecks };
  });
  assert.deepEqual(result.chatScroll, { changed: 0, dismissed: 0, selection: true, bounds: true, touched: true });
  assert.deepEqual(result.previewScroll, { changed: 0, dismissed: 0, selection: true, bounds: true, touched: true });
  assert.deepEqual(result.afterCleanup, { changed: 0, dismissed: 0, finalizers: true });
  assert.deepEqual(result.legacyChecks, { legacyChanged: 0, legacyDismissed: 0, same: true });
});

test('Scroll observation is capture-phase, coalesces to one rAF and is removed on teardown', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(async () => {
    const { $ } = probe;
    const room = $('[data-conversation-session=A]'), body = $('#A-md [data-textpreview-body]'), aside = $('aside');
    const seen: string[][] = [];
    const off = capture.observeSelection(() => {}, () => {}, targets => {
      seen.push([...targets].map(target => target === room ? 'room' : target === body ? 'body' : target === aside ? 'aside' : target === document ? 'document' : 'other'));
    });
    room.dispatchEvent(new Event('scroll'));
    body.dispatchEvent(new Event('scroll'));
    aside.dispatchEvent(new Event('scroll'));
    document.dispatchEvent(new Event('scroll'));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const coalesced = { count: seen.length, targets: [...(seen[0] ?? [])].sort() };
    const beforeOff = seen.length;
    off();
    room.dispatchEvent(new Event('scroll'));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const afterOff = seen.length === beforeOff;
    const pending: number[] = [];
    const off2 = capture.observeSelection(() => {}, () => {}, targets => pending.push(targets.size));
    room.dispatchEvent(new Event('scroll'));
    off2();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return { coalesced, afterOff, pending: pending.length };
  });
  assert.deepEqual(result.coalesced, { count: 1, targets: ['aside', 'body', 'document', 'room'] });
  assert.equal(result.afterOff, true);
  assert.equal(result.pending, 0);
});

test('Chat scroll re-anchors while identity holds, hides offscreen and restores without reselecting', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, select, read, refresh } = probe;
    const room = $('[data-conversation-session=A]');
    const row = $('[data-chat-flow-kind]');
    row.innerHTML = '<div style="height:10px"></div><p id="chatPassage" style="width:200px;margin:0;line-height:20px;word-break:break-word">'
      + 'chat passage words '.repeat(20) + '</p><div style="height:400px"></div>';
    const text = document.getElementById('chatPassage')!.firstChild as Text;
    select(text, 0, text, 60);
    const candidate = read();
    if (!candidate) return { missing: true };
    const initialAnchor = candidate.anchor;
    const range = getSelection()!.getRangeAt(0), rect = range.getBoundingClientRect(), roomRect = room.getBoundingClientRect();
    const offset = rect.top - roomRect.top + room.scrollTop;
    room.scrollTop = 5;
    const moved = read();
    const movedRefresh = refresh(candidate);
    const moveDelta = moved ? Math.abs((initialAnchor.top - moved.anchor.top) - 5) <= 1 : false;
    room.scrollTop = offset + rect.height / 2;
    const partial = read();
    const partialRefresh = refresh(candidate);
    room.scrollTop = offset + rect.height + 20;
    const hiddenRead = read() ?? null;
    const hiddenRefresh = refresh(candidate) ?? null;
    const hiddenGeometryInvariant = hiddenRefresh ? capture.sameGeometry(candidate.geometry, (hiddenRefresh as any).geometry) : false;
    room.style.position = 'relative'; room.style.left = '25px';
    const shiftedHidden = refresh(candidate) ?? null;
    const shiftedGeometryChanged = shiftedHidden?.placement === 'hidden'
      && !capture.sameGeometry((hiddenRefresh as any)?.geometry, shiftedHidden.geometry);
    room.style.position = ''; room.style.left = '';
    room.scrollTop = 0;
    const restoredRead = read();
    const restoredRefresh = refresh(candidate);
    return {
      missing: false, quote: candidate.quote, selection: getSelection()!.toString(),
      moved: moved ? { identity: capture.sameSelectionIdentity(candidate, moved), exact: capture.sameSelection(candidate, moved), anchor: moved.anchor } : null,
      movedRefresh: movedRefresh ? { placement: movedRefresh.placement, anchor: movedRefresh.placement === 'visible' ? movedRefresh.candidate.anchor : null } : null,
      moveDelta, initialAnchor, initialHeight: initialAnchor.bottom - initialAnchor.top,
      partial: partial ? { identity: capture.sameSelectionIdentity(candidate, partial), anchor: partial.anchor, top: room.getBoundingClientRect().top } : null,
      partialRefresh: partialRefresh ? { placement: partialRefresh.placement, anchor: partialRefresh.placement === 'visible' ? partialRefresh.candidate.anchor : null } : null,
      hiddenRead, hiddenRefresh: hiddenRefresh ? { placement: hiddenRefresh.placement } : null,
      hiddenGeometryInvariant, shiftedGeometryChanged,
      restored: restoredRead ? { identity: capture.sameSelectionIdentity(candidate, restoredRead), anchor: restoredRead.anchor } : null,
      restoredRefresh: restoredRefresh ? { placement: restoredRefresh.placement, anchor: restoredRefresh.placement === 'visible' ? restoredRefresh.candidate.anchor : null } : null,
    };
  });
  assert.equal(result.missing, false);
  assert.equal(result.quote, result.selection.trim());
  assert.ok(result.moved && result.moved.identity && !result.moved.exact);
  assert.equal(result.movedRefresh!.placement, 'visible');
  assert.ok(sameAnchor(result.movedRefresh!.anchor!, result.moved.anchor));
  assert.equal(result.moveDelta, true);
  assert.ok(result.partial && result.partial.identity);
  assert.ok(result.partial.anchor.bottom - result.partial.anchor.top < result.initialHeight);
  assert.ok(near(result.partial.anchor.top, result.partial.top));
  assert.equal(result.partialRefresh!.placement, 'visible');
  assert.ok(sameAnchor(result.partialRefresh!.anchor!, result.partial.anchor));
  assert.equal(result.hiddenRead, null);
  assert.deepEqual(result.hiddenRefresh, { placement: 'hidden' });
  assert.equal(result.hiddenGeometryInvariant, true);
  assert.equal(result.shiftedGeometryChanged, true);
  assert.ok(result.restored && result.restored.identity);
  assert.ok(sameAnchor(result.restored.anchor, result.initialAnchor));
  assert.equal(result.restoredRefresh!.placement, 'visible');
  assert.ok(sameAnchor(result.restoredRefresh!.anchor!, result.initialAnchor));
});

test('Preview body scroll re-anchors, hides and restores for Markdown, code and plain text', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, select, read, refresh } = probe;
    const out: Record<string, any> = {};
    const measure = (kind: string, body: HTMLElement, setup: () => void) => {
      setup();
      const candidate = read();
      if (!candidate) { out[kind] = { missing: true }; return; }
      const initialAnchor = candidate.anchor;
      const range = getSelection()!.getRangeAt(0), rect = range.getBoundingClientRect(), bodyRect = body.getBoundingClientRect();
      const offset = rect.top - bodyRect.top + body.scrollTop;
      const touched = capture.scrollTouchesOwner(body, candidate.owner);
      body.scrollTop = 4;
      const moved = read();
      const movedRefresh = refresh(candidate);
      body.scrollTop = offset + rect.height / 2;
      const partial = read();
      const partialRefresh = refresh(candidate);
      body.scrollTop = offset + rect.height + 20;
      const hiddenRead = read() ?? null, hiddenRefresh = refresh(candidate) ?? null;
      body.scrollTop = 0;
      const restored = read(), restoredRefresh = refresh(candidate);
      out[kind] = {
        missing: false, touched, initialAnchor, initialHeight: initialAnchor.bottom - initialAnchor.top,
        moved: moved ? { identity: capture.sameSelectionIdentity(candidate, moved), exact: capture.sameSelection(candidate, moved), anchor: moved.anchor } : null,
        movedRefresh: movedRefresh ? { placement: movedRefresh.placement, anchor: movedRefresh.placement === 'visible' ? movedRefresh.candidate.anchor : null } : null,
        partial: partial ? { identity: capture.sameSelectionIdentity(candidate, partial), anchor: partial.anchor, top: body.getBoundingClientRect().top } : null,
        partialRefresh: partialRefresh ? { placement: partialRefresh.placement, anchor: partialRefresh.placement === 'visible' ? partialRefresh.candidate.anchor : null } : null,
        hiddenRead,
        hiddenRefresh: hiddenRefresh ? { placement: hiddenRefresh.placement } : null,
        hiddenGeometryInvariant: hiddenRefresh?.placement === 'hidden' ? capture.sameGeometry(candidate.geometry, hiddenRefresh.geometry) : false,
        restored: restored ? { identity: capture.sameSelectionIdentity(candidate, restored), anchor: restored.anchor } : null,
        restoredRefresh: restoredRefresh ? { placement: restoredRefresh.placement, anchor: restoredRefresh.placement === 'visible' ? restoredRefresh.candidate.anchor : null } : null,
      };
    };
    measure('markdown', $('#A-md [data-textpreview-body]'), () => {
      const owner = $('#A-md [data-document-preview]');
      owner.dataset.textpreviewUrl = 'dsh-resource://file/session/A/docs/notes.md';
      const root = owner.querySelector('[data-document-markdown]')!;
      root.innerHTML = '<div style="height:10px"></div><p id="mdScroll" style="width:200px;margin:0;line-height:20px;word-break:break-word">'
        + 'markdown passage words '.repeat(20) + '</p>';
      const body = owner.querySelector<HTMLElement>('[data-textpreview-body]')!;
      body.style.cssText = 'height:120px;width:260px;overflow:auto';
      body.insertAdjacentHTML('beforeend', '<div style="height:400px"></div>');
      const text = document.getElementById('mdScroll')!.firstChild!;
      select(text, 0, text, 70);
    });
    measure('code', $('#code [data-textpreview-body]'), () => {
      const owner = $('#code [data-document-preview]');
      owner.dataset.textpreviewUrl = 'dsh-resource://file/session/A/src/steps.ts';
      const body = owner.querySelector<HTMLElement>('[data-textpreview-body]')!;
      body.style.cssText = 'height:60px;width:260px;overflow:auto';
      body.insertAdjacentHTML('beforeend', '<div style="height:400px"></div>');
      const line = owner.querySelector<HTMLElement>('code .line')!;
      select(line, 0, line, line.childNodes.length);
    });
    measure('plain', $('#plain [data-textpreview-body]'), () => {
      const owner = $('#plain [data-document-preview]');
      owner.dataset.textpreviewUrl = 'dsh-resource://file/session/A/data/one.txt';
      const body = owner.querySelector<HTMLElement>('[data-textpreview-body]')!;
      body.style.cssText = 'height:60px;width:260px;overflow:auto';
      body.insertAdjacentHTML('beforeend', '<div style="height:400px"></div>');
      const line = owner.querySelector<HTMLElement>('[data-textpreview-line="2"]')!;
      select(line.firstChild!, 2, line.firstChild!, 8);
    });
    return out;
  });
  for (const kind of ['markdown', 'code', 'plain']) {
    const item = result[kind];
    assert.equal(item.missing, false, kind);
    assert.equal(item.touched, true, kind);
    assert.ok(item.moved && item.moved.identity && !item.moved.exact, kind);
    assert.equal(item.movedRefresh.placement, 'visible', kind);
    assert.ok(sameAnchor(item.movedRefresh.anchor, item.moved.anchor), kind);
    assert.ok(item.partial && item.partial.identity, kind);
    assert.ok(item.partial.anchor.bottom - item.partial.anchor.top < item.initialHeight, kind);
    assert.ok(near(item.partial.anchor.top, item.partial.top), kind);
    assert.equal(item.partialRefresh.placement, 'visible', kind);
    assert.ok(sameAnchor(item.partialRefresh.anchor, item.partial.anchor), kind);
    assert.equal(item.hiddenRead, null, kind);
    assert.deepEqual(item.hiddenRefresh, { placement: 'hidden' }, kind);
    assert.equal(item.hiddenGeometryInvariant, true, kind);
    assert.ok(item.restored && item.restored.identity, kind);
    assert.ok(sameAnchor(item.restored.anchor, item.initialAnchor), kind);
    assert.equal(item.restoredRefresh.placement, 'visible', kind);
    assert.ok(sameAnchor(item.restoredRefresh.anchor, item.initialAnchor), kind);
  }
});

test('PDF scrollport scroll keeps identity and placement; zoom, mode, content and failure still invalidate', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate((pages) => {
    const { rendered, select, read, refresh } = probe;
    const pdf = rendered('pdf', pages);
    pdf.port.style.height = '36px';
    const target = pdf.glyphs[1].firstChild as Text;
    select(target, 0, target, target.length);
    const portRect = pdf.port.getBoundingClientRect(), initialRange = getSelection()!.getRangeAt(0);
    const glyphRect = initialRange.getBoundingClientRect();
    const offset = glyphRect.top - portRect.top + pdf.port.scrollTop;
    pdf.port.scrollTop = offset;
    const candidate = read();
    if (!candidate) return { missing: true };
    const initialAnchor = candidate.anchor;
    pdf.port.scrollTop = offset + 4;
    const moved = read(), movedRefresh = refresh(candidate);
    pdf.port.scrollTop = offset + glyphRect.height / 2;
    const partial = read() ?? null, partialRefresh = refresh(candidate) ?? null;
    pdf.port.scrollTop = offset + glyphRect.height + 5;
    const hiddenRead = read() ?? null, hiddenRefresh = refresh(candidate) ?? null;
    const hiddenGeometryInvariant = hiddenRefresh?.placement === 'hidden' ? capture.sameGeometry(candidate.geometry, hiddenRefresh.geometry) : false;
    pdf.port.scrollTop = offset;
    const restored = refresh(candidate) ?? null;
    const restoredRead = read() ?? null;
    // Existing mutation invalidation still trips on retained zoom/mode attributes.
    const observer = new MutationObserver(() => {});
    observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeOldValue: true,
      characterData: true, characterDataOldValue: true });
    pdf.frame.dataset.documentZoomMode = 'fixed';
    const modeRecords = observer.takeRecords();
    const modeInvalidated = capture.invalidatedPdf(candidate, modeRecords);
    const modeRefresh = refresh(candidate) ?? null;
    pdf.frame.dataset.documentZoomMode = 'fit-width';
    observer.takeRecords();
    pdf.frame.style.setProperty('--document-zoom', '1.2');
    const zoomRecords = observer.takeRecords();
    const zoomInvalidated = capture.invalidatedPdf(candidate, zoomRecords);
    const zoomRefresh = refresh(candidate) ?? null;
    pdf.frame.style.setProperty('--document-zoom', '1');
    observer.disconnect();
    const original = target.nodeValue!;
    target.nodeValue = original.replace(/p/g, 'P');
    select(target, 0, target, target.length);
    const contentRefresh = refresh(candidate) ?? null;
    target.nodeValue = original;
    select(target, 0, target, target.length);
    const status = document.createElement('div'); status.setAttribute('role', 'alert'); status.textContent = 'Failed';
    pdf.body.append(status);
    const failureRefresh = refresh(candidate) ?? null;
    status.remove();
    const restoredAgain = refresh(candidate) ?? null;
    return {
      missing: false, touched: capture.scrollTouchesOwner(pdf.port, candidate.owner), initialAnchor,
      initialHeight: initialAnchor.bottom - initialAnchor.top,
      moved: moved ? { identity: capture.sameSelectionIdentity(candidate, moved), exact: capture.sameSelection(candidate, moved), anchor: moved.anchor } : null,
      movedRefresh: movedRefresh ? { placement: movedRefresh.placement, anchor: movedRefresh.placement === 'visible' ? movedRefresh.candidate.anchor : null } : null,
      partial: partial ? { identity: capture.sameSelectionIdentity(candidate, partial), anchor: partial.anchor } : null,
      partialRefresh: partialRefresh ? { placement: partialRefresh.placement, anchor: partialRefresh.placement === 'visible' ? partialRefresh.candidate.anchor : null } : null,
      hiddenRead, hiddenRefresh: hiddenRefresh ? { placement: hiddenRefresh.placement } : null, hiddenGeometryInvariant, restoredRead,
      restored: restored ? { placement: restored.placement, anchor: restored.placement === 'visible' ? restored.candidate.anchor : null } : null,
      modeInvalidated, zoomInvalidated, modeRefresh, zoomRefresh, contentRefresh, failureRefresh,
      restoredAgain: restoredAgain ? { placement: restoredAgain.placement, anchor: restoredAgain.placement === 'visible' ? restoredAgain.candidate.anchor : null } : null,
      selection: getSelection()!.toString(),
    };
  }, [glyph('First page'), glyph('Second page'), glyph('Third page')]);
  assert.equal(result.missing, false);
  assert.equal(result.touched, true);
  assert.ok(result.moved && result.moved.identity && !result.moved.exact);
  assert.equal(result.movedRefresh.placement, 'visible');
  assert.ok(sameAnchor(result.movedRefresh.anchor, result.moved.anchor));
  assert.ok(result.partial && result.partial.identity);
  assert.ok(result.partial.anchor.bottom - result.partial.anchor.top < result.initialHeight);
  assert.equal(result.partialRefresh.placement, 'visible');
  assert.ok(sameAnchor(result.partialRefresh.anchor, result.partial.anchor));
  assert.equal(result.hiddenRead, null);
  assert.deepEqual(result.hiddenRefresh, { placement: 'hidden' });
  assert.equal(result.hiddenGeometryInvariant, true);
  assert.equal(result.restored.placement, 'visible');
  assert.ok(sameAnchor(result.restored.anchor, result.initialAnchor));
  assert.equal(result.modeInvalidated, true);
  assert.equal(result.zoomInvalidated, true);
  assert.equal(result.modeRefresh, null);
  assert.equal(result.zoomRefresh, null);
  assert.equal(result.contentRefresh, null);
  assert.equal(result.failureRefresh, null);
  assert.equal(result.restoredAgain.placement, 'visible');
  assert.ok(sameAnchor(result.restoredAgain.anchor, result.initialAnchor));
  assert.equal(result.selection, 'Second page');
});

test('Office zoom scrollport scroll hides and restores the same selection identity', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate((pages) => {
    const { rendered, select, read, refresh } = probe;
    const office = rendered('office', pages);
    office.port.style.height = '36px';
    const target = office.glyphs[1].firstChild as Text;
    select(target, 0, target, target.length);
    const portRect = office.port.getBoundingClientRect();
    const glyphRect = getSelection()!.getRangeAt(0).getBoundingClientRect();
    const offset = glyphRect.top - portRect.top + office.port.scrollTop;
    office.port.scrollTop = offset;
    const candidate = read();
    if (!candidate) return { missing: true };
    const initialAnchor = candidate.anchor;
    office.port.scrollTop = offset + glyphRect.height / 2;
    const partial = read() ?? null;
    office.port.scrollTop = offset + glyphRect.height + 5;
    const hiddenRead = read() ?? null, hiddenRefresh = refresh(candidate) ?? null;
    const hiddenGeometryInvariant = hiddenRefresh?.placement === 'hidden' ? capture.sameGeometry(candidate.geometry, hiddenRefresh.geometry) : false;
    office.port.scrollTop = offset;
    const restored = refresh(candidate) ?? null;
    office.owner.dataset.documentPreview = office.owner.dataset.documentPreview!.replace(/office$/, 'pdf');
    const wrongRenderer = refresh(candidate) ?? null;
    return { missing: false, touched: capture.scrollTouchesOwner(office.port, candidate.owner), initialAnchor,
      partial: partial ? { identity: capture.sameSelectionIdentity(candidate, partial), anchor: partial.anchor } : null,
      hiddenRead, hiddenRefresh: hiddenRefresh ? { placement: hiddenRefresh.placement } : null, hiddenGeometryInvariant,
      restored: restored ? { placement: restored.placement, anchor: restored.placement === 'visible' ? restored.candidate.anchor : null } : null,
      wrongRenderer };
  }, [glyph('Office one'), glyph('Office two'), glyph('Office three')]);
  assert.equal(result.missing, false);
  assert.equal(result.touched, true);
  assert.ok(result.partial && result.partial.identity);
  assert.ok(result.partial.anchor.bottom - result.partial.anchor.top < result.initialAnchor.bottom - result.initialAnchor.top);
  assert.equal(result.hiddenRead, null);
  assert.deepEqual(result.hiddenRefresh, { placement: 'hidden' });
  assert.equal(result.hiddenGeometryInvariant, true);
  assert.equal(result.restored.placement, 'visible');
  assert.ok(sameAnchor(result.restored.anchor, result.initialAnchor));
  assert.equal(result.wrongRenderer, null);
});

test('Selection, owner, file, mode, tab, session, body, detach, loading and content changes still invalidate', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, select, read, refresh } = probe;
    const owner = $('#A-md [data-document-preview]'), body = owner.querySelector<HTMLElement>('[data-textpreview-body]')!;
    const rendererRoot = owner.querySelector('[data-document-markdown]')!;
    const text = $('#A-md strong').firstChild as Text;
    const original = () => select(text, 0, text, 6);
    original();
    const candidate = read();
    if (!candidate) return { missing: true };
    const out: Record<string, any> = {};
    const check = (name: string) => { out[name] = refresh(candidate) === undefined; };
    getSelection()!.collapse(text, 2); check('collapse'); original();
    getSelection()!.removeAllRanges(); check('clear'); original();
    const other = rendererRoot.querySelector('p')!.lastChild!;
    select(other, 1, other, 4); check('change'); original();
    owner.dataset.textpreviewUrl = 'dsh-resource://file/session/A/docs/other.md'; check('file'); owner.dataset.textpreviewUrl = 'file:A-md';
    original();
    const title = $('#A-md span[data-sidebar-right-tab]')!;
    const tab = owner.closest('[data-sidebar-right-tab]')!;
    title.dataset.sidebarRightOccurrence = 'other'; check('tab'); title.dataset.sidebarRightOccurrence = tab.dataset.sidebarRightOccurrence!;
    original();
    owner.dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/text'; check('mode');
    owner.dataset.documentPreview = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown'; original();
    $('[data-conversation-session=A]').hidden = true; check('session'); $('[data-conversation-session=A]').hidden = false;
    original();
    owner.hidden = true; check('ownerHidden'); owner.hidden = false; original();
    body.hidden = true; check('bodyHidden'); body.hidden = false; original();
    const parent = owner.parentElement!, next = owner.nextSibling;
    owner.remove(); check('detach'); parent.insertBefore(owner, next); original();
    const clone = rendererRoot.cloneNode(true);
    rendererRoot.replaceWith(clone); check('reload'); clone.replaceWith(rendererRoot); original();
    text.nodeValue = 'changed'; check('content'); text.nodeValue = 'second'; original();
    const children = [...body.childNodes];
    body.textContent = 'Loading'; check('loading'); body.replaceChildren(...children); original();
    // A fresh selection works normally; an invalidated record stays invalid.
    const fresh = read();
    getSelection()!.removeAllRanges();
    const afterClear = refresh(candidate) === undefined && refresh(fresh!) === undefined;
    const freshAgain = (() => { original(); return read(); })();
    return { missing: false, out, afterClear, fresh: !!fresh, freshAgain: !!freshAgain, quote: candidate.quote };
  });
  assert.equal(result.missing, false);
  assert.deepEqual(result.out, { collapse: true, clear: true, change: true, file: true, tab: true, mode: true, session: true,
    ownerHidden: true, bodyHidden: true, detach: true, reload: true, content: true, loading: true });
  assert.equal(result.afterClear, true);
  assert.equal(result.fresh, true);
  assert.equal(result.freshAgain, true);
  assert.equal(result.quote, 'second');
});

test('A stale selection cannot be revived by scrolling back; a fresh selection resolves normally', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, select, read, refresh } = probe;
    const owner = $('#A-md [data-document-preview]');
    const body = owner.querySelector<HTMLElement>('[data-textpreview-body]')!;
    const root = owner.querySelector('[data-document-markdown]')!;
    root.innerHTML = '<p id="stalePassage" style="width:200px;margin:0;line-height:20px;word-break:break-word">'
      + 'stale passage words '.repeat(20) + '</p>';
    body.style.cssText = 'height:60px;width:260px;overflow:auto';
    body.insertAdjacentHTML('beforeend', '<div style="height:400px"></div>');
    const text = document.getElementById('stalePassage')!.firstChild as Text;
    select(text, 0, text, 60);
    const candidate = read();
    if (!candidate) return { missing: true };
    select(text, 30, text, 60);
    const changed = refresh(candidate) === undefined;
    body.scrollTop = 40;
    const changedScrolled = refresh(candidate) === undefined;
    body.scrollTop = 0;
    const changedRestored = refresh(candidate) === undefined;
    getSelection()!.removeAllRanges();
    const cleared = refresh(candidate) === undefined;
    body.scrollTop = 20;
    const clearedScrolled = refresh(candidate) === undefined;
    body.scrollTop = 0;
    select(text, 0, text, 20);
    const fresh = read();
    return { missing: false, changed, changedScrolled, changedRestored, cleared, clearedScrolled,
      fresh: fresh ? { quote: fresh.quote, placement: refresh(fresh)?.placement ?? null } : null };
  });
  assert.equal(result.missing, false);
  assert.equal(result.changed, true);
  assert.equal(result.changedScrolled, true);
  assert.equal(result.changedRestored, true);
  assert.equal(result.cleared, true);
  assert.equal(result.clearedScrolled, true);
  assert.ok(result.fresh && result.fresh.quote.length > 0);
  assert.equal(result.fresh.placement, 'visible');
});

test('Unrelated scroll leaves the selection untouched; non-scroll geometry still changes exact placement', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(async () => {
    const { $, select, read } = probe;
    const aside = $('aside');
    aside.style.cssText = 'display:inline-block;vertical-align:top;width:60px;height:20px;overflow:auto';
    const spacer = document.createElement('div'); spacer.style.height = '200px'; aside.append(spacer);
    const text = $('#A-md strong').firstChild as Text;
    select(text, 0, text, 6);
    const candidate = read();
    if (!candidate) return { missing: true };
    const owner = candidate.owner;
    const targets = {
      unrelated: capture.scrollTouchesOwner(aside, owner),
      body: capture.scrollTouchesOwner($('#A-md [data-textpreview-body]'), owner),
      pane: capture.scrollTouchesOwner($('#A-md'), owner),
      otherPane: capture.scrollTouchesOwner($('#code'), owner),
      document: capture.scrollTouchesOwner(document, owner),
      window: capture.scrollTouchesOwner(window, owner),
    };
    aside.scrollTop = 30;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const afterUnrelated = read();
    const unrelated = afterUnrelated ? {
      exact: capture.sameSelection(candidate, afterUnrelated),
      anchor: afterUnrelated.anchor,
    } : null;
    const column = $('[data-rightbar-col]');
    column.style.position = 'relative'; column.style.left = '40px';
    const moved = read();
    const geometry = moved ? {
      exact: capture.sameSelection(candidate, moved),
      identity: capture.sameSelectionIdentity(candidate, moved),
      anchor: moved.anchor,
    } : null;
    return { missing: false, targets, initialAnchor: candidate.anchor, unrelated, geometry };
  });
  assert.equal(result.missing, false);
  assert.deepEqual(result.targets, { unrelated: false, body: true, pane: true, otherPane: false, document: true, window: true });
  assert.ok(result.unrelated && result.unrelated.exact);
  assert.ok(sameAnchor(result.unrelated.anchor, result.initialAnchor));
  assert.ok(result.geometry && !result.geometry.exact && result.geometry.identity);
  assert.ok(!sameAnchor(result.geometry.anchor, result.initialAnchor));
});

test('Non-resize verification tolerates scroll anchor drift but not layout changes or resize', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, select, read, refresh } = probe;
    const room = $('[data-conversation-session=A]'), row = $('[data-chat-flow-kind]');
    room.style.height = '200px';
    row.innerHTML = '<div style="height:100px"></div><p id="verifyPassage" style="width:200px;margin:0;line-height:20px;word-break:break-word">'
      + 'verify passage words '.repeat(20) + '</p><div style="height:400px"></div>';
    const text = document.getElementById('verifyPassage')!.firstChild as Text;
    select(text, 0, text, 60);
    const candidate = read();
    if (!candidate) return { missing: true };
    const initial = refresh(candidate);
    const exactGeometrySurvives = initial ? capture.selectionSurvives(
      { ...candidate, geometry: [0, 0, 0, 0] }, initial) : null;
    const resizedVisibleSurvives = initial ? capture.selectionSurvives(candidate, initial, true) : null;
    room.scrollTop = 30;
    row.append(Object.assign(document.createElement('div'), { textContent: 'unrelated mutation' }));
    const scrolled = refresh(candidate);
    const scrollDelta = scrolled?.placement === 'visible'
      ? Math.abs((candidate.anchor.top - scrolled.candidate.anchor.top) - 30) <= 1 : false;
    const scrolledExact = scrolled?.placement === 'visible' ? capture.sameSelection(candidate, scrolled.candidate) : null;
    const scrolledSurvives = scrolled ? capture.selectionSurvives(candidate, scrolled) : null;
    const scrolledResize = scrolled ? capture.selectionSurvives(candidate, scrolled, true) : null;
    room.scrollTop = 10000;
    const hidden = refresh(candidate);
    const hiddenSurvives = hidden ? capture.selectionSurvives(candidate, hidden) : null;
    const hiddenResize = hidden ? capture.selectionSurvives(candidate, hidden, true) : null;
    const hiddenMismatch = hidden?.placement === 'hidden' ? capture.selectionSurvives(candidate, {
      placement: 'hidden', geometry: [0, 0, 0, 0],
    }) : null;
    room.scrollTop = 0;
    row.insertAdjacentHTML('afterbegin', '<div style="height:25px"></div>');
    const shifted = refresh(candidate);
    const shiftedSurvives = shifted ? capture.selectionSurvives(candidate, shifted) : null;
    return { missing: false, exactGeometrySurvives, resizedVisibleSurvives, scrollDelta, scrolledExact, scrolledSurvives, scrolledResize,
      hiddenPlacement: hidden?.placement ?? null, hiddenSurvives, hiddenResize, hiddenMismatch,
      shiftedPlacement: shifted?.placement ?? null, shiftedSurvives };
  });
  assert.equal(result.missing, false);
  assert.equal(result.exactGeometrySurvives, true);
  assert.equal(result.resizedVisibleSurvives, true);
  assert.equal(result.scrollDelta, true);
  assert.equal(result.scrolledExact, false);
  assert.equal(result.scrolledSurvives, true);
  assert.equal(result.scrolledResize, false);
  assert.equal(result.hiddenPlacement, 'hidden');
  assert.equal(result.hiddenSurvives, true);
  assert.equal(result.hiddenResize, false);
  assert.equal(result.hiddenMismatch, false);
  assert.equal(result.shiftedPlacement, 'visible');
  assert.equal(result.shiftedSurvives, false);
});

test('Pending overlay transitions cover scroll drift, clip hide/restore and click validity', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, select, read, refresh } = probe;
    const room = $('[data-conversation-session=A]'), row = $('[data-chat-flow-kind]');
    room.style.height = '200px';
    row.innerHTML = '<div style="height:100px"></div><p id="statePassage" style="width:200px;margin:0;line-height:20px;word-break:break-word">'
      + 'state passage words '.repeat(20) + '</p><div style="height:400px"></div>';
    const text = document.getElementById('statePassage')!.firstChild as Text;
    select(text, 0, text, 60);
    const candidate = read();
    if (!candidate) return { missing: true };
    const initial = refresh(candidate);
    const initialDecision = initial ? capture.verifiedPlacement(candidate, true, initial) : null;
    room.scrollTop = 30;
    const scrolled = refresh(candidate);
    const scrollDecision = scrolled ? capture.scrolledPlacement(candidate, true, scrolled) : null;
    const scrollResize = scrolled ? capture.verifiedPlacement(candidate, true, scrolled, true) : null;
    room.scrollTop = 10000;
    const hidden = refresh(candidate);
    const hiddenDecision = hidden ? capture.verifiedPlacement(candidate, true, hidden) : null;
    const hiddenAgain = hidden ? capture.verifiedPlacement(candidate, false, hidden) : null;
    room.scrollTop = 0;
    const restored = refresh(candidate);
    const scrollRestore = restored ? capture.scrolledPlacement(candidate, false, restored) : null;
    room.style.height = '20px';
    const clipped = refresh(candidate);
    const clipHide = clipped ? capture.verifiedPlacement(candidate, true, clipped) : null;
    room.style.height = '200px';
    const restoredAgain = refresh(candidate);
    const clipRestore = restoredAgain ? capture.verifiedPlacement(candidate, false, restoredAgain) : null;
    const unchanged = restored ? capture.verifiedPlacement(candidate, true, restored) : null;
    const clickVisible = restored ? capture.clickableSelection(candidate, [], restored) : null;
    const clickHidden = hidden ? capture.clickableSelection(candidate, [], hidden) : null;
    const clickMissing = capture.clickableSelection(candidate, [], undefined);
    return { missing: false,
      initial: initialDecision?.kind ?? null,
      scroll: scrollDecision?.kind ?? null,
      scrollAnchor: scrollDecision?.kind === 'visible' ? scrollDecision.anchor : null,
      scrolledAnchor: scrolled?.placement === 'visible' ? scrolled.candidate.anchor : null,
      scrollResize: scrollResize?.kind ?? null,
      hidden: hiddenDecision?.kind ?? null,
      hiddenAgain: hiddenAgain?.kind ?? null,
      scrollRestore: scrollRestore?.kind ?? null,
      clipHide: clipHide?.kind ?? null,
      clipRestore: clipRestore?.kind ?? null,
      unchanged: unchanged?.kind ?? null,
      clickVisible, clickHidden, clickMissing,
      clippedPlacement: clipped?.placement ?? null,
      restoredPlacement: restoredAgain?.placement ?? null };
  });
  assert.equal(result.missing, false);
  assert.equal(result.initial, 'unchanged');
  assert.equal(result.scroll, 'visible');
  assert.deepEqual(result.scrollAnchor, result.scrolledAnchor);
  assert.equal(result.scrollResize, 'invalid');
  assert.equal(result.hidden, 'hidden');
  assert.equal(result.hiddenAgain, 'unchanged');
  assert.equal(result.scrollRestore, 'visible');
  assert.equal(result.clipHide, 'hidden');
  assert.equal(result.clipRestore, 'visible');
  assert.equal(result.unchanged, 'unchanged');
  assert.equal(result.clickVisible, true);
  assert.equal(result.clickHidden, false);
  assert.equal(result.clickMissing, false);
  assert.equal(result.clippedPlacement, 'hidden');
  assert.equal(result.restoredPlacement, 'visible');
});

test('SD-030 assistant-chat placement mirrors the native first-line band at top/middle/bottom and after scroll', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, select, read, placeNative } = probe;
    const room = $('[data-conversation-session=A]'), row = $('[data-chat-flow-kind]');
    room.style.cssText = 'position:fixed;left:0;top:0;width:500px;height:300px;overflow:auto;display:block;margin:0;padding:0;border:0';
    row.style.cssText = 'width:auto;margin:0;padding:0;border:0';
    row.innerHTML = '<div style="height:1000px"></div><p id="placeLine" style="width:220px;margin:0;font:16px/20px sans-serif">target passage words</p><div style="height:1000px"></div>';
    const p = document.getElementById('placeLine')!, text = p.firstChild!;
    const pluginSize = { width: 127.2, height: 37.5 };
    const setY = (y: number) => {
      room.scrollTop = 0;
      const roomRect = room.getBoundingClientRect(), pRect = p.getBoundingClientRect();
      const contentTop = pRect.top - roomRect.top + room.scrollTop;
      room.scrollTop = Math.max(0, contentTop - y);
    };
    const rows = [];
    for (const y of [80, 170, 245]) {
      setY(y);
      select(text, 0, text, text.length);
      const candidate = read();
      const native = placeNative(candidate!.owner, 80);
      const placement = candidate ? capture.assistantAddPlacement(getSelection(), candidate.owner, pluginSize) : null;
      const bar = native.bar, button = bar.querySelector('button')!;
      const buttonRect = button.getBoundingClientRect();
      const hit = document.elementFromPoint(buttonRect.left + buttonRect.width / 2, buttonRect.top + buttonRect.height / 2);
      rows.push({ y, anchor: native.geometry?.anchor ?? null, bounds: native.geometry?.bounds ?? null, native: native.geometry?.rect ?? null,
        placement, candidate: !!candidate, selectionText: getSelection()!.toString(),
        barHeight: bar.getBoundingClientRect().height, barHit: !!hit && (hit === button || button.contains(hit)) });
    }
    setY(150);
    select(text, 0, text, text.length);
    const before = read(), beforePlacement = capture.assistantAddPlacement(getSelection(), before!.owner, pluginSize);
    room.scrollTop += 12;
    const after = read(), afterPlacement = capture.assistantAddPlacement(getSelection(), after!.owner, pluginSize);
    const afterNative = placeNative(after!.owner, 80);
    return { pluginSize, rows, moved: { beforePlacement, afterPlacement, beforeAnchor: before!.anchor, afterAnchor: after!.anchor,
      bounds: afterNative.geometry?.bounds ?? null, native: afterNative.geometry?.rect ?? null, anchor: afterNative.geometry?.anchor ?? null } };
  });
  for (const item of result.rows) {
    assert.equal(item.candidate, true);
    assert.equal(item.selectionText, 'target passage words');
    assert.equal(item.barHeight, 30);
    assert.equal(item.barHit, true);
    assert.ok(item.anchor && item.bounds && item.native && item.placement);
    const rect = rectOf(item.placement, result.pluginSize);
    assert.ok(insideBounds(rect, item.bounds), JSON.stringify(item));
    assert.equal(overlaps(rect, item.native), false, JSON.stringify(item));
    const above = item.anchor.top - 38;
    if (above >= item.bounds.top) {
      if (item.y < 245) assert.ok(near(item.placement.top, item.anchor.bottom + 8), `primary below ${item.y}`);
      else assert.ok(near(item.placement.top, item.anchor.top), `side fallback ${item.y}`);
    } else assert.ok(near(item.placement.top, item.anchor.top - 8 - result.pluginSize.height), `primary above ${item.y}`);
  }
  assert.ok(result.moved.beforePlacement && result.moved.afterPlacement);
  const beforeRect = rectOf(result.moved.beforePlacement, result.pluginSize);
  const afterRect = rectOf(result.moved.afterPlacement, result.pluginSize);
  assert.ok(insideBounds(afterRect, result.moved.bounds!));
  assert.equal(overlaps(afterRect, result.moved.native!), false);
  assert.ok(near(result.moved.afterPlacement.top - result.moved.beforePlacement.top, -12));
  assert.ok(!sameAnchor(result.moved.beforeAnchor, result.moved.afterAnchor));
  assert.ok(insideBounds(beforeRect, result.moved.bounds!));
});

test('SD-030 uses the first visible line, full-rect band fallback, and hides only on true no-fit viewports', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, select, read, placeNative } = probe;
    const room = $('[data-conversation-session=A]'), row = $('[data-chat-flow-kind]');
    const pluginSize = { width: 127.2, height: 37.5 };
    room.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:200px;overflow:hidden;display:block;margin:0;padding:0;border:0';
    row.style.cssText = 'margin:0;padding:10px 0 0 0;border:0;width:auto';
    row.innerHTML = '<p id="multiLine" style="width:32px;margin:0;font:16px/20px sans-serif;word-break:break-word">alpha beta gamma delta epsilon</p>';
    const multi = document.getElementById('multiLine')!.firstChild as Text;
    select(multi, 0, multi, multi.length);
    const range = getSelection()!.getRangeAt(0), rects = [...range.getClientRects()], whole = range.getBoundingClientRect();
    const multiCandidate = read();
    const multiNative = placeNative(multiCandidate!.owner, 80);
    const multiPlacement = capture.assistantAddPlacement(getSelection(), multiCandidate!.owner, pluginSize) ?? null;
    const multiSelectionText = getSelection()!.toString();
    const multiBar = multiNative.bar, multiButton = multiBar.querySelector('button')!;
    const multiHitRect = multiButton.getBoundingClientRect();
    const multiHit = document.elementFromPoint(multiHitRect.left + multiHitRect.width / 2, multiHitRect.top + multiHitRect.height / 2);

    room.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:200px;overflow:auto;display:block;margin:0;padding:0;border:0';
    row.style.cssText = 'margin:0;padding:0;border:0;width:auto';
    row.innerHTML = '<div style="height:10px"></div><p id="partialLine" style="width:60px;margin:0;font:16px/20px sans-serif;word-break:break-word">alpha beta gamma delta epsilon zeta eta theta</p><div style="height:400px"></div>';
    const partialText = document.getElementById('partialLine')!.firstChild as Text;
    select(partialText, 0, partialText, partialText.length);
    room.scrollTop = 30;
    const partialRange = getSelection()!.getRangeAt(0), partialWhole = partialRange.getBoundingClientRect();
    const partialCandidate = read();
    const partialNative = placeNative(partialCandidate!.owner, 80);
    const partialPlacement = capture.assistantAddPlacement(getSelection(), partialCandidate!.owner, pluginSize) ?? null;
    const partialButton = partialNative.bar.querySelector('button')!;
    const partialHitRect = partialButton.getBoundingClientRect();
    const partialHit = document.elementFromPoint(partialHitRect.left + partialHitRect.width / 2, partialHitRect.top + partialHitRect.height / 2);
    const partialSelectionText = getSelection()!.toString();

    room.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:60px;overflow:hidden;display:block;margin:0;padding:0;border:0';
    row.style.cssText = 'margin:0;padding:10px 0 0 0;border:0;width:auto';
    row.innerHTML = '<p id="clampedLine" style="width:300px;margin:0;font:16px/20px sans-serif">clamped line</p>';
    const clamped = document.getElementById('clampedLine')!.firstChild as Text;
    select(clamped, 0, clamped, clamped.length);
    const clampedCandidate = read();
    const clampedNative = placeNative(clampedCandidate!.owner, 80);
    const clampedPlacement = capture.assistantAddPlacement(getSelection(), clampedCandidate!.owner, pluginSize) ?? null;

    room.style.cssText = 'position:fixed;left:0;top:0;width:100px;height:80px;overflow:hidden;display:block;margin:0;padding:0;border:0';
    row.innerHTML = '<p id="tightLine" style="width:80px;margin:0;font:16px/20px sans-serif">tight line</p>';
    const tight = document.getElementById('tightLine')!.firstChild as Text;
    select(tight, 0, tight, tight.length);
    const tightCandidate = read();
    const tightSelectionText = getSelection()!.toString();
    const tightPlacement = tightCandidate ? capture.assistantAddPlacement(getSelection(), tightCandidate.owner, pluginSize) ?? null : null;
    room.style.height = '20px';
    const shortPlacement = capture.assistantAddPlacement(getSelection(), tightCandidate?.owner ?? row, pluginSize) ?? null;

    room.style.cssText = 'position:fixed;left:0;top:0;width:500px;height:300px;overflow:auto;display:block;margin:0;padding:0;border:0';
    row.style.cssText = 'margin:0;padding:0;border:0;width:auto';
    row.innerHTML = '<div style="height:1000px"></div><p id="restoredLine" style="width:220px;margin:0;font:16px/20px sans-serif">restored passage</p><div style="height:1000px"></div>';
    const restored = document.getElementById('restoredLine')!, restoredText = restored.firstChild as Text;
    const roomRect = room.getBoundingClientRect(), restoredRect = restored.getBoundingClientRect();
    room.scrollTop = Math.max(0, restoredRect.top - roomRect.top + room.scrollTop - 150);
    select(restoredText, 0, restoredText, restoredText.length);
    const restoredCandidate = read();
    const restoredPlacement = restoredCandidate ? capture.assistantAddPlacement(getSelection(), restoredCandidate.owner, pluginSize) ?? null : null;
    return {
      multi: { rects: rects.map(item => ({ top: item.top, bottom: item.bottom, left: item.left, right: item.right })),
        whole: { top: whole.top, bottom: whole.bottom }, anchor: multiNative.geometry?.anchor ?? null, bounds: multiNative.geometry?.bounds ?? null,
        native: multiNative.geometry?.rect ?? null, top: multiNative.geometry?.top ?? null, preferred: multiNative.geometry?.preferred ?? null,
        placement: multiPlacement, selectionText: multiSelectionText,
        barHit: !!multiHit && (multiHit === multiButton || multiButton.contains(multiHit)) },
      partial: { whole: { top: partialWhole.top, bottom: partialWhole.bottom }, anchor: partialNative.geometry?.anchor ?? null,
        bounds: partialNative.geometry?.bounds ?? null, native: partialNative.geometry?.rect ?? null,
        placement: partialPlacement, selectionText: partialSelectionText,
        barHit: !!partialHit && (partialHit === partialButton || partialButton.contains(partialHit)) },
      clamped: { anchor: clampedNative.geometry?.anchor ?? null, bounds: clampedNative.geometry?.bounds ?? null,
        native: clampedNative.geometry?.rect ?? null, top: clampedNative.geometry?.top ?? null,
        preferred: clampedNative.geometry?.preferred ?? null, placement: clampedPlacement },
      tight: { placement: tightPlacement, short: shortPlacement, selectionText: tightSelectionText, candidate: !!tightCandidate },
      restored: { placement: restoredPlacement },
    };
  });
  assert.ok(result.multi.rects.length >= 2);
  assert.ok(result.multi.whole.bottom > result.multi.anchor.bottom);
  assert.ok(result.multi.native && result.multi.whole.bottom > result.multi.native.bottom);
  assert.deepEqual(result.multi.placement, { left: 0, top: 74 });
  assert.ok(result.multi.bounds);
  assert.ok(insideBounds(rectOf(result.multi.placement, { width: 127.2, height: 37.5 }), result.multi.bounds));
  assert.equal(overlaps(rectOf(result.multi.placement, { width: 127.2, height: 37.5 }), result.multi.native!), false);
  assert.equal(result.multi.selectionText, 'alpha beta gamma delta epsilon');
  assert.equal(result.multi.barHit, true);
  assert.ok(result.partial.anchor && result.partial.bounds);
  assert.ok(result.partial.whole.top < result.partial.anchor.top);
  assert.deepEqual(result.partial.placement, { left: 0, top: 64 });
  assert.ok(insideBounds(rectOf(result.partial.placement, { width: 127.2, height: 37.5 }), result.partial.bounds));
  assert.equal(overlaps(rectOf(result.partial.placement, { width: 127.2, height: 37.5 }), result.partial.native!), false);
  assert.equal(result.partial.selectionText, 'alpha beta gamma delta epsilon zeta eta theta');
  assert.equal(result.partial.barHit, true);
  assert.ok(near(result.clamped.top, 30));
  assert.ok(result.clamped.native && near(result.clamped.native.top, 30));
  assert.equal(result.clamped.placement, null);
  assert.equal(result.tight.placement, null);
  assert.equal(result.tight.short, null);
  assert.equal(result.tight.selectionText, 'tight line');
  assert.ok(result.restored.placement);
});

test('SD-030 placement ignores the native Quote bar fixture, including when it is absent, hidden or mutated', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, select, read, placeNative } = probe;
    const room = $('[data-conversation-session=A]'), row = $('[data-chat-flow-kind]');
    room.style.cssText = 'position:fixed;left:0;top:0;width:500px;height:300px;overflow:auto;display:block;margin:0;padding:0;border:0';
    row.style.cssText = 'width:auto;margin:0;padding:0;border:0';
    row.innerHTML = '<div style="height:1000px"></div><p id="noReadLine" style="width:220px;margin:0;font:16px/20px sans-serif">no read passage</p><div style="height:1000px"></div>';
    const p = document.getElementById('noReadLine')!, text = p.firstChild as Text;
    const roomRect = room.getBoundingClientRect(), pRect = p.getBoundingClientRect();
    room.scrollTop = Math.max(0, pRect.top - roomRect.top + room.scrollTop - 120);
    select(text, 0, text, text.length);
    const candidate = read(), pluginSize = { width: 127.2, height: 37.5 };
    const native = placeNative(candidate!.owner, 80);
    const bar = native.bar, button = bar.querySelector('button')!;
    const baseline = capture.assistantAddPlacement(getSelection(), candidate!.owner, pluginSize);
    bar.hidden = true;
    const hidden = capture.assistantAddPlacement(getSelection(), candidate!.owner, pluginSize);
    bar.hidden = false;
    bar.style.left = '0px'; bar.style.top = '0px'; bar.style.width = '200px'; bar.style.height = '60px';
    const moved = capture.assistantAddPlacement(getSelection(), candidate!.owner, pluginSize);
    bar.remove();
    const absent = capture.assistantAddPlacement(getSelection(), candidate!.owner, pluginSize);
    document.body.append(bar);
    const barRect = bar.getBoundingClientRect.bind(bar), buttonRect = button.getBoundingClientRect.bind(button);
    bar.getBoundingClientRect = () => { throw new Error('plugin read native Quote bar'); };
    button.getBoundingClientRect = () => { throw new Error('plugin read native Quote button'); };
    let guarded = null, threw = false;
    try { guarded = capture.assistantAddPlacement(getSelection(), candidate!.owner, pluginSize); }
    catch { threw = true; }
    finally { bar.getBoundingClientRect = barRect; button.getBoundingClientRect = buttonRect; }
    return { baseline, hidden, moved, absent, guarded, threw, selectionText: getSelection()!.toString(),
      barPresent: !!document.querySelector('[data-selection-action-bar]'),
      barRole: bar.getAttribute('data-selection-action-bar'), buttonText: (button.innerText || '').trim(),
      buttonType: button.getAttribute('type') };
  });
  assert.deepEqual(result.baseline, result.hidden);
  assert.deepEqual(result.baseline, result.moved);
  assert.deepEqual(result.baseline, result.absent);
  assert.deepEqual(result.baseline, result.guarded);
  assert.equal(result.threw, false);
  assert.equal(result.selectionText, 'no read passage');
  assert.equal(result.barPresent, true);
  assert.equal(result.barRole, '');
  assert.equal(result.buttonText, 'Quote text');
  assert.equal(result.buttonType, 'button');
});

test('SD-030 visible bounds clamp to the scoped composer seat and restore when it is removed', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, select, read, nativeGeometry } = probe;
    const room = $('[data-conversation-session=A]'), row = $('[data-chat-flow-kind]');
    room.style.cssText = 'position:fixed;left:0;top:0;width:500px;height:300px;overflow:hidden;display:block;margin:0;padding:0;border:0';
    const scroll = document.createElement('div');
    scroll.setAttribute('data-conversation-scroll', '');
    scroll.style.cssText = 'position:relative;height:100%;width:100%;overflow:hidden;';
    const composer = document.createElement('div');
    composer.setAttribute('data-composer-seat', '');
    composer.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:100px;background:#ddd;';
    row.style.cssText = 'margin:0;padding:0;border:0;width:auto';
    row.innerHTML = '<div style="height:140px"></div><p id="composerLine" style="width:220px;margin:0 0 0 100px;font:16px/20px sans-serif">composer passage</p>';
    scroll.append(row, composer);
    room.append(scroll);
    const p = document.getElementById('composerLine')!, text = p.firstChild as Text;
    select(text, 0, text, text.length);
    const candidate = read(), pluginSize = { width: 127.2, height: 37.5 };
    const withComposer = {
      geometry: nativeGeometry(candidate!.owner, 80),
      placement: capture.assistantAddPlacement(getSelection(), candidate!.owner, pluginSize),
      anchor: candidate!.anchor,
    };
    composer.remove();
    const withoutComposer = {
      geometry: nativeGeometry(candidate!.owner, 80),
      placement: capture.assistantAddPlacement(getSelection(), candidate!.owner, pluginSize),
      anchor: candidate!.anchor,
    };
    return { withComposer, withoutComposer, selectionText: getSelection()!.toString() };
  });
  assert.equal(result.selectionText, 'composer passage');
  assert.ok(result.withComposer.geometry && result.withoutComposer.geometry);
  assert.ok(near(result.withComposer.geometry.bounds.bottom, 200));
  assert.ok(near(result.withoutComposer.geometry.bounds.bottom, 300));
  assert.ok(result.withComposer.placement && result.withoutComposer.placement);
  assert.ok(near(result.withComposer.placement.top, result.withComposer.anchor.top));
  assert.ok(near(result.withoutComposer.placement.top, result.withComposer.anchor.bottom + 8));
  const withRect = rectOf(result.withComposer.placement, { width: 127.2, height: 37.5 });
  const withoutRect = rectOf(result.withoutComposer.placement, { width: 127.2, height: 37.5 });
  assert.ok(insideBounds(withRect, result.withComposer.geometry.bounds));
  assert.equal(overlaps(withRect, result.withComposer.geometry.rect!), false);
  assert.ok(insideBounds(withoutRect, result.withoutComposer.geometry.bounds));
  assert.equal(overlaps(withoutRect, result.withoutComposer.geometry.rect!), false);
});

test('SD-030 assistant-chat Add placement allows left-edge B fit without a 12px inset', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(() => {
    const { $, select, read, placeNative } = probe;
    const room = $('[data-conversation-session=A]'), row = $('[data-chat-flow-kind]');
    room.style.cssText = 'position:fixed;left:0;top:0;width:200px;height:300px;overflow:hidden;display:block;margin:0;padding:0;border:0';
    row.style.cssText = 'width:auto;margin:0;padding:0 0 0 20px;border:0';
    row.innerHTML = '<div style="height:140px"></div><p id="edgeLine" style="margin:0;font:16px/20px sans-serif">edge text</p>';
    const text = document.getElementById('edgeLine')!.firstChild as Text;
    select(text, 0, text, text.length);
    const candidate = read(), pluginSize = { width: 127.2, height: 37.5 };
    const native = placeNative(candidate!.owner, 80);
    const placement = candidate ? capture.assistantAddPlacement(getSelection(), candidate.owner, pluginSize) ?? null : null;
    return { candidate: !!candidate, quote: candidate?.quote ?? null, anchor: candidate?.anchor ?? null, size: pluginSize,
      bounds: native.geometry?.bounds ?? null, native: native.geometry?.rect ?? null, placement,
      selectionText: getSelection()!.toString() };
  });
  assert.equal(result.candidate, true);
  assert.equal(result.quote, 'edge text');
  assert.equal(result.selectionText, 'edge text');
  assert.ok(result.anchor && result.bounds && result.placement);
  assert.ok(result.anchor.left >= 20 && result.anchor.left < 30, JSON.stringify(result.anchor));
  assert.ok(result.placement.left < 12, JSON.stringify(result.placement));
  const rect = rectOf(result.placement, result.size);
  assert.ok(insideBounds(rect, result.bounds), JSON.stringify({ rect, bounds: result.bounds }));
  assert.equal(overlaps(rect, result.native!), false);
});

test('SD-030 source bounds start at the assistant Markdown root, not glyph/SVG/descendant overflow', async t => {
  const page = await fixturePage(t);
  const result = await page.evaluate(({ icon, katex }) => {
    const { $, select, read, placeNative } = probe;
    const room = $('[data-conversation-session=A]'), row = $('[data-chat-flow-kind]');
    room.style.cssText = 'position:fixed;left:0;top:0;width:500px;height:300px;overflow:hidden;display:block;margin:0;padding:0;border:0';
    row.style.cssText = 'width:auto;margin:0;padding:0;border:0';
    const pluginSize = { width: 127.2, height: 37.5 };
    const measure = () => {
      const candidate = read();
      const native = placeNative(candidate!.owner, 80);
      const placement = candidate ? capture.assistantAddPlacement(getSelection(), candidate.owner, pluginSize) ?? null : null;
      return { candidate: !!candidate, quote: candidate?.quote ?? null, anchor: candidate?.anchor ?? null,
        bounds: native.geometry?.bounds ?? null, native: native.geometry?.rect ?? null, placement,
        selectionText: getSelection()!.toString() };
    };
    const out: Record<string, any> = {};
    row.innerHTML = `<div class="_markdown_1ypvv_5" data-text-interaction-source=""><div style="height:120px"></div><p id="glyphP">Lead <a id="glyphA" href="https://example.invalid/glyph" target="_blank" rel="noopener noreferrer">${icon}Docs link</a> tail</p></div>`;
    const glyphA = document.getElementById('glyphA')!;
    select(glyphA.querySelector('path')!, 0, glyphA.lastChild!, glyphA.lastChild!.textContent!.length);
    out.glyphStart = measure();
    row.innerHTML = `<div class="_markdown_1ypvv_5"><div style="height:120px"></div><p id="katexP">${katex}</p></div>`;
    const katexRoot = document.querySelector('#katexP .katex')!;
    select(katexRoot, 0, katexRoot, 2);
    out.katexWhole = measure();
    row.innerHTML = '<div class="_markdown_1ypvv_5"><div style="height:120px"></div><p>Lead <span id="clipDesc" style="display:inline-block;overflow:hidden;width:90px;height:20px">clipped words</span> tail</p></div>';
    const clip = document.getElementById('clipDesc')!, clipText = clip.firstChild as Text;
    select(clipText, 0, clipText, clipText.length);
    out.descendantOverflow = measure();
    return { out, pluginSize };
  }, { icon: iconX3, katex: katexX2 });
  for (const name of ['glyphStart', 'katexWhole', 'descendantOverflow']) {
    const item = result.out[name];
    assert.equal(item.candidate, true, name);
    assert.ok(item.selectionText.length > 0, name);
    assert.ok(item.bounds && item.placement, name + ': placement must not collapse to the start element');
    const rect = rectOf(item.placement, result.pluginSize);
    assert.ok(insideBounds(rect, item.bounds), name + ': ' + JSON.stringify({ rect, bounds: item.bounds }));
    assert.equal(overlaps(rect, item.native!), false, name);
  }
  assert.equal(result.out.glyphStart.quote, 'Docs link');
  assert.equal(result.out.katexWhole.quote, 'x2');
  assert.equal(result.out.descendantOverflow.quote, 'clipped words');
});
