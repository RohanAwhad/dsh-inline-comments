import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDraftBridge, demoteComments } from '../src/draft.ts';
import { SOURCE, parseComment, persistedComments, serializeComment } from '../src/comments.ts';
import type { Comment, DraftState, Span } from '../src/comments.ts';
import type { PluginContext, Reference } from '../src/contracts.ts';

const note: Comment = { id: 'one', sessionId: 'session-A', messageId: 'message-A', seq: 42, quote: 'A selected passage.', comment: 'Please explain this.' };
function harness(apply?: (reference: Reference, span: Span, state: DraftState) => void, insertText: (text: string, span: Span) => boolean = () => false) {
  const calls: { reference: Reference; span: Span }[] = [];
  const state: DraftState = { draft: 'General feedback.', occurrences: [], draftRev: 4, phase: 'plain' };
  let available = true;
  const scope = { get: () => ({ input: { for: () => ({
    state: { getSnapshot: () => state },
    insertReference(reference: Reference, span: Span) { calls.push({ reference, span }); apply?.(reference, span, state); return true; },
  }) } }) };
  const scopes: string[] = [];
  const ctx = { sessions: { scope(id: string) { scopes.push(id); return available ? scope : undefined; } } } as unknown as PluginContext;
  const bridge = createDraftBridge(ctx, 'session-A', (_key, args) => `Comment: ${args?.preview}`, insertText);
  return { bridge, ctx, calls, state, scopes, dispose: () => { available = false; } };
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

const sidebar: Comment = { origin: 'sidebar', id: 'side', sessionId: 'session-A', quote: 'same\n  passage', comment: 'Why?' };

test('appends and edits sidebar notes at exact atomic spans among foreign, assistant and duplicate chips', () => {
  const h = harness();
  const ref = serializeComment(sidebar);
  const assistant = serializeComment(note);
  h.state.draft = `Xfile:${assistant} ${ref} ${ref}!`;
  const target = { source: SOURCE, occurrenceId: 4, ref, offset: h.state.draft.lastIndexOf(ref), length: ref.length };
  h.state.occurrences = [
    { source: 'files', occurrenceId: 1, ref: 'file-ref', offset: 1, length: 4 },
    { source: SOURCE, occurrenceId: 2, ref: assistant, offset: 6, length: assistant.length },
    { ...target, occurrenceId: 3, offset: h.state.draft.indexOf(ref) }, target,
  ];
  assert.equal(h.bridge.put(sidebar), true);
  assert.deepEqual(h.calls[0], { reference: { source: SOURCE, ref, label: 'Comment: Why?', clipboardText: ref }, span: { start: 9, end: 9, draftRev: 4 } });
  assert.equal(h.bridge.put({ ...sidebar, comment: 'Revised' }, target), true);
  assert.deepEqual(h.calls[1].span, { start: 7, end: 8, draftRev: 4 });
  assert.deepEqual(parseComment(h.calls[1].reference.ref), { ...sidebar, comment: 'Revised' });
  h.state.occurrences = h.state.occurrences.filter(item => item !== target);
  assert.equal(h.bridge.put(sidebar, target), false);
  assert.equal(h.calls.length, 2);
});

test('raw sidebar restore rechecks bytes, revision, parsed value and overlap before writing', () => {
  const h = harness();
  const ref = serializeComment(sidebar);
  h.state.draft = `F:${ref}!`;
  const [pending] = persistedComments(h.state);
  assert.equal(h.bridge.put({ ...sidebar, comment: 'different' }, pending), false);
  h.state.draft = h.state.draft.replace('Why?', 'Why!');
  assert.equal(h.bridge.put(sidebar, pending), false);
  h.state.draft = `F:${ref}!`;
  h.state.draftRev++;
  assert.equal(h.bridge.put(sidebar, pending), false);
  const [fresh] = persistedComments(h.state);
  h.state.occurrences = [{ source: 'files', occurrenceId: 1, ref: 'file-ref', offset: fresh.start + 1, length: 1 }];
  assert.equal(h.bridge.put(sidebar, fresh), false);
  h.state.occurrences = [];
  assert.equal(h.bridge.put(sidebar, fresh), true);
  assert.equal(h.calls.length, 1);
  assert.deepEqual(h.calls[0].span, { start: 2, end: 2 + ref.length, draftRev: 5 });
  assert.equal(h.calls[0].reference.clipboardText, ref);
});

function replaceWithTail(raw: string, tail: string, adjacentFile = false, interrupt?: (state: DraftState) => void, edit?: Comment) {
  const prefix = 'FILE:';
  const left = { source: 'files', ref: 'left', occurrenceId: 1, offset: 0, length: 4 };
  const old = { source: SOURCE, ref: raw, occurrenceId: 4, offset: prefix.length, length: raw.length };
  const right = { source: 'files', ref: 'right', occurrenceId: 2, offset: prefix.length + raw.length, length: tail.length };
  const deletions: Span[] = [];
  const h = harness((reference, span, state) => {
    assert.deepEqual(span, { start: 2, end: edit ? 3 : 2 + raw.length, draftRev: 4 });
    const separator = !adjacentFile && tail.startsWith(' ') ? '' : ' ';
    const chip = { ...reference, occurrenceId: 3, offset: prefix.length, length: reference.clipboardText.length };
    state.draft = prefix + reference.clipboardText + separator + tail;
    state.occurrences = [left, chip, ...(adjacentFile ? [{ ...right, offset: chip.offset + chip.length + separator.length }] : [])];
    state.draftRev++;
    interrupt?.(state);
  }, (text, span): boolean => {
    assert.equal(text, '');
    assert.deepEqual(span, { start: 3, end: 4, draftRev: h.state.draftRev }); // left chip, colon, restored chip, then separator
    deletions.push(span);
    const offset = prefix.length + h.calls[0].reference.clipboardText.length;
    assert.equal(h.state.draft[offset], ' ');
    h.state.draft = h.state.draft.slice(0, offset) + h.state.draft.slice(offset + 1);
    h.state.occurrences = h.state.occurrences.map(item => item.offset > offset ? { ...item, offset: item.offset - 1 } : item);
    h.state.draftRev++;
    return true;
  });
  h.state.draft = prefix + raw + tail;
  h.state.occurrences = [left, ...(edit ? [old] : []), ...(adjacentFile ? [right] : [])];
  if (edit) assert.equal(h.bridge.put(edit, old), true);
  else {
    const [pending] = persistedComments(h.state);
    assert.equal(h.bridge.put(pending.note, pending), true);
  }
  assert.equal(h.calls.length, 1);
  return { state: h.state, deletions };
}

test('passive restore preserves punctuation, paragraphs, end, existing spaces and adjacent opaque refs for both kinds', () => {
  for (const value of [note, sidebar]) {
    const ref = serializeComment(value);
    const raw = value.origin === 'sidebar' ? ref : ref.replaceAll('><', '>\n<');
    for (const [tail, adjacentFile] of [['!\n\nNext line.', false], ['\n\nP', false], ['', false], ['  !', false], [' file', true]] as const) {
      const { state, deletions } = replaceWithTail(raw, tail, adjacentFile);
      assert.equal(state.draft, `FILE:${ref}${tail}`);
      assert.equal(deletions.length, !adjacentFile && tail.startsWith(' ') ? 0 : 1);
      if (adjacentFile) assert.deepEqual(state.occurrences.at(-1), { source: 'files', ref: 'right', occurrenceId: 2, offset: 5 + ref.length, length: tail.length });
    }
  }
});

test('targeted edits canonicalize only the selected chip and preserve punctuation, newlines and adjacent foreign refs', () => {
  for (const value of [note, sidebar]) {
    const edit = { ...value, comment: 'A different <note>\nline.' };
    const ref = serializeComment(edit);
    for (const [tail, adjacentFile] of [['!\n\nNext line.', false], [' adjacent file', true]] as const) {
      const { state, deletions } = replaceWithTail(serializeComment(value), tail, adjacentFile, undefined, edit);
      assert.equal(state.draft, `FILE:${ref}${tail}`);
      assert.deepEqual(deletions, [{ start: 3, end: 4, draftRev: 5 }]);
      assert.deepEqual(parseComment(state.occurrences[1].ref), edit);
      assert.deepEqual(state.occurrences.map(item => item.occurrenceId), adjacentFile ? [1, 3, 2] : [1, 3]);
    }
  }
});

test('never normalizes a stale revision, changed bytes or phase, wrong occurrence, or space owned by another chip', () => {
  const interruptions: ((s: DraftState) => void)[] = [
    s => { s.draftRev++; }, s => { s.draft += 'typed'; }, s => { s.phase = 'claimed'; },
    s => { s.occurrences = s.occurrences.map(item => item.source === SOURCE ? { ...item, ref: 'changed' } : item); },
    s => { s.occurrences = s.occurrences.map(item => item.source === SOURCE ? { ...item, occurrenceId: 1 } : item); },
    s => { const [left, chip] = s.occurrences; s.occurrences = [chip, { ...left, offset: chip.offset + chip.length, length: 1 }]; },
  ];
  for (const interrupt of interruptions) {
    assert.deepEqual(replaceWithTail(serializeComment(sidebar), '!', false, interrupt).deletions, []);
    assert.deepEqual(replaceWithTail(serializeComment(sidebar), '!', false, interrupt, { ...sidebar, comment: 'Edited' }).deletions, []);
  }
});

test('refuses a replacement needing separator cleanup without a bound action but leaves ordinary appends native', () => {
  const h = harness();
  const unbound = createDraftBridge(h.ctx, 'session-A', key => key);
  const ref = serializeComment(sidebar);
  const old = { source: SOURCE, occurrenceId: 2, ref, offset: 0, length: ref.length };
  h.state.draft = ref + '!';
  h.state.occurrences = [old];
  assert.equal(unbound.put({ ...sidebar, comment: 'Changed' }, old), false);
  assert.deepEqual(h.calls, []);
  assert.equal(unbound.put(note), true);
  assert.deepEqual(h.calls[0].span, { start: 2, end: 2, draftRev: 4 });
});

test('two restore/demote cycles preserve mixed draft text, normalizing the historical envelope only once', () => {
  const h = harness();
  const side = serializeComment(sidebar);
  const legacy = '<dsh-response-comment version="1" id="a" session-id="session-A" message-id="m" seq="3.5">\n<quote>one\ntwo</quote>\n<comment>why</comment>\n</dsh-response-comment>';
  const compact = '<dsh-response-comment version="1" id="a" session-id="session-A" message-id="m" seq="3.5"><quote>one&#10;two</quote><comment>why</comment></dsh-response-comment>';
  const foreign = { source: 'files', occurrenceId: 1, ref: 'file-ref', offset: 0, length: 4 };
  h.state.draft = `File · ${side} Then ${legacy} End.`;
  h.state.occurrences = [foreign];
  for (let cycle = 0; cycle < 2; cycle++) {
    for (const ref of [compact, side]) {
      const raw = persistedComments(h.state).at(-1)!;
      assert.equal(h.bridge.put(raw.note, raw), true);
      const { reference, span } = h.calls.at(-1)!;
      assert.equal(reference.ref, ref);
      assert.equal(reference.clipboardText, ref);
      assert.deepEqual(span, { start: raw.start - 3, end: raw.end - 3, draftRev: h.state.draftRev });
      h.state.draft = h.state.draft.slice(0, raw.start) + ref + h.state.draft.slice(raw.end);
      h.state.occurrences = [...h.state.occurrences, { ...reference, occurrenceId: h.calls.length + 1, offset: raw.start, length: ref.length }].sort((a, b) => a.offset - b.offset);
      h.state.draftRev++;
    }
    assert.deepEqual(persistedComments(h.state), []);
    assert.equal(h.state.draft, `File · ${side} Then ${compact} End.`);
    const restored: string[] = [];
    assert.equal(demoteComments(h.bridge, text => {
      restored.push(text);
      h.state.occurrences = h.state.occurrences.filter(item => item.ref !== text);
      h.state.draftRev++;
      return true;
    }), true);
    assert.deepEqual(restored, [compact, side]);
    assert.deepEqual(h.state.occurrences, [foreign]);
  }
});

const located = '<dsh-sidebar-comment version="2" id="s1" session-id="session-A"><source renderer="code" file-kind="workspace-relative" first-line="2" last-line="3">src/tool.ts</source><quote>same&#10;  passage</quote><comment>Why?</comment></dsh-sidebar-comment>';

test('v2 restore rechecks the revision, original span and captured source', () => {
  const h = harness();
  h.state.draft = `Keep ${located} text.`;
  const [pending] = persistedComments(h.state);
  assert.ok(pending.note.origin === 'sidebar' && pending.note.location);
  assert.equal(h.bridge.put({ ...pending.note, location: { renderer: 'code', file: { kind: 'filename', value: 'another.ts' } } }, pending), false);
  h.state.draftRev++;
  assert.equal(h.bridge.put(pending.note, pending), false);
  h.state.draftRev--;
  h.state.draft = h.state.draft.replace('src/tool.ts', 'old/tool.ts');
  assert.equal(h.bridge.put(pending.note, pending), false);
  h.state.draft = `Keep ${located} text.`;
  h.state.phase = 'submitting';
  assert.equal(h.bridge.put(pending.note, pending), false);
  h.state.phase = 'plain';
  assert.equal(h.bridge.put(pending.note, pending), true);
  assert.deepEqual(h.calls, [{ reference: { source: SOURCE, ref: located, clipboardText: located, label: 'Comment: Why?' },
    span: { start: 5, end: 5 + located.length, draftRev: 4 } }]);
});

test('v2 restore, repeated restore and one targeted edit preserve native refs and text without extra spaces', () => {
  const first = replaceWithTail(located, ' adjacent file', true);
  const restored = replaceWithTail(first.state.occurrences[1].ref, ' adjacent file', true);
  assert.deepEqual(restored, first);
  const edit = replaceWithTail(located, ' adjacent file', true, undefined, { ...parseComment(located)!, comment: 'New & note\nline' });
  const changed = located.replace('<comment>Why?</comment>', '<comment>New &amp; note&#10;line</comment>');
  assert.equal(edit.state.draft, `FILE:${changed} adjacent file`);
  assert.equal(edit.state.occurrences[1].ref, changed);
  assert.deepEqual(edit.state.occurrences.filter(item => item.source === 'files').map(({ ref, occurrenceId }) => [ref, occurrenceId]), [['left', 1], ['right', 2]]);
  assert.deepEqual(edit.deletions, [{ start: 3, end: 4, draftRev: 5 }]);
});

test('a frozen rendered selection appends one native ref only to its original draft', () => {
  const a = harness(), b = harness();
  const states = new Map([['session-A', a], ['session-B', b]]);
  const ctx = { sessions: { scope: (id: string) => states.get(id)?.ctx.sessions.scope(id) } } as PluginContext;
  const bridge = createDraftBridge(ctx, 'session-A', () => 'comment');
  const frozen: Comment = { ...sidebar, quote: '  two\n\n\tlines ', location: { renderer: 'office', file: { kind: 'filename', value: 'Slides %.pptx' } } };
  const foreign = { source: 'files', occurrenceId: 1, offset: 0, ref: '@attachment', length: 11 };
  a.state.draft = `${foreign.ref} keep this`; a.state.occurrences = [foreign];
  b.state.draft = 'B draft untouched';
  a.state.phase = 'submitting'; assert.equal(bridge.put(frozen), false);
  states.delete('session-A'); assert.equal(bridge.put(frozen), false);
  assert.deepEqual([a.calls, b.calls], [[], []]);
  states.set('session-A', a); a.state.phase = 'plain'; assert.equal(bridge.put(frozen), true);
  const [call] = a.calls;
  assert.equal(a.calls.length, 1);
  assert.deepEqual(parseComment(call.reference.ref), frozen);
  assert.equal(call.reference.ref, call.reference.clipboardText);
  assert.deepEqual(call.span, { start: 11, end: 11, draftRev: 4 });
  assert.equal(a.state.draft, '@attachment keep this');
  assert.deepEqual(a.state.occurrences, [foreign]);
  assert.equal(b.state.draft, 'B draft untouched');
  assert.deepEqual(b.calls, []);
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
