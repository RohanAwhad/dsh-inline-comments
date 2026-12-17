import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The fixture hosts React/slots and a synchronous observable; use the release's actual editor and activation.
const peers = process.env.DSH_REVIEW_PEERS ?? '/Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai';
export async function loadPinnedPeer(page) {
  await page.evaluate(() => {
    const peerStore = {createSnapshotStore(value) { const observers = new Set(); return {
      getSnapshot:() => value, set:next => { value = next; for (const notify of observers) notify(); },
      subscribe:fn => { observers.add(fn); return () => observers.delete(fn); },
    }; }};
    const plugin = fixture.plugin;
    window.__ModuleLoader__.load({ id:fixture.pluginId, factory:require => { fixture.react = require('react'); return plugin; } });
    const jsx = (type, props) => fixture.react.createElement(type, props);
    const deps = {'react':fixture.react, 'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:fixture.react.Fragment}, '@deepseek-ai/dsh-client-store':peerStore, '@deepseek-ai/cordis':{Service:class {}}};
    window.__ModuleLoader__.load = ({factory}) => Object.assign(fixture, factory(key => deps[key] ?? {}));
  });
  for (const [name, sha] of [['conversation','8d5c8223197d52d69eb0587f88a8a051fc172985553915f1de361544653a68b0'],['input-trigger','8fb600a9355c48edd02a54587efda18c70fe4047f5c9d124b1837a4214b1bd26']]) {
    const folder = join(peers, `dsh-client-ui-${name}`), code = readFileSync(join(folder,'lib/client.js'),'utf8');
    assert.equal(JSON.parse(readFileSync(join(folder,'package.json'))).version,'0.2.0-rc.2');
    assert.equal(createHash('sha256').update(code).digest('hex'),sha);
    // Expose the unexported session shell only in this in-memory copy. No peer method changes.
    await page.addScriptTag({content:name === 'conversation' ? code.replace('exports.Config = Config;', 'exports.ReviewShell = SessionInputShell; exports.Config = Config;') : code});
  }
}

// Runs inside the isolated page, just before the fixture mounts its real registered components.
export function mountPeer({ref, prefix, file, tail}) {
  const apply = fixture.plugin.apply;
  fixture.activations = [];
  fixture.plugin = {...fixture.plugin, apply(ctx) {
    for (const id of ['A','B']) {
      const s = fixture.sessions[id], roster = {all:() => fixture.source ? [fixture.source] : [], sources:() => []};
      const controller = new fixture.InputTriggerController({sessionId:id,roster});
      const shell = new fixture.ReviewShell({inputTriggers:() => controller, defaultSink:() => { fixture.sends.push(id); throw Error('unexpected submit'); }});
      s.closePeer = () => { shell.dispose(); controller.dispose(); s.editorRoot.remove(); };
      s.editorRoot = document.createElement('div'); s.editorRoot.contentEditable = 'true'; s.editorRoot.id = `peer-${id}`;
      document.querySelector(`#dock-${id}`).after(s.editorRoot); shell.editor.setRootElement(s.editorRoot);
      const next = id === 'B' ? [{...file,offset:prefix[id].length+ref.length,length:file.clipboardText.length}] : [];
      shell.draftEditor.restoreDraft(prefix[id]+ref+(id === 'B' ? file.clipboardText : '')+tail[id], next);
      shell.addAttachments(['attachment:'+id]); s.read = shell.state.getSnapshot;
      s.capturePeerInsertion = shell.actions.captureInsertion; // Read the native caret, not only the DOM selection.
      const record = (kind, fn) => (value, span) => { const ok = fn(value,span); s.writes.push({kind,span,value:kind === 'text' ? value : value.ref,ok}); return ok; };
      const facade = {state:shell.state,insertReference:record('reference',shell.insertReference.bind(shell))};
      s.scope.get = () => ({input:{for:() => facade}});
      s.props.inputActions = {...s.props.inputActions,insertText:record('text',shell.actions.insertText)};
      s.props.useInput = select => select(fixture.react.useSyncExternalStore(shell.state.subscribe,shell.state.getSnapshot));
    }
    apply(ctx);
    const open = fixture.source.openReference;
    fixture.source.openReference = (session,reference) => { const ok = open(session,reference); fixture.activations.push({session,reference,ok}); return ok; };
  }};
  fixture.mount();
}
