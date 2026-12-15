import assert from 'node:assert/strict';
import test from 'node:test';
import { startFixture } from '../M1-r1/fixture.mjs';
import { loadPinnedPeer, mountPeer } from './pinned-peer.mjs';

const source = 'dsh-inline-comments';
const sidebar = '<dsh-sidebar-comment version="1" id="r2-same" session-id="A"><quote>👋 &lt;quote&gt;</quote><comment>Old note</comment></dsh-sidebar-comment>';
const assistant = '<dsh-response-comment version="1" id="r2-same" session-id="A" message-id="m1" seq="2.125"><quote>👋 &lt;quote&gt;</quote><comment>Old note</comment></dsh-response-comment>';
const prefix = {A:'A 🧭: ', B:'B 文: '}, tail = {A:'!\n\nA untouched.', B:'?\n\nB untouched.'};
const file = {source:'other-files', ref:'fixture:file-r2', label:'File R2', clipboardText:' file🌱'};
const suffix = id => (id === 'B' ? file.clipboardText : '') + tail[id];
const snapshot = (page,id) => page.evaluate(id => ({...fixture.sessions[id].read(),writes:fixture.sessions[id].writes}),id);
const log = (key,obj) => console.log(key,JSON.stringify(obj));

for (const [kind, ref, seed] of [['sidebar',sidebar,sidebar], ['historical assistant',assistant,assistant.replaceAll('><','>\n<')]])
test(`UC-004 repair: edit restored ${kind} chips through the pinned native activation and editor`, async t => {
  const {page} = await startFixture(t);
  await loadPinnedPeer(page);
  await page.evaluate(mountPeer,{ref:seed,prefix,file,tail});
  await t.test('same source/ref in A and B; preserve punctuation, adjacent foreign chip and attachment', async sc => {
    sc.after(async () => {
      const cleanup = await page.evaluate(() => {
        const {sources,slots,roots,sends} = fixture.dispose();
        const drafts = Object.values(fixture.sessions).map(s => { const {draft,occurrences} = s.read(); s.closePeer(); return {draft,remaining:occurrences.map(o=>[o.source,o.ref,o.occurrenceId])}; });
        return {sources,slots,roots,sends,drafts,editors:document.querySelectorAll('[id^="peer-"]').length};
      });
      log('peer-dispose',cleanup); assert.deepEqual([cleanup.sources,cleanup.slots,cleanup.roots,cleanup.sends,cleanup.editors],[0,0,0,0,0]);
      assert.deepEqual(cleanup.drafts.map(d=>d.remaining.map(o=>o.slice(0,2))),[[],[[file.source,file.ref]]]);
    });
    await page.waitForFunction(() => document.querySelectorAll('[id^="peer-"] [data-composer-chip="dsh-inline-comments"]').length === 2);
    // Only the hit box stands in for the host's decorator portal; the click target/handler are native.
    await page.addStyleTag({content:'[id^="peer-"] [data-composer-chip] {display:inline-block; width:2em; height:1em;}'});
    for (const id of ['B','A']) {
      const other = id === 'B' ? 'A' : 'B', before = await snapshot(page,id), neighbor = await snapshot(page,other);
      const orig = before.occurrences.find(o=>o.source===source), right = before.occurrences.find(o=>o.source===file.source);
      const expectedTail = suffix(id), restoredTail = before.draft.slice(orig.offset+orig.length);
      log('peer-restore',{id,expectedTail,actualTail:restoredTail,foreignId:right?.occurrenceId,ops:before.writes});
      assert.equal(before.draft,prefix[id]+ref+expectedTail); assert.equal(orig.ref,ref); assert.equal(orig.offset,prefix[id].length);
      await page.evaluate(id=>fixture.active(id),id);
      await page.locator(`#peer-${id} [data-composer-chip="${source}"]`).click();
      const dialog = page.getByRole('dialog'), box = dialog.getByRole('textbox');
      assert.equal(await dialog.locator('blockquote').textContent(),'👋 <quote>'); assert.equal(await box.inputValue(),'Old note');
      const note = `Edited ${id} & ok`, edited = ref.replace('Old note',`Edited ${id} &amp; ok`);
      await box.fill(note); await dialog.getByRole('button',{name:'Save comment'}).click(); await dialog.waitFor({state:'detached'});
      const got = await snapshot(page,id), actualOther = await snapshot(page,other), last = await page.evaluate(()=>fixture.activations.at(-1));
      const chip = got.occurrences.find(o=>o.source === source), afterRight = got.occurrences.find(o=>o.source === file.source);
      const actualTail = got.draft.slice(chip.offset+chip.length), ops = got.writes.slice(before.writes.length);
      log('peer-edit',{wireSession:'A',activation:last,actualSession:id,expectedTail,actualTail,oldId:orig.occurrenceId,newId:chip.occurrenceId,foreignId:afterRight?.occurrenceId,otherWrites:actualOther.writes.length-neighbor.writes.length,ops});
      assert.deepEqual(last,{session:{sessionId:id},reference:{ref},ok:true}); assert.deepEqual(actualOther,neighbor);
      assert.equal(got.draft,prefix[id]+edited+expectedTail); assert.equal(actualTail,expectedTail); assert.equal(chip.ref,edited);
      assert.equal(got.occurrences.length,before.occurrences.length); assert.deepEqual(got.attachmentIds,['attachment:'+id]);
      assert.deepEqual(afterRight,right && {...right,offset:prefix[id].length+edited.length});
      assert.deepEqual(ops.map(o=>[o.kind,o.value,o.ok]),[['reference',edited,true],['text','',true]]);
      assert.deepEqual(ops.map(o=>o.span),[{start:prefix[id].length,end:prefix[id].length+1,draftRev:before.draftRev},{start:prefix[id].length+1,end:prefix[id].length+2,draftRev:before.draftRev+1}]);
    }
  });
});
