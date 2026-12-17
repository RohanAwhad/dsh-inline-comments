// Disposable browser-side host. No imports from product source; only the native boundary is doubled.
import * as React from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';

const host = window.fixture = { sessions: {}, slots: new Map(), effects: [], roots: [], imports: [], sends: [] };
const requireThat = (ok, detail) => { if (!ok) throw Error('fixture: ' + detail); };
const submit = (...args) => { host.sends.push(args.length); throw Error('No submit in fixture'); };
const t = (key, args = {}) => host.strings[key].replace(/\{(\w+)\}/g, (_, k) => String(args[k]));
const chars = pieces => pieces.flatMap(p => typeof p === 'string' ? p.split('') : [p]); // UTF-16 coordinates
const clipboard = cells => cells.map(x => typeof x === 'string' ? x : x.clipboardText).join('');
const compact = units => units.reduce((parts, u) => {
  if (typeof u === 'string' && typeof parts.at(-1) === 'string') parts[parts.length - 1] += u;
  else parts.push(u);
  return parts;
}, []);

function session(id, seed, injections) {
  let cells = chars(seed), rev = 10, phase = 'plain', snap, nextId = Math.max(0, ...cells.map(c => c.occurrenceId || 0)) + 1;
  const writes = [], races = [], listeners = new Set(), attachments = ['attachment:' + id];
  const snapshot = () => {
    const occurrences = []; let offset = 0;
    for (const u of cells) {
      if (typeof u === 'string') offset++;
      else { occurrences.push({ ...u, offset, length: u.clipboardText.length }); offset += u.clipboardText.length; }
    }
    return { draft: clipboard(cells), occurrences, draftRev: rev, phase, attachments };
  };
  const notify = () => { for (const listener of listeners) listener(); };
  const update = () => { ++rev; snap = snapshot(); notify(); };
  snap = snapshot();
  const live = () => {
    if (s.race) {
      const r = s.race; s.race = null; const captured = snap;
      cells = chars(r.replacement); rev += r.bump; snap = snapshot();
      // Advance the real facade before the dock sees a new React render (controlled delivery).
      races.push({ captured: captured.draft, capturedRev: captured.draftRev, current: snap.draft, currentRev: rev, mode: r.mode });
    }
    return snap;
  };
  const write = (kind, value, span) => {
    const { start, end, draftRev } = span, removed = cells.slice(start, end), target = clipboard(removed);
    const accepted = draftRev === rev && Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start <= end && end <= cells.length
      && (kind === 'text' || phase === 'plain' || phase === 'claimed') && !s.refuse;
    s.refuse = false;
    writes.push({ kind, value, span: { ...span }, target, targets: removed.filter(x => typeof x !== 'string').map(x => x.occurrenceId),
      accepted, beforeRev: rev, beforeCount: snap.occurrences.length });
    if (!accepted) return false;
    const next = kind === 'text' ? value.split('') : [{ ...value, occurrenceId: nextId++ }, ...(cells[end] === ' ' ? [] : [' '])];
    cells.splice(start, end - start, ...next); update();
    return true;
  };
  const inputActions = { insertText: (text, span) => write('text', text, span), send: submit, submit };
  const facade = { state: { getSnapshot: live }, insertReference: (ref, span) => write('reference', ref, span), focus() {}, send: submit, submit };
  const scope = { sessionId: id, get(name) { requireThat(name === 'conversation', 'unexpected session capability ' + name);
    return { input: { for(v) { requireThat(v === scope, 'wrong scope'); return facade; } }, send: submit, submit }; } };
  const nodes = new Map(['done','running'].map(status => [id + '-' + status, { kind: 'assistant-step', data: { status, finalNode: { messageId: id + '-message', seq: 12.125 } } }]));
  const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
  const s = { scope, writes, races, race: injections, refuse: false, read: () => snap, parts: () => compact(cells), publish: notify,
    drop(occurrenceId) { const i = cells.findIndex(x => x.occurrenceId === occurrenceId); requireThat(i >= 0, 'missing host edit target'); cells.splice(i, 1); update(); },
    // Recorded cell edit in the double, not a native editor keyboard event.
    deleteFixtureChip(occurrenceId) {
      const i = cells.findIndex(x => x.occurrenceId === occurrenceId); requireThat(i >= 0, 'missing fixture deletion target');
      return write('text', '', {start:i, end:i+1, draftRev:rev});
    },
    duplicate(occurrenceId) { const chip = cells.find(x => x.occurrenceId === occurrenceId); requireThat(chip, 'no source to duplicate'); cells.push({ ...chip, occurrenceId: nextId++ }, ' '); update(); },
    setPhase(p) { phase = p; update(); },
    props: { sessionId: id, t, inputActions, useChat: selector => selector({nodes}), useInput: selector => selector(React.useSyncExternalStore(subscribe, () => snap)) } };
  return s;
}

// A projection in the fake composer, not plugin UI. Route the click to the registered source.
function FixtureChips({ sessionId, useInput }) {
  return useInput(s => s.occurrences).map(({source, ref, occurrenceId, label}) => React.createElement('button', {
    key: occurrenceId, type: 'button', 'data-fixture-chip': source, 'data-fixture-occurrence': occurrenceId,
    onClick: () => {
      const ok = host.source?.name === source && host.source.openReference({sessionId}, {ref});
      host.chipActivation = {sessionId, ref, occurrenceId, ok};
    },
  }, label));
}

host.registration = () => ({ id: host.pluginId, source: host.source?.name, slots: [...host.slots.keys()], imports: host.imports, react: React.version });
window.__ModuleLoader__ = { load({ id, factory }) {
  requireThat(id === '@local/dsh-inline-comments', 'wrong client id ' + id); host.pluginId = id;
  host.plugin = factory(name => { requireThat(name === 'react', 'unexpected client import ' + name); host.imports.push(name); return React; });
} };
host.mount = ({ A = [], B = ['B general feedback'], races = {} } = {}) => {
  requireThat(host.roots.length === 0, 'double mount');
  for (const [id, parts] of Object.entries({A,B})) host.sessions[id] = session(id, parts, races[id]);
  host.plugin.apply({
    sessions: { scope: id => host.sessions[id]?.scope, list: { getSnapshot: () => host.catalog } },
    effect(setup) { host.effects.push(setup()); },
    locale: { bind: () => t, register(ns, dictionaries) { host.strings = dictionaries.en; return () => { host.strings = {}; }; } },
    inputTriggers: { registerSource(source) { requireThat(!host.source, 'duplicate source'); host.source = source; return () => { host.source = null; }; } },
    slots: { inject(name, setup) { host.effects.push(setup()); }, register({ name, id }, view) {
      requireThat(!host.slots.has(name) && id === 'dsh-inline-comments', 'wrong slot registration'); host.slots.set(name, view); return () => host.slots.delete(name);
    } }, send: submit, submit,
  });
  const render = (name, el, props) => {
    const root = createRoot(el), view = React.createElement(host.slots.get(name), props);
    const fakeComposer = name === 'conversation.input.dock' && !host.sessions[props.sessionId].editorRoot;
    root.render(fakeComposer ? React.createElement(React.Fragment, null, view,
      createPortal(React.createElement(FixtureChips, props), el.parentElement)) : view);
    host.roots.push(root);
  };
  render('shell.overlay', document.querySelector('[data-shell-overlay]'), { t });
  for (const id of ['A','B']) render('conversation.input.dock', document.querySelector('#dock-' + id), host.sessions[id].props);
};
host.active = id => { for (const el of document.querySelectorAll('[data-fixture-session]')) el.hidden = el.dataset.fixtureSession !== id; };
host.dispose = () => {
  for (const off of host.effects.splice(0).reverse()) off();
  for (const root of host.roots.splice(0)) root.unmount();
  return { A: host.sessions.A.parts(), B: host.sessions.B.parts(), sources: Number(Boolean(host.source)), slots: host.slots.size, roots: host.roots.length, sends: host.sends.length };
};
