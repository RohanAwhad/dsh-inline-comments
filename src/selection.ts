import type { Rect } from './comments.ts';
import type { ChatNode } from './contracts.ts';
import { resolveFileLabel, resolveFilename } from './locations.ts';
import type { Lines, SidebarLocation } from './locations.ts';

const CONVERSATION = '[data-conversation-content][data-conversation-session]';
const PDF = '[data-pdf-preview]';
const RENDERER = `[data-document-markdown],[data-code-preview],[data-textpreview-plain],${PDF}`;
const CODE_SURFACE = '[data-code-block-content] pre code';
const TAB = '[data-sidebar-right-tab][data-sidebar-right-occurrence]';
const PANE = '[data-dockkit-pane],[data-dockkit-float]';
const OWNER = `${RENDERER},[data-textpreview-body],[data-document-preview],${TAB},${PANE},[data-sidebar-right-panel],[data-sidebar-right-session],[data-rightbar-col]`;
const CONTROL = 'button,input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="tab"],[role="toolbar"],[role="textbox"],[role="status"],[data-dockkit-float-title],[data-code-block-banner],[data-inline-comments-ui],iframe,object,embed,img,svg,canvas,video,audio';
const PREVIEW = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/';
const PDF_PAGE = '[data-pdf-page]', PDF_TEXT = '[data-pdf-text]';
const ZOOM_FRAME = '[data-document-zoom-frame]', ZOOM_PORT = '[data-document-zoom-scrollport]', ZOOM_SURFACE = '[data-document-zoom-surface]';
const PDF_STATUS = '[role="alert"],[role="status"],[data-textpreview-failed],[data-textpreview-meta-failed]';
const PDF_SENTINEL = 'div.endOfContent:empty';
const PDF_WRAPPER = 'span.markedContent';
const DOCUMENT_SLOT = 'sidebar.right.tab.document';
const OFFICE_PDF_SLOT = 'sidebar.right.tab.document.office.pdf';
const SVG_NS = 'http://www.w3.org/2000/svg';
const HTML_NS = 'http://www.w3.org/1999/xhtml';
const GLYPH_SHAPES = new Set(['path', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'rect']);
const GLYPH_SVG_ATTRS = new Set(['width', 'height', 'viewBox', 'fill', 'xmlns', 'class', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'fill-rule', 'clip-rule', 'aria-hidden']);
const GLYPH_SHAPE_ATTRS = new Set(['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'points', 'width', 'height', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'fill-rule', 'clip-rule', 'transform']);

type Source = { origin: 'sidebar'; location?: SidebarLocation } | { messageId: string; seq: number };
type Bounds = Pick<Range, 'startContainer' | 'startOffset' | 'endContainer' | 'endOffset'>;
type CwdOfResourceSession = (sessionId: string) => string | undefined;
interface PdfSnapshot {
  body: Element; root: Element; pages: readonly Element[];
  nodes: readonly Node[]; layout: readonly (number | string)[];
}
export interface Candidate {
  source: Source; quote: string; anchor: Rect;
  owner: Element; version: string; bounds: Bounds; pdf?: PdfSnapshot;
}
interface OwnedPassage {
  renderer: SidebarLocation['renderer']; root: HTMLElement; surface: Element;
  owner: HTMLElement; body: HTMLElement; pane: HTMLElement; title: HTMLElement;
  version: string; collapsedPanel?: HTMLElement;
}
type GlyphSlice = { text: Text; from: number; to: number };

function concealed(el: Element, collapsedPanel?: Element, glyphRoot = false): boolean {
  if (el.matches('[hidden],[inert]') || (!glyphRoot && el !== collapsedPanel && el.getAttribute('aria-hidden') === 'true')) return true;
  const style = getComputedStyle(el);
  return style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse' || style.contentVisibility === 'hidden' || style.opacity === '0';
}

function visible(el: Element, collapsedPanel?: Element): boolean {
  if (!el.isConnected) return false;
  for (let p: Element | null = el; p; p = p.parentElement) if (concealed(p, collapsedPanel)) return false;
  return true;
}

/** The slot's own mount binds the native bridge, including when its empty rail is hidden. */
export function foregroundConversation(dock: Element | null, sessionId: string): HTMLElement | undefined {
  const room = dock?.closest<HTMLElement>(CONVERSATION);
  if (!room || room.dataset.conversationSession !== sessionId || !dock?.parentElement || !visible(dock.parentElement)) return;
  const rooms = [...room.ownerDocument.querySelectorAll(CONVERSATION)].filter(el => !el.parentElement?.closest(CONVERSATION) && visible(el));
  if (rooms.length === 1 && rooms[0] === room && room.querySelectorAll('[data-inline-comments-dock]').length === 1) return room;
}

const elementOf = (node: Node): Element | null => node.nodeType === Node.ELEMENT_NODE ? node as Element : node.parentElement;
function edge(node: Node, offset: number, end: boolean): Element | null {
  // Element offsets address the gap between children, not a character in the container.
  let child = node.childNodes[offset - Number(end)];
  if (!child) return elementOf(node);
  while (end ? child.lastChild : child.firstChild) child = (end ? child.lastChild : child.firstChild)!;
  return elementOf(child);
}

function clipBounds(start: Element): Rect {
  let left = 0, top = 0, right = innerWidth, bottom = innerHeight;
  for (let el: Element | null = start; el; el = el.parentElement) {
    const { overflowX, overflowY, position, display } = getComputedStyle(el);
    if (display !== 'contents' && (overflowX !== 'visible' || overflowY !== 'visible')) {
      const r = el.getBoundingClientRect();
      if (overflowX !== 'visible') { left = Math.max(left, r.left); right = Math.min(right, r.right); }
      if (overflowY !== 'visible') { top = Math.max(top, r.top); bottom = Math.min(bottom, r.bottom); }
    }
    if (position === 'fixed') break; // A fixed float escapes the collapsed column above it.
  }
  return { left, top, right, bottom };
}

function visibleAnchor(range: Range, start: Element): Rect | undefined {
  const { left, top, right, bottom } = clipBounds(start);
  if (right <= left || bottom <= top || ![...range.getClientRects()].some(r => r.width > 0 && r.height > 0 && r.right > left && r.bottom > top && r.left < right && r.top < bottom)) return;
  const r = range.getBoundingClientRect();
  return { left: Math.max(left, r.left), top: Math.max(top, r.top), right: Math.min(right, r.right), bottom: Math.min(bottom, r.bottom) };
}

/** SD-015: the Add anchor of a glyph-intersecting selection is the clipped bounding box of its text slices. */
function textAnchor(range: Range, start: Element): Rect | undefined {
  const bounds = clipBounds(start);
  if (bounds.right <= bounds.left || bounds.bottom <= bounds.top) return;
  const root = elementOf(range.commonAncestorContainer) ?? start;
  const slice = root.ownerDocument.createRange();
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: node => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
  });
  let union: Rect | undefined, hit = false;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node as Text, svg = text.parentElement?.closest('svg');
    if (svg && toleratedGlyph(svg)) continue;
    const from = text === range.startContainer ? range.startOffset : 0;
    const to = text === range.endContainer ? range.endOffset : text.length;
    if (from >= to) continue;
    slice.setStart(text, from); slice.setEnd(text, to);
    for (const r of slice.getClientRects()) {
      union = union
        ? { left: Math.min(union.left, r.left), top: Math.min(union.top, r.top), right: Math.max(union.right, r.right), bottom: Math.max(union.bottom, r.bottom) }
        : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      if (hasArea(r) && r.right > bounds.left && r.bottom > bounds.top && r.left < bounds.right && r.top < bounds.bottom) hit = true;
    }
  }
  if (!union || !hit) return;
  const clipped = { left: Math.max(bounds.left, union.left), top: Math.max(bounds.top, union.top),
    right: Math.min(bounds.right, union.right), bottom: Math.min(bounds.bottom, union.bottom) };
  return hasArea(clipped) ? clipped : undefined;
}

function cleanRange(range: Range, surface: Element, plain: boolean, collapsedPanel?: Element, allowGlyph = false): boolean {
  const common = elementOf(range.commonAncestorContainer);
  const root = common && surface.contains(common) ? common : surface;
  if (root.closest(CONTROL) || !visible(root, collapsedPanel)) return false;
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | (plain ? NodeFilter.SHOW_TEXT : 0), {
    acceptNode: n => range.intersectsNode(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
  });
  for (let n: Node | null = root; n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) {
      if (!n.parentElement?.closest('pre[data-textpreview-page] [data-textpreview-line]')) return false;
    } else {
      const el = n as Element, svg = allowGlyph ? el.closest('svg') : null, glyph = svg && toleratedGlyph(svg) ? svg : null;
      if (el.matches(CONTROL) && !glyph) return false;
      if ((el !== surface && el.matches(`${OWNER},[data-chat-flow-kind],[data-chat-group-part="reasoning"]`))
        || concealed(el, collapsedPanel, el === glyph) || getComputedStyle(el).userSelect === 'none') return false;
    }
  }
  return true;
}

/** Only pinned host boundaries count. In particular the selected title and its body share a tab AND occurrence. */
function sidebar(start: Element, end: Element, room: HTMLElement): OwnedPassage | undefined {
  const above = (el?: Element | null) => el?.parentElement?.closest<HTMLElement>(OWNER);
  const renderer = start.closest<HTMLElement>(OWNER), body = above(renderer), preview = above(body), tab = above(preview);
  const pane = above(tab), panel = above(pane), view = above(panel), column = above(view);
  if (!renderer?.matches(RENDERER) || !body?.hasAttribute('data-textpreview-body') || !preview?.hasAttribute('data-document-preview') || !tab?.matches(TAB)
    || !pane?.matches(PANE) || !panel?.hasAttribute('data-sidebar-right-panel') || !view?.hasAttribute('data-sidebar-right-session')
    || !column?.hasAttribute('data-rightbar-col') || above(column) || !column.parentElement?.contains(room) || column.contains(room)
    || !column.parentElement.querySelector(':scope > [data-shell-overlay]') || column.parentElement.querySelectorAll(':scope > [data-rightbar-col]').length !== 1
    || panel.dataset.sidebarRightSession !== room.dataset.conversationSession || view.dataset.sidebarRightSession !== room.dataset.conversationSession) return;
  const views = [...column.querySelectorAll('[data-sidebar-right-session]:not([data-sidebar-right-panel])')].filter(el => above(el) === column && visible(el));
  if (views.length !== 1 || views[0] !== view) return;
  const float = pane.hasAttribute('data-dockkit-float'), paneId = float ? pane.dataset.dockkitFloat : pane.dataset.dockkitPane;
  const host = pane.closest<HTMLElement>('[data-dockkit-host]')?.dataset.dockkitHost;
  const collapsed = !panel.hasAttribute('data-sidebar-right-open');
  if (!paneId || (float && pane.hasAttribute('data-dockkit-pane')) || (host !== undefined && host !== (float ? 'float' : 'dock'))
    || (collapsed && !float) || tab.closest('[data-dockkit-tab],[data-dockkit-float-title]')) return;
  const collapsedPanel = collapsed && float ? panel : undefined;
  const bodies = [...panel.querySelectorAll<HTMLElement>(`div${TAB}`)].filter(el => {
    const parent = above(el);
    return parent?.matches(PANE) && above(parent) === panel && (!collapsed || parent.hasAttribute('data-dockkit-float'))
      && (parent === pane || el.dataset.sidebarRightOccurrence === tab.dataset.sidebarRightOccurrence) && visible(el, collapsedPanel);
  });
  if (bodies.length !== 1 || bodies[0] !== tab) return;
  const heads = [...pane.querySelectorAll<HTMLElement>(float ? '[data-dockkit-float-title]' : '[data-dockkit-tab][role="tab"][aria-selected="true"]')]
    .filter(head => head.closest(PANE) === pane && !head.closest(TAB) && visible(head, collapsedPanel));
  const title = heads[0]?.querySelector<HTMLElement>(TAB);
  const { sidebarRightTab: id, sidebarRightOccurrence: occurrence } = tab.dataset;
  if (!id || !occurrence || heads.length !== 1 || !title || title.dataset.sidebarRightTab !== id || title.dataset.sidebarRightOccurrence !== occurrence
    || (!float && heads[0].dataset.dockkitTab !== id) || (pane.dataset.dockkitContent !== undefined && pane.dataset.dockkitContent !== id)
    || !visible(title, collapsedPanel)) return;
  const plain = renderer.hasAttribute('data-textpreview-plain'), code = renderer.hasAttribute('data-code-preview');
  const selected = preview.dataset.documentPreview;
  const kind = renderer.matches(PDF) ? (selected === PREVIEW + 'office' ? 'office' : 'pdf') : plain ? 'text' : code ? 'code' : 'markdown';
  if (selected !== PREVIEW + kind) return;
  const surface = code ? start.closest(CODE_SURFACE) : renderer;
  if (!surface || !renderer.contains(surface) || !surface.contains(end)) return;
  return { renderer: kind, root: renderer, surface, owner: preview, body, pane, title, collapsedPanel,
    version: JSON.stringify([paneId, id, occurrence, preview.dataset.documentPreview, preview.dataset.textpreviewUrl]) };
}

const emptyNode = (node: Node): boolean => node.nodeType === Node.COMMENT_NODE || (node.nodeType === Node.TEXT_NODE && !node.nodeValue);

const allowlisted = (el: Element, names: ReadonlySet<string>): boolean => [...el.attributes].every(attr => names.has(attr.name));

function glyphShape(el: Element): boolean {
  if (el.namespaceURI !== SVG_NS || !GLYPH_SHAPES.has(el.localName) || !allowlisted(el, GLYPH_SHAPE_ATTRS)) return false;
  return [...el.childNodes].every(emptyNode);
}

function glyphGroup(el: Element): boolean {
  if (el.namespaceURI !== SVG_NS || el.localName !== 'g' || !allowlisted(el, GLYPH_SHAPE_ATTRS)) return false;
  return [...el.childNodes].every(node => emptyNode(node) || node instanceof Element && glyphShape(node));
}

/** R-013: only the rendered anchor's leading direct aria-hidden glyph with an allowlisted shape-only subtree. */
function toleratedGlyph(svg: Element): boolean {
  if (svg.namespaceURI !== SVG_NS || svg.localName !== 'svg' || svg.getAttribute('aria-hidden') !== 'true'
    || !allowlisted(svg, GLYPH_SVG_ATTRS)) return false;
  const anchor = svg.parentElement;
  if (!anchor || anchor.namespaceURI !== HTML_NS || anchor.localName !== 'a' || !anchor.hasAttribute('href')) return false;
  for (let sibling = svg.previousSibling; sibling; sibling = sibling.previousSibling) if (!emptyNode(sibling)) return false;
  return [...svg.childNodes].every(node => emptyNode(node)
    || node instanceof Element && (node.localName === 'g' ? glyphGroup(node) : glyphShape(node)));
}

function selectedGlyph(range: Range, surface: Element): boolean {
  return [...surface.querySelectorAll('svg')].some(svg => range.intersectsNode(svg) && toleratedGlyph(svg));
}
const onlyRangeChildren = (range: Range, parent: Element, ...allowed: Element[]): boolean => [...parent.childNodes]
  .every(node => emptyNode(node) || (node instanceof Element && allowed.includes(node)) || !range.intersectsNode(node));

function pdfPage(range: Range, page: HTMLElement): { surface: HTMLElement; layer: HTMLElement; glyphs: GlyphSlice[] } | null | undefined {
  if (page.matches(`${OWNER},${CONTROL}`)) return;
  if (onlyRangeChildren(range, page)) return null; // e.g. a boundary at page offset zero
  const surface = page.firstElementChild, canvas = surface?.firstElementChild, overlay = canvas?.nextElementSibling;
  const layer = overlay?.firstElementChild;
  if (!(surface instanceof HTMLElement) || !surface.matches(ZOOM_SURFACE) || !onlyRangeChildren(range, page, surface)
    || !canvas?.matches('canvas') || canvas.hasChildNodes() || !overlay?.matches(PDF_TEXT) || surface.childElementCount !== 2
    || !(layer instanceof HTMLElement) || !layer.matches('.textLayer') || overlay.childElementCount !== 1
    || !onlyRangeChildren(range, surface, canvas, overlay) || !onlyRangeChildren(range, overlay, layer)
    || [surface, overlay, layer].some(el => el.matches(`${OWNER},${CONTROL}`))) return;

  const glyphs: GlyphSlice[] = [];
  const walker = layer.ownerDocument.createTreeWalker(layer, NodeFilter.SHOW_ALL, {
    acceptNode: node => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (emptyNode(node)) continue;
    if (node instanceof Text) {
      const from = node === range.startContainer ? range.startOffset : 0;
      const to = node === range.endContainer ? range.endOffset : node.length;
      if (from >= to) continue;
      const span = node.parentElement!;
      if (!span.matches('span[role="presentation"]:not(.markedContent)') || span.childNodes.length !== 1
        || getComputedStyle(span).userSelect === 'none') return;
      glyphs.push({ text: node, from, to });
    } else if (!(node instanceof HTMLElement) || node.matches(`${OWNER},${CONTROL},${PDF_PAGE},${PDF_TEXT},${ZOOM_FRAME},${ZOOM_PORT},${ZOOM_SURFACE}`)
      || !(node.parentElement === layer || node.parentElement?.matches(PDF_WRAPPER))
      || !(node.matches(`${PDF_WRAPPER},${PDF_SENTINEL},br[role="presentation"]:empty`)
        || (node.matches('span[role="presentation"]') && node.childNodes.length === 1 && node.firstChild instanceof Text))) return;
  }
  if (!glyphs.length) return null;
  // The renderer appends the sentinel only when PDF.js finishes the layer. A page can retain a surface on failure.
  const sentinels = layer.querySelectorAll('.endOfContent');
  if (page.childElementCount !== 1 || page.querySelector(PDF_STATUS) || page.querySelectorAll('.textLayer').length !== 1
    || page.querySelectorAll(PDF_TEXT).length !== 1 || page.querySelectorAll(ZOOM_SURFACE).length !== 1
    || sentinels.length !== 1 || !sentinels[0].matches(PDF_SENTINEL)
    || !(sentinels[0].parentElement === layer || sentinels[0].parentElement?.matches(PDF_WRAPPER))) return;
  return { surface, layer, glyphs };
}

function clipRect(a: Rect, b: Rect, x = true, y = true): Rect {
  return {
    left: x ? Math.max(a.left, b.left) : a.left, right: x ? Math.min(a.right, b.right) : a.right,
    top: y ? Math.max(a.top, b.top) : a.top, bottom: y ? Math.min(a.bottom, b.bottom) : a.bottom,
  };
}
const rectValues = ({ left, top, right, bottom }: Rect): number[] => [left, top, right, bottom];
const hasArea = (r: Rect): boolean => r.right > r.left && r.bottom > r.top && rectValues(r).every(Number.isFinite);

function clientRect(el: HTMLElement): Rect {
  const { left, top, width, height } = el.getBoundingClientRect();
  const x = el.offsetWidth ? width / el.offsetWidth : 0, y = el.offsetHeight ? height / el.offsetHeight : 0;
  const l = left + el.clientLeft * x, t = top + el.clientTop * y;
  return { left: l, top: t, right: l + el.clientWidth * x, bottom: t + el.clientHeight * y };
}

function hostSlot(el: Element | null, name: string): boolean {
  return !!el && el.localName === 'div' && el.namespaceURI === HTML_NS && el.getAttribute('data-slot') === name
    && !el.matches(`${OWNER},${CONTROL}`);
}

/** The zoom frame sits under the shipped host slot/OfficeBody wrappers or the simplified fixture forms. */
function frameInBody(frame: Element, body: Element, renderer: OwnedPassage['renderer']): boolean {
  const parent = frame.parentElement;
  if (!parent) return false;
  if (renderer === 'pdf') return parent === body || hostSlot(parent, DOCUMENT_SLOT) && parent.parentElement === body;
  const container = hostSlot(parent, OFFICE_PDF_SLOT) ? parent.parentElement : parent;
  if (!container || container === body || container.localName !== 'div' || container.namespaceURI !== HTML_NS
    || container.hasAttribute('data-slot') || container.matches(`${OWNER},${CONTROL}`)) return false;
  const above = container.parentElement;
  return above === body || !!above && hostSlot(above, DOCUMENT_SLOT) && above.parentElement === body;
}

function pdfSelection(range: Range, passage: OwnedPassage, room: HTMLElement): { anchor: Rect; pdf: PdfSnapshot } | undefined {
  const { root, body, owner, pane, title, collapsedPanel } = passage;
  const port = root.parentElement, frame = port?.parentElement;
  if (!port?.matches(ZOOM_PORT) || !frame?.matches(ZOOM_FRAME) || frame.closest(CONTROL)
    || body.parentElement !== owner || owner.querySelectorAll(':scope > [data-textpreview-body]').length !== 1
    || !frameInBody(frame, body, passage.renderer)
    || [PDF, ZOOM_FRAME, ZOOM_PORT].some(marker => body.querySelectorAll(marker).length !== 1)
    || !onlyRangeChildren(range, port, root) || !visible(root, collapsedPanel)
    || [...owner.querySelectorAll(PDF_STATUS)].some(el => !root.contains(el))) return;
  const mode = frame.dataset.documentZoomMode, zoom = Number(getComputedStyle(frame).getPropertyValue('--document-zoom'));
  if ((mode !== 'fit-width' && mode !== 'fixed') || !Number.isFinite(zoom) || zoom <= 0) return;

  const pages: HTMLElement[] = [], nodes = new Set<Node>();
  const track = (el: Element) => {
    for (let parent: Element | null = el; parent && !nodes.has(parent); parent = parent.parentElement) nodes.add(parent);
  };
  track(title); track(room);
  const portBox = clientRect(port), paneBox = clientRect(pane);
  if (!hasArea(portBox) || !hasArea(paneBox)) return;
  const paneClip = clipRect(clipRect({ left: 0, top: 0, right: innerWidth, bottom: innerHeight }, portBox), paneBox);
  const layout: (number | string)[] = [mode, zoom, innerWidth, innerHeight, port.scrollLeft, port.scrollTop, ...rectValues(portBox), ...rectValues(paneBox)];
  const numbers = new Map<string, number>();
  for (const page of root.querySelectorAll<HTMLElement>(PDF_PAGE)) {
    const number = page.dataset.pdfPage!;
    numbers.set(number, (numbers.get(number) ?? 0) + 1);
  }
  const slice = root.ownerDocument.createRange();
  let previous: number | undefined, anchor: Rect | undefined;
  for (const page of root.childNodes) {
    if (emptyNode(page) || !range.intersectsNode(page)) continue;
    if (!(page instanceof HTMLElement) || !page.matches(PDF_PAGE)) return;
    const selected = pdfPage(range, page);
    if (selected === undefined) return;
    if (!selected) {
      // Being intersected does not select a character at offset zero (or at a preceding run's end).
      if (!page.contains(range.startContainer) && !page.contains(range.endContainer)) return;
      continue;
    }
    const number = positiveLine(page.dataset.pdfPage);
    if (number === undefined || numbers.get(String(number)) !== 1 || (previous !== undefined && number !== previous + 1)) return;
    previous = number;
    pages.push(page);
    const { layer, surface, glyphs } = selected;
    if (!visible(layer, collapsedPanel)) return;
    const box = surface.getBoundingClientRect();
    if (!hasArea(box)) return;
    layout.push(number, ...rectValues(box));
    for (const { text, from, to } of glyphs) {
      let clip = clipRect(paneClip, box);
      const span = text.parentElement!;
      for (let el: HTMLElement | null = span; el; el = el.parentElement) {
        const style = getComputedStyle(el);
        if (el !== collapsedPanel && concealed(el, collapsedPanel)) return;
        const x = style.overflowX !== 'visible', y = style.overflowY !== 'visible';
        if ((x || y) && style.display !== 'contents') clip = clipRect(clip, clientRect(el), x, y);
        if (style.position === 'fixed') break; // Do not clip a fixed float to the collapsed dock column.
      }
      track(span); nodes.add(text);
      layout.push(from, to, text.data.slice(from, to), ...rectValues(clip));
      slice.setStart(text, from); slice.setEnd(text, to);
      for (const rect of slice.getClientRects()) {
        if (!hasArea(rect)) continue;
        layout.push(...rectValues(rect));
        const fragment = clipRect(clip, rect);
        if (!anchor && hasArea(fragment)) anchor = fragment;
      }
    }
  }
  if (anchor) return { anchor, pdf: { body, root, pages, nodes: [...nodes], layout } };
}

type TextSpan = Readonly<{ start: number; end: number }>;
const textOf = (node: Node): string => node instanceof Element || node.nodeType === Node.TEXT_NODE ? node.textContent ?? '' : '';

function selectedTextSpan(surface: Element, range: Range, length: number): TextSpan {
  // A boundary above the owned surface is before all its text at the start edge.
  const prefix = surface.ownerDocument.createRange();
  prefix.selectNodeContents(surface);
  if (!surface.contains(range.startContainer)) return { start: 0, end: length };
  prefix.setEnd(range.startContainer, range.startOffset);
  const start = prefix.toString().length;
  return { start, end: start + length };
}

function codeLines({ root, surface }: OwnedPassage, { start, end }: TextSpan): Lines | undefined {
  const block = surface.closest('[data-code-block-content]')?.parentElement;
  if (!surface.parentElement?.matches('pre') || !block?.matches('[data-line-numbers="true"]')
    || !root.contains(block) || root.querySelectorAll(CODE_SURFACE).length !== 1) return;

  // The pinned renderer's numbered block is one accumulated prefix from line 1.
  // A direct LF is part of the preceding row; visual wraps and token spans are not rows.
  let offset = 0, line = 0, first = 0, last = 0, expectRow = true;
  for (const node of surface.childNodes) {
    const text = textOf(node);
    if (node instanceof Element && node.matches('span.line')) {
      if (!expectRow || text.includes('\n')) return;
      line++;
      expectRow = false;
    } else if (text) {
      if (expectRow || node.nodeType !== Node.TEXT_NODE || text !== '\n') return;
      expectRow = true;
    }
    offset += text.length;
    if (text && offset > start) { first ||= line; last = line; }
    if (offset >= end) return first ? { first, last } : undefined;
  }
}

function positiveLine(raw: string | undefined): number | undefined {
  const line = Number(raw);
  if (Number.isSafeInteger(line) && line > 0 && String(line) === raw) return line;
}

function plainLines(surface: Element, { start, end }: TextSpan): Lines | undefined {
  let offset = 0, first = 0, last = 0;
  for (const page of surface.childNodes) {
    const size = textOf(page).length;
    if (!size || offset + size <= start) { offset += size; continue; }
    if (!(page instanceof HTMLElement) || !page.matches('pre[data-textpreview-page]')) return;
    const pageStart = positiveLine(page.dataset.textpreviewPage);
    if (pageStart === undefined) return;
    let index = 0;
    for (const row of page.childNodes) {
      const text = textOf(row);
      if (row instanceof HTMLElement && row.matches('div[data-textpreview-line]')) {
        // TextBody contributes one LF, including on a blank source row.
        if (!text.endsWith('\n') || text.indexOf('\n') !== text.length - 1) return;
        if (offset + text.length > start) {
          const line = positiveLine(row.dataset.textpreviewLine);
          if (line === undefined || line !== pageStart + index || (last && line !== last + 1)) return;
          first ||= line;
          last = line;
        }
        index++;
      } else if (text) return;
      offset += text.length;
      if (offset >= end) return first ? { first, last } : undefined;
    }
  }
}

function headerPath(owner: HTMLElement): string | undefined {
  // TextPreview gives its header PathLabel both markers; a label inside the document cannot veto.
  const labels = owner.querySelectorAll(':scope > :not([data-textpreview-body]) > span[data-textpreview-path][data-path-label]');
  if (labels.length === 1) return labels[0].getAttribute('title') ?? undefined;
}

function resolveSidebarLocation(passage: OwnedPassage, range: Range, length: number, destinationSessionId: string,
  cwdOfResourceSession: CwdOfResourceSession): SidebarLocation | undefined {
  const { owner, renderer, surface } = passage;
  if (renderer === 'pdf' || renderer === 'office') {
    const file = resolveFilename(owner.dataset.textpreviewUrl);
    return file && { renderer, file };
  }
  const file = resolveFileLabel(owner.dataset.textpreviewUrl, destinationSessionId, cwdOfResourceSession, headerPath(owner));
  if (!file) return;
  if (renderer === 'markdown') return { renderer, file: { kind: 'filename', value: file.value.slice(file.value.lastIndexOf('/') + 1) } };
  const span = selectedTextSpan(surface, range, length);
  const lines = renderer === 'code' ? codeLines(passage, span) : plainLines(surface, span);
  return lines ? { renderer, file, lines } : { renderer, file };
}

function pdfRootOf(range: Range): HTMLElement | null | undefined {
  const common = elementOf(range.commonAncestorContainer);
  return common?.closest<HTMLElement>(PDF) ?? (common?.matches(ZOOM_PORT) ? common.querySelector<HTMLElement>(`:scope > ${PDF}`) : undefined);
}

function rangeBounds(range: Range): Bounds {
  const { startContainer, startOffset, endContainer, endOffset } = range;
  // On older Chromium PDF.js relocates its empty sentinel even while endpoints stay selected.
  const withoutSentinel = (node: Node, offset: number) => node instanceof HTMLElement && node.matches(`.textLayer,${PDF_WRAPPER}`)
    && node.closest('.textLayer')?.parentElement?.matches(PDF_TEXT) && node.closest(PDF)
    ? offset - [...node.children].filter(child => child.matches(PDF_SENTINEL) && [...node.childNodes].indexOf(child) < offset).length : offset;
  return { startContainer, startOffset: withoutSentinel(startContainer, startOffset), endContainer, endOffset: withoutSentinel(endContainer, endOffset) };
}

/** Read only: a single native range in one live owner, or no pending action. */
export function resolveSelection(selection: Selection | null, room: HTMLElement | undefined, nodes: { get(key: string): ChatNode | undefined },
  cwdOfResourceSession: CwdOfResourceSession = () => undefined): Candidate | undefined {
  if (!room || selection?.rangeCount !== 1 || selection.isCollapsed) return;
  const range = selection.getRangeAt(0);
  const { startContainer, startOffset, endContainer, endOffset } = range;
  if (!startContainer.isConnected || !endContainer.isConnected || startContainer.ownerDocument !== room.ownerDocument
    || endContainer.ownerDocument !== room.ownerDocument) return;
  const bounds = rangeBounds(range), pdfRoot = pdfRootOf(range);
  if (pdfRoot) {
    const passage = sidebar(pdfRoot, pdfRoot, room);
    if (!passage) return;
    const rendered = pdfSelection(range, passage, room);
    if (!rendered) return;
    const quote = selection.toString();
    if (!quote.trim()) return;
    const location = resolveSidebarLocation(passage, range, quote.length, room.dataset.conversationSession!, cwdOfResourceSession);
    const source: Source = location ? { origin: 'sidebar', location } : { origin: 'sidebar' };
    return { source, quote, owner: passage.owner, version: passage.version, bounds, ...rendered };
  }
  const start = edge(startContainer, startOffset, false), end = edge(endContainer, endOffset, true);
  if (!start || !end || !start.isConnected || !end.isConnected || start.ownerDocument !== room.ownerDocument || end.ownerDocument !== room.ownerDocument) return;
  const boundsStart = elementOf(range.commonAncestorContainer) ?? start;
  const visibleRect = visibleAnchor(range, boundsStart);
  if (!visibleRect || visibleRect.right <= visibleRect.left || visibleRect.bottom <= visibleRect.top) return;
  const row = start.closest<HTMLElement>('[data-chat-flow-kind]');
  if (row) {
    const key = row.dataset.chatNodeKey, node = key && nodes.get(key);
    if (row.closest(CONVERSATION) !== room || end.closest('[data-chat-flow-kind]') !== row || row.dataset.chatFlowKind !== 'assistant-step'
      || start.closest('[data-chat-group-part="reasoning"]') || !node || node.kind !== 'assistant-step' || node.data.status === 'running' || !node.data.finalNode
      || !cleanRange(range, row, false, undefined, true)) return;
    const anchor = selectedGlyph(range, row) ? textAnchor(range, boundsStart) : visibleRect;
    if (!anchor) return;
    const { seq, messageId = key! } = node.data.finalNode;
    const quote = selection.toString().trim();
    if (quote) return { source: { messageId, seq }, quote, anchor, owner: row, version: JSON.stringify([key, messageId, seq]), bounds };
    return;
  }
  const passage = sidebar(start, end, room);
  if (!passage || passage.renderer === 'pdf' || passage.renderer === 'office'
    || !cleanRange(range, passage.surface, passage.renderer === 'text', passage.collapsedPanel, passage.renderer === 'markdown')) return;
  const anchor = passage.renderer === 'markdown' && selectedGlyph(range, passage.surface) ? textAnchor(range, boundsStart) : visibleRect;
  if (!anchor) return;
  // DOM Range reads only the selected source characters in numbered code / plain lines.
  // Browser selection text supplies the rendered paragraph breaks for Markdown prose.
  const quote = passage.renderer === 'markdown' ? selection.toString() : range.toString();
  if (!quote.trim()) return;
  const location = resolveSidebarLocation(passage, range, quote.length, room.dataset.conversationSession!, cwdOfResourceSession);
  const source: Source = location ? { origin: 'sidebar', location } : { origin: 'sidebar' };
  return { source, quote, anchor, owner: passage.owner, version: passage.version, bounds };
}

function sameBounds(a: Bounds | undefined, b: Bounds | undefined): boolean {
  return a === b || !!a && !!b && a.startContainer === b.startContainer && a.startOffset === b.startOffset
    && a.endContainer === b.endContainer && a.endOffset === b.endOffset;
}

function sameLocation(a: Source, b: Source): boolean {
  const left = 'origin' in a ? a.location : undefined, right = 'origin' in b ? b.location : undefined;
  return left === right || !!left && !!right && left.renderer === right.renderer
    && left.file.kind === right.file.kind && left.file.value === right.file.value
    && left.lines?.first === right.lines?.first && left.lines?.last === right.lines?.last;
}

const sameItems = <T>(a: readonly T[], b: readonly T[]): boolean => a.length === b.length && a.every((value, i) => value === b[i]);

export function sameSelection(a: Candidate, b: Candidate | undefined): boolean {
  return !!b && a.owner === b.owner && a.version === b.version && a.quote === b.quote && sameBounds(a.bounds, b.bounds) && sameLocation(a.source, b.source)
    && (a.pdf === b.pdf || !!a.pdf && !!b.pdf && sameItems(a.pdf.nodes, b.pdf.nodes) && sameItems(a.pdf.layout, b.pdf.layout))
    && a.anchor.left === b.anchor.left && a.anchor.top === b.anchor.top && a.anchor.right === b.anchor.right && a.anchor.bottom === b.anchor.bottom;
}

const VIEW_ATTR = /^(?:style|class|role|hidden|inert|aria-hidden|aria-selected|data-(?:main-rotation|conversation-.+|sidebar-right-.+|dockkit-.+|document-(?:preview|zoom-.+)|pdf-.+|textpreview-(?:body|url|state|(?:meta-)?failed)))$/;

/** A transient owner/visibility change can already have reverted when the observer or click runs. */
export function invalidatedPdf(candidate: Candidate, records: readonly MutationRecord[]): boolean {
  const pdf = candidate.pdf;
  if (!pdf || !records.length) return false;
  const tracked = new Set(pdf.nodes);
  const statusArea = (node: Node) => (pdf.body.contains(node) && !pdf.root.contains(node)) || pdf.pages.some(page => page.contains(node));
  return records.some(record => {
    const { target, oldValue, attributeName } = record;
    if (record.type === 'characterData') return tracked.has(target) && oldValue !== target.nodeValue;
    if (record.type === 'childList') {
      return [...record.removedNodes].some(node => tracked.has(node)) || (statusArea(target)
        && [...record.addedNodes, ...record.removedNodes].some(node => node instanceof Element && (node.matches(PDF_STATUS) || node.querySelector(PDF_STATUS))));
    }
    if (!(target instanceof Element) || !attributeName || !VIEW_ATTR.test(attributeName)) return false;
    const current = target.getAttribute(attributeName);
    if (oldValue === current) return false;
    if (!tracked.has(target)) return statusArea(target) && (target.matches(PDF_STATUS) || (attributeName === 'role' && (oldValue === 'alert' || oldValue === 'status'))
      || attributeName === 'data-textpreview-failed' || attributeName === 'data-textpreview-meta-failed');
    if (attributeName === 'class' && target.matches('.textLayer')) {
      const withoutSelecting = (value: string | null) => value?.split(/\s+/).filter(name => name !== 'selecting').join(' ');
      return withoutSelecting(oldValue) !== withoutSelecting(current);
    }
    return true;
  });
}

/** Visibility changes can reveal a retained Range. Only changed endpoints or a new native selection gesture count. */
export function observeSelection(change: (selection: Selection | null) => void, dismiss: () => void): () => void {
  const rangeOf = (s: Selection | null) => s?.rangeCount === 1 && !s.isCollapsed ? s.getRangeAt(0) : undefined;
  const snapshot = (r: Range | undefined): Bounds | undefined => r && rangeBounds(r);
  const inPopup = (e: Event) => e.target instanceof Element && e.target.closest('[data-inline-comments-ui]');
  let seen = snapshot(rangeOf(document.getSelection()));
  let pressed: Node | undefined, started: Node | undefined;
  const sample = (from?: Node, freshStart?: Node) => {
    const selection = document.getSelection(), range = rangeOf(selection), bounds = snapshot(range);
    const changed = !sameBounds(seen, bounds);
    seen = bounds; // Save offsets, not a live Range; even a hidden selection has endpoints.
    if ((!from || range?.intersectsNode(from)) && (changed || (freshStart && range?.intersectsNode(freshStart)))) change(selection);
  };
  const nativeChange = () => { if (!pressed) sample(); };
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || inPopup(e) || !(e.target instanceof Node)) return;
    pressed = e.target; started = undefined; seen = snapshot(rangeOf(document.getSelection())); dismiss();
  };
  const start = (e: Event) => { if (pressed && e.target instanceof Node) started = e.target; };
  const up = () => {
    if (pressed) sample(pressed, started);
    pressed = started = undefined;
  };
  const cancel = () => { pressed = started = undefined; seen = snapshot(rangeOf(document.getSelection())); dismiss(); };
  document.addEventListener('selectionchange', nativeChange);
  document.addEventListener('pointerdown', down, true);
  document.addEventListener('selectstart', start, true);
  document.addEventListener('pointerup', up, true);
  document.addEventListener('pointercancel', cancel, true);
  document.addEventListener('scroll', dismiss, true);
  return () => {
    document.removeEventListener('selectionchange', nativeChange);
    document.removeEventListener('pointerdown', down, true);
    document.removeEventListener('selectstart', start, true);
    document.removeEventListener('pointerup', up, true);
    document.removeEventListener('pointercancel', cancel, true);
    document.removeEventListener('scroll', dismiss, true);
  };
}
