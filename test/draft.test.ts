import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDraftBridge, demoteComments } from '../src/draft.ts';
import { SOURCE, parseComment, serializeComment } from '../src/comments.ts';
import type { Comment, DraftState, Span } from '../src/comments.ts';
import type { PluginContext, Reference } from '../src/contracts.ts';

const note: Comment = { id: 'one', sessionId: 'session-A', messageId: 'message-A', seq: 42, quote: 'A selected passage.', comment: 'Please explain this.' };
function harness() {
  const calls: { reference: Reference; span: Span }[] = [];
  const state: DraftState = { draft: 'General feedback.', occurrences: [], draftRev: 4, phase: 'plain' };
  let available = true;
  const scope = { get: () => ({ input: { for: () => ({
    state: { getSnapshot: () => state },
    insertReference(reference: Reference, span: Span) { calls.push({ reference, span }); return true; },
  }) } }) };
  const scopes: string[] = [];
  const ctx = { sessions: { scope(id: string) { scopes.push(id); return available ? scope : undefined; } } } as unknown as PluginContext;
  const bridge = createDraftBridge(ctx, 'session-A', (_key, args) => `Comment: ${args?.preview}`);
  return { bridge, calls, state, scopes, dispose: () => { available = false; } };
}

test('adds a self-contained native chip without replacing general text or sending a message', () => {
  const h = harness();
  assert.equal(h.bridge.put(note), true);
  assert.equal(h.state.draft, 'General feedback.');
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].reference.source, SOURCE);
  assert.equal(h.calls[0].reference.clipboardText, serializeComment(note));
  assert.deepEqual(parseComment(h.calls[0].reference.ref), note);
  assert.deepEqual(h.calls[0].span, { start: 17, end: 17, draftRev: 4 });
  assert.deepEqual(h.scopes, ['session-A']);
});

test('appends after existing chips using atomic coordinates, not expanded text lengths', () => {
  const h = harness();
  const ref = serializeComment(note);
  h.state.draft = `Hello ${ref} last.`;
  h.state.occurrences = [{ occurrenceId: 1, source: SOURCE, ref, offset: 6, length: ref.length }];
  assert.equal(h.bridge.put({ ...note, id: 'two' }), true);
  assert.deepEqual(h.calls[0].span, { start: 13, end: 13, draftRev: 4 });
});

test('edits one exact annotation and refuses to replace one that was removed or changed', () => {
  const h = harness();
  const ref = serializeComment(note);
  const chip = { occurrenceId: 3, source: SOURCE, ref, offset: 0, length: ref.length };
  h.state.draft = ref;
  h.state.occurrences = [chip];
  assert.equal(h.bridge.put({ ...note, comment: 'Changed comment.' }, chip), true);
  assert.deepEqual(h.calls[0].span, { start: 0, end: 1, draftRev: 4 });
  assert.equal(h.bridge.put(note, { ...chip, ref: 'stale' }), false);
  h.state.occurrences = [];
  assert.equal(h.bridge.put(note, chip), false);
  assert.equal(h.calls.length, 1);
});

test('rehydrates a saved range without touching unrelated draft content', () => {
  const h = harness();
  const ref = serializeComment(note);
  h.state.draft = `Prefix${ref}Suffix`;
  assert.equal(h.bridge.put(note, { start: 6, end: 6 + ref.length, draftRev: 4 }), true);
  assert.deepEqual(h.calls[0].span, { start: 6, end: 6 + ref.length, draftRev: 4 });
  assert.equal(h.state.draft, `Prefix${ref}Suffix`);
});

test('unload demotes only owned chips in reverse order, preserving unrelated references', () => {
  const h = harness();
  const first = serializeComment(note);
  const second = serializeComment({ ...note, id: 'two' });
  h.state.draft = `A${first}B${second}C`;
  h.state.occurrences = [
    { occurrenceId: 1, source: SOURCE, ref: first, offset: 1, length: first.length },
    { occurrenceId: 2, source: SOURCE, ref: second, offset: 2 + first.length, length: second.length },
  ];
  const inserted: string[] = [];
  assert.equal(demoteComments(h.bridge, (text, span) => {
    inserted.push(text);
    const current = h.state.occurrences.find(item => item.ref === text)!;
    assert.equal(span.end - span.start, 1);
    h.state.occurrences = h.state.occurrences.filter(item => item !== current);
    h.state.draftRev++;
    return true;
  }), true);
  assert.deepEqual(inserted, [second, first]);
  assert.equal(h.state.draft, `A${first}B${second}C`);
  assert.equal(h.state.occurrences.length, 0);
});

test('refuses stale or mismatched raw rehydration spans instead of overwriting new typing', () => {
  const h = harness();
  const ref = serializeComment(note);
  h.state.draft = `Prefix${ref}Suffix`;
  const target = { start: 6, end: 6 + ref.length, draftRev: 4 };
  h.state.draftRev = 5;
  assert.equal(h.bridge.put(note, target), false);
  h.state.draftRev = 4;
  h.state.draft = `Typing${h.state.draft}`;
  assert.equal(h.bridge.put(note, target), false);
  assert.equal(h.calls.length, 0);
});

test('does not mutate claimed/submitting or disposed sessions', () => {
  const h = harness();
  for (const phase of ['claimed', 'submitting', 'adjudicating'] as const) {
    h.state.phase = phase;
    assert.equal(h.bridge.put(note), false);
  }
  h.state.phase = 'plain';
  h.dispose();
  assert.equal(h.bridge.put(note), false);
  assert.equal(h.bridge.read(), undefined);
  assert.equal(h.calls.length, 0);
});
