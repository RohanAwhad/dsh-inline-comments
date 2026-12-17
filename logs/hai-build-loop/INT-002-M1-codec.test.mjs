import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

// Exercise the exact registered client. No source imports, browser, DOM-origin claim or Send.
const artifact = readFileSync(new URL('../../client.js', import.meta.url));
const sha = data => createHash('sha256').update(data).digest('hex');
const own = 'dsh-inline-comments';
const rawA = '<dsh-response-comment version="1" id="I003-a" session-id="A" message-id="m&amp;2" seq="12.25">\r\n<quote>🐙 line\rsolo\r\n\t&lt;k&gt;</quote>\n<comment>Keep &amp;lt;\nnow</comment>\n</dsh-response-comment>';
const compactA = '<dsh-response-comment version="1" id="I003-a" session-id="A" message-id="m&amp;2" seq="12.25"><quote>🐙 line&#13;solo&#13;&#10;&#9;&lt;k&gt;</quote><comment>Keep &amp;lt;&#10;now</comment></dsh-response-comment>';
const sendA = '\n\n### Comment on selected assistant text\nSource: message m&2, sequence 12.25\n\n> 🐙 line\rsolo\n> \t<k>\n\nMy comment:\nKeep &lt;\nnow\n\n';
const rawS = '<dsh-sidebar-comment version="1" id="I003-s" session-id="A">\n<quote> x\rsolo\r\n\t🐦 &amp; </quote>\n<comment>Look\t&gt;\r\nnow</comment>\n</dsh-sidebar-comment>';
const compactS = '<dsh-sidebar-comment version="1" id="I003-s" session-id="A"><quote> x&#13;solo&#13;&#10;&#9;🐦 &amp; </quote><comment>Look&#9;&gt;&#13;&#10;now</comment></dsh-sidebar-comment>';
const sendS = '\n\n### Comment on selected sidebar text\n\n>  x\n> solo\n> \t🐦 & \n\nMy comment:\nLook\t>\r\nnow\n\n';
const v2 = '<dsh-sidebar-comment version="2" id="I003-v2" session-id="A"><source renderer="code" file-kind="workspace-relative" first-line="4" last-line="6">src/方% &amp; &lt;q&gt;.ts</source><quote>  alpha&#10;&#9;@label</quote><comment>Initial &amp; note</comment></dsh-sidebar-comment>';
const v2Peer = '<dsh-sidebar-comment version="2" id="I003-peer" session-id="A"><source renderer="text" file-kind="workspace-relative">@label\u00a0 /skill</source><quote>  alpha&#10;&#9;@label</quote><comment>Initial &amp; note</comment></dsh-sidebar-comment>';
const sendV2 = '\n\n### Comment on selected sidebar text\nSource: src/方%25 & <q>.ts:4-6\n\n>   alpha\n> \t@label\n\nMy comment:\nInitial & note\n\n';
const sendPeer = '\n\n### Comment on selected sidebar text\nSource: %40label%C2%A0%20/skill\n\n>   alpha\n> \t@label\n\nMy comment:\nInitial & note\n\n';
const invalid = [
  v2.replace('src/方% &amp; &lt;q&gt;.ts', '/outside/tool.ts'), v2.replace('src/', 'src&#13;&#10;/'),
  v2.replace('src/', 'bad\u202E/src/'), v2.replace('src/', 'bad\u2028/src/'), v2.replace('&amp;', '&unknown;'),
  v2.replace('version="2"', 'version="8"'), v2.replace('last-line="6"', 'last-line="3"'),
];
const foreign = Object.freeze({ source: 'fixture-files', ref: 'opaque-ref-003', clipboardText: '@fixture.txt', occurrenceId: 1, label: 'fixture.txt' });
const attachment = Object.freeze({ id: 'offline-attachment-003' });
const clipboard = pieces => pieces.map(x => typeof x === 'string' ? x : x.clipboardText).join('');
const elements = function* (node) {
  if (!node || typeof node !== 'object') return;
  yield node;
  for (const child of node.children ?? []) yield* elements(child);
};

// Model the Host input contract in native UTF-16 units: one reference occupies one atom.
function input(seeds) {
  let cells = seeds.flatMap(x => typeof x === 'string' ? x.split('') : x), rev = 17, nextId = 2;
  const h = { phase: 'plain', writes: [], attachments: [attachment] };
  h.snapshot = () => {
    let offset = 0;
    const occurrences = [];
    for (const cell of cells) {
      if (typeof cell === 'string') { offset++; continue; }
      occurrences.push({ ...cell, offset, length: cell.clipboardText.length });
      offset += cell.clipboardText.length;
    }
    return { draft: clipboard(cells), draftRev: rev, occurrences, phase: h.phase, attachments: h.attachments };
  };
  const apply = (kind, payload, { start, end, draftRev }) => {
    assert.equal(draftRev, rev, 'a stale span reached native input');
    assert.equal(h.phase, 'plain');
    assert.ok(Number.isInteger(start) && Number.isInteger(end) && 0 <= start && start <= end && end <= cells.length);
    h.writes.push({ kind, payload, start, end, draftRev, original: clipboard(cells.slice(start, end)) });
    const inserted = kind === 'reference' ? [{ ...payload, occurrenceId: nextId++ }, ...(cells[end] === ' ' ? [] : [' '])] : payload.split('');
    cells.splice(start, end - start, ...inserted);
    rev++;
    return true;
  };
  h.insertReference = (reference, span) => apply('reference', { ...reference }, span);
  h.insertText = (text, span) => apply('text', text, span);
  h.bumpRevision = () => { rev++; };
  h.changeFirst = () => { cells[0] = '?'; }; // isolate byte mismatch with the same revision
  h.replaceOccurrence = ref => { cells = cells.map(cell => cell.ref === ref ? { ...cell, occurrenceId: nextId++ } : cell); rev++; };
  return h;
}

// Bounded hook runner: commit layout/passive effects, manually dispatch registered editor handlers.
function mount(draft) {
  let found, source, dictionaries, current, liveObservers = 0, disposed = false;
  const callbacks = [], slots = new Map(), listeners = new Map();
  const frame = () => ({ cells: [], queued: [], cursor: 0 });
  const unmount = f => { for (const state of f.cells) state.off?.(); };
  const dockFrame = frame(), overlayFrame = frame();
  let editorFrame = frame(), editorKey;
  const cell = init => current.cells[current.cursor++] ??= init();
  const changed = (old, deps) => !old || !deps || old.length !== deps.length || old.some((x, i) => !Object.is(x, deps[i]));
  const effect = (callback, deps, order) => {
    const state = cell(() => ({}));
    if (changed(state.deps, deps)) current.queued.push({ order, run() { state.off?.(); state.deps = deps; state.off = callback(); } });
  };
  const memo = (make, deps) => {
    const state = cell(() => ({}));
    if (changed(state.deps, deps)) { state.deps = deps; state.value = make(); }
    return state.value;
  };
  const React = {
    Fragment: Symbol('fragment'), createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
    useRef: value => cell(() => ({ current: value })), useMemo: memo, useCallback: (fn, deps) => memo(() => fn, deps),
    useLayoutEffect: (fn, deps) => effect(fn, deps, 0), useEffect: (fn, deps) => effect(fn, deps, 1),
    useState(value) { const state = cell(() => ({ value })); return [state.value, next => { state.value = next; }]; },
    useSyncExternalStore: (_subscribe, get) => get(),
  };
  const document = {
    documentElement: {}, activeElement: null, getSelection: () => null, querySelectorAll: () => [room],
    addEventListener(name, fn) { assert.ok(!listeners.has(name)); listeners.set(name, fn); },
    removeEventListener(name, fn) { assert.equal(listeners.get(name), fn); listeners.delete(name); },
  };
  const room = { isConnected: true, ownerDocument: document, dataset: { conversationSession: 'A' }, matches: () => false, getAttribute: () => null, querySelectorAll: () => [marker] };
  const marker = { closest: () => room, parentElement: room };
  const window = { __ModuleLoader__: { load: value => { found = value; } }, innerWidth: 800, innerHeight: 600,
    getSelection: () => null, addEventListener: document.addEventListener, removeEventListener: document.removeEventListener };
  runInNewContext(artifact.toString('utf8'), { window, document, HTMLElement: class {}, getComputedStyle: () => ({}),
    MutationObserver: class { observe() { liveObservers++; } disconnect() { liveObservers--; } } }, { filename: 'rebuilt-client.js' });
  assert.equal(found.id, '@local/dsh-inline-comments');
  const plugin = found.factory(name => { assert.equal(name, 'react'); return React; });
  const t = (key, args) => args ? dictionaries.en[key].replace('{preview}', args.preview) : dictionaries.en[key];
  const scope = { get(name) {
    assert.equal(name, 'conversation');
    return { input: { for(actualScope) { assert.equal(actualScope, scope); return { state: { getSnapshot: draft.snapshot }, insertReference: draft.insertReference }; } } };
  } };
  plugin.apply({
    effect: callback => callbacks.push(callback()), sessions: { scope: id => { assert.equal(id, 'A'); return scope; }, list: { getSnapshot: () => ({ byId: {} }) } },
    locale: { bind: () => t, register: (_ns, value) => { dictionaries = value; return () => { dictionaries = undefined; }; } },
    inputTriggers: { registerSource: value => { source = value; return () => { source = undefined; }; } },
    slots: { inject: (_name, callback) => callbacks.push(callback()), register: ({ name }, component) => { slots.set(name, component); return () => slots.delete(name); } },
  });
  assert.equal(source.name, own);
  assert.deepEqual([...slots.keys()], ['shell.overlay', 'conversation.input.dock']);
  const inputActions = { insertText: draft.insertText };
  const render = (f, { type, props }, insert) => {
    current = f; f.cursor = 0; f.queued = [];
    const tree = type(props);
    insert?.(tree);
    for (const { run } of f.queued.sort((a, b) => a.order - b.order)) run();
    return tree;
  };
  const tick = before => render(dockFrame, slots.get('conversation.input.dock')({ sessionId: 'A', t,
    useChat: select => select({ nodes: new Map() }), useInput: select => select(draft.snapshot()), inputActions }), node => {
    assert.equal(node.type, 'section');
    assert.ok(node.props.hidden && Object.hasOwn(node.props, 'data-inline-comments-dock'));
    assert.equal(node.children.length, 0);
    node.props.ref.current = marker;
    before?.();
  });
  const find = (tree, type, predicate = () => true) => [...elements(tree)].find(node => node.type === type && predicate(node));
  return {
    source, tick,
    settle() {
      for (let i = 0; i < 12; i++) {
        const before = draft.snapshot().draftRev;
        tick();
        if (draft.snapshot().draftRev === before) return;
      }
      assert.fail('draft effects did not settle');
    },
    open: ref => source.openReference({ sessionId: 'A' }, { ref }),
    editor() {
      const overlay = render(overlayFrame, slots.get('shell.overlay')({ t }));
      const editor = overlay.children.find(node => typeof node?.type === 'function');
      if (!editor) return undefined;
      if (editorKey !== editor.props.key) { unmount(editorFrame); editorFrame = frame(); editorKey = editor.props.key; }
      const tree = render(editorFrame, editor);
      const area = find(tree, 'textarea'), button = find(tree, 'button', n => n.children.includes('Save comment'));
      return { quote: find(tree, 'blockquote').children[0], note: area.props.value, alert: find(tree, 'p', n => n.props.role === 'alert'),
        change: value => area.props.onChange({ target: { value } }), save: button.props.onClick };
    },
    dispose() {
      if (disposed) return;
      for (const off of callbacks.reverse()) off();
      for (const f of [editorFrame, overlayFrame, dockFrame]) unmount(f);
      assert.equal(source, undefined);
      assert.equal(dictionaries, undefined);
      assert.equal(slots.size, 0);
      assert.equal(listeners.size, 0);
      assert.equal(liveObservers, 0);
      disposed = true;
    },
  };
}

const sent = (h, ref) => h.source.codec.serialize(ref, new AbortController().signal);
const ownedRefs = draft => draft.snapshot().occurrences.filter(item => item.source === own).map(item => item.ref);
console.log(`I-003 VM; offline fixture; reviewed client SHA-256=${sha(artifact)}; ${process.version}; no browser, server, network or live Send`);

test('UC-012 registered codec: exact legacy/v2 Send, identity clipboard, source-only escaping, invalid and aborted', async t => {
  const h = mount(input([])); t.after(h.dispose);
  for (const [ref, expected] of [[rawA, sendA], [compactA, sendA], [rawS, sendS], [compactS, sendS], [v2, sendV2], [v2Peer, sendPeer]]) {
    assert.equal(h.source.codec.clipboardText(ref), ref);
    assert.equal(await sent(h, ref), expected);
  }
  assert.equal(decodeURIComponent((await sent(h, v2Peer)).split('\n')[3].slice('Source: '.length)), '@label\u00a0 /skill');
  for (const bad of invalid) {
    assert.equal(h.source.codec.clipboardText(bad), bad);
    await assert.rejects(sent(h, bad), /Invalid inline comment reference/);
    assert.equal(h.open(bad), false);
  }
  const aborted = new Error('I-003 synthetic abort');
  await assert.rejects(h.source.codec.serialize(v2, AbortSignal.abort(aborted)), e => e === aborted);
  await assert.rejects(h.source.codec.serialize(invalid[0], AbortSignal.abort(aborted)), e => e === aborted);
});

test('UC-012 guarded raw restore -> exact compact ref, two stable restores, targeted native edits and teardown', async t => {
  const parts = ['Keep 🧭\n', foreign, ':', rawA, '!\n\n', rawS, '?', v2, v2Peer, ' / ', invalid[1], ' end ', compactA.replace('I003-a', 'already-a'), ' ', compactS.replace('I003-s', 'already-s')];
  const expected = clipboard(parts.map(piece => piece === rawA ? compactA : piece === rawS ? compactS : piece));
  const draft = input(parts);
  const raw = draft.snapshot().draft;
  assert.equal(raw, clipboard(parts));
  const cycle = () => { const h = mount(draft); t.after(h.dispose); h.settle(); return h; };
  let h = cycle();
  const before = draft.writes.filter(call => call.kind === 'reference');
  const { occurrences: first } = draft.snapshot();
  assert.equal(draft.snapshot().draft, expected);
  assert.equal(before.find(call => call.payload.ref === compactA).original, rawA);
  assert.equal(before.find(call => call.payload.ref === compactS).original, rawS);
  assert.equal(before.find(call => call.payload.ref === v2).original, v2);
  assert.equal(before.find(call => call.payload.ref === v2).end - before.find(call => call.payload.ref === v2).start, v2.length);
  assert.deepEqual(ownedRefs(draft), [compactA, compactS, v2, v2Peer, compactA.replace('I003-a', 'already-a'), compactS.replace('I003-s', 'already-s')]);
  for (const { ref, clipboardText } of first.filter(x => x.source === own)) assert.equal(clipboardText, ref);
  const pairs = first.map(({ clipboardText, ref }) => [ref, clipboardText]);
  for (let repeat = 0; repeat < 2; repeat++) {
    h.dispose();
    assert.equal(draft.snapshot().draft, expected);
    assert.deepEqual(draft.snapshot().occurrences.map(o => o.occurrenceId), [foreign.occurrenceId]);
    h = cycle();
    assert.equal(draft.snapshot().draft, expected);
    assert.deepEqual(draft.snapshot().occurrences.map(({ ref, clipboardText }) => [ref, clipboardText]), pairs);
  }
  t.diagnostic(`Raw SHA-256=${sha(raw)}; first/second/third restored clipboard SHA-256=${sha(expected)}`);

  assert.equal(h.open(compactA), true);
  assert.equal(h.editor().quote, '🐙 line\rsolo\r\n\t<k>');
  assert.equal(h.editor().note, 'Keep &lt;\nnow');
  assert.equal(h.open(compactS), true);
  assert.equal(h.editor().quote, ' x\rsolo\r\n\t🐦 & ');
  assert.equal(h.editor().note, 'Look\t>\r\nnow');
  h.editor().change('Legacy <new>'); h.editor().save();
  const changedS = compactS.replace('<comment>Look&#9;&gt;&#13;&#10;now</comment>', '<comment>Legacy &lt;new&gt;</comment>');
  assert.equal(draft.snapshot().draft, expected.replace(compactS, changedS));
  assert.equal(await sent(h, changedS), sendS.replace('Look\t>\r\nnow', 'Legacy <new>'));

  assert.equal(h.open(v2), true);
  assert.equal(h.editor().quote, '  alpha\n\t@label');
  h.editor().change('Revise & keep\n<end>'); h.editor().save();
  const changedV2 = v2.replace('<comment>Initial &amp; note</comment>', '<comment>Revise &amp; keep&#10;&lt;end&gt;</comment>');
  const lastRef = draft.writes.filter(call => call.kind === 'reference').at(-1);
  assert.equal(lastRef.original, v2);
  assert.equal(lastRef.end - lastRef.start, 1, 'editing targets one native atom');
  assert.deepEqual(lastRef.payload, { source: own, ref: changedV2, clipboardText: changedV2, label: 'Comment: Revise & keep <end>' });
  const final = expected.replace(compactS, changedS).replace(v2, changedV2);
  assert.equal(draft.snapshot().draft, final);
  assert.equal(await sent(h, changedV2), sendV2.replace('Initial & note', 'Revise & keep\n<end>'));
  assert.equal(await sent(h, v2Peer), sendPeer);
  assert.equal(draft.snapshot().attachments[0], attachment);
  h.dispose();
  assert.equal(draft.snapshot().draft, final);
  assert.deepEqual(draft.snapshot().occurrences.map(({ ref, occurrenceId }) => [ref, occurrenceId]), [[foreign.ref, foreign.occurrenceId]]);
});

test('UC-012 raw guard refuses stale revision/mismatched bytes; native Save refuses busy and stale targets', t => {
  for (const mutate of [d => d.bumpRevision(), d => d.changeFirst()]) {
    const draft = input([rawA, '!']);
    const h = mount(draft); t.after(h.dispose);
    h.tick(() => mutate(draft));
    assert.equal(draft.writes.length, 0, 'guard must reject before a native call');
    assert.deepEqual(ownedRefs(draft), []);
  }
  const draft = input(['Keep ', v2, foreign, '!']);
  const h = mount(draft); t.after(h.dispose);
  h.settle();
  assert.equal(h.open(v2), true);
  h.editor().change('must not save');
  for (const block of [() => { draft.phase = 'submitting'; }, () => { draft.phase = 'plain'; draft.replaceOccurrence(v2); }]) {
    block();
    const at = draft.snapshot().draft, count = draft.writes.length;
    h.editor().save();
    assert.equal(draft.writes.length, count);
    assert.equal(draft.snapshot().draft, at);
    assert.ok(h.editor().alert);
    assert.equal(h.editor().note, 'must not save');
  }
});

test('UC-012 bounded malformed v2 stays atomic raw even when it contains a valid historical v1', async t => {
  const outer = '<dsh-sidebar-comment version="2" id="I003-outer" session-id="A"><source renderer="text" file-kind="filename">readme.txt</source><quote>' + rawA + '</quote><comment>Malformed nested markup.</comment></dsh-sidebar-comment>';
  const draft = input(['note ', outer, ' / ', v2, ' tail']);
  const h = mount(draft); t.after(h.dispose);
  await assert.rejects(sent(h, outer), /Invalid inline comment reference/);
  assert.equal(h.source.codec.clipboardText(outer), outer);
  const original = draft.snapshot().draft;
  h.settle();
  assert.deepEqual(ownedRefs(draft), [v2], 'only the valid sibling, never any portion of the malformed outer ref, may be promoted');
  assert.equal(draft.snapshot().draft, original, 'malformed outer bytes were rewritten');
});
