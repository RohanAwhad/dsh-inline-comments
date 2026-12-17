import type { Rect } from './comments.ts';
import type { ChatNode } from './contracts.ts';
import { resolveFileLabel } from './locations.ts';
import type { Lines, SidebarLocation } from './locations.ts';

const CONVERSATION = '[data-conversation-content][data-conversation-session]';
const RENDERER = '[data-document-markdown],[data-code-preview],[data-textpreview-plain]';
const CODE_SURFACE = '[data-code-block-content] pre code';
const TAB = '[data-sidebar-right-tab][data-sidebar-right-occurrence]';
const PANE = '[data-dockkit-pane],[data-dockkit-float]';
const OWNER = `${RENDERER},[data-textpreview-body],[data-document-preview],${TAB},${PANE},[data-sidebar-right-panel],[data-sidebar-right-session],[data-rightbar-col]`;
const CONTROL = 'button,input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="tab"],[role="toolbar"],[role="textbox"],[role="status"],[data-dockkit-float-title],[data-code-block-banner],[data-inline-comments-ui],iframe,object,embed,img,svg,canvas,video,audio';
const PREVIEW = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/';

type Source = { origin: 'sidebar'; location?: SidebarLocation } | { messageId: string; seq: number };
type Bounds = Pick<Range, 'startContainer' | 'startOffset' | 'endContainer' | 'endOffset'>;
type CwdOfResourceSession = (sessionId: string) => string | undefined;
export interface Candidate {
  source: Source; quote: string; anchor: Rect;
  owner: Element; version: string; bounds: Bounds;
}
interface OwnedPassage {
  renderer: SidebarLocation['renderer']; root: HTMLElement; surface: Element;
  owner: HTMLElement; version: string; collapsedPanel?: HTMLElement;
}

function concealed(el: Element, collapsedPanel?: Element): boolean {
  if (el.matches('[hidden],[inert]') || (el !== collapsedPanel && el.getAttribute('aria-hidden') === 'true')) return true;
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

function visibleAnchor(range: Range, start: Element): Rect | undefined {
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
  if (right <= left || bottom <= top || ![...range.getClientRects()].some(r => r.width > 0 && r.height > 0 && r.right > left && r.bottom > top && r.left < right && r.top < bottom)) return;
  const r = range.getBoundingClientRect();
  return { left: Math.max(left, r.left), top: Math.max(top, r.top), right: Math.min(right, r.right), bottom: Math.min(bottom, r.bottom) };
}

function cleanRange(range: Range, surface: Element, plain: boolean, collapsedPanel?: Element): boolean {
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
      const el = n as Element;
      if (el.matches(CONTROL) || (el !== surface && el.matches(`${OWNER},[data-chat-flow-kind],[data-chat-group-part="reasoning"]`))
        || concealed(el, collapsedPanel) || getComputedStyle(el).userSelect === 'none') return false;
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
  const kind = plain ? 'text' : code ? 'code' : 'markdown';
  if (preview.dataset.documentPreview !== PREVIEW + kind) return;
  const surface = code ? start.closest(CODE_SURFACE) : renderer;
  if (!surface || !renderer.contains(surface) || !surface.contains(end)) return;
  return { renderer: kind, root: renderer, surface, owner: preview, collapsedPanel,
    version: JSON.stringify([paneId, id, occurrence, preview.dataset.documentPreview, preview.dataset.textpreviewUrl]) };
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
  const file = resolveFileLabel(owner.dataset.textpreviewUrl, destinationSessionId, cwdOfResourceSession, headerPath(owner));
  if (!file) return;
  if (renderer === 'markdown') return { renderer, file: { kind: 'filename', value: file.value.slice(file.value.lastIndexOf('/') + 1) } };
  const span = selectedTextSpan(surface, range, length);
  const lines = renderer === 'code' ? codeLines(passage, span) : plainLines(surface, span);
  return lines ? { renderer, file, lines } : { renderer, file };
}

/** Read only: a single native range in one live owner, or no pending action. */
export function resolveSelection(selection: Selection | null, room: HTMLElement | undefined, nodes: { get(key: string): ChatNode | undefined },
  cwdOfResourceSession: CwdOfResourceSession = () => undefined): Candidate | undefined {
  if (!room || selection?.rangeCount !== 1 || selection.isCollapsed) return;
  const range = selection.getRangeAt(0);
  const { startContainer, startOffset, endContainer, endOffset } = range;
  const start = edge(startContainer, startOffset, false), end = edge(endContainer, endOffset, true);
  if (!start || !end || !start.isConnected || !end.isConnected || start.ownerDocument !== room.ownerDocument || end.ownerDocument !== room.ownerDocument) return;
  const bounds = { startContainer, startOffset, endContainer, endOffset };
  const anchor = visibleAnchor(range, elementOf(range.commonAncestorContainer) ?? start);
  if (!anchor || anchor.right <= anchor.left || anchor.bottom <= anchor.top) return;
  const row = start.closest<HTMLElement>('[data-chat-flow-kind]');
  if (row) {
    const key = row.dataset.chatNodeKey, node = key && nodes.get(key);
    if (row.closest(CONVERSATION) !== room || end.closest('[data-chat-flow-kind]') !== row || row.dataset.chatFlowKind !== 'assistant-step'
      || start.closest('[data-chat-group-part="reasoning"]') || !node || node.kind !== 'assistant-step' || node.data.status === 'running' || !node.data.finalNode
      || !cleanRange(range, row, false)) return;
    const { seq, messageId = key! } = node.data.finalNode;
    const quote = selection.toString().trim();
    if (quote) return { source: { messageId, seq }, quote, anchor, owner: row, version: JSON.stringify([key, messageId, seq]), bounds };
    return;
  }
  const passage = sidebar(start, end, room);
  if (!passage || !cleanRange(range, passage.surface, passage.renderer === 'text', passage.collapsedPanel)) return;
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

export function sameSelection(a: Candidate, b: Candidate | undefined): boolean {
  return !!b && a.owner === b.owner && a.version === b.version && a.quote === b.quote && sameBounds(a.bounds, b.bounds) && sameLocation(a.source, b.source)
    && a.anchor.left === b.anchor.left && a.anchor.top === b.anchor.top && a.anchor.right === b.anchor.right && a.anchor.bottom === b.anchor.bottom;
}

/** Visibility changes can reveal a retained Range. Only changed endpoints or a new native selection gesture count. */
export function observeSelection(change: (selection: Selection | null) => void, dismiss: () => void): () => void {
  const rangeOf = (s: Selection | null) => s?.rangeCount === 1 && !s.isCollapsed ? s.getRangeAt(0) : undefined;
  const snapshot = (r: Range | undefined): Bounds | undefined => r && ({ startContainer: r.startContainer, startOffset: r.startOffset, endContainer: r.endContainer, endOffset: r.endOffset });
  const inPopup = (e: Event) => e.target instanceof Element && e.target.closest('[data-inline-comments-ui]');
  let seen = snapshot(rangeOf(document.getSelection()));
  let pressed: Node | undefined, started: Node | undefined;
  const sample = (from?: Node, freshStart?: Node) => {
    const selection = document.getSelection(), range = rangeOf(selection);
    const changed = !sameBounds(seen, range);
    seen = snapshot(range); // Save offsets, not a live Range; even a hidden selection has endpoints.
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
