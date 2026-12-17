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

test('historical sidebar v1 retains its raw span, exact decoded data and legacy Send bytes', () => {
  const raw = '<dsh-sidebar-comment version="1" id="s1" session-id="A">\r\n<quote> a\r\n\t🐋\rb &amp; </quote>\n<comment>why\t&lt;x&gt;\r\nnow</comment>\n</dsh-sidebar-comment>';
  const compact = '<dsh-sidebar-comment version="1" id="s1" session-id="A"><quote> a&#13;&#10;&#9;🐋&#13;b &amp; </quote><comment>why&#9;&lt;x&gt;&#13;&#10;now</comment></dsh-sidebar-comment>';
  const before = 'Keep 🐋';
  const [found] = persistedComments({ draft: `${before}${raw} after`, occurrences: [], phase: 'plain', draftRev: 9 });
  const expected: Comment = { origin: 'sidebar', id: 's1', sessionId: 'A', quote: ' a\r\n\t🐋\rb & ', comment: 'why\t<x>\r\nnow' };
  assert.deepEqual(found, { note: expected, start: before.length, end: before.length + raw.length, draftRev: 9, ref: raw });
  assert.equal(serializeComment(found.note), compact);
  assert.equal(serializeComment({ ...found.note, comment: 'New note.' }), compact.replace('why&#9;&lt;x&gt;&#13;&#10;now', 'New note.'));
  for (const ref of [raw, compact]) {
    const decoded = parseComment(ref)!;
    assert.deepEqual(decoded, expected);
    assert.equal(serializeComment(decoded), compact);
    assert.equal(formatComment(decoded), '\n\n### Comment on selected sidebar text\n\n>  a\n> \t🐋\n> b & \n\nMy comment:\nwhy\t<x>\r\nnow\n\n');
  }
});

test('located Send adds one source line and renders ranges, single lines and file-only values', () => {
  const ref = '<dsh-sidebar-comment version="2" id="s1" session-id="A"><source renderer="code" file-kind="workspace-relative" first-line="2" last-line="3">src/tool.ts</source><quote>alpha&#10;  beta</quote><comment>Why?</comment></dsh-sidebar-comment>';
  const formatted = '\n\n### Comment on selected sidebar text\nSource: src/tool.ts:2-3\n\n> alpha\n>   beta\n\nMy comment:\nWhy?\n\n';
  assert.equal(formatComment(parseComment(ref)!), formatted);
  assert.equal(formatComment(parseComment(ref.replace('last-line="3"', 'last-line="2"'))!), formatted.replace(':2-3', ':2'));
  assert.equal(formatComment(parseComment(ref.replace(' first-line="2" last-line="3"', ''))!), formatted.replace(':2-3', ''));
  const md = ref.replace('renderer="code" file-kind="workspace-relative" first-line="2" last-line="3">src/tool.ts', 'renderer="markdown" file-kind="filename">review.md');
  assert.equal(formatComment(parseComment(md)!), formatted.replace('src/tool.ts:2-3', 'review.md'));
});

test('only the sent source percent-escapes mention syntax and UTF-8 whitespace before a slash', () => {
  const ref = '<dsh-sidebar-comment version="2" id="s1" session-id="A"><source renderer="text" file-kind="workspace-relative">@label /skill</source><quote>@label /skill&#13; 100%</quote><comment>100% /skill @label&#13;&#10;&lt;q&gt;</comment></dsh-sidebar-comment>';
  const sent = '\n\n### Comment on selected sidebar text\nSource: %40label%20/skill\n\n> @label /skill\n>  100%\n\nMy comment:\n100% /skill @label\r\n<q>\n\n';
  assert.equal(formatComment(parseComment(ref)!), sent);
  const special = ref.replace('>@label /skill</source>', '>dir \u00a0 /100%2F @ &amp; &lt;x&gt; `#?文.txt</source>');
  assert.equal(serializeComment(parseComment(special)!), special);
  const escaped = 'dir%20%C2%A0%20/100%252F %40 & <x> `#?文.txt';
  assert.equal(formatComment(parseComment(special)!), sent.replace('%40label%20/skill', escaped));
  assert.equal(decodeURIComponent(escaped), 'dir \u00a0 /100%2F @ & <x> `#?文.txt');
});
