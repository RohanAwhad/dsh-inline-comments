import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { formatComment, parseComment, serializeComment } from '../src/comments.ts';

const artifact = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
function mount(occurrences: { source: string; ref: string; occurrenceId: number }[] = []) {
  let registration;
  runInNewContext(artifact, { window: { __ModuleLoader__: { load(value) { registration = value; } } } });
  assert.equal(registration.id, '@local/dsh-inline-comments');
  const plugin = registration.factory(name => { assert.equal(name, 'react'); return {}; });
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

test('unload removes source, dictionaries, and all slot contributions', () => {
  const h = mount();
  assert.equal(h.slots.size, 2);
  assert.ok(h.source());
  h.dispose();
  assert.equal(h.slots.size, 0);
  assert.equal(h.source(), undefined);
  assert.equal(h.dictionaries(), undefined);
});
