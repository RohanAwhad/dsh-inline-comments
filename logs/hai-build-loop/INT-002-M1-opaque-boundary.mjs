import assert from 'node:assert/strict';
import { persistedComments } from '../../src/comments.ts';

const sibling = '<dsh-sidebar-comment version="2" id="sibling" session-id="A"><source renderer="text" file-kind="filename">readme.txt</source><quote>valid</quote><comment>Verify</comment></dsh-sidebar-comment>';
const bytes = '@fixture-r2".txt>';
const opener = '<dsh-sidebar-comment version="2" id="dangling';
const occurrence = (offset, length = bytes.length) => ({ source: 'fixture-files', ref: 'opaque', occurrenceId: 1, offset, length });
function inspect(name, draft, occurrences, expected) {
  const actual = persistedComments({ draft, occurrences, draftRev: 1, phase: 'plain' }).map(({ start, end, ref }) => [start, end, ref]);
  console.log(name, JSON.stringify({ expected: expected.map(([s, e]) => [s, e]), actual: actual.map(([s, e]) => [s, e]) }));
  assert.deepEqual(actual, expected);
}
const both = `🧭 ${opener} ${sibling} ${bytes} tail`;
const at = both.indexOf(sibling);
const expected = [[at, at + sibling.length, sibling]];
inspect('no atom', both.slice(0, both.indexOf(bytes)) + 'tail', [], expected);
inspect('opaque quote and tag end cannot hide raw sibling', both, [occurrence(both.indexOf(bytes))], expected);
const wrapper = `<dsh-sidebar-comment version="2" id="outer" session-id="A"><quote>opaque ${bytes} ${sibling}</quote><comment>invalid</comment></dsh-sidebar-comment>`;
const next = wrapper + sibling;
inspect('paired invalid raw delimiters still enclose an opaque atom', next, [occurrence(wrapper.indexOf(bytes))], [[wrapper.length, next.length, sibling]]);
const closer = '</dsh-sidebar-comment>';
const opaqueCloser = `<dsh-sidebar-comment version="2" id="orphan" session-id="A">${sibling}${closer}`;
const child = opaqueCloser.indexOf(sibling);
inspect('opaque closer cannot finish raw orphan', opaqueCloser, [occurrence(opaqueCloser.length - closer.length, closer.length)], [[child, child + sibling.length, sibling]]);
