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

const sidebarRef = '<dsh-sidebar-comment version="1" id="n1" session-id="A"><quote>second phrase</quote><comment>Why here?</comment></dsh-sidebar-comment>';

test('rejects invalid sidebar identity, empty content, malformed envelopes and invented coordinates', () => {
  const sidebar = parseComment(sidebarRef)!;
  for (const invalid of [{ id: ' ' }, { sessionId: '' }, { quote: '\t' }, { comment: '\n' }]) {
    assert.throws(() => serializeComment({ ...sidebar, ...invalid }));
  }
  for (const ref of [sidebarRef.replace('version="1"', 'version="2"'), sidebarRef.replace('id="n1"', 'id="&#9;"'),
    sidebarRef.replace('session-id="A"', 'session-id=""'), sidebarRef.replace('second phrase', '<quote>'),
    sidebarRef.replace('Why here?', '&#10;'), sidebarRef.replace('Why here?', '&unknown;'),
    sidebarRef.replace('session-id="A"', 'session-id="A" message-id="fake" seq="0"'),
    sidebarRef.replace('</dsh-sidebar', '</dsh-response'), sidebarRef.replaceAll('dsh-sidebar', 'dsh-other'),
    sidebarRef.replaceAll('dsh-sidebar', 'dsh-response')]) {
    assert.equal(parseComment(ref), undefined, ref);
    assert.deepEqual(persistedComments(state(ref)), [], ref);
  }
});

test('both envelope kinds reject raw unknown entities but round-trip the genuinely escaped literal', () => {
  for (const ref of [serializeComment(note), sidebarRef]) {
    for (const field of ['id="', 'session-id="', '<quote>', '<comment>']) {
      const bad = ref.replace(field, field + '&undefined;');
      const good = ref.replace(field, field + '&amp;undefined;');
      assert.equal(parseComment(bad), undefined);
      assert.equal(serializeComment(parseComment(good)!), good);
      assert.deepEqual(persistedComments(state(`${bad} and ${good}`)).map(item => item.ref), [good]);
    }
  }
});

test('mixed restoration finds literal raw refs in order and never scans into owned or foreign chips', () => {
  const legacy = '<dsh-response-comment version="1" id="a" session-id="A" message-id="m" seq="1e-7">\n<quote>a\nb</quote>\n<comment>old</comment>\n</dsh-response-comment>';
  const malformed = sidebarRef.replace('version="1"', 'version="8"');
  const draft = `🧪 ${sidebarRef}${legacy} gap ${malformed} ${legacy} ${sidebarRef} tail`;
  const found = persistedComments(state(draft, [
    { occurrenceId: 1, source: SOURCE, ref: legacy, offset: draft.lastIndexOf(legacy), length: legacy.length },
    { occurrenceId: 2, source: 'files', ref: 'file-ref', offset: draft.lastIndexOf(sidebarRef), length: sidebarRef.length },
  ]));
  assert.deepEqual(found.map(({ start, end, ref, draftRev }) => [start, end, ref, draftRev]), [
    [3, 3 + sidebarRef.length, sidebarRef, 7], [3 + sidebarRef.length, 3 + sidebarRef.length + legacy.length, legacy, 7],
  ]);
  assert.deepEqual(found.map(({ note }) => note), [
    { origin: 'sidebar', id: 'n1', sessionId: 'A', quote: 'second phrase', comment: 'Why here?' },
    { id: 'a', sessionId: 'A', messageId: 'm', seq: 1e-7, quote: 'a\nb', comment: 'old' },
  ]);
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
