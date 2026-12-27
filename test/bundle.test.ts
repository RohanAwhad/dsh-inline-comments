import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { formatComment, parseComment, serializeComment } from '../src/comments.ts';

const artifact = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
function mount(occurrences: { source: string; ref: string; occurrenceId: number }[] = []) {
  let registration;
  runInNewContext(artifact, { window: { __ModuleLoader__: { load(value) { registration = value; } } } });
  assert.equal(registration.id, '@rohanawhad/dsh-inline-comments');
  const plugin = registration.factory(name => {
    assert.equal(name, 'react');
    return {
      Fragment: Symbol('Fragment'),
      createElement: (type, props, ...children) => typeof type === 'function' ? type(props) : { type, props, children },
      useRef: current => ({ current }), useMemo: factory => factory(), useCallback: fn => fn,
      useState: initial => [initial, () => {}], useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
      useEffect() {}, useLayoutEffect() {},
    };
  });
  const cleanups: (() => void)[] = [];
  const slots = new Map();
  let source;
  let dictionaries;
  plugin.apply({
    effect(fn) { cleanups.push(fn()); },
    sessions: { scope: () => ({ get: () => ({ input: { for: () => ({ state: { getSnapshot: () => ({ occurrences }) } }) } }) }) },
    locale: {
      bind: () => key => key,
      register(ns, value) { assert.equal(ns, 'inlineComments'); dictionaries = value; return () => { dictionaries = undefined; }; },
    },
    inputTriggers: { registerSource(value) { source = value; return () => { source = undefined; }; } },
    slots: {
      inject(_name, callback) { cleanups.push(callback()); },
      register(options, component) { slots.set(options.name, { options, component }); return () => { slots.delete(options.name); }; },
    },
  });
  return { plugin, slots, source: () => source, dictionaries: () => dictionaries, dispose: () => { for (const off of cleanups.reverse()) off(); } };
}

test('built artifact imports only host React and contributes additive UI slots', () => {
  const h = mount();
  assert.deepEqual([...h.slots.keys()], ['shell.overlay', 'conversation.input.dock']);
  for (const { options } of h.slots.values()) {
    assert.equal(options.id, 'dsh-inline-comments');
    assert.equal(options.priority, undefined);
  }
  assert.ok(h.dictionaries().en.add);
  assert.deepEqual(Object.keys(h.dictionaries().en).sort(), Object.keys(h.dictionaries().zh).sort());
  h.dispose();
});

test('reference codec sends exact quote/comment pairs without relying on transient state', async () => {
  const h = mount();
  const codec = h.source().codec;
  const ref = serializeComment({ id: 'comment-1', sessionId: 'session-A', messageId: 'message-B', seq: 5, quote: 'Use native Send.', comment: 'Keep attachments too.' });
  assert.equal(codec.clipboardText(ref), ref);
  assert.equal(await codec.serialize(ref, new AbortController().signal), formatComment(parseComment(ref)!));
  await assert.rejects(codec.serialize('broken reference', new AbortController().signal), /Invalid inline comment/);
  const controller = new AbortController(); controller.abort();
  await assert.rejects(codec.serialize(ref, controller.signal));
  h.dispose();
});

test('pending assistant and sidebar chips leave only the hidden session marker in the dock', () => {
  const sessionId = 'session-A';
  const note = { sessionId, quote: 'A passage.', comment: 'A comment.' };
  const assistant = serializeComment({ ...note, id: 'a1', messageId: 'm1', seq: 5 });
  const sidebar = serializeComment({ ...note, id: 's1', origin: 'sidebar' });
  const source = 'dsh-inline-comments';
  const occurrences = [
    { source, ref: assistant, occurrenceId: 1, offset: 0, length: assistant.length },
    { source, ref: sidebar, occurrenceId: 2, offset: assistant.length, length: sidebar.length },
  ];
  const h = mount(occurrences);
  const dock = h.slots.get('conversation.input.dock').component({
    sessionId, t: key => key, inputActions: { insertText: () => assert.fail('render changed the draft') },
    useInput: select => select({ draft: assistant + sidebar, draftRev: 1, phase: 'plain', occurrences }),
    useChat: select => select({ nodes: new Map() }),
  });
  assert.equal(dock.props.hidden, true);
  assert.ok(dock.props.ref && Object.hasOwn(dock.props, 'data-inline-comments-dock'));
  assert.equal(dock.children.length, 0);
  for (const { ref } of occurrences) assert.equal(h.source().openReference({ sessionId }, { ref }), true);
  h.dispose();
});

test('native activation refuses ambiguous duplicate refs rather than editing the wrong occurrence', () => {
  const ref = serializeComment({ id: 'comment-1', sessionId: 'session-A', messageId: 'message-B', seq: 5, quote: 'A passage.', comment: 'A comment.' });
  const h = mount([
    { source: 'dsh-inline-comments', ref, occurrenceId: 1 },
    { source: 'dsh-inline-comments', ref, occurrenceId: 2 },
  ]);
  assert.equal(h.source().openReference({ sessionId: 'session-A' }, { ref }), false);
  h.dispose();
});

test('built codec formats standalone sidebar refs; native activation requires exactly one owned match', async () => {
  const ref = '<dsh-sidebar-comment version="1" id="n1" session-id="A"><quote>🧪&#10;  &lt;quote&gt;</quote><comment>Why?</comment></dsh-sidebar-comment>';
  const occurrences = [{ source: 'files', ref, occurrenceId: 1 }];
  const h = mount(occurrences);
  const { codec, openReference } = h.source();
  const signal = new AbortController().signal;
  assert.equal(codec.clipboardText(ref), ref);
  assert.equal(await codec.serialize(ref, signal), '\n\n### Comment on selected sidebar text\n\n> 🧪\n>   <quote>\n\nMy comment:\nWhy?\n\n');
  await assert.rejects(codec.serialize(ref.replace('</dsh-sidebar', '</dsh-response'), signal), /Invalid inline comment/);
  await assert.rejects(codec.serialize(ref, AbortSignal.abort()));
  assert.equal(openReference({ sessionId: 'A' }, { ref }), false);
  occurrences.push({ source: 'dsh-inline-comments', ref, occurrenceId: 2 });
  assert.equal(openReference({ sessionId: 'A' }, { ref }), true);
  occurrences.push({ source: 'dsh-inline-comments', ref, occurrenceId: 3 });
  assert.equal(openReference({ sessionId: 'A' }, { ref }), false);
  h.dispose();
});

test('built codec retains literal v2 clipboard bytes and emits only inert location text', async () => {
  const ref = '<dsh-sidebar-comment version="2" id="s1" session-id="A"><source renderer="text" file-kind="workspace-relative">@label /skill%</source><quote>🧪&#10;  &lt;quote&gt;</quote><comment>Why?</comment></dsh-sidebar-comment>';
  const invalid = ref.replace('@label /skill%', 'dir&#10;injected/review.txt');
  const h = mount([{ source: 'dsh-inline-comments', ref, occurrenceId: 1 }, { source: 'dsh-inline-comments', ref: invalid, occurrenceId: 2 }]);
  const { codec, openReference } = h.source();
  const signal = new AbortController().signal;
  assert.equal(codec.clipboardText(ref), ref);
  assert.equal(codec.clipboardText(invalid), invalid);
  assert.equal(await codec.serialize(ref, signal), '\n\n### Comment on selected sidebar text\nSource: %40label%20/skill%25\n\n> 🧪\n>   <quote>\n\nMy comment:\nWhy?\n\n');
  await assert.rejects(codec.serialize(invalid, signal), /Invalid inline comment/);
  await assert.rejects(codec.serialize(ref, AbortSignal.abort()), { name: 'AbortError' });
  assert.equal(openReference({ sessionId: 'A' }, { ref }), true);
  assert.equal(openReference({ sessionId: 'A' }, { ref: invalid }), false);
  h.dispose();
});

test('registered Edit shows inert source text from the ref, and omits it for older sidebar and assistant notes', () => {
  const refs = [
    '<dsh-sidebar-comment version="2" id="s1" session-id="A"><source renderer="code" file-kind="workspace-relative" first-line="2" last-line="3">src/@ &lt;b&gt;.ts</source><quote>Exact quote</quote><comment>Note</comment></dsh-sidebar-comment>',
    '<dsh-sidebar-comment version="1" id="s2" session-id="A"><quote>Exact quote</quote><comment>Note</comment></dsh-sidebar-comment>',
    '<dsh-response-comment version="1" id="a1" session-id="A" message-id="m1" seq="2.125"><quote>Exact quote</quote><comment>Note</comment></dsh-response-comment>',
  ];
  const h = mount(refs.map((ref, index) => ({ source: 'dsh-inline-comments', ref, occurrenceId: index + 1 })));
  const { component: overlay } = h.slots.get('shell.overlay');
  const t = (key, args) => h.dictionaries().en[key].replace('{location}', args?.location ?? '');
  const editors = refs.map(ref => {
    assert.equal(h.source().openReference({ sessionId: 'A' }, { ref }), true);
    const [, popup] = overlay({ t }).children;
    const children = popup.children[0].children;
    return {
      source: children.filter(child => child?.props?.className === 'dic-source').map(child => [child.type, ...child.children]),
      quote: children.find(child => child?.type === 'blockquote').children[0],
    };
  });
  assert.deepEqual(editors.map(({ source }) => source), [[['p', 'Source: src/@ <b>.ts:2-3']], [], []]);
  assert.deepEqual(editors.map(({ quote }) => quote), ['Exact quote', 'Exact quote', 'Exact quote']);
  h.dispose();
});

test('built PDF and Office codec keeps exact clipboard bytes and escapes only the sent source', async () => {
  const h = mount();
  const { codec } = h.source(), signal = new AbortController().signal;
  for (const [renderer, ext] of [['pdf', 'PDF'], ['office', 'docx']]) {
    const ref = `<dsh-sidebar-comment version="2" id="v" session-id="A"><source renderer="${renderer}" file-kind="filename">雪 @% &amp; &lt;q&gt;.${ext}</source><quote> @file&#10;&#10;&#9; 100% &lt;q&gt; </quote><comment>@note 100%</comment></dsh-sidebar-comment>`;
    assert.equal(codec.clipboardText(ref), ref);
    assert.equal(await codec.serialize(ref, signal), `\n\n### Comment on selected sidebar text\nSource: 雪 %40%25 & <q>.${ext}\n\n>  @file\n> \n> \t 100% <q> \n\nMy comment:\n@note 100%\n\n`);
    await assert.rejects(codec.serialize(ref.replace(`renderer="${renderer}"`, 'renderer="html"'), signal), /Invalid inline comment/);
    await assert.rejects(codec.serialize(ref.replace('file-kind="filename"', 'file-kind="filename" first-line="1" last-line="1"'), signal), /Invalid inline comment/);
  }
  h.dispose();
});

test('unload removes source, dictionaries, and all slot contributions', () => {
  const h = mount();
  assert.equal(h.slots.size, 2);
  assert.ok(h.source());
  h.dispose();
  assert.equal(h.slots.size, 0);
  assert.equal(h.source(), undefined);
  assert.equal(h.dictionaries(), undefined);
});
