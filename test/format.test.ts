import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatComment, parseComment, persistedComments, serializeComment } from '../src/comments.ts';
import type { Comment } from '../src/comments.ts';

const note: Comment = { id: 'one', sessionId: 'session-A', messageId: 'message-A', seq: 42, quote: 'First line.\n\tSecond line & <tag>.', comment: 'Question one.\r\nQuestion two.' };

test('literal compact and historical multiline assistant refs retain their exact v1 write and Send bytes', () => {
  const expected: Comment = { ...note, messageId: 'm<7>', seq: 42.1, quote: 'First 🐋.\n\t<quote>', comment: '&lt; or "why"?' };
  const compact = '<dsh-response-comment version="1" id="one" session-id="session-A" message-id="m&lt;7&gt;" seq="42.1"><quote>First 🐋.&#10;&#9;&lt;quote&gt;</quote><comment>&amp;lt; or &quot;why&quot;?</comment></dsh-response-comment>';
  const historical = '<dsh-response-comment version="1" id="one" session-id="session-A" message-id="m&lt;7&gt;" seq="42.1">\n<quote>First 🐋.\n\t&lt;quote&gt;</quote>\n<comment>&amp;lt; or &quot;why&quot;?</comment>\n</dsh-response-comment>';
  for (const ref of [compact, historical]) {
    assert.deepEqual(parseComment(ref), expected);
    assert.equal(serializeComment(parseComment(ref)!), compact);
    assert.equal(formatComment(parseComment(ref)!), '\n\n### Comment on selected assistant text\nSource: message m<7>, sequence 42.1\n\n> First 🐋.\n> \t<quote>\n\nMy comment:\n&lt; or "why"?\n\n');
  }
});

test('sidebar wire escapes all fields on one line and Send quotes each line without assistant coordinates', () => {
  const sidebar: Comment = { origin: 'sidebar', id: 'n"&', sessionId: 'A<>', quote: '  名 <quote>\r\n\t🧪 &lt;\rx  ', comment: 'why \'this\'?\n> ?' };
  const ref = '<dsh-sidebar-comment version="1" id="n&quot;&amp;" session-id="A&lt;&gt;"><quote>  名 &lt;quote&gt;&#13;&#10;&#9;🧪 &amp;lt;&#13;x  </quote><comment>why &apos;this&apos;?&#10;&gt; ?</comment></dsh-sidebar-comment>';
  assert.equal(serializeComment(sidebar), ref);
  assert.deepEqual(parseComment(ref), sidebar);
  assert.equal(formatComment(parseComment(ref)!), '\n\n### Comment on selected sidebar text\n\n>   名 <quote>\n> \t🧪 &lt;\n> x  \n\nMy comment:\nwhy \'this\'?\n> ?\n\n');
});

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
  assert.ok(formatComment({ ...note, quote: 'one\rtwo' }).includes('> one\rtwo\n\n'));
  assert.ok(formatted.includes('My comment:\nQuestion one.\r\nQuestion two.'));
  assert.equal(formatted.includes('<dsh-response-comment'), false);
});
