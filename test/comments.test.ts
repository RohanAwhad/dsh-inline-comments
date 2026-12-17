import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SOURCE, serializeComment, parseComment, persistedComments, detectOffset, spanFor, occurrenceSpan, popupPosition } from '../src/comments.ts';
import type { Comment, DraftState } from '../src/comments.ts';
import type { SidebarLocation } from '../src/locations.ts';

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

const locatedRef = '<dsh-sidebar-comment version="2" id="s1" session-id="A"><source renderer="code" file-kind="workspace-relative" first-line="2" last-line="3">src/tool%2F &amp; &lt;q&gt;.ts</source><quote>alpha&#10;  beta</quote><comment>Why?</comment></dsh-sidebar-comment>';
const located = { origin: 'sidebar', id: 's1', sessionId: 'A', quote: 'alpha\n  beta', comment: 'Why?',
  location: { renderer: 'code', file: { kind: 'workspace-relative', value: 'src/tool%2F & <q>.ts' }, lines: { first: 2, last: 3 } },
} as const satisfies Comment;

test('literal v2 is byte-stable in mixed drafts and an edit changes only escaped note text', () => {
  const malformed = locatedRef.replace('last-line="3"', 'last-line="1"');
  const draft = `🧪${sidebarRef}\n!${malformed}${locatedRef} ${sidebarRef} tail`;
  const found = persistedComments(state(draft));
  assert.deepEqual(found.map(item => item.ref), [sidebarRef, locatedRef, sidebarRef]);
  assert.deepEqual(found[1], { note: located, start: draft.indexOf(locatedRef), end: draft.indexOf(locatedRef) + locatedRef.length, draftRev: 7, ref: locatedRef });
  assert.deepEqual(parseComment(locatedRef), located);
  assert.equal(serializeComment(located), locatedRef);
  assert.equal(serializeComment(parseComment(locatedRef)!), locatedRef);
  assert.equal(serializeComment({ ...found[1].note, comment: 'New & note\n <end>' }), locatedRef.replace('Why?', 'New &amp; note&#10; &lt;end&gt;'));
});

test('bounded invalid wrappers stay raw across same- and cross-kind nesting without swallowing adjacent siblings', () => {
  const legacy = '<dsh-response-comment version="1" id="old" session-id="A" message-id="m" seq="42.1">\n<quote>a\nb</quote>\n<comment>old</comment>\n</dsh-response-comment>';
  const wrappers = [locatedRef, sidebarRef.replace('version="1"', 'version="9"'),
    legacy.replace('session-id="A"', 'session-id=A'), legacy.replace('version="1"', 'version="9"')];
  const prefix = '🧪 ';
  for (const outer of wrappers) {
    for (const inner of [legacy, sidebarRef]) {
      const invalid = outer.replace(/<quote>[^<]*<\/quote>/, () => `<quote>${inner}</quote>`);
      assert.equal(parseComment(invalid), undefined, invalid);
      const after = prefix.length + legacy.length + invalid.length;
      const found = persistedComments(state(`${prefix}${legacy}${invalid}${locatedRef} tail`));
      assert.deepEqual(found.map(({ start, end, draftRev, ref }) => [start, end, draftRev, ref]), [
        [prefix.length, prefix.length + legacy.length, 7, legacy], [after, after + locatedRef.length, 7, locatedRef],
      ], invalid);
    }
  }
});

test('a lone unmatched opener leaves later refs recoverable and cannot borrow a foreign chip delimiter', () => {
  const response = serializeComment(note);
  for (const ref of [response, sidebarRef]) {
    const opener = ref.slice(0, ref.indexOf('>') + 1);
    const draft = `before ${opener} ${response}${sidebarRef} after`;
    const found = persistedComments(state(draft));
    assert.deepEqual(found.map(item => item.ref), [response, sidebarRef], opener);
    const closer = ref.slice(ref.lastIndexOf('</'));
    const foreign = { occurrenceId: 1, source: 'files', ref: 'opaque-file-id', offset: draft.length, length: closer.length };
    assert.deepEqual(persistedComments(state(draft + closer, [foreign])), found, opener);
  }
});

test('quoted delimiters in rejected opening tags do not expose nested refs', () => {
  const prefix = '🧪 ';
  for (const version of [2, 53]) {
    for (const attribute of ['id="outer<doc"', 'id="outer>doc</dsh-sidebar-comment>tail"', "id='outer>doc</dsh-sidebar-comment>tail'"]) {
      const invalid = locatedRef.replace('version="2" id="s1"', `version="${version}" ${attribute}`)
        .replace('<quote>alpha&#10;  beta</quote>', `<quote>${sidebarRef}</quote>`);
      const draft = `${prefix}${invalid}${locatedRef} tail`;
      const start = prefix.length + invalid.length;
      assert.equal(parseComment(invalid), undefined, invalid);
      assert.deepEqual(persistedComments(state(draft)), [
        { note: located, start, end: start + locatedRef.length, draftRev: 7, ref: locatedRef },
      ], invalid);
    }
  }
});

test('dangling quotes and incomplete opening tags leave later refs recoverable', () => {
  for (const opener of ['<dsh-sidebar-comment version="2" id="dangling', '<dsh-sidebar-comment version="2" id="dangling"']) {
    const start = opener.length + 1;
    assert.deepEqual(persistedComments(state(`${opener} ${locatedRef}`)), [
      { note: located, start, end: start + locatedRef.length, draftRev: 7, ref: locatedRef },
    ], opener);
  }
});

test('opaque quote and tag bytes cannot hide raw refs on either side of a chip', () => {
  const prefix = '🧭 <dsh-sidebar-comment version="2" id="dangling ';
  const bytes = '@fixture-r2".txt>';
  const after = serializeComment(note);
  const offset = prefix.length + locatedRef.length;
  const end = offset + bytes.length;
  const draft = `${prefix}${locatedRef}${bytes}${after} tail`;
  const found = persistedComments(state(draft, [
    { occurrenceId: 1, source: 'files', ref: 'opaque-file-id', offset, length: bytes.length },
  ]));
  assert.deepEqual(found, [
    { note: located, start: prefix.length, end: offset, draftRev: 7, ref: locatedRef },
    { note, start: end, end: end + after.length, draftRev: 7, ref: after },
  ]);
});

test('a bounded invalid wrapper masks nested raw refs across an opaque chip', () => {
  const opening = '<dsh-sidebar-comment version="2" id="outer<doc"><quote>';
  const bytes = '@fixture-r2".txt>';
  const invalid = `${opening}${bytes}${sidebarRef}${serializeComment(note)}</quote></dsh-sidebar-comment>`;
  assert.equal(parseComment(invalid), undefined);
  const start = invalid.length;
  assert.deepEqual(persistedComments(state(`${invalid}${locatedRef}`, [
    { occurrenceId: 1, source: 'files', ref: 'opaque-file-id', offset: opening.length, length: bytes.length },
  ])), [{ note: located, start, end: start + locatedRef.length, draftRev: 7, ref: locatedRef }]);
});

function rejectsLocatedRef(ref: string) {
  assert.equal(parseComment(ref), undefined, ref);
  assert.deepEqual(persistedComments(state(`before ${ref} ${locatedRef} after`)).map(item => item.ref), [locatedRef], ref);
}

test('v2 requires exactly one valid source and consistent kind, renderer and line bounds', () => {
  const noLines = locatedRef.replace(' first-line="2" last-line="3"', '');
  const markdown = noLines.replace('renderer="code" file-kind="workspace-relative"', 'renderer="markdown" file-kind="filename"')
    .replace('src/tool%2F &amp; &lt;q&gt;.ts', 'review.md');
  const text = locatedRef.replace('renderer="code"', 'renderer="text"').replace('last-line="3"', 'last-line="2"');
  const max = text.replace('first-line="2" last-line="2"', 'first-line="9007199254740991" last-line="9007199254740991"');
  for (const ref of [noLines, markdown, text, max]) assert.equal(serializeComment(parseComment(ref)!), ref);
  assert.deepEqual(parseComment(markdown),
    { ...located, location: { renderer: 'markdown', file: { kind: 'filename', value: 'review.md' } } });
  for (const bad of [locatedRef.replace('version="2"', 'version="1"'), locatedRef.replace('version="2"', 'version="3"'),
    locatedRef.replace(/<source.*?<\/source>/, ''), locatedRef.replace(/(<source.*?<\/source>)/, '$1$1'),
    locatedRef.replaceAll('dsh-sidebar', 'dsh-response'), locatedRef.replace('session-id="A"', 'session-id="A" message-id="m" seq="1"'),
    locatedRef.replace('renderer="code"', 'renderer="raw"'), locatedRef.replace('file-kind="workspace-relative"', 'file-kind="absolute"'),
    locatedRef.replace(' last-line="3"', ''), locatedRef.replace(' first-line="2"', ''), locatedRef.replace('first-line="2"', 'first-line="0"'),
    locatedRef.replace('first-line="2"', 'first-line="2.5"'), locatedRef.replace('last-line="3"', 'last-line="9007199254740992"'),
    locatedRef.replace('last-line="3"', 'last-line="1"'), markdown.replace('>review.md', ' first-line="1" last-line="1">review.md'),
    markdown.replace('file-kind="filename"', 'file-kind="workspace-relative"')]) rejectsLocatedRef(bad);
  for (const lines of [{ first: 0, last: 1 }, { first: -1, last: 1 }, { first: 2, last: 1 }, { first: 1.5, last: 2 },
    { first: 1, last: Infinity }, { first: NaN, last: 1 }, { first: 1, last: 9007199254740992 }]) {
    assert.throws(() => serializeComment({ ...located, location: { ...located.location, lines } }), /Invalid sidebar comment location/);
  }
  for (const location of [null, { ...located.location, renderer: 'markdown' }, { ...located.location, lines: { first: 2 } }]) {
    assert.throws(() => serializeComment({ ...located, location: location as SidebarLocation }), /Invalid sidebar comment location/);
  }
});

test('v2 rejects unsafe literal labels at parse, scan and write without repairing to a basename', () => {
  const original = 'src/tool%2F &amp; &lt;q&gt;.ts';
  for (const label of ['/home/tool.ts', '//server/share/tool.ts', 'C:/work/tool.ts', 'src/../tool.ts', './src/tool.ts',
    'src\\tool.ts', 'src//tool.ts', 'src/ /tool.ts', 'src/tool.ts/', 'https:example/tool.ts', 'src/C:tool.ts']) {
    rejectsLocatedRef(locatedRef.replace(original, label));
    assert.throws(() => serializeComment({ ...located, location: { ...located.location, file: { kind: 'workspace-relative', value: label } } }), /Invalid sidebar comment location/);
  }
  for (const [escaped, raw] of [['&#13;', '\r'], ['&#10;', '\n'], ['&#9;', '\t'], ['\0', '\0'], ['\x7f', '\x7f'], ['\x85', '\x85'],
    ['\u2028', '\u2028'], ['\u2029', '\u2029'], ['\u202E', '\u202E'], ['\u2066', '\u2066']]) {
    for (const pattern of ['src/bad{control}parent/tool.ts', 'tool{control}.ts']) {
      const kind = pattern.includes('/') ? 'workspace-relative' : 'filename';
      rejectsLocatedRef(locatedRef.replace('file-kind="workspace-relative"', `file-kind="${kind}"`).replace(original, pattern.replace('{control}', escaped)));
      const file = { kind, value: pattern.replace('{control}', raw) };
      assert.throws(() => serializeComment({ ...located, location: { ...located.location, file } }), /Invalid sidebar comment location/);
    }
  }
  for (const label of ['', ' ', '.', '..', 'dir/tool.ts', 'C:tool.ts', 'https:tool.ts', 'tool&unknown;.ts']) {
    rejectsLocatedRef(locatedRef.replace('file-kind="workspace-relative"', 'file-kind="filename"').replace(original, label));
  }
});

test('PDF and Office compact refs stay literal while invalid renderers, coordinates and filenames stay raw', () => {
  for (const renderer of ['pdf', 'office'] as const) {
    const value = renderer === 'pdf' ? 'Report @% & 雪.PDF' : 'Slides <q> #?.PPTX';
    const escaped = renderer === 'pdf' ? 'Report @% &amp; 雪.PDF' : 'Slides &lt;q&gt; #?.PPTX';
    const ref = `<dsh-sidebar-comment version="2" id="new" session-id="A"><source renderer="${renderer}" file-kind="filename">${escaped}</source><quote>  two&#10;&#10;&#9;lines  </quote><comment>Note</comment></dsh-sidebar-comment>`;
    const captured = { id: 'new', sessionId: 'A', origin: 'sidebar', quote: '  two\n\n\tlines  ', comment: 'Note',
      location: { renderer, file: { kind: 'filename', value } } } as const;
    assert.deepEqual(parseComment(ref), captured);
    assert.equal(serializeComment(captured), ref);
    assert.deepEqual(persistedComments(state(`before ${ref} after`)).map(item => [item.ref, item.note]), [[ref, captured]]);
    const changed = { ...parseComment(ref)!, comment: 'Updated & exact' };
    assert.equal(serializeComment(changed), ref.replace('>Note</comment>', '>Updated &amp; exact</comment>'));
    for (const unknown of ['html', 'unknown']) {
      rejectsLocatedRef(ref.replace(`renderer="${renderer}"`, `renderer="${unknown}"`));
      assert.throws(() => serializeComment({ ...captured, location: { ...captured.location, renderer: unknown } as SidebarLocation }), /Invalid sidebar comment location/);
    }
    for (const attrs of [' first-line="1"', ' last-line="1"', ' first-line="1" last-line="2"']) {
      rejectsLocatedRef(ref.replace(`>${escaped}`, `${attrs}>${escaped}`));
    }
    for (const lines of [{ first: 1 }, { last: 1 }, { first: 1, last: 2 }]) {
      assert.throws(() => serializeComment({ ...captured, location: { ...captured.location, lines } as unknown as SidebarLocation }), /Invalid sidebar comment location/);
    }
    for (const [raw, xml] of [['../docs/report.pdf', '../docs/report.pdf'], ['/private/report.docx', '/private/report.docx'],
      ['docs\\report.pdf', 'docs\\report.pdf'], ['C:report.pdf', 'C:report.pdf'], ['report\n.pdf', 'report&#10;.pdf'], ['\u202Ereport.pdf', '\u202Ereport.pdf']]) {
      rejectsLocatedRef(ref.replace(escaped, xml));
      assert.throws(() => serializeComment({ ...captured, location: { renderer, file: { kind: 'filename', value: raw } } }), /Invalid sidebar comment location/);
    }
    rejectsLocatedRef(ref.replace('file-kind="filename"', 'file-kind="workspace-relative"'));
    assert.throws(() => serializeComment({ ...captured, location: { renderer, file: { kind: 'workspace-relative', value: 'docs/report.pdf' } } as SidebarLocation }), /Invalid sidebar comment location/);
  }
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
