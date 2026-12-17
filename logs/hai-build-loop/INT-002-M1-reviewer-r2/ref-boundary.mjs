import assert from 'node:assert/strict';
import { SOURCE, parseComment, persistedComments } from '../../../src/comments.ts';
import { createDraftBridge } from '../../../src/draft.ts';

const inner = '<dsh-response-comment version="1" id="inner" session-id="A" message-id="m" seq="2.25">\n<quote>first\nsecond</quote>\n<comment>Verify</comment>\n</dsh-response-comment>';
const sibling = '<dsh-sidebar-comment version="2" id="sibling" session-id="A"><source renderer="text" file-kind="filename">readme.txt</source><quote>valid</quote><comment>Verify</comment></dsh-sidebar-comment>';
const foreign = '@fixture-r2.txt';
const wrap = (version, id) => `<dsh-sidebar-comment version="${version}" id="${id}" session-id="A"><source renderer="text" file-kind="filename">readme.txt</source><quote>${inner}</quote><comment>Outer</comment></dsh-sidebar-comment>`;
const results = [];
for (const [version, id] of [[2, 'outer'], [53, 'outer'], [2, 'outer<doc'], [53, 'outer<doc']]) {
  const outer = wrap(version, id);
  assert.equal(parseComment(outer), undefined);
  const draft = `🧭 ${foreign}: ${outer} | ${sibling} done`;
  const state = { draft, draftRev: 3, phase: 'plain', occurrences: [
    { occurrenceId: 1, source: 'fixture-files', ref: 'opaque-file-r2', offset: draft.indexOf(foreign), length: foreign.length },
    { occurrenceId: 2, source: SOURCE, ref: sibling, offset: draft.indexOf(sibling), length: sibling.length },
  ] };
  const nativeAttempts = [];
  const facade = { state: { getSnapshot: () => state }, insertReference(ref, span) {
    nativeAttempts.push({ id: parseComment(ref.ref)?.id, sameClipboard: ref.ref === ref.clipboardText, compact: !ref.ref.includes('\n'), span });
    return false; // dry run: record the guarded native call, but deliberately do not mutate the fixture
  } };
  const bridge = createDraftBridge({ sessions: { scope: () => ({ get: () => ({ input: { for: () => facade } }) }) } },
    'A', () => 'Comment', () => assert.fail('dry run must not insert text'));
  // Mirror the existing dock effect after the valid sibling has been promoted to a native atom.
  const pending = persistedComments(state).at(-1);
  if (pending) {
    assert.equal(bridge.put(pending.note, pending), false);
    assert.equal(pending.ref, inner);
    assert.deepEqual(nativeAttempts, [{ id: 'inner', sameClipboard: true, compact: true, span: {
      start: draft.indexOf(inner) - foreign.length + 1,
      end: draft.indexOf(inner) - foreign.length + 1 + inner.length, draftRev: 3,
    } }]);
    results.push(`${version}:${id}`);
  }
  console.log(JSON.stringify({ version, id, strictParse: 'rejected', expected: [], nativeAttempts }));
}
assert.deepEqual(results, [], 'rejected bounded outer refs must never yield an interior native restore attempt');
