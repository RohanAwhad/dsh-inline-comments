import * as React from 'react';
import { SOURCE, formatComment, occurrenceSpan, parseComment, persistedComments, popupPosition } from './comments.ts';
import type { Comment, Rect } from './comments.ts';
import { createDraftBridge, demoteComments } from './draft.ts';
import type { DraftBridge } from './draft.ts';
import type { CommentTarget, DockProps, PluginContext, Translate } from './contracts.ts';
import CSS from './styles.css';

const NS = 'inlineComments';
const en = {
  add: 'Add comment', save: 'Save comment', cancel: 'Cancel', edit: 'Edit comment {number}',
  remove: 'Remove comment {number}', pending: 'Comments · {count}',
  hint: 'Sent together with your next message.', placeholder: 'What would you like to say about this passage?',
  title: 'Comment on selection', editTitle: 'Edit comment', label: 'Your comment',
  changed: 'The draft changed or is unavailable. Your comment is still here; close and try again.',
  chip: 'Comment: {preview}',
};
const zh = {
  add: '添加评论', save: '保存评论', cancel: '取消', edit: '编辑评论 {number}',
  remove: '删除评论 {number}', pending: '评论 · {count}',
  hint: '随下一条消息一起发送。', placeholder: '你想对这段内容说些什么？',
  title: '评论所选内容', editTitle: '编辑评论', label: '你的评论',
  changed: '草稿已更改或暂不可用。评论仍保留在这里；请关闭后重试。',
  chip: '评论：{preview}',
};

interface Popup {
  mode: 'selection' | 'edit';
  sessionId: string;
  note: Comment;
  anchor: Rect;
  bridge: DraftBridge;
  target?: CommentTarget;
}

function createPopupStore() {
  let value: Popup | undefined;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => value,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    set(next: Popup | undefined) { value = next; for (const listener of listeners) listener(); },
  };
}
type PopupStore = ReturnType<typeof createPopupStore>;
interface Lifetime { active: boolean; drafts: Map<string, { bridge: DraftBridge; demote(): void }> }

function CommentIcon() {
  return <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 3.5h14v10H9l-4 3v-3H3z"/><path d="M6 7h8M6 10h5"/></svg>;
}

function usePopupPosition(anchor: Rect) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [position, setPosition] = React.useState({ left: 12, top: 12 });
  React.useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => setPosition(popupPosition(anchor, element.getBoundingClientRect(), { width: window.innerWidth, height: window.innerHeight }));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    window.addEventListener('resize', update);
    return () => { observer.disconnect(); window.removeEventListener('resize', update); };
  }, [anchor]);
  return { ref, style: position };
}

function CommentEditor({ popup, store, t }: { popup: Popup; store: PopupStore; t: Translate }) {
  const [text, setText] = React.useState(popup.note.comment);
  const [changed, setChanged] = React.useState(false);
  const textarea = React.useRef<HTMLTextAreaElement>(null);
  const position = usePopupPosition(popup.anchor);
  React.useLayoutEffect(() => {
    const previous = document.activeElement;
    textarea.current?.focus({ preventScroll: true });
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true }); };
  }, []);
  const save = () => {
    if (!text.trim()) return;
    if (!popup.bridge.put({ ...popup.note, comment: text.trim() }, popup.target)) { setChanged(true); return; }
    store.set(undefined);
    window.getSelection()?.removeAllRanges();
  };
  return <div className="dic-scrim" data-inline-comments-ui="">
    <div {...position} className="dic-editor" role="dialog" aria-modal="true" aria-label={t(popup.target ? 'editTitle' : 'title')}
      onKeyDown={event => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); store.set(undefined); }
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) { event.preventDefault(); save(); }
        if (event.key === 'Tab') {
          const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('textarea,button:not(:disabled)')];
          const index = controls.indexOf(document.activeElement as HTMLElement);
          const next = event.shiftKey ? (index + controls.length - 1) % controls.length : (index + 1) % controls.length;
          event.preventDefault(); controls[next]?.focus();
        }
      }}>
      <div className="dic-title"><CommentIcon />{t(popup.target ? 'editTitle' : 'title')}</div>
      <blockquote className="dic-quote">{popup.note.quote}</blockquote>
      <label className="dic-label" htmlFor="dic-comment-text">{t('label')}</label>
      <textarea ref={textarea} id="dic-comment-text" rows={4} value={text} placeholder={t('placeholder')} onChange={event => { setText(event.target.value); setChanged(false); }} />
      {changed && <p className="dic-error" role="alert">{t('changed')}</p>}
      <div className="dic-footer"><span className="dic-hint">{t('hint')}</span>
        <button type="button" className="dic-button" onClick={() => store.set(undefined)}>{t('cancel')}</button>
        <button type="button" className="dic-button dic-primary" disabled={!text.trim()} onClick={save}>{t(popup.target ? 'save' : 'add')}</button>
      </div>
    </div>
  </div>;
}

function SelectionButton({ popup, store, t }: { popup: Popup; store: PopupStore; t: Translate }) {
  const position = usePopupPosition(popup.anchor);
  return <div {...position} className="dic-selection" data-inline-comments-ui="">
    <button className="dic-button" type="button" onMouseDown={event => event.preventDefault()} onClick={() => store.set({ ...popup, mode: 'edit' })}>
      <CommentIcon />{t('add')}
    </button>
  </div>;
}

function Overlay({ store, t }: { store: PopupStore; t: Translate }) {
  const popup = React.useSyncExternalStore(store.subscribe, store.getSnapshot);
  return <><style>{CSS}</style>{popup && (popup.mode === 'selection'
    ? <SelectionButton popup={popup} store={store} t={t} />
    : <CommentEditor key={popup.note.id} popup={popup} store={store} t={t} />)}</>;
}

function elementOf(node: Node | null): Element | null { return node instanceof Element ? node : node?.parentElement ?? null; }

function CommentsDock({ ctx, store, lifetime, ...props }: DockProps & { ctx: PluginContext; store: PopupStore; lifetime: Lifetime }) {
  const { sessionId, t, inputActions } = props;
  const state = props.useInput(value => value);
  const nodes = props.useChat(value => value.nodes);
  const bridge = React.useMemo(() => createDraftBridge(ctx, sessionId, ctx.locale.bind(NS), inputActions.insertText), [ctx, sessionId, inputActions]);
  React.useLayoutEffect(() => {
    const demote = () => { demoteComments(bridge, inputActions.insertText); };
    lifetime.drafts.set(sessionId, { bridge, demote });
    return () => { lifetime.drafts.delete(sessionId); demote(); };
  }, [sessionId, bridge, inputActions, lifetime]);
  React.useEffect(() => () => {
    if (store.getSnapshot()?.sessionId === sessionId) store.set(undefined);
  }, [sessionId, store]);
  const notes = state.occurrences.flatMap(occurrence => {
    if (occurrence.source !== SOURCE) return [];
    const note = parseComment(occurrence.ref);
    return note ? [{ note, occurrence }] : [];
  });

  React.useEffect(() => {
    if (!lifetime.active || state.phase !== 'plain') return;
    const pending = persistedComments(state).at(-1);
    if (pending) bridge.put(pending.note, pending);
  }, [state.draft, state.draftRev, state.occurrences, state.phase, bridge]);

  React.useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (store.getSnapshot()?.mode === 'edit') return;
      const selection = window.getSelection();
      const start = elementOf(selection?.anchorNode ?? null);
      const end = elementOf(selection?.focusNode ?? null);
      const row = start?.closest<HTMLElement>('[data-chat-flow-kind="assistant-step"]');
      const nodeKey = row?.dataset.chatNodeKey;
      const node = nodeKey ? nodes.get(nodeKey) : undefined;
      const quote = selection?.toString().trim() ?? '';
      const invalid = !selection?.rangeCount || selection.isCollapsed || !quote || !row || row !== end?.closest('[data-chat-flow-kind="assistant-step"]')
        || row.closest('[hidden]') || row.dataset.chatGroupPart === 'reasoning' || start?.closest('button,input,textarea,[contenteditable="true"]')
        || node?.kind !== 'assistant-step' || !node.data.finalNode || node.data.status === 'running';
      if (invalid) {
        if (store.getSnapshot()?.sessionId === sessionId) store.set(undefined);
        return;
      }
      const anchor = selection!.getRangeAt(0).getBoundingClientRect();
      if (!anchor.width || !anchor.height) return;
      const current = store.getSnapshot();
      if (current?.sessionId === sessionId && current.note.quote === quote && current.note.seq === node!.data.finalNode!.seq && current.anchor.left === anchor.left && current.anchor.top === anchor.top) return;
      store.set({ mode: 'selection', sessionId, bridge, anchor,
        note: { id: crypto.randomUUID(), sessionId, messageId: node!.data.finalNode!.messageId ?? nodeKey!, seq: node!.data.finalNode!.seq, quote, comment: '' } });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const pointer = (event: Event) => { if (!(event.target instanceof Element) || !event.target.closest('[data-inline-comments-ui]')) schedule(); };
    const dismiss = () => { if (store.getSnapshot()?.mode === 'selection' && store.getSnapshot()?.sessionId === sessionId) store.set(undefined); };
    document.addEventListener('selectionchange', schedule);
    document.addEventListener('pointerup', pointer);
    document.addEventListener('keyup', schedule);
    document.addEventListener('scroll', dismiss, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('selectionchange', schedule);
      document.removeEventListener('pointerup', pointer);
      document.removeEventListener('keyup', schedule);
      document.removeEventListener('scroll', dismiss, true);
    };
  }, [sessionId, nodes, bridge, store]);

  if (!notes.length) return null;
  return <section className="dic-dock" data-inline-comments-ui="" aria-label={t('pending', { count: notes.length })}>
    <header className="dic-dock-header"><span className="dic-title"><CommentIcon />{t('pending', { count: notes.length })}</span><span className="dic-hint">{t('hint')}</span></header>
    <div className="dic-list">{notes.map(({ note, occurrence }, index) => <article className="dic-card" key={occurrence.occurrenceId} data-inline-comment-id={note.id}>
      <div className="dic-card-content"><blockquote className="dic-quote">{note.quote}</blockquote><p className="dic-comment">{note.comment}</p></div>
      <div className="dic-actions">
        <button className="dic-button" type="button" disabled={state.phase !== 'plain'} aria-label={t('edit', { number: index + 1 })} onClick={event => store.set({ mode: 'edit', sessionId, note, target: occurrence, anchor: event.currentTarget.getBoundingClientRect(), bridge })}>✎</button>
        <button className="dic-button" type="button" disabled={state.phase !== 'plain'} aria-label={t('remove', { number: index + 1 })} onClick={() => {
          const current = bridge.read();
          const span = current && occurrenceSpan(current, occurrence);
          if (span && current?.phase === 'plain') inputActions.insertText('', span);
        }}>×</button>
      </div>
    </article>)}</div>
  </section>;
}

export const inject = ['slots', 'sessions', 'locale', 'inputTriggers'];

export function apply(ctx: PluginContext): void {
  const store = createPopupStore();
  const lifetime: Lifetime = { active: true, drafts: new Map() };
  const t = ctx.locale.bind(NS);
  ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'inline-comments: locale');
  ctx.effect(() => {
    const off = ctx.inputTriggers.registerSource({
      name: SOURCE, trigger: '@', candidates: async () => [], onPick: () => undefined,
      codec: {
        clipboardText: ref => ref,
        async serialize(ref, signal) {
          signal.throwIfAborted();
          const note = parseComment(ref);
          if (!note) throw new Error('Invalid inline comment reference.');
          return formatComment(note);
        },
      },
      openReference({ sessionId }, { ref }) {
        const note = parseComment(ref);
        const bridge = lifetime.drafts.get(sessionId)?.bridge ?? createDraftBridge(ctx, sessionId, t);
        const matches = bridge.read()?.occurrences.filter(item => item.source === SOURCE && item.ref === ref) ?? [];
        if (!note || matches.length !== 1) return false;
        const left = window.innerWidth / 2;
        store.set({ mode: 'edit', sessionId, note, bridge, target: matches[0], anchor: { left, right: left, top: window.innerHeight / 2, bottom: window.innerHeight / 2 } });
        return true;
      },
    });
    return () => {
      lifetime.active = false;
      for (const { demote } of lifetime.drafts.values()) demote();
      off();
    };
  }, 'inline-comments: reference source');
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: SOURCE, order: 30, locale: NS }, (props: { t: Translate }) => <Overlay {...props} store={store} />));
  ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({ name: 'conversation.input.dock', id: SOURCE, order: 30, locale: NS }, (props: DockProps) => <CommentsDock {...props} ctx={ctx} store={store} lifetime={lifetime} />));
  ctx.effect(() => () => store.set(undefined), 'inline-comments: popup lifetime');
}
