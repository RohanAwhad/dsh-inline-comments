import { formatLocation, isSidebarLocation } from './locations.ts';
import type { SidebarLocation } from './locations.ts';

export const SOURCE = 'dsh-inline-comments';

export type Comment = {
  id: string;
  sessionId: string;
  quote: string;
  comment: string;
} & (
  | { origin?: 'assistant'; messageId: string; seq: number }
  | { origin: 'sidebar'; messageId?: never; seq?: never; location?: SidebarLocation }
);

export interface Occurrence {
  occurrenceId: number;
  source: string;
  ref: string;
  offset: number;
  length: number;
}

export interface DraftState {
  draft: string;
  draftRev: number;
  phase: 'plain' | 'adjudicating' | 'claimed' | 'submitting';
  occurrences: readonly Occurrence[];
}

export interface Span { start: number; end: number; draftRev: number }
export interface Rect { left: number; top: number; right: number; bottom: number }

const escapeXml = (value: string): string => value.replace(/[&<>"'\n\r\t]/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;', '\n': '&#10;', '\r': '&#13;', '\t': '&#9;',
})[char]!);

const ENTITY = /&(amp|lt|gt|quot|apos|#10|#13|#9);/g;
const unescapeXml = (value: string): string => value.replace(ENTITY, entity => ({
  '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#10;': '\n', '&#13;': '\r', '&#9;': '\t',
})[entity]!);

const PATTERN = '<dsh-(response|sidebar)-comment version="([12])" id="([^"<>]+)" session-id="([^"<>]+)"(?: message-id="([^"<>]+)" seq="([0-9]+(?:\\.[0-9]+)?(?:e[+-]?[0-9]+)?)")?>\\s*'
  + '(?:<source renderer="(code|text|markdown|pdf|office)" file-kind="(workspace-relative|filename)"(?: first-line="([0-9]+)" last-line="([0-9]+)")?>([^<]*)<\\/source>\\s*)?'
  + '<quote>([^<]*)<\\/quote>\\s*<comment>([^<]*)<\\/comment>\\s*<\\/dsh-\\1-comment>';
const validSeq = (seq: number): boolean => Number.isFinite(seq) && seq >= 0 && seq <= Number.MAX_SAFE_INTEGER;

/** One physical line prevents native chip rehydration from accumulating empty editor paragraphs. */
export function serializeComment(note: Comment): string {
  const sidebar = note.origin === 'sidebar';
  const location = sidebar ? note.location : undefined;
  const validSource = sidebar ? note.id.trim() && note.sessionId.trim() : note.id && note.sessionId && note.messageId && validSeq(note.seq);
  if (!validSource || !note.quote.trim() || !note.comment.trim()) {
    throw new Error('A comment needs source coordinates, a quote, and nonempty comment text.');
  }
  if (location !== undefined && !isSidebarLocation(location)) throw new Error('Invalid sidebar comment location.');
  const tag = sidebar ? 'dsh-sidebar-comment' : 'dsh-response-comment';
  const coordinates = sidebar ? '' : ` message-id="${escapeXml(note.messageId)}" seq="${note.seq}"`;
  const lines = location?.lines ? ` first-line="${location.lines.first}" last-line="${location.lines.last}"` : '';
  const source = location ? `<source renderer="${location.renderer}" file-kind="${location.file.kind}"${lines}>${escapeXml(location.file.value)}</source>` : '';
  return `<${tag} version="${location ? 2 : 1}" id="${escapeXml(note.id)}" session-id="${escapeXml(note.sessionId)}"${coordinates}>${source}<quote>${escapeXml(note.quote)}</quote><comment>${escapeXml(note.comment)}</comment></${tag}>`;
}

/** The native send path expands the compact chip into a readable quote/comment pair. */
export function formatComment(note: Comment): string {
  const sidebar = note.origin === 'sidebar';
  const heading = sidebar ? 'selected sidebar text' : `selected assistant text\nSource: message ${note.messageId}, sequence ${note.seq}`;
  const source = sidebar && note.location ? `\nSource: ${formatLocation(note.location).replace(/[%@]|\s+(?=\/)/gu, encodeURIComponent)}` : '';
  // Assistant v1 preserves lone CR bytes; only sidebar quotes treat them as line breaks.
  const quote = note.quote.replace(sidebar ? /\r\n?|\n/g : /\r?\n/g, '\n> ');
  return `\n\n### Comment on ${heading}${source}\n\n> ${quote}\n\nMy comment:\n${note.comment}\n\n`;
}

function fromMatch([ref, kind, version, id, sessionId, messageId, rawSeq, renderer, fileKind, first, last, file, quote, comment]: RegExpMatchArray): Comment | undefined {
  if (ref.replace(ENTITY, '').includes('&')) return undefined;
  const located = version === '2';
  if (located !== (renderer !== undefined) || (located && kind !== 'sidebar')) return undefined;
  const note = { id: unescapeXml(id), sessionId: unescapeXml(sessionId), quote: unescapeXml(quote), comment: unescapeXml(comment) };
  if (!note.quote.trim() || !note.comment.trim()) return undefined;
  if (kind === 'sidebar') {
    if (messageId || !note.id.trim() || !note.sessionId.trim()) return undefined;
    if (!located) return { ...note, origin: 'sidebar' };
    const location = { renderer, file: { kind: fileKind, value: unescapeXml(file) },
      ...(first === undefined ? {} : { lines: { first: Number(first), last: Number(last) } }) };
    return isSidebarLocation(location) ? { ...note, origin: 'sidebar', location } : undefined;
  }
  const seq = Number(rawSeq);
  return messageId && validSeq(seq) ? { ...note, messageId: unescapeXml(messageId), seq } : undefined;
}

export function parseComment(value: string): Comment | undefined {
  const trimmed = value.trim();
  const match = new RegExp(`^${PATTERN}$`).exec(trimmed);
  return match && match[0] === trimmed ? fromMatch(match) : undefined;
}

export function overlapsOccurrence(state: DraftState, start: number, end: number): boolean {
  return state.occurrences.some(item => item.offset < end && item.offset + item.length > start);
}

/** Return unchipped persisted comments only; existing chips must never be replaced. */
export function persistedComments(state: DraftState): { note: Comment; start: number; end: number; draftRev: number; ref: string }[] {
  const response: number[] = [], sidebar: number[] = [];
  const spans: { start: number; end: number }[] = [];
  const opaque = [...state.occurrences].sort((a, b) => a.offset - b.offset);
  let islandStart = 0;
  // Lex only raw islands; pair globally by kind, nearest opener first.
  for (const { offset, length } of [...opaque, { offset: state.draft.length, length: 0 }]) {
    for (const match of state.draft.slice(islandStart, offset).matchAll(/<(\/?)dsh-(response|sidebar)-comment(?=[\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>/g)) {
      const [tag, closing, kind] = match;
      const start = islandStart + match.index;
      const end = start + tag.length;
      if (overlapsOccurrence(state, start, end)) continue;
      const open = kind === 'response' ? response : sidebar;
      if (closing) {
        const opening = open.pop();
        if (opening !== undefined) spans.push({ start: opening, end });
      } else if (!tag.endsWith('/>')) open.push(start);
    }
    islandStart = Math.max(islandStart, offset + length);
  }

  const result = [];
  let coveredUntil = 0;
  for (const { start, end } of spans.sort((a, b) => a.start - b.start)) {
    // Even an invalid bounded wrapper masks its contents before strict parsing.
    const nested = start < coveredUntil;
    coveredUntil = Math.max(coveredUntil, end);
    if (nested || overlapsOccurrence(state, start, end)) continue;
    const ref = state.draft.slice(start, end);
    const note = parseComment(ref);
    if (note) result.push({ note, start, end, draftRev: state.draftRev, ref });
  }
  return result;
}

/** Input spans count a chip as one character, not its expanded clipboard length. */
export function detectOffset(state: DraftState, clipboardOffset: number): number {
  let removed = 0;
  for (const item of state.occurrences) {
    if (clipboardOffset <= item.offset) break;
    if (clipboardOffset < item.offset + item.length) return item.offset - removed + 1;
    removed += item.length - 1;
  }
  return clipboardOffset - removed;
}

export function spanFor(state: DraftState, start: number, end = start): Span {
  return { start: detectOffset(state, start), end: detectOffset(state, end), draftRev: state.draftRev };
}

export function ownedOccurrence(state: DraftState, target: Pick<Occurrence, 'occurrenceId' | 'ref'>): Occurrence | undefined {
  return state.occurrences.find(item => item.occurrenceId === target.occurrenceId && item.ref === target.ref && item.source === SOURCE);
}

export function occurrenceSpan(state: DraftState, target: Pick<Occurrence, 'occurrenceId' | 'ref'>): Span | undefined {
  const current = ownedOccurrence(state, target);
  return current && spanFor(state, current.offset, current.offset + current.length);
}

export function popupPosition(anchor: Rect, size: { width: number; height: number }, viewport: { width: number; height: number }): { left: number; top: number } {
  const margin = 12;
  const left = Math.max(margin, Math.min((anchor.left + anchor.right - size.width) / 2, viewport.width - size.width - margin));
  const above = anchor.top - size.height - 8;
  const preferred = above >= margin ? above : anchor.bottom + 8;
  return { left, top: Math.max(margin, Math.min(preferred, viewport.height - size.height - margin)) };
}
