import { SOURCE, occurrenceSpan, parseComment, serializeComment, spanFor } from './comments.ts';
import type { Comment, DraftState, Span } from './comments.ts';
import type { CommentTarget, PluginContext, SessionInput, Translate } from './contracts.ts';

export interface DraftBridge {
  read(): DraftState | undefined;
  put(note: Comment, target?: CommentTarget | { start: number; end: number; draftRev: number; ref?: string }): boolean;
}

/** All mutations go through the Session-owned editor, preserving other reference chips and attachments. */
export function createDraftBridge(ctx: PluginContext, sessionId: string, t: Translate): DraftBridge {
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
      const ref = serializeComment(note);
      if (target && 'draftRev' in target) {
        const original = target.ref ?? ref;
        if (target.draftRev !== state.draftRev || state.draft.slice(target.start, target.end) !== original) return false;
        const captured = parseComment(original);
        if (!captured || serializeComment(captured) !== ref) return false;
      }
      const span = target && 'occurrenceId' in target
        ? occurrenceSpan(state, target)
        : spanFor(state, target?.start ?? state.draft.length, target?.end ?? state.draft.length);
      if (!span) return false;
      const preview = note.comment.replace(/\s+/g, ' ').slice(0, 36);
      return facade.insertReference({ source: SOURCE, ref, label: t('chip', { preview }), clipboardText: ref }, span);
    },
  };
}

/** Demote only this plugin's chips, leaving other references and the readable draft untouched. */
export function demoteComments(bridge: DraftBridge, insertText: (text: string, span: Span) => boolean): boolean {
  const targets = bridge.read()?.occurrences.filter(item => item.source === SOURCE).reverse() ?? [];
  for (const target of targets) {
    const current = bridge.read();
    if (!current || current.phase !== 'plain') return false;
    const span = occurrenceSpan(current, target);
    if (span && !insertText(target.ref, span)) return false;
  }
  return true;
}
