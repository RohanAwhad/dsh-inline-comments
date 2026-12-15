export const SOURCE = 'dsh-inline-comments';

export type Comment = {
  id: string;
  sessionId: string;
  quote: string;
  comment: string;
} & (
  | { origin?: 'assistant'; messageId: string; seq: number }
  | { origin: 'sidebar'; messageId?: never; seq?: never }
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

const PATTERN = '<dsh-(response|sidebar)-comment version="1" id="([^"<>]+)" session-id="([^"<>]+)"(?: message-id="([^"<>]+)" seq="([0-9]+(?:\\.[0-9]+)?(?:e[+-]?[0-9]+)?)")?>\\s*<quote>([^<]*)<\\/quote>\\s*<comment>([^<]*)<\\/comment>\\s*<\\/dsh-\\1-comment>';
const validSeq = (seq: number): boolean => Number.isFinite(seq) && seq >= 0 && seq <= Number.MAX_SAFE_INTEGER;

/** One physical line prevents native chip rehydration from accumulating empty editor paragraphs. */
export function serializeComment(note: Comment): string {
  const sidebar = note.origin === 'sidebar';
  const validSource = sidebar ? note.id.trim() && note.sessionId.trim() : note.id && note.sessionId && note.messageId && validSeq(note.seq);
  if (!validSource || !note.quote.trim() || !note.comment.trim()) {
    throw new Error('A comment needs source coordinates, a quote, and nonempty comment text.');
  }
  const tag = sidebar ? 'dsh-sidebar-comment' : 'dsh-response-comment';
  const coordinates = sidebar ? '' : ` message-id="${escapeXml(note.messageId)}" seq="${note.seq}"`;
  return `<${tag} version="1" id="${escapeXml(note.id)}" session-id="${escapeXml(note.sessionId)}"${coordinates}><quote>${escapeXml(note.quote)}</quote><comment>${escapeXml(note.comment)}</comment></${tag}>`;
}

/** The native send path expands the compact chip into a readable quote/comment pair. */
export function formatComment(note: Comment): string {
  const sidebar = note.origin === 'sidebar';
  const heading = sidebar ? 'selected sidebar text' : `selected assistant text\nSource: message ${note.messageId}, sequence ${note.seq}`;
  // Assistant v1 preserves lone CR bytes; only sidebar quotes treat them as line breaks.
  const quote = note.quote.replace(sidebar ? /\r\n?|\n/g : /\r?\n/g, '\n> ');
  return `\n\n### Comment on ${heading}\n\n> ${quote}\n\nMy comment:\n${note.comment}\n\n`;
}

function fromMatch([ref, kind, id, sessionId, messageId, rawSeq, quote, comment]: RegExpMatchArray): Comment | undefined {
  if (ref.replace(ENTITY, '').includes('&')) return undefined;
  const note = { id: unescapeXml(id), sessionId: unescapeXml(sessionId), quote: unescapeXml(quote), comment: unescapeXml(comment) };
  if (!note.quote.trim() || !note.comment.trim()) return undefined;
  if (kind === 'sidebar') {
    if (messageId || !note.id.trim() || !note.sessionId.trim()) return undefined;
    return { ...note, origin: 'sidebar' };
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
  const result = [];
  for (const match of state.draft.matchAll(new RegExp(PATTERN, 'g'))) {
    const start = match.index;
    const end = start + match[0].length;
    if (overlapsOccurrence(state, start, end)) continue;
    const note = fromMatch(match);
    if (note) result.push({ note, start, end, draftRev: state.draftRev, ref: match[0] });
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
