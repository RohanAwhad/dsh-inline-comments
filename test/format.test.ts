import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatComment, parseComment, persistedComments, serializeComment } from '../src/comments.ts';
import type { Comment } from '../src/comments.ts';

const note: Comment = { id: 'one', sessionId: 'session-A', messageId: 'message-A', seq: 42, quote: 'First line.\n\tSecond line & <tag>.', comment: 'Question one.\r\nQuestion two.' };

test('persisted chips stay on one physical line without losing quote/comment whitespace', () => {
  const ref = serializeComment(note);
  assert.equal(/[\n\r\t]/.test(ref), false);
  assert.deepEqual(parseComment(ref), note);
  assert.deepEqual(persistedComments({ draft: `Prefix ${ref} Suffix`, draftRev: 1, phase: 'plain', occurrences: [] }).map(item => item.note), [note]);
});

test('accepts the earlier multiline envelope while canonicalizing newly saved chips', () => {
  const legacy = `\n\n${serializeComment(note).replaceAll('><', '>\n<')}\n\n`;
  assert.deepEqual(parseComment(legacy), note);
  const pending = persistedComments({ draft: `Prefix${legacy}Suffix`, draftRev: 3, phase: 'plain', occurrences: [] })[0];
  assert.deepEqual(pending.note, note);
  assert.equal(pending.ref, legacy.trim());
  assert.equal(pending.draftRev, 3);
});

test('sent text is readable, source-linked feedback with every selected line quoted', () => {
  const formatted = formatComment(note);
  assert.ok(formatted.includes('Source: message message-A, sequence 42'));
  assert.ok(formatted.includes('> First line.\n> \tSecond line & <tag>.'));
  assert.ok(formatted.includes('My comment:\nQuestion one.\r\nQuestion two.'));
  assert.equal(formatted.includes('<dsh-response-comment'), false);
});
