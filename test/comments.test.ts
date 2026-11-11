import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SOURCE, serializeComment, parseComment, persistedComments, detectOffset, spanFor, occurrenceSpan, popupPosition } from '../src/comments.ts';
import type { Comment, DraftState } from '../src/comments.ts';

const note: Comment = { id: 'one', sessionId: 'session-A', messageId: 'message-A', seq: 42, quote: 'A selected passage.', comment: 'Please explain this.' };
const state = (draft: string, occurrences: DraftState['occurrences'] = []): DraftState => ({ draft, occurrences, draftRev: 7, phase: 'plain' });

test('round-trips source identity, multiline code, Unicode, quotes, and XML-like text', () => {
  const value = { ...note, quote: 'Use a < b && b > c\n```ts\n"hello"\n```\n日本語 🐋', comment: 'Why & how?\n</comment><quote>not a new quote</quote> &lt; \'', messageId: 'msg&"<1>' };
  assert.deepEqual(parseComment(serializeComment(value)), value);
  assert.ok(serializeComment(value).includes('&lt;/comment&gt;'));
});

test('supports native fractional sequence coordinates from interrupted assistant responses', () => {
  for (const seq of [42.1, 42.0001, 1e-7]) assert.deepEqual(parseComment(serializeComment({ ...note, seq })), { ...note, seq });
});

test('rejects empty quotes/comments and unsafe coordinates at serialization boundary', () => {
  for (const invalid of [{ quote: '  ' }, { comment: '\n' }, { seq: NaN }, { seq: -1 }, { seq: Infinity }, { seq: Number.MAX_SAFE_INTEGER + 1 }, { id: '' }, { sessionId: '' }, { messageId: '' }]) {
    assert.throws(() => serializeComment({ ...note, ...invalid }));
  }
});

test('does not interpret malformed or foreign markup as a draft comment', () => {
  for (const value of ['', 'hello', '<comment>hello</comment>', serializeComment(note).replace('version="1"', 'version="2"'), serializeComment(note).replace('seq="42"', 'seq="9007199254740993"'), serializeComment(note).replace('Please explain this.', '')]) {
    assert.equal(parseComment(value), undefined);
  }
});

test('rehydrates all persisted comments, preserving general text and excluding existing chips', () => {
  const first = serializeComment(note);
  const second = serializeComment({ ...note, id: 'two', comment: 'Second point.' });
  const draft = `Overall feedback.${first} Between them. ${second} Final instruction.`;
  const found = persistedComments(state(draft));
  assert.deepEqual(found.map(item => item.note.id), ['one', 'two']);
  for (const item of found) assert.equal(draft.slice(item.start, item.end), serializeComment(item.note));
  const chip = { occurrenceId: 1, source: SOURCE, ref: first, offset: draft.indexOf(first), length: first.length };
  assert.deepEqual(persistedComments(state(draft, [chip])).map(item => item.note.id), ['two']);
});

test('maps clipboard positions around multiple reference chips into native atomic coordinates', () => {
  const occurrences = [
    { occurrenceId: 1, source: 'other-source', ref: 'file', offset: 3, length: 10 },
    { occurrenceId: 2, source: SOURCE, ref: 'note', offset: 16, length: 20 },
  ];
  const input = state('x'.repeat(40), occurrences);
  assert.equal(detectOffset(input, 3), 3);
  assert.equal(detectOffset(input, 7), 4);
  assert.equal(detectOffset(input, 13), 4);
  assert.equal(detectOffset(input, 16), 7);
  assert.equal(detectOffset(input, 36), 8);
  assert.deepEqual(spanFor(input, 16, 36), { start: 7, end: 8, draftRev: 7 });
  assert.equal(spanFor(input, 40).start, 12);
});

test('editing/removing addresses an exact occurrence and refuses stale or foreign references', () => {
  const chip = { occurrenceId: 1, source: SOURCE, ref: 'note', offset: 3, length: 10 };
  const input = state('x'.repeat(20), [chip]);
  assert.deepEqual(occurrenceSpan(input, chip), { start: 3, end: 4, draftRev: 7 });
  assert.equal(occurrenceSpan(input, { ...chip, ref: 'old version' }), undefined);
  assert.equal(occurrenceSpan(input, { ...chip, occurrenceId: 2 }), undefined);
  assert.equal(occurrenceSpan(state(input.draft, [{ ...chip, source: 'other' }]), chip), undefined);
});

test('positions popovers above selections and clamps them to narrow viewport edges', () => {
  assert.deepEqual(popupPosition({ left: 300, right: 400, top: 300, bottom: 320 }, { width: 200, height: 40 }, { width: 800, height: 600 }), { left: 250, top: 252 });
  assert.deepEqual(popupPosition({ left: 0, right: 10, top: 0, bottom: 20 }, { width: 296, height: 200 }, { width: 320, height: 568 }), { left: 12, top: 28 });
  assert.deepEqual(popupPosition({ left: 300, right: 320, top: 550, bottom: 568 }, { width: 296, height: 200 }, { width: 320, height: 568 }), { left: 12, top: 342 });
});
