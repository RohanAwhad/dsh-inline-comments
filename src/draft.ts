import { SOURCE, occurrenceSpan, overlapsOccurrence, ownedOccurrence, parseComment, serializeComment, spanFor } from './comments.ts';
import type { Comment, DraftState, Span } from './comments.ts';
import type { CommentTarget, PluginContext, SessionInput, Translate } from './contracts.ts';

export interface DraftBridge {
  read(): DraftState | undefined;
  put(note: Comment, target?: CommentTarget | { start: number; end: number; draftRev: number; ref?: string }): boolean;
}

type InsertText = (text: string, span: Span) => boolean;

/** All mutations go through the Session-owned editor, preserving other reference chips and attachments. */
export function createDraftBridge(ctx: PluginContext, sessionId: string, t: Translate, insertText?: InsertText): DraftBridge {
  const input = (): SessionInput | undefined => {
    const scope = ctx.sessions.scope(sessionId);
    return scope?.get('conversation')?.input.for(scope);
  };
  return {
    read: () => input()?.state.getSnapshot(),
    put(note, target) {
      const facade = input();
      const state = facade?.state.getSnapshot();
      if (!facade || !state || state.phase !== 'plain') return false;
      const { draft, draftRev, occurrences } = state;
      const ref = serializeComment(note);
      let start = draft.length, end = start;
      let replacedId: number | undefined;
      if (target && 'draftRev' in target) {
        ({ start, end } = target);
        const original = target.ref ?? ref;
        if (target.draftRev !== draftRev || start < 0 || end > draft.length
          || draft.slice(start, end) !== original || overlapsOccurrence(state, start, end)) return false;
        const captured = parseComment(original);
        if (!captured || serializeComment(captured) !== ref) return false;
      } else if (target) {
        const old = ownedOccurrence(state, target);
        if (!old) return false;
        start = old.offset; end = start + old.length; replacedId = old.occurrenceId;
      }
      // The native picker adds a space before non-space text, EOF, or any adjacent chip.
      const addsSpace = target && (draft[end] !== ' ' || occurrences.some(item => item.offset === end));
      if (addsSpace && !insertText) return false;
      const preview = note.comment.replace(/\s+/g, ' ').slice(0, 36);
      const applied = facade.insertReference({ source: SOURCE, ref, label: t('chip', { preview }), clipboardText: ref }, spanFor(state, start, end));
      if (!applied || !addsSpace || !insertText) return applied;

      // Correct replacements only, and only the separator proven to be this edit's side effect.
      const current = facade.state.getSnapshot();
      const after = start + ref.length;
      if (current.phase === 'plain' && current.draftRev === draftRev + 1 && current.occurrences.length === occurrences.length + (replacedId === undefined ? 1 : 0)
        && current.draft === draft.slice(0, start) + ref + ' ' + draft.slice(end) && !overlapsOccurrence(current, after, after + 1)) {
        const chip = current.occurrences.find(item => item.source === SOURCE && item.ref === ref && item.offset === start && item.length === ref.length);
        if (chip && !occurrences.some(item => item.occurrenceId === chip.occurrenceId) && !current.occurrences.some(item => item.occurrenceId === replacedId)) {
          insertText('', spanFor(current, after, after + 1));
        }
      }
      return true;
    },
  };
}

/** Demote only this plugin's chips, leaving other references and the readable draft untouched. */
export function demoteComments(bridge: DraftBridge, insertText: InsertText): boolean {
  const targets = bridge.read()?.occurrences.filter(item => item.source === SOURCE).reverse() ?? [];
  for (const target of targets) {
    const current = bridge.read();
    if (!current || current.phase !== 'plain') return false;
    const span = occurrenceSpan(current, target);
    if (span && !insertText(target.ref, span)) return false;
  }
  return true;
}
