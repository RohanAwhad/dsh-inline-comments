import assert from 'node:assert/strict';
import test from 'node:test';
import { activateFixtureChip, fixtureChips, noCommentPanel, startFixture } from './M1-r1/fixture.mjs';

// Oracles are literal persisted/expanded bytes, not output from the implementation.
const own = 'dsh-inline-comments';
const compact = '<dsh-response-comment version="1" id="current" session-id="A" message-id="m-1" seq="4"><quote>One &amp; two.</quote><comment>Keep it.</comment></dsh-response-comment>';
const old = '<dsh-response-comment version="1" id="old" session-id="A" message-id="m&lt;2&gt;" seq="12.125">\n<quote>Old 雪\n\tline.</quote>\n<comment>Why?</comment>\n</dsh-response-comment>';
const normalized = '<dsh-response-comment version="1" id="old" session-id="A" message-id="m&lt;2&gt;" seq="12.125"><quote>Old 雪&#10;&#9;line.</quote><comment>Why?</comment></dsh-response-comment>';
const sidebar = '<dsh-sidebar-comment version="1" id="docs" session-id="A"><quote>🌱 &lt;quote&gt;&#10;\u0020\u0020行&#9;&amp;lt;</quote><comment>Why this?</comment></dsh-sidebar-comment>';
const foreign = { source:'other-files', ref:'fixture:file-17', occurrenceId:7, label:'File 17', clipboardText:'FILE[' + sidebar + ']' };
const prefix = 'General 🧭 feedback.\n\n';
const suffix = ' after! <dsh-other-comment version="1">foreign</dsh-other-comment> ' + sidebar.replace('version="1"','version="9"');
const layout = legacy => [prefix, foreign, ' before ', compact, ' plus ', legacy, ' plus ', sidebar, suffix];
const asText = p => p.map(x=>typeof x==='string'?x:x.clipboardText).join('');
const wire = ref => ref===old?normalized:ref;
const observed = (key, value) => console.log(key, JSON.stringify(value));
const state = page => page.evaluate(() => ({A:fixture.sessions.A.read(),B:fixture.sessions.B.read(),writes:fixture.sessions.A.writes,Bwrites:fixture.sessions.B.writes,sends:fixture.sends}));
const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(()=>requestAnimationFrame(done))));
const open = (page, ref) => page.evaluate(ref => fixture.source.openReference({sessionId:'A'}, {ref}), ref);
const render = async (page, seed, reload=true) => { if (reload) await page.reload(); await page.evaluate(seed => fixture.mount(seed), seed); };
const codec = (page, {ref,abort=false}) => page.evaluate(async ({ref,abort}) => ({ clipboard:fixture.source.codec.clipboardText(ref),
  ...await fixture.source.codec.serialize(ref, abort ? AbortSignal.abort() : new AbortController().signal).then(value=>({value}), error=>({error:error.name,message:error.message})) }), {ref,abort});
const noOtherWrites = s => { assert.deepEqual(s.Bwrites,[]); assert.deepEqual(s.sends,[]); assert.equal(s.B.draft,'B general feedback'); assert.deepEqual(s.B.occurrences,[]); assert.deepEqual(s.A.attachments,['attachment:A']); };

async function checkRestore(page, cycle, original) {
  const chips = fixtureChips(page); await chips.nth(2).waitFor({state:'visible'}); await noCommentPanel(page);
  const s=await state(page), {writes} = s, orig = layout(original);
  assert.deepEqual(s.A.occurrences.map(x=>[x.source,x.ref]), [[foreign.source,foreign.ref],[own,compact],[own,normalized],[own,sidebar]]);
  assert.deepEqual(s.A.occurrences[0], {...foreign, offset:prefix.length, length:foreign.clipboardText.length});
  assert.deepEqual(await chips.allTextContents(),['Comment: Keep it.','Comment: Why?','Comment: Why this?']);
  const quotes = [], editor = page.getByRole('dialog');
  for (const chip of s.A.occurrences.slice(1)) {
    await activateFixtureChip(page,chip); quotes.push(await editor.locator('blockquote').textContent());
    await editor.getByRole('textbox').press('Escape'); await editor.waitFor({state:'detached'});
  }
  assert.deepEqual(quotes,['One & two.','Old 雪\n\tline.','🌱 <quote>\n  行\t&lt;']); assert.deepEqual(await state(page),s);
  assert.equal(s.A.draft,asText(layout(normalized))); assert.equal(s.A.draftRev,13); noOtherWrites(s);
  assert.equal(writes.length,3); const restored = new Set();
  for (const [i,w] of writes.entries()) {
    assert.ok([compact,original,sidebar].includes(w.target) && !restored.has(w.target));
    const index=orig.indexOf(w.target), start=orig.slice(0,index).reduce((n,x)=>n+(typeof x==='string' && !restored.has(x) ? x.length : 1),0);
    assert.deepEqual(w.span,{start,end:start+w.target.length,draftRev:10+i});
    assert.equal(w.kind,'reference'); assert.equal(w.accepted,true); assert.deepEqual(w.targets,[]);
    assert.deepEqual(w.value,{source:own, ref:wire(w.target), clipboardText:wire(w.target), label:'Comment: '+(w.target===sidebar?'Why this?':w.target===compact?'Keep it.':'Why?')});
    restored.add(w.target);
  }
  observed('restore-'+cycle, {raw:cycle===0?writes.map(w=>({span:w.span,target:w.target,ref:w.value.ref})):writes.map(w=>w.span),
    fixtureChips:s.A.occurrences.length-1, stableGeneralAndForeign:true, blankParagraphs:s.A.draft.split('\n\n').length-1, Bwrites:s.Bwrites.length,sends:s.sends.length});
}

async function dispose(page, tag) {
  const before=await state(page), from=before.writes.length;
  const saved=await page.evaluate(()=>fixture.dispose()); await settle(page);
  const after=await state(page), texts=after.writes.slice(from), targets=before.A.occurrences.filter(x=>x.source===own);
  assert.deepEqual(texts.map(w=>w.value),targets.map(x=>x.ref).reverse());
  assert.deepEqual(texts.map(w=>w.targets),targets.map(x=>[x.occurrenceId]).reverse());
  assert.ok(texts.every((w,i)=>w.kind==='text' && w.accepted && w.span.end===w.span.start+1 && w.span.draftRev===before.A.draftRev+i));
  assert.equal(after.A.draft,before.A.draft); assert.deepEqual(after.A.occurrences, before.A.occurrences.filter(x=>x.source!==own));
  assert.deepEqual([saved.sources,saved.slots,saved.roots,saved.sends],[0,0,0,0]); assert.equal(await page.locator('[data-inline-comments-ui]').count(),0); noOtherWrites(after);
  assert.equal(await fixtureChips(page).count() + await fixtureChips(page,'B').count(),0);
  observed('dispose-'+tag,{demoted:texts.map(w=>({targets:w.targets,span:w.span})),unchangedDraft:true,remaining:after.A.occurrences.map(x=>[x.source,x.occurrenceId]),sources:saved.sources,slots:saved.slots,sends:saved.sends});
  return {A:saved.A,B:saved.B};
}

test('I-001 | rebuilt client registration × per-session native projection in offline Chrome', async t => {
  const {page} = await startFixture(t);
  await t.test('UC-003/004/005: three mixed literal restores, two actual reloads, guarded edit/remove/append/teardown', async () => {
    let seed={A:layout(old),B:['B general feedback']};
    for (let cycle=0;cycle<=2;cycle++) {
      await render(page, seed,cycle>0);
      const reg=await page.evaluate(()=>fixture.registration());
      assert.deepEqual(reg,{id:'@local/dsh-inline-comments',source:own,slots:['shell.overlay','conversation.input.dock'],imports:['react'],react:'19.2.8'});
      if (!cycle) observed('registration',reg);
      await checkRestore(page,cycle,cycle===0?old:normalized);
      if (cycle<2) seed=await dispose(page,cycle);
    }
    const formatted = [[compact,'\n\n### Comment on selected assistant text\nSource: message m-1, sequence 4\n\n> One & two.\n\nMy comment:\nKeep it.\n\n'],
      [old,'\n\n### Comment on selected assistant text\nSource: message m<2>, sequence 12.125\n\n> Old 雪\n> \tline.\n\nMy comment:\nWhy?\n\n'],
      [sidebar,'\n\n### Comment on selected sidebar text\n\n> 🌱 <quote>\n>   行\t&lt;\n\nMy comment:\nWhy this?\n\n']];
    for (const [ref,want] of formatted) { const r=await codec(page,{ref}); assert.deepEqual(r,{clipboard:ref,value:want}); observed('registered-codec',r.value); }
    const invalid=await codec(page,{ref:sidebar.replace('version="1"','version="7"')}), aborted=await codec(page,{ref:sidebar,abort:true});
    assert.equal(invalid.message,'Invalid inline comment reference.'); assert.equal(aborted.error,'AbortError'); observed('invalid-aborted',[invalid.message,aborted.error]);
    await activateFixtureChip(page,(await state(page)).A.occurrences.at(-1));
    const dialog=page.getByRole('dialog'), box=dialog.getByRole('textbox'), save=dialog.getByRole('button',{name:'Save comment'});
    assert.equal(await dialog.locator('blockquote').textContent(),'🌱 <quote>\n  行\t&lt;'); assert.equal(await box.inputValue(),'Why this?');
    await box.fill('   '); assert.equal(await save.isDisabled(),true); await box.press('Escape'); await dialog.waitFor({state:'detached'});
    const before=await state(page); assert.equal(before.writes.length,3);
    await activateFixtureChip(page,before.A.occurrences.at(-1)); await box.fill('Changed & checked.\n次'); await page.evaluate(()=>{fixture.sessions.A.refuse=true;});
    await save.click(); assert.match(await dialog.getByRole('alert').textContent(),/draft changed or is unavailable/); assert.equal(await box.inputValue(),'Changed & checked.\n次');
    const refused=await state(page); assert.deepEqual(refused.A,before.A); assert.equal(refused.writes.length,before.writes.length+1); assert.equal(refused.writes.at(-1).accepted,false);
    await save.click(); await dialog.waitFor({state:'detached'});
    const after=await state(page), edited=sidebar.replace('Why this?','Changed &amp; checked.&#10;次');
    assert.equal(after.writes.length,refused.writes.length+1); const edit=after.writes.at(-1), original=before.A.occurrences.at(-1);
    assert.deepEqual(edit.targets,[original.occurrenceId]); assert.deepEqual(edit.value,{source:own,ref:edited,label:'Comment: Changed & checked. 次',clipboardText:edited});
    assert.equal(edit.accepted,true); assert.equal(edit.span.end-edit.span.start,1); assert.equal(edit.span.draftRev,before.A.draftRev);
    assert.equal(after.A.draft,before.A.draft.slice(0,original.offset)+edited+before.A.draft.slice(original.offset+original.length));
    assert.deepEqual(after.A.occurrences.slice(0,-1),before.A.occurrences.slice(0,-1)); assert.equal(after.A.occurrences.at(-1).ref,edited);
    await activateFixtureChip(page,after.A.occurrences.at(-1)); assert.equal(await box.inputValue(),'Changed & checked.\n次'); await box.press('Escape'); await dialog.waitFor({state:'detached'});
    observed('edit',{blankDisabled:true,cancelWrites:0,refused:refused.writes.at(-1).accepted,typedRetained:true,success:edit,occurrenceDelta:after.A.occurrences.length-before.A.occurrences.length,reopened:true});
    const editedId=after.A.occurrences.at(-1).occurrenceId; await page.evaluate(id=>fixture.sessions.A.duplicate(id),editedId);
    const dup=await state(page); assert.equal(await open(page,edited),false); assert.equal(await dialog.count(),0);
    const twin=dup.A.occurrences.at(-1); assert.equal(twin.ref,edited); assert.notEqual(twin.occurrenceId,editedId);
    assert.equal(await page.evaluate(id=>fixture.sessions.A.deleteFixtureChip(id),twin.occurrenceId),true);
    const removed=await state(page), deletion=removed.writes.at(-1);
    const start=twin.offset-dup.A.occurrences.slice(0,-1).reduce((n,c)=>n+c.length-1,0);
    assert.equal(removed.writes.length,dup.writes.length+1); assert.deepEqual(deletion.targets,[twin.occurrenceId]);
    assert.deepEqual([deletion.kind,deletion.value,deletion.span,deletion.target,deletion.accepted],['text','',{start,end:start+1,draftRev:dup.A.draftRev},edited,true]);
    assert.deepEqual(removed.A.occurrences,dup.A.occurrences.slice(0,-1)); assert.equal(removed.A.draft,dup.A.draft.slice(0,dup.A.occurrences.at(-1).offset)+' ');
    const current=removed.A.occurrences.find(x=>x.ref===compact); await activateFixtureChip(page,current); await box.fill('Do not overwrite'); await page.evaluate(id=>fixture.sessions.A.drop(id),current.occurrenceId);
    const stale=await state(page); await save.click(); await dialog.getByRole('alert').waitFor(); assert.equal(await box.inputValue(),'Do not overwrite'); assert.deepEqual(await state(page),stale);
    await box.press('Escape'); await dialog.waitFor({state:'detached'}); observed('duplicate-and-stale',{duplicateOpen:false,removalMode:'fixture cell edit, not native keyboard',removed:deletion,targetRemovedBeforeSave:true,staleMutationCount:0,typedRetained:true});
    // Existing assistant path supplies a NEW save (not a sidebar selection/gesture test).
    await page.evaluate(()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('#done-A'));const s=getSelection();s.removeAllRanges();s.addRange(r);});
    await page.locator('.dic-selection').getByRole('button',{name:'Add comment'}).click(); assert.equal(await dialog.locator('blockquote').textContent(),'Finished assistant passage.');
    await box.fill('New save'); const pre=await state(page); await dialog.getByRole('button',{name:'Add comment'}).click(); await dialog.waitFor({state:'detached'});
    const post=await state(page), appended=post.writes.at(-1), atomEnd=pre.A.draft.length-pre.A.occurrences.reduce((n,x)=>n+x.length-1,0);
    assert.equal(post.writes.length-pre.writes.length,1); assert.equal(post.A.occurrences.length-pre.A.occurrences.length,1); assert.deepEqual(post.A.occurrences.slice(0,-1),pre.A.occurrences);
    assert.deepEqual(appended.span,{start:atomEnd,end:atomEnd,draftRev:pre.A.draftRev}); assert.equal(appended.target,''); assert.equal(appended.accepted,true);
    const uuid=appended.value.ref.match(/id="([0-9a-f-]{36})"/)[1]; const expected=`<dsh-response-comment version="1" id="${uuid}" session-id="A" message-id="A-message" seq="12.125"><quote>Finished assistant passage.</quote><comment>New save</comment></dsh-response-comment>`;
    assert.deepEqual(appended.value,{source:own,ref:expected,clipboardText:expected,label:'Comment: New save'}); assert.equal(post.A.draft,pre.A.draft+expected+' '); noOtherWrites(post);
    observed('new-save',{successfulInserts:1,occurrenceDelta:1,span:appended.span,source:appended.value.source,kind:'assistant',session:'A',seq:12.125,Bwrites:post.Bwrites.length,sends:post.sends.length});
    await dispose(page,'final');
  });

  await t.test('UC-005: native snapshot changes between raw scan and guarded restore', async () => {
    const raw='before '+sidebar+' after';
    for (const r of [
      {mode:'newer-revision-and-replaced-range',replacement:['before typed instead after'],bump:1},
      {mode:'same-revision-byte-mismatch',replacement:['before !'+sidebar.slice(1)+' after'],bump:0},
      {mode:'same-revision-foreign-overlap',replacement:['before ',{...foreign,clipboardText:sidebar},' after'],bump:0},
      {mode:'revision-only',replacement:[raw+'!'],bump:1},
    ]) {
      await render(page,{A:[raw],races:{A:r}}); await page.waitForFunction(()=>fixture.sessions.A.races.length===1); await settle(page);
      const at=await state(page); assert.equal(at.writes.length,0); assert.equal(at.A.draft,asText(r.replacement)); noOtherWrites(at);
      await page.evaluate(()=>fixture.sessions.A.publish()); await settle(page); const next=await state(page);
      if (r.mode==='revision-only') { assert.equal(next.writes.length,1); assert.equal(next.writes[0].span.draftRev,11); assert.equal(next.writes[0].target,sidebar); }
      else assert.deepEqual(next.writes,[]);
      observed('stale-raw',{...await page.evaluate(()=>fixture.sessions.A.races[0]),writesBeforeFreshRender:at.writes.length,writesAfterFreshRender:next.writes.length});
      await dispose(page,r.mode);
    }
  });

  await t.test('UC-004: unknown entity is malformed, not promotable in either wire kind; escaped literal remains valid', async () => {
    const badA=compact.replace('One &amp; two.','A &undefined; entity.'), badS=sidebar.replace('Why this?','A &undefined; entity.'), good=compact.replace('One &amp; two.','A &amp;undefined; entity.');
    const seed='literal '+badA+' / '+badS+' / '+good+' end'; await render(page,{A:[seed]});
    await page.waitForFunction(g=>fixture.sessions.A.read().occurrences.some(x=>x.ref===g),good); await settle(page);
    const s=await state(page), gotA=await codec(page,{ref:badA}), gotS=await codec(page,{ref:badS}), gotGood=await codec(page,{ref:good});
    const malformed=await page.evaluate(refs=>refs.map(ref=>!!new DOMParser().parseFromString(ref,'application/xml').querySelector('parsererror')), [badA,badS,good]);
    observed('malformed-codec',{xmlParserErrors:malformed,rawAssistant:badA,registeredAssistant:gotA.value,registeredSidebar:gotS.message,validControl:gotGood.value});
    for (const w of s.writes) observed('malformed-restore',{from:w.target,to:w.value.ref,span:w.span});
    observed('malformed-result',{nativeWrites:s.writes.length,expectedNativeWrites:1,draftBytesPreserved:s.A.draft===seed});
    await dispose(page,'malformed');
    assert.deepEqual(malformed,[true,true,false]); assert.match(gotGood.value,/> A &undefined; entity\./); assert.equal(gotS.message,'Invalid inline comment reference.');
    assert.equal(gotA.message,'Invalid inline comment reference.','invalid assistant envelope must not serialize');
    assert.deepEqual(s.writes.map(w=>w.target),[good], 'malformed input must not reach insertReference'); assert.equal(s.A.draft,seed); noOtherWrites(s);
  });

  await t.test('UC-004: passive restore must not introduce a space into unrelated adjacent punctuation', async () => {
    const tail='!\n\nNext line.', seed='Cite '+sidebar+tail; await render(page,{A:[seed]});
    const chips=fixtureChips(page); await chips.first().waitFor({state:'visible'}); assert.equal(await chips.count(),1); await noCommentPanel(page); await settle(page);
    const s=await state(page), chip=s.A.occurrences[0];
    assert.equal(chip.ref,sidebar); assert.equal(chip.offset,'Cite '.length); assert.equal(chip.length,sidebar.length);
    const actualTail=s.A.draft.slice(chip.offset+chip.length);
    observed('passive-restore-punctuation',{expectedTail:tail,actualTail,acceptedOperations:s.writes.filter(w=>w.accepted).map(w=>({kind:w.kind,span:w.span})),sends:s.sends.length});
    await dispose(page,'punctuation'); assert.equal(actualTail,tail,'passive restore changed general text outside the raw span'); assert.equal(s.A.draft,seed); noOtherWrites(s);
  });
});
