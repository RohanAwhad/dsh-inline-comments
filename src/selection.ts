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
const OFFICE_NATIVE_SLOT = 'sidebar.right.tab.document.office.native';
const OFFICE_PDF_SLOT = 'sidebar.right.tab.document.office.pdf';
const SVG_NS = 'http://www.w3.org/2000/svg';
const HTML_NS = 'http://www.w3.org/1999/xhtml';
const GLYPH_SHAPES = new Set(['path', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'rect']);
const GLYPH_SVG_ATTRS = new Set(['width', 'height', 'viewBox', 'fill', 'xmlns', 'class', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'fill-rule', 'clip-rule', 'aria-hidden']);
const GLYPH_SHAPE_ATTRS = new Set(['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'points', 'width', 'height', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'fill-rule', 'clip-rule', 'transform']);
const LINK_SHAPE_ATTRS = new Set([...GLYPH_SHAPE_ATTRS, 'vector-effect']);
const FILE_MENTION = '_fileMention_1ypvv_85', FILE_LINK = '_fileLink_1ypvv_59', LINK_ICON = '_linkIcon_1ypvv_94';
const FILE_MENTION_V3 = 'G5Nw3G_fileMention', FILE_LINK_V3 = 'G5Nw3G_fileLink', LINK_ICON_V3 = 'G5Nw3G_linkIcon';
const MARKDOWN_ROOT_V3 = 'G5Nw3G_markdown';
const MATHML_NS = 'http://www.w3.org/1998/Math/MathML';
const BLOCKS = 'p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,pre,.katex-display';
const MATH_WRAPPERS = '.katex,.katex-display,.katex-mathml,.katex-html,.katex-error,math';
const RESERVED_MATH = new Set(['katex', 'katex-display', 'katex-mathml', 'katex-html', 'katex-error']);
const MATHML_ELEMENTS = new Set(['math', 'semantics', 'annotation', 'mrow', 'mi', 'mn', 'mo', 'mtext', 'mspace', 'mfrac', 'msqrt', 'mroot', 'mstyle', 'merror', 'mpadded', 'mphantom', 'mtable', 'mtr', 'mtd', 'munder', 'mover', 'munderover', 'msub', 'msup', 'msubsup', 'mmultiscripts', 'mprescripts', 'none', 'menclose', 'mstack', 'mlongdiv', 'msgroup', 'msrow', 'mscarries', 'mscarry', 'msline']);
const MATHML_ATTRS = new Set(['mathvariant', 'mathsize', 'mathcolor', 'mathbackground', 'stretchy', 'symmetric', 'lspace', 'rspace', 'minsize', 'maxsize', 'width', 'height', 'depth', 'voffset', 'linethickness', 'scriptlevel', 'displaystyle', 'movablelimits', 'accent', 'accentunder', 'notation', 'columnspacing', 'rowspacing', 'columnlines', 'rowlines', 'frame', 'framespacing', 'columnalign', 'rowalign', 'columnspan', 'rowspan', 'align', 'separator', 'form', 'fence']);
const MATH_SPAN_ATTRS = new Set(['class', 'style']);
const MATH_HTML_ATTRS = new Set(['class', 'style', 'aria-hidden']);
const MATH_SVG_ATTRS = new Set([...[...GLYPH_SVG_ATTRS].filter(name => name !== 'aria-hidden'), 'preserveAspectRatio', 'style']);
const MATH_SHAPE_ATTRS = new Set([...GLYPH_SHAPE_ATTRS, 'preserveAspectRatio', 'style']);
const STYLE_LENGTH_PROPS = new Set(['border-bottom-width', 'border-right-width', 'border-top-width', 'border-width', 'bottom', 'height', 'left', 'margin', 'margin-left', 'margin-right', 'margin-top', 'min-width', 'padding-left', 'top', 'vertical-align', 'width']);
const STYLE_COLOR_PROPS = new Set(['background-color', 'border-color', 'color']);
const STYLE_LENGTH = /^[-+]?(?:0|[0-9]+(?:\.[0-9]+)?)(?:em|pt|px|ex|%)?$/;
const STYLE_COLOR = /^(?:#[0-9A-Fa-f]{3,8}|[A-Za-z]+|(?:rgb|rgba|hsl|hsla)\([0-9.,%\s]+\))$/;
const MSTYLE_STYLE = /^text-shadow: 0\.02em 0\.01em 0\.04px;?$/;
const MPADDED_STYLE = /^border: (?:0|[0-9]+(?:\.[0-9]+)?)em solid (?:#[0-9A-Fa-f]{3,8}|[A-Za-z]+);?$/;

type Source = { origin: 'sidebar'; location?: SidebarLocation } | { messageId: string; seq: number };
type Bounds = Pick<Range, 'startContainer' | 'startOffset' | 'endContainer' | 'endOffset'>;
type CwdOfResourceSession = (sessionId: string) => string | undefined;
interface PdfSnapshot {
  body: Element; root: Element; pages: readonly Element[];
  nodes: readonly Node[]; layout: readonly (number | string)[];
  content: readonly (number | string)[]; mode: string; zoom: number;
}
export interface Candidate {
  source: Source; quote: string; anchor: Rect;
  owner: Element; version: string; bounds: Bounds; pdf?: PdfSnapshot;
  geometry?: readonly number[];
}
type Resolved = Omit<Candidate, 'anchor'> & { anchor?: Rect };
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

function visible(el: Element, collapsedPanel?: Element, exempt?: (el: Element) => boolean): boolean {
  if (!el.isConnected) return false;
  for (let p: Element | null = el; p; p = p.parentElement) if (concealed(p, collapsedPanel, !!exempt?.(p))) return false;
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

/** Layout geometry in scroll-normalized coordinates: pure scrolling translates rects and scroll offsets equally. */
function placementGeometry(range: Range, start: Element): readonly number[] | undefined {
  const box = range.getBoundingClientRect();
  if (!hasArea(box)) return;
  let x = 0, y = 0, fixed = false;
  for (let el: Element | null = start; el; el = el.parentElement) {
    const style = getComputedStyle(el);
    if (style.position === 'fixed') { fixed = true; break; }
    if (style.overflowX !== 'visible') x += el.scrollLeft;
    if (style.overflowY !== 'visible') y += el.scrollTop;
  }
  if (!fixed) { x += window.scrollX; y += window.scrollY; }
  return [box.left + x, box.top + y, box.right + x, box.bottom + y];
}

function visibleAnchor(range: Range, start: Element): Rect | undefined {
  const { left, top, right, bottom } = clipBounds(start);
  if (right <= left || bottom <= top || ![...range.getClientRects()].some(r => r.width > 0 && r.height > 0 && r.right > left && r.bottom > top && r.left < right && r.top < bottom)) return;
  const r = range.getBoundingClientRect();
  return { left: Math.max(left, r.left), top: Math.max(top, r.top), right: Math.min(right, r.right), bottom: Math.min(bottom, r.bottom) };
}

/** SD-015/SD-019: the Add anchor of a chip/math/glyph-intersecting selection is the clipped bounding box of its text slices. */
function textAnchor(range: Range, start: Element): Rect | undefined {
  const bounds = clipBounds(start);
  if (bounds.right <= bounds.left || bounds.bottom <= bounds.top) return;
  const root = elementOf(range.commonAncestorContainer) ?? start;
  const doc = root.ownerDocument;
  const slice = doc.createRange();
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: node => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
  });
  let union: Rect | undefined, hit = false, brSince = 0;
  const add = (text: Text, from: number, to: number) => {
    slice.setStart(text, from); slice.setEnd(text, to);
    for (const r of slice.getClientRects()) {
      union = union
        ? { left: Math.min(union.left, r.left), top: Math.min(union.top, r.top), right: Math.max(union.right, r.right), bottom: Math.max(union.bottom, r.bottom) }
        : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      if (hasArea(r) && r.right > bounds.left && r.bottom > bounds.top && r.left < bounds.right && r.top < bounds.bottom) hit = true;
    }
  };
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      if (el.namespaceURI === HTML_NS && el.localName === 'br' && range.intersectsNode(el)) brSince++;
      continue;
    }
    const text = node as Text, svg = text.parentElement?.closest('svg');
    if (svg && toleratedGlyph(svg)) continue;
    let from = text === range.startContainer ? range.startOffset : 0;
    const to = text === range.endContainer ? range.endOffset : text.length;
    if (from >= to) continue;
    if (text.parentElement?.closest('.katex-mathml') || isScaffoldNewline(text)) continue;
    if (brSince > 0 && text.data.startsWith('\n', from)) from++;
    if (from >= to) continue;
    let kept = false;
    if (text.parentElement?.closest('.katex-html')) {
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
  if (!union || !hit) return;
  const clipped = { left: Math.max(bounds.left, union.left), top: Math.max(bounds.top, union.top),
    right: Math.min(bounds.right, union.right), bottom: Math.min(bounds.bottom, union.bottom) };
  return hasArea(clipped) ? clipped : undefined;
}

type RangeFeatures = { glyph: boolean; chip: boolean; math: boolean };

function cleanRange(range: Range, surface: Element, plain: boolean, collapsedPanel?: Element,
  allowGlyph = false, allowChip = false, allowMath = false): RangeFeatures | undefined {
  const common = elementOf(range.commonAncestorContainer);
  const root = common && surface.contains(common) ? common : surface;
  if (root.closest('[data-ref-chip]') || ((allowChip || allowMath) && root.closest('form'))) return;
  const mathCache = new Map<Element, MathCheck | null>();
  const chipCache = new Map<Element, ChipCheck | null>();
  const mathOf = (el: Element): MathCheck | undefined => {
    const mroot = outerMathRoot(el, surface);
    if (!mroot || mroot.closest('form')) return;
    if (!mathCache.has(mroot)) mathCache.set(mroot, validMathRoot(mroot) ?? null);
    return mathCache.get(mroot) ?? undefined;
  };
  const chipOf = (el: Element): { button: Element; check: ChipCheck } | undefined => {
    if (!allowChip) return;
    const button = el.closest('button');
    if (!button || !surface.contains(button)) return;
    if (!chipCache.has(button)) chipCache.set(button, validChip(button) ?? null);
    const check = chipCache.get(button);
    return check && chipPlacement(button, surface) ? { button, check } : undefined;
  };
  const features: RangeFeatures = { glyph: allowGlyph && selectedGlyph(range, surface), chip: false, math: false };
  for (const el of surface.querySelectorAll(MATH_WRAPPERS)) {
    if (!range.intersectsNode(el)) continue;
    if (!allowMath || el.matches('.katex-error') || !mathOf(el)) return;
    features.math = true;
  }
  const rootMath = mathOf(root);
  if (!visible(root, collapsedPanel, el => el === rootMath?.html)) return;
  const closest = root.closest(CONTROL);
  if (closest && !(allowChip && chipOf(closest)?.button === closest)) return;
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | (plain ? NodeFilter.SHOW_TEXT : 0), {
    acceptNode: n => range.intersectsNode(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
  });
  for (let n: Node | null = root; n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) {
      if (!n.parentElement?.closest('pre[data-textpreview-page] [data-textpreview-line]')) return;
      continue;
    }
    const el = n as Element;
    if (el.matches('[data-ref-chip]') || ((allowChip || allowMath) && el.matches('form'))) return;
    const chip = chipOf(el);
    const math = allowMath ? mathOf(el) : undefined;
    const svg = allowGlyph ? el.closest('svg') : null;
    const glyph = svg && toleratedGlyph(svg) ? svg : null;
    const allowed = !!glyph || !!chip || !!math;
    if ((el.namespaceURI === MATHML_NS || el.namespaceURI === SVG_NS) && !allowed) return;
    if (el.matches(CONTROL) && !allowed) return;
    const hiddenMathml = !!math && !!el.closest('.katex-mathml');
    if ((el !== surface && el.matches(`${OWNER},[data-chat-flow-kind],[data-chat-group-part="reasoning"]`))
      || (!hiddenMathml && concealed(el, collapsedPanel, el === glyph || el === chip?.check.icon || el === math?.html || (!!math && el.localName === 'svg')))
      || getComputedStyle(el).userSelect === 'none') return;
  }
  if (allowChip) {
    for (const button of surface.querySelectorAll('button')) {
      if (!range.intersectsNode(button)) continue;
      if (!chipOf(button)) return;
      features.chip = true;
    }
  }
  return features;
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

function glyphShape(el: Element, link = false): boolean {
  if (el.namespaceURI !== SVG_NS || !GLYPH_SHAPES.has(el.localName)) return false;
  const vector = link && el.localName === 'path' && el.hasAttribute('vector-effect');
  if (!allowlisted(el, vector ? LINK_SHAPE_ATTRS : GLYPH_SHAPE_ATTRS)) return false;
  if (vector && el.getAttribute('vector-effect') !== 'non-scaling-stroke') return false;
  return [...el.childNodes].every(emptyNode);
}

function glyphGroup(el: Element, link = false): boolean {
  if (el.namespaceURI !== SVG_NS || el.localName !== 'g' || !allowlisted(el, GLYPH_SHAPE_ATTRS)) return false;
  return [...el.childNodes].every(node => emptyNode(node) || node instanceof Element && glyphShape(node, link));
}

function glyphTree(svg: Element, link = false): boolean {
  if (svg.namespaceURI !== SVG_NS || svg.localName !== 'svg' || svg.getAttribute('aria-hidden') !== 'true'
    || !allowlisted(svg, GLYPH_SVG_ATTRS)) return false;
  return [...svg.childNodes].every(node => emptyNode(node)
    || node instanceof Element && (node.localName === 'g' ? glyphGroup(node, link) : glyphShape(node, link)));
}

/** R-013: only the rendered anchor's leading direct aria-hidden glyph with an allowlisted shape-only subtree. */
function toleratedGlyph(svg: Element): boolean {
  if (!glyphTree(svg, true)) return false;
  const anchor = svg.parentElement;
  if (!anchor || anchor.namespaceURI !== HTML_NS || anchor.localName !== 'a' || !anchor.hasAttribute('href')) return false;
  for (let sibling = svg.previousSibling; sibling; sibling = sibling.previousSibling) if (!emptyNode(sibling)) return false;
  return true;
}

function selectedGlyph(range: Range, surface: Element): boolean {
  return [...surface.querySelectorAll('svg')].some(svg => range.intersectsNode(svg) && toleratedGlyph(svg));
}

type ChipCheck = { icon: Element };
type MathCheck = { html: Element };

const classTokens = (el: Element): string[] => (el.getAttribute('class') ?? '').trim().split(/\s+/).filter(Boolean);
const exactAttributes = (el: Element, names: readonly string[]): boolean => {
  const actual = el.getAttributeNames();
  return actual.length === names.length && names.every(name => actual.includes(name));
};
const htmlElement = (el: Element, name: string): boolean => el.namespaceURI === HTML_NS && el.localName === name;

function chipIcon(svg: Element, v3: boolean): boolean {
  return svg.getAttribute('class') === (v3 ? LINK_ICON_V3 : LINK_ICON) && glyphTree(svg, v3);
}

function validHtmlStyle(style: string): boolean {
  if (style === '') return true;
  const parts = style.split(';');
  if (parts[parts.length - 1] === '') parts.pop();
  if (!parts.length) return false;
  for (const raw of parts) {
    const colon = raw.indexOf(':');
    if (colon <= 0) return false;
    const property = raw.slice(0, colon).trim();
    const value = raw.slice(colon + 1).trim();
    if (!property || !value) return false;
    if (STYLE_LENGTH_PROPS.has(property)) {
      const tokens = value.split(/\s+/);
      if (tokens.length > 4 || !tokens.every(token => STYLE_LENGTH.test(token))) return false;
    } else if (STYLE_COLOR_PROPS.has(property)) {
      if (!STYLE_COLOR.test(value)) return false;
    } else if (property === 'border-right-style' || property === 'border-style') {
      if (value !== 'solid') return false;
    } else if (property === 'position') {
      if (value !== 'relative') return false;
    } else if (property === 'text-shadow') {
      const tokens = value.split(/\s+/);
      if (tokens.length !== 3 || !tokens.every(token => STYLE_LENGTH.test(token))) return false;
    } else return false;
  }
  return true;
}

function validMathStyle(el: Element): boolean {
  const style = el.getAttribute('style');
  if (style === null) return true;
  if (el.localName === 'mstyle') return MSTYLE_STYLE.test(style);
  if (el.localName === 'mpadded') return MPADDED_STYLE.test(style);
  return false;
}

function mathmlTree(el: Element): boolean {
  if (el.namespaceURI !== MATHML_NS || !MATHML_ELEMENTS.has(el.localName)) return false;
  if (el.localName === 'annotation') {
    return exactAttributes(el, ['encoding']) && el.getAttribute('encoding') === 'application/x-tex'
      && [...el.childNodes].every(node => node.nodeType === Node.TEXT_NODE);
  }
  for (const attr of el.attributes) {
    const name = attr.name;
    if (name === 'style') {
      if (!validMathStyle(el)) return false;
      continue;
    }
    if (name === 'linebreak') {
      if (el.localName !== 'mspace' || attr.value !== 'newline') return false;
      continue;
    }
    if (name === 'largeop') {
      if (el.localName !== 'mo' || attr.value !== 'false') return false;
      continue;
    }
    if (name === 'xmlns') {
      if (el.localName !== 'math' || attr.value !== MATHML_NS) return false;
      continue;
    }
    if (name === 'display') {
      if (el.localName !== 'math' || attr.value !== 'block') return false;
      continue;
    }
    if (name === 'encoding' || !MATHML_ATTRS.has(name)) return false;
  }
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) continue;
    if (node.nodeType !== Node.ELEMENT_NODE) return false;
    const child = node as Element;
    if (child.localName === 'math' || !mathmlTree(child)) return false;
  }
  return true;
}

function katexShape(el: Element): boolean {
  if (el.namespaceURI !== SVG_NS || (el.localName !== 'path' && el.localName !== 'line')) return false;
  if (!allowlisted(el, MATH_SHAPE_ATTRS)) return false;
  if (el.hasAttribute('style') && !validHtmlStyle(el.getAttribute('style')!)) return false;
  return el.childNodes.length === 0;
}

function katexHtmlNode(node: Node): boolean {
  if (node.nodeType === Node.TEXT_NODE) return true;
  if (node.nodeType !== Node.ELEMENT_NODE) return false;
  const el = node as Element;
  if (el.namespaceURI === HTML_NS && el.localName === 'span') {
    if (!allowlisted(el, MATH_SPAN_ATTRS)) return false;
    if (el.hasAttribute('style') && !validHtmlStyle(el.getAttribute('style')!)) return false;
    if (classTokens(el).some(token => RESERVED_MATH.has(token))) return false;
    return [...el.childNodes].every(katexHtmlNode);
  }
  if (el.namespaceURI === SVG_NS && el.localName === 'svg') {
    if (!allowlisted(el, MATH_SVG_ATTRS)) return false;
    if (el.hasAttribute('style') && !validHtmlStyle(el.getAttribute('style')!)) return false;
    if (classTokens(el).some(token => RESERVED_MATH.has(token))) return false;
    return [...el.childNodes].every(child => child.nodeType === Node.ELEMENT_NODE
      && ((child as Element).localName === 'path' || (child as Element).localName === 'line') && katexShape(child as Element));
  }
  return false;
}

function validKatexHtmlRoot(root: Element): boolean {
  if (!htmlElement(root, 'span') || root.getAttribute('class') !== 'katex-html' || root.getAttribute('aria-hidden') !== 'true'
    || !allowlisted(root, MATH_HTML_ATTRS)) return false;
  if (root.hasAttribute('style') && !validHtmlStyle(root.getAttribute('style')!)) return false;
  return [...root.childNodes].every(katexHtmlNode);
}

function validKatexRoot(root: Element): MathCheck | undefined {
  if (!htmlElement(root, 'span') || root.getAttribute('class') !== 'katex' || root.getAttributeNames().length !== 1) return;
  if (root.childNodes.length !== 2) return;
  const mathml = root.childNodes[0], html = root.childNodes[1];
  if (!(mathml instanceof Element) || !htmlElement(mathml, 'span') || mathml.getAttribute('class') !== 'katex-mathml'
    || mathml.getAttributeNames().length !== 1) return;
  if (!(html instanceof Element) || !validKatexHtmlRoot(html)) return;
  if (mathml.childNodes.length !== 1) return;
  const math = mathml.firstChild;
  if (!(math instanceof Element) || math.namespaceURI !== MATHML_NS || math.localName !== 'math'
    || math.getAttribute('xmlns') !== MATHML_NS || !mathmlTree(math)) return;
  return { html };
}

function validMathRoot(root: Element): MathCheck | undefined {
  if (htmlElement(root, 'span') && root.getAttribute('class') === 'katex-display') {
    if (root.getAttributeNames().length !== 1 || root.childNodes.length !== 1) return;
    const child = root.firstChild;
    if (!(child instanceof Element) || !htmlElement(child, 'span') || child.getAttribute('class') !== 'katex') return;
    return validKatexRoot(child);
  }
  return validKatexRoot(root);
}

function outerMathRoot(el: Element, surface: Element): Element | undefined {
  let root: Element | undefined;
  for (let p: Element | null = el; p && surface.contains(p); p = p.parentElement) {
    if (p.matches('.katex,.katex-display')) root = p;
    if (p === surface) break;
  }
  return root;
}

function allowedInlineNode(node: Node): boolean {
  if (node.nodeType === Node.TEXT_NODE) return true;
  if (node.nodeType !== Node.ELEMENT_NODE) return false;
  const el = node as Element;
  if (el.namespaceURI !== HTML_NS) return false;
  if (el.localName === 'strong' || el.localName === 'em' || el.localName === 'del') {
    return el.attributes.length === 0 && [...el.childNodes].every(allowedInlineNode);
  }
  if (el.localName === 'code') return el.attributes.length === 0 && [...el.childNodes].every(child => child.nodeType === Node.TEXT_NODE);
  if (el.localName === 'br') return el.attributes.length === 0 && el.childNodes.length === 0;
  if (el.localName === 'span') {
    if (el.getAttribute('class') !== 'katex' || el.getAttributeNames().length !== 1 || el.parentElement?.closest('.katex-display')) return false;
    return !!validKatexRoot(el);
  }
  return false;
}

function chipLabelText(button: Element, icon: Element): boolean {
  const walker = button.ownerDocument.createTreeWalker(button, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node as Text;
    if (icon.contains(text) || text.parentElement?.closest('.katex-mathml')) continue;
    if (text.data.replaceAll('\u200b', '').trim().length > 0) return true;
  }
  return false;
}

function validChip(button: Element): ChipCheck | undefined {
  if (!htmlElement(button, 'button') || button.getAttribute('type') !== 'button') return;
  const parent = button.parentElement;
  const children = [...button.childNodes];
  let index = 0;
  while (index < children.length && emptyNode(children[index])) index++;
  if (index >= children.length) return;
  const icon = children[index];
  if (!(icon instanceof Element)) return;
  const chipAttributes = (required: readonly string[]): boolean => {
    const names = button.getAttributeNames(), tabindex = names.includes('tabindex');
    if (tabindex && button.getAttribute('tabindex') !== '0') return false;
    const allowed = tabindex ? [...required, 'tabindex'] : required;
    return names.length === allowed.length && allowed.every(name => names.includes(name));
  };
  if (parent && htmlElement(parent, 'code')) {
    if (parent.attributes.length !== 0 || parent.childNodes.length !== 1 || parent.firstChild !== button
      || !chipAttributes(['type', 'class', 'title', 'aria-label'])
      || !button.getAttribute('title') || !button.getAttribute('aria-label')) return;
    const v3 = button.getAttribute('class') === FILE_MENTION_V3;
    if ((!v3 && button.getAttribute('class') !== FILE_MENTION) || !chipIcon(icon, v3)) return;
    const rest = children.slice(index + 1);
    if (rest.length !== 1 || rest[0].nodeType !== Node.TEXT_NODE || !rest[0].nodeValue!.replaceAll('\u200b', '').trim()) return;
    return { icon };
  }
  if (button.closest('code') || !chipAttributes(['type', 'class', 'title']) || !button.getAttribute('title')) return;
  const tokens = classTokens(button);
  if (tokens.length !== 2 || tokens[0] === tokens[1]) return;
  const v3 = tokens.includes(FILE_MENTION_V3) && tokens.includes(FILE_LINK_V3);
  if ((!v3 && !(tokens.includes(FILE_MENTION) && tokens.includes(FILE_LINK))) || !chipIcon(icon, v3)) return;
  if (!children.slice(index + 1).every(allowedInlineNode) || !chipLabelText(button, icon)) return;
  return { icon };
}

function chipPlacement(button: Element, surface: Element): boolean {
  if (!surface.contains(button) || button.closest('form')) return false;
  for (let p = button.parentElement; p && p !== surface; p = p.parentElement) {
    if (p.matches(`a,form,[data-ref-chip],${CONTROL}`)) return false;
  }
  return true;
}

const isScaffoldNewline = (text: Text): boolean => {
  if (text.data !== '\n' || !text.parentElement || text.parentElement.namespaceURI !== HTML_NS) return false;
  const parent = text.parentElement;
  return parent.localName === 'blockquote' || parent.localName === 'li'
    || parent.matches(`div._markdown_1ypvv_5,div.${MARKDOWN_ROOT_V3}`);
};

const sameRowCells = (a: Element | null, b: Element | null): boolean => {
  if (!a || !b || a === b || (a.localName !== 'td' && a.localName !== 'th') || (b.localName !== 'td' && b.localName !== 'th')) return false;
  const row = a.closest('tr');
  return !!row && row === b.closest('tr');
};

const blockOf = (text: Text): Element | null => text.parentElement?.closest(BLOCKS) ?? null;

type Projected = { text: string; visible: boolean; hidden: boolean };

function projectSelection(range: Range, root: Element): Projected {
  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: node => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
  });
  let text = '', brSince = 0, visible = false, hidden = false, previous: Element | null = null, hasPrevious = false;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      if (el.namespaceURI === HTML_NS && el.localName === 'br' && range.intersectsNode(el)) brSince++;
      continue;
    }
    const slice = node as Text;
    const from = slice === range.startContainer ? range.startOffset : 0;
    const to = slice === range.endContainer ? range.endOffset : slice.length;
    if (from >= to) continue;
    if (slice.parentElement?.closest('.katex-mathml')) { hidden = true; continue; }
    const inHtml = !!slice.parentElement?.closest('.katex-html');
    if (inHtml) visible = true;
    if (isScaffoldNewline(slice)) continue;
    let value = slice.data.slice(from, to);
    if (brSince > 0 && value.startsWith('\n')) value = value.slice(1);
    if (inHtml) value = value.replaceAll('\u200b', '');
    if (!value) continue;
    const block = blockOf(slice);
    if (hasPrevious) {
      if (block !== previous) text += sameRowCells(previous, block) ? '\t' : previous?.matches('p,blockquote') ? '\n\n' : '\n';
      else if (brSince > 0) text += '\n'.repeat(brSince);
    }
    text += value;
    previous = block;
    hasPrevious = true;
    brSince = 0;
  }
  return { text, visible, hidden };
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

function officeBodyContainer(el: Element | null, body: Element): el is HTMLElement {
  return !!el && el !== body && el.localName === 'div' && el.namespaceURI === HTML_NS
    && !el.hasAttribute('data-slot') && !el.matches(`${OWNER},${CONTROL}`);
}

/** DSH 0.3 Office fallback: body > document slot > native slot > OfficeBody container > office.pdf slot > frame. */
function officeNativeChain(frame: Element, body: Element): boolean {
  const pdf = frame.parentElement, container = pdf?.parentElement ?? null;
  const native = container?.parentElement ?? null, documentSlot = native?.parentElement ?? null;
  if (!hostSlot(pdf, OFFICE_PDF_SLOT) || !officeBodyContainer(container, body)
    || !hostSlot(native, OFFICE_NATIVE_SLOT) || !documentSlot || !hostSlot(documentSlot, DOCUMENT_SLOT)
    || documentSlot.parentElement !== body) return false;
  const slots = [...body.querySelectorAll('[data-slot]')];
  return slots.length === 3 && slots[0] === documentSlot && slots[1] === native && slots[2] === pdf;
}

/** The zoom frame sits under the shipped host slot/OfficeBody wrappers or the simplified fixture forms. */
function frameInBody(frame: Element, body: Element, renderer: OwnedPassage['renderer']): boolean {
  const parent = frame.parentElement;
  if (!parent) return false;
  if (renderer === 'pdf') return parent === body || hostSlot(parent, DOCUMENT_SLOT) && parent.parentElement === body;
  const container = hostSlot(parent, OFFICE_PDF_SLOT) ? parent.parentElement : parent;
  if (!officeBodyContainer(container, body)) return false;
  const above = container.parentElement;
  if (above === body || !!above && hostSlot(above, DOCUMENT_SLOT) && above.parentElement === body) return true;
  return renderer === 'office' && officeNativeChain(frame, body);
}

/** R-024/SD-022: only the old direct body or one DSH 0.3 PreviewFrame content div under the owner. */
function previewFrameBody(body: Element, owner: Element): boolean {
  const bodies = owner.querySelectorAll('[data-textpreview-body]');
  if (bodies.length !== 1 || bodies[0] !== body) return false;
  const wrappers = owner.querySelectorAll('[data-textpreview-content]');
  if (body.parentElement === owner) return wrappers.length === 0;
  const wrapper = body.parentElement;
  return wrapper !== null && wrapper.parentElement === owner && htmlElement(wrapper, 'div')
    && wrapper.hasAttribute('data-textpreview-content') && wrappers.length === 1 && wrappers[0] === wrapper;
}

function pdfSelection(range: Range, passage: OwnedPassage, room: HTMLElement): { anchor?: Rect; pdf: PdfSnapshot } | undefined {
  const { root, body, owner, pane, title, collapsedPanel } = passage;
  const port = root.parentElement, frame = port?.parentElement;
  if (!port?.matches(ZOOM_PORT) || !frame?.matches(ZOOM_FRAME) || frame.closest(CONTROL)
    || !previewFrameBody(body, owner)
    || !frameInBody(frame, body, passage.renderer)
    || [PDF, ZOOM_FRAME, ZOOM_PORT].some(marker => body.querySelectorAll(marker).length !== 1)
    || !onlyRangeChildren(range, port, root) || !visible(root, collapsedPanel)
    || [...owner.querySelectorAll(PDF_STATUS)].some(el => !root.contains(el))) return;
  const mode = frame.dataset.documentZoomMode, zoom = Number(getComputedStyle(frame).getPropertyValue('--document-zoom'));
  if ((mode !== 'fit-width' && mode !== 'fixed') || !Number.isFinite(zoom) || zoom <= 0) return;

  const pages: HTMLElement[] = [], nodes = new Set<Node>(), content: (number | string)[] = [];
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
  let previous: number | undefined, anchor: Rect | undefined, painted = false;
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
    content.push(number);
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
      content.push(from, to, text.data.slice(from, to));
      slice.setStart(text, from); slice.setEnd(text, to);
      for (const rect of slice.getClientRects()) {
        if (!hasArea(rect)) continue;
        painted = true;
        layout.push(...rectValues(rect));
        const fragment = clipRect(clip, rect);
        if (!anchor && hasArea(fragment)) anchor = fragment;
      }
    }
  }
  if (!pages.length || !painted) return;
  return { ...(anchor ? { anchor } : {}), pdf: { body, root, pages, nodes: [...nodes], layout, content, mode, zoom } };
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

function resolve(selection: Selection | null, room: HTMLElement | undefined, nodes: { get(key: string): ChatNode | undefined },
  cwdOfResourceSession: CwdOfResourceSession, requireAnchor: boolean): Resolved | undefined {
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
    if (!rendered || (requireAnchor && !rendered.anchor)) return;
    const geometry = placementGeometry(range, passage.root);
    const quote = selection.toString();
    if (!quote.trim()) return;
    const location = resolveSidebarLocation(passage, range, quote.length, room.dataset.conversationSession!, cwdOfResourceSession);
    const source: Source = location ? { origin: 'sidebar', location } : { origin: 'sidebar' };
    return { source, quote, owner: passage.owner, version: passage.version, bounds, ...rendered, ...(geometry ? { geometry } : {}) };
  }
  const start = edge(startContainer, startOffset, false), end = edge(endContainer, endOffset, true);
  if (!start || !end || !start.isConnected || !end.isConnected || start.ownerDocument !== room.ownerDocument || end.ownerDocument !== room.ownerDocument) return;
  const boundsStart = elementOf(range.commonAncestorContainer) ?? start;
  const visibleRect = visibleAnchor(range, boundsStart);
  if (requireAnchor && (!visibleRect || visibleRect.right <= visibleRect.left || visibleRect.bottom <= visibleRect.top)) return;
  if (!requireAnchor && ![...range.getClientRects()].some(hasArea)) return;
  const geometry = placementGeometry(range, boundsStart);
  const row = start.closest<HTMLElement>('[data-chat-flow-kind]');
  if (row) {
    const key = row.dataset.chatNodeKey, node = key && nodes.get(key);
    if (row.closest(CONVERSATION) !== room || end.closest('[data-chat-flow-kind]') !== row || row.dataset.chatFlowKind !== 'assistant-step'
      || start.closest('[data-chat-group-part="reasoning"]') || !node || node.kind !== 'assistant-step' || node.data.status === 'running' || !node.data.finalNode) return;
    const features = cleanRange(range, row, false, undefined, true, true, true);
    if (!features) return;
    const projected = features.math ? projectSelection(range, boundsStart) : undefined;
    if (projected?.hidden && !projected.visible) return;
    const anchor = features.glyph || features.chip || features.math ? textAnchor(range, boundsStart) : visibleRect;
    if (requireAnchor && !anchor) return;
    const { seq, messageId = key! } = node.data.finalNode;
    const quote = projected?.visible ? projected.text.trim() : selection.toString().trim();
    if (quote) return { source: { messageId, seq }, quote, owner: row, version: JSON.stringify([key, messageId, seq]), bounds,
      ...(anchor ? { anchor } : {}), ...(geometry ? { geometry } : {}) };
    return;
  }
  const passage = sidebar(start, end, room);
  if (!passage || passage.renderer === 'pdf' || passage.renderer === 'office') return;
  const markdown = passage.renderer === 'markdown';
  const features = cleanRange(range, passage.surface, passage.renderer === 'text', passage.collapsedPanel, markdown, false, markdown);
  if (!features) return;
  const projected = features.math ? projectSelection(range, boundsStart) : undefined;
  if (projected?.hidden && !projected.visible) return;
  const anchor = markdown && (features.glyph || features.math) ? textAnchor(range, boundsStart) : visibleRect;
  if (requireAnchor && !anchor) return;
  // DOM Range reads only the selected source characters in numbered code / plain lines.
  // Browser selection text supplies the rendered paragraph breaks for Markdown prose.
  const quote = markdown ? (projected?.visible ? projected.text : selection.toString()) : range.toString();
  if (!quote.trim()) return;
  const location = resolveSidebarLocation(passage, range, quote.length, room.dataset.conversationSession!, cwdOfResourceSession);
  const source: Source = location ? { origin: 'sidebar', location } : { origin: 'sidebar' };
  return { source, quote, owner: passage.owner, version: passage.version, bounds,
    ...(anchor ? { anchor } : {}), ...(geometry ? { geometry } : {}) };
}

/** Read only: a single native range in one live owner, or no pending action. */
export function resolveSelection(selection: Selection | null, room: HTMLElement | undefined, nodes: { get(key: string): ChatNode | undefined },
  cwdOfResourceSession: CwdOfResourceSession = () => undefined): Candidate | undefined {
  const resolved = resolve(selection, room, nodes, cwdOfResourceSession, true);
  return resolved?.anchor ? { ...resolved, anchor: resolved.anchor } : undefined;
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

export type SelectionIdentity = Omit<Candidate, 'anchor' | 'geometry' | 'pdf'> & { pdf?: PdfSnapshot };
const sameCore = (a: SelectionIdentity, b: SelectionIdentity): boolean => a.owner === b.owner && a.version === b.version
  && a.quote === b.quote && sameBounds(a.bounds, b.bounds) && sameLocation(a.source, b.source);
const samePdfIdentity = (a: PdfSnapshot | undefined, b: PdfSnapshot | undefined): boolean => a === b || !!a && !!b
  && a.body === b.body && a.root === b.root && a.mode === b.mode && a.zoom === b.zoom
  && sameItems(a.nodes, b.nodes) && sameItems(a.content, b.content);

/** Semantic selection identity only: viewport placement (anchor and PDF layout geometry) is deliberately excluded. */
export function sameSelectionIdentity(a: SelectionIdentity, b: SelectionIdentity | undefined): boolean {
  return !!b && sameCore(a, b) && samePdfIdentity(a.pdf, b.pdf);
}

export function sameSelection(a: Candidate, b: Candidate | undefined): boolean {
  return !!b && sameCore(a, b)
    && (a.pdf === b.pdf || !!a.pdf && !!b.pdf && sameItems(a.pdf.nodes, b.pdf.nodes) && sameItems(a.pdf.layout, b.pdf.layout))
    && a.anchor.left === b.anchor.left && a.anchor.top === b.anchor.top && a.anchor.right === b.anchor.right && a.anchor.bottom === b.anchor.bottom;
}

export type SelectionRefresh = { placement: 'visible'; candidate: Candidate } | { placement: 'hidden'; geometry?: readonly number[] };

export function sameGeometry(a: readonly number[] | undefined, b: readonly number[] | undefined): boolean {
  return a === b || !!a && !!b && a.length === b.length
    && a.every((value, index) => Math.abs(value - b[index]) <= 1);
}

/** Non-resize verification: a pure scroll moves only placement; identity (checked by refreshSelection) and scroll-normalized geometry must hold. */
export function selectionSurvives(pending: Candidate, next: SelectionRefresh, resized = false): boolean {
  if (resized) return next.placement === 'visible' && sameSelection(pending, next.candidate);
  if (next.placement === 'hidden') return sameGeometry(pending.geometry, next.geometry);
  if (sameSelection(pending, next.candidate)) return true;
  return !!(pending.geometry && next.candidate.geometry
    && sameGeometry(pending.geometry, next.candidate.geometry));
}

export type PendingPlacement =
  | { kind: 'invalid' }
  | { kind: 'unchanged' }
  | { kind: 'hidden' }
  | { kind: 'visible'; anchor: Rect; candidate: Candidate };

/** Overlay verification placement transition: non-resize scroll drift survives; clip changes reconcile visibility. */
export function verifiedPlacement(pending: Candidate, visible: boolean, next: SelectionRefresh, resized = false): PendingPlacement {
  if (!selectionSurvives(pending, next, resized)) return { kind: 'invalid' };
  if (resized) return { kind: 'unchanged' };
  if (next.placement === 'hidden') return visible ? { kind: 'hidden' } : { kind: 'unchanged' };
  if (!visible || !sameSelection(pending, next.candidate) || !sameGeometry(pending.geometry, next.candidate.geometry)) {
    return { kind: 'visible', anchor: next.candidate.anchor, candidate: next.candidate };
  }
  return { kind: 'unchanged' };
}

/** Scroll placement transition: a valid pending selection may move or hide, never dismiss on scroll alone. */
export function scrolledPlacement(pending: Candidate, visible: boolean, next: SelectionRefresh | undefined): PendingPlacement {
  if (!next) return { kind: 'invalid' };
  if (next.placement === 'hidden') return visible ? { kind: 'hidden' } : { kind: 'unchanged' };
  if (visible && sameSelection(pending, next.candidate)) return { kind: 'unchanged' };
  return { kind: 'visible', anchor: next.candidate.anchor, candidate: next.candidate };
}

/** Pending Add click validity; hidden or invalidated pending selections never open the editor. */
export function clickableSelection(pending: Candidate, records: readonly MutationRecord[], next: SelectionRefresh | undefined): boolean {
  return !invalidatedPdf(pending, records) && !!next && next.placement === 'visible';
}

/** Re-read a pure scroll: only viewport placement may change; identity/owner/content/zoom/mode stays authoritative. */
export function refreshSelection(pending: Candidate, selection: Selection | null, room: HTMLElement | undefined,
  nodes: { get(key: string): ChatNode | undefined }, cwdOfResourceSession: CwdOfResourceSession = () => undefined): SelectionRefresh | undefined {
  const resolved = resolve(selection, room, nodes, cwdOfResourceSession, false);
  if (!resolved || !sameSelectionIdentity(pending, resolved)) return;
  return resolved.anchor
    ? { placement: 'visible', candidate: { ...resolved, anchor: resolved.anchor } }
    : { placement: 'hidden', ...(resolved.geometry ? { geometry: resolved.geometry } : {}) };
}

/** Whether a scroll target is the owning scroll surface, a nested scroller inside it, or the page/window. */
export function scrollTouchesOwner(target: EventTarget | null, owner: Element): boolean {
  const doc = owner.ownerDocument;
  return target === doc || target === doc.defaultView || target === doc.documentElement || target === doc.body
    || target instanceof Element && (target.contains(owner) || owner.contains(target));
}

type ClientRect = Rect & { width: number; height: number };
const intersectsRect = (a: Rect, b: Rect): boolean => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;

/** Pinned DSH firstVisibleLine: same-line fragments merge into the first visible line anchor. */
function firstVisibleLine(rects: readonly ClientRect[], visible: Rect): Rect | undefined {
  const fragments = rects.filter(rect => rect.width > 0 && rect.height > 0 && intersectsRect(rect, visible));
  const first = fragments.shift();
  if (!first) return;
  const line = { left: first.left, top: first.top, right: first.right, bottom: first.bottom };
  for (const rect of fragments) {
    if ((Math.min(rect.bottom, first.bottom) - Math.max(rect.top, first.top)) * 2 <= Math.max(rect.height, first.height)) continue;
    line.left = Math.min(line.left, rect.left);
    line.right = Math.max(line.right, rect.right);
    line.top = Math.min(line.top, rect.top);
    line.bottom = Math.max(line.bottom, rect.bottom);
  }
  return line;
}

/** Mirror the pinned composer seat lookup inside the owning conversation only. */
function composerSeat(root: Element): Element | null {
  const scope = root.closest('[data-conversation-scroll]') ?? root.closest(CONVERSATION);
  return scope?.querySelector('[data-composer-seat]') ?? null;
}

/** The plugin-owned assistant Markdown source root, never the range start or a descendant glyph/SVG. */
function assistantSourceRoot(owner: Element, range: Range): Element {
  const closest = (node: Node, selector: string): Element | null =>
    (node as Partial<Element>).closest?.(selector) ?? node.parentElement?.closest(selector) ?? null;
  const marked = closest(range.startContainer, '[data-text-interaction-source]');
  if (marked && owner.contains(marked)) return marked;
  const markdown = closest(range.startContainer, `._markdown_1ypvv_5,.${MARKDOWN_ROOT_V3}`);
  if (markdown && owner.contains(markdown)) return markdown;
  return owner;
}

/** Pinned visibleBounds from the plugin-owned owner root, live selection source and scoped composer seat. */
function chatVisibleBounds(owner: Element, source: Element): Rect | undefined {
  const view = owner.ownerDocument.defaultView;
  if (!view) return;
  const root = owner.getBoundingClientRect();
  const bounds = { left: Math.max(0, root.left), right: Math.min(view.innerWidth, root.right), top: 0, bottom: view.innerHeight };
  for (let node: Element | null = source; node; node = node.parentElement) {
    const style = view.getComputedStyle(node), rect = node.getBoundingClientRect();
    if (/(auto|scroll|hidden|clip)/u.test(style.overflowX)) {
      bounds.left = Math.max(bounds.left, rect.left);
      bounds.right = Math.min(bounds.right, rect.right);
    }
    if (/(auto|scroll|hidden|clip)/u.test(style.overflowY)) {
      bounds.top = Math.max(bounds.top, rect.top);
      bounds.bottom = Math.min(bounds.bottom, rect.bottom);
    }
  }
  const composer = composerSeat(owner)?.getBoundingClientRect();
  if (composer && composer.height > 0 && composer.right > bounds.left && composer.left < bounds.right) {
    bounds.bottom = Math.min(bounds.bottom, composer.top);
  }
  return bounds;
}

/**
 * Plugin-only assistant-chat Add placement (SD-030). It mirrors the shipped native Quote band from
 * plugin-owned selection/owner geometry and never reads the native Quote DOM or handlers. `undefined`
 * means no non-overlapping placement fits; the caller keeps the pending selection and hides Add.
 */
export function assistantAddPlacement(selection: Selection | null, owner: Element, size: { width: number; height: number }): { left: number; top: number } | undefined {
  if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return;
  if (!(Number.isFinite(size.width) && Number.isFinite(size.height) && size.width > 0 && size.height > 0)) return;
  const range = selection.getRangeAt(0);
  const source = assistantSourceRoot(owner, range);
  const bounds = chatVisibleBounds(owner, source);
  const nativeHeight = 30, gap = 8;
  if (!bounds || !(bounds.right > bounds.left) || !(bounds.bottom > bounds.top) || bounds.bottom - bounds.top < nativeHeight) return;
  const rects = [...range.getClientRects()];
  if (!rects.length) rects.push(range.getBoundingClientRect());
  const anchor = firstVisibleLine(rects, bounds);
  if (!anchor || !intersectsRect(anchor, bounds)) return;
  const above = anchor.top - gap - nativeHeight;
  const preferred = above >= bounds.top ? above : anchor.bottom + gap;
  const nativeTop = Math.max(bounds.top, Math.min(preferred, bounds.bottom - nativeHeight));
  const nativeBottom = nativeTop + nativeHeight;
  const fits = (left: number, top: number): boolean => left >= bounds.left && left + size.width <= bounds.right
    && top >= bounds.top && top + size.height <= bounds.bottom
    && (top + size.height <= nativeTop || top >= nativeBottom);
  const primaryTop = above >= bounds.top ? anchor.bottom + gap : anchor.top - gap - size.height;
  const primaryLeft = Math.max(bounds.left, Math.min((anchor.left + anchor.right - size.width) / 2, bounds.right - size.width));
  if (fits(primaryLeft, primaryTop)) return { left: primaryLeft, top: primaryTop };
  const sideTop = above >= bounds.top ? anchor.top : anchor.bottom - size.height;
  for (const left of [anchor.right + gap, anchor.left - gap - size.width]) {
    if (fits(left, sideTop)) return { left, top: sideTop };
  }
  for (const top of [nativeBottom + gap, nativeTop - gap - size.height, nativeBottom, nativeTop - size.height]) {
    if (fits(primaryLeft, top)) return { left: primaryLeft, top };
  }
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
export function observeSelection(change: (selection: Selection | null) => void, dismiss: () => void,
  placement?: (targets: ReadonlySet<EventTarget>) => void): () => void {
  const rangeOf = (s: Selection | null) => s?.rangeCount === 1 && !s.isCollapsed ? s.getRangeAt(0) : undefined;
  const snapshot = (r: Range | undefined): Bounds | undefined => r && rangeBounds(r);
  const inPopup = (e: Event) => e.target instanceof Element && e.target.closest('[data-inline-comments-ui]');
  let seen = snapshot(rangeOf(document.getSelection()));
  let pressed: Node | undefined, started: Node | undefined;
  let frame = 0;
  const scrolled = new Set<EventTarget>();
  const flush = () => {
    frame = 0;
    const targets = new Set(scrolled);
    scrolled.clear();
    if (targets.size) placement?.(targets);
  };
  const scroll = (e: Event) => {
    if (!placement || !(e.target instanceof EventTarget)) return;
    scrolled.add(e.target);
    if (!frame) frame = requestAnimationFrame(flush);
  };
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
  if (placement) {
    document.addEventListener('scroll', scroll, true);
  }
  return () => {
    document.removeEventListener('selectionchange', nativeChange);
    document.removeEventListener('pointerdown', down, true);
    document.removeEventListener('selectstart', start, true);
    document.removeEventListener('pointerup', up, true);
    document.removeEventListener('pointercancel', cancel, true);
    if (placement) {
      document.removeEventListener('scroll', scroll, true);
    }
    if (frame) cancelAnimationFrame(frame);
  };
}
