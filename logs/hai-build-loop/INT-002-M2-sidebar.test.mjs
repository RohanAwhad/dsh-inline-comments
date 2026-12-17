import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { after, before, test } from 'node:test';
import { start } from './INT-002-M2-reviewer/fixture.mjs';
import { activateFixtureChip, fixtureChips, noCommentPanel } from './M1-r1/fixture.mjs';
import { log, state, settle, button, dialog, tab, lines, fresh, drag, selection, entered, reject, clear } from './INT-002-M2-reviewer/oracle.mjs';

let page;
const cleanup=[];
after(async()=>{for(const close of cleanup)await close();});
before(async () => { page = await start({after:close=>cleanup.push(close)}); });
const own = 'dsh-inline-comments';
const prefix = 'dsh-resource://file/session/';
const previewId = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/';
const dir = 'logs/hai-build-loop/INT-002-M2-reviewer';
const foreign = { source:'review-files', ref:'fixture-only-file-ref', clipboardText:'[retained file]', label:'Retained file', occurrenceId:19 };
const mdText = 'second phrase';
const quoteCross = 'alpha = 1;\n  return alpha';
const owner = id => `${tab(id)} [data-document-preview]`;
const codeRow = (id,n) => `${lines(id)}:nth-of-type(${n})`;
const plainRow = (id,n) => `${tab(id)} [data-textpreview-line="${n}"]`;
const heading = (id='A-markdown') => `${tab(id)} [data-document-markdown] p`;
const pathLabel = (renderer, value, first, last = first, kind = renderer==='markdown'?'filename':'workspace-relative') =>
  ({ renderer, kind, value, ...(first===undefined?{}:{first,last}) });
const display = s => s.value+(s.first===undefined?'':`:${s.first}${s.first===s.last?'':'-'+s.last}`);
const codeQuote = (id,n,from,to,expected) => ({id,expected,from:[codeRow(id,n),from],to:[codeRow(id,n),to],literal:true});
const mdQuote = id => ({id,expected:mdText,from:[heading(id)+' strong',0],to:[heading(id),20]});
const escape = s => s.replace(/[&<>"'\r\n\t]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;','\r':'&#13;','\n':'&#10;','\t':'&#9;'}[c]));
const sha = s => createHash('sha256').update(s).digest('hex');
const partsText = parts => parts.map(p=>typeof p==='string'?p:p.clipboardText).join('');
const refs = s => s.occurrences.filter(o=>o.source===own);
const refPairs = s => s.occurrences.map(o=>[o.source,o.ref,o.clipboardText]);
const fileCase = (quote, note, loc, sendLabel) => ({quote,note,loc,sendLabel});
const assistantCase = (quote,note) => ({quote,note,assistant:['A-message','12.125']});

function wireFor(id,v) {
  const tag=v.assistant?'dsh-response-comment':'dsh-sidebar-comment';
  const coords=v.assistant?` message-id="${v.assistant[0]}" seq="${v.assistant[1]}"`:'';
  const s=v.loc;
  const attrs=s?.first!==undefined?` first-line="${s.first}" last-line="${s.last}"`:'';
  const source=s?`<source renderer="${s.renderer}" file-kind="${s.kind}"${attrs}>${escape(s.value)}</source>`:'';
  return `<${tag} version="${s?2:1}" id="${id}" session-id="A"${coords}>${source}<quote>${escape(v.quote)}</quote><comment>${escape(v.note)}</comment></${tag}>`;
}
function sentFor(v) {
  const start=`\n\n### Comment on selected ${v.assistant?'assistant':'sidebar'} text`;
  const source=v.assistant?`\nSource: message ${v.assistant[0]}, sequence ${v.assistant[1]}`:v.loc?`\nSource: ${v.sendLabel??display(v.loc)}`:'';
  return `${start}${source}\n\n> ${v.quote.replace(v.assistant?/\r?\n/g:/\r\n?|\n/g,'\n> ')}\n\nMy comment:\n${v.note}\n\n`;
}
async function serialized(p,ref) {
  return p.evaluate(async ref=>{
    const codec=fixture.source.codec;
    return {clipboard:codec.clipboardText(ref),sent:await codec.serialize(ref,new AbortController().signal)};
  },ref);
}
async function editor(p, tag, quote, loc, note) {
  const d=dialog(p);
  await d.waitFor({state:'visible'});
  const actual=await d.locator('.dic-source').evaluateAll(nodes=>nodes.map(el=>({text:el.textContent,tag:el.tagName,children:el.childElementCount,wrap:getComputedStyle(el).overflowWrap})));
  const source=loc?`Source: ${display(loc)}`:null;
  assert.equal(await d.locator('blockquote').textContent(),quote);
  assert.deepEqual(actual,source?[{text:source,tag:'P',children:0,wrap:'anywhere'}]:[]);
  if(note!==undefined) assert.equal(await d.getByRole('textbox').inputValue(),note);
  log('editor:'+tag,{quote,source,note:note??null});
  return d;
}
async function gesture(p,tag,g,loc) {
  const sel=await drag(p,tag,g);
  await entered(p,g,sel);
  return editor(p,tag,g.expected,loc);
}
async function probeRange(p,tag,from,to,v,extra={}) {
  const initial=await state(p);
  await clear(p);await settle(p);
  const actual=await p.evaluate(({from,to})=>{
    const boundary=({selector,offset=0,mode='text'})=>{
      const el=document.querySelector(selector);
      if(!el)throw Error(`Missing scripted endpoint: ${selector}`);
      if(mode==='element')return [el,offset];
      if(mode==='before')return [el.parentNode,[...el.parentNode.childNodes].indexOf(el)];
      const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
      let i=offset,node;
      while(node=walker.nextNode()) {
        if(node.length&&i<=node.length)return [node,i];
        i-=node.length;
      }
      throw Error(`Missing scripted text offset: ${selector}:${offset}`);
    };
    const s=getSelection();s.setBaseAndExtent(...boundary(from),...boundary(to));
    const r=s.getRangeAt(0), rects=[...r.getClientRects()].filter(r=>r.width&&r.height);
    return {range:r.toString(),render:s.toString(),direction:s.direction,visualRows:new Set(rects.map(r=>r.top)).size};
  },{from,to});
  log('range:'+tag,{...actual,expected:v.quote});
  assert.equal(actual.range,v.quote);
  if(extra.visualWrap) assert.ok(actual.visualRows>1,'must physically wrap across glyph rows');
  const sel=await selection(p);
  await entered(p,{expected:v.quote},sel);
  await editor(p,tag,v.quote,v.loc);
  assert.deepEqual(await state(p),initial,'selection and opening the editor must not write');
  return actual;
}
const point=(selector,offset=0,mode='text')=>({selector,offset,mode});
async function cancel(p) {
  await dialog(p).getByRole('textbox').press('Escape');
  await dialog(p).waitFor({state:'detached'});
  await clear(p);await settle(p);
}
async function save(p,tag,v) {
  const before=await state(p), from=before.A;
  await editor(p,tag,v.quote,v.loc);
  await dialog(p).getByRole('textbox').fill(v.note);
  await dialog(p).getByRole('button',{name:'Add comment'}).click();
  await dialog(p).waitFor({state:'detached'});await settle(p);
  const after=await state(p), to=after.A;
  const chip=to.occurrences.at(-1), write=to.writes.at(-1);
  const actualId=/\bid="([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})"/.exec(chip.ref)?.[1];assert.ok(actualId);
  const wire=wireFor(actualId,v), sent=sentFor(v), label=`Comment: ${v.note.replace(/\s+/g,' ').slice(0,36)}`;
  const nativeAt=from.draft.length-from.occurrences.reduce((total,o)=>total+o.length-1,0);
  assert.equal(to.writes.length,from.writes.length+1);assert.equal(to.draftRev,from.draftRev+1);
  assert.deepEqual(write,{kind:'reference',value:{source:own,ref:wire,clipboardText:wire,label},span:{start:nativeAt,end:nativeAt,draftRev:from.draftRev},target:'',targets:[],accepted:true,beforeRev:from.draftRev,beforeCount:from.occurrences.length});
  assert.deepEqual(to.occurrences,[...from.occurrences,{...write.value,occurrenceId:chip.occurrenceId,offset:from.draft.length,length:wire.length}]);
  assert.equal(to.draft,from.draft+wire+' ');assert.deepEqual(to.attachments,from.attachments);
  assert.deepEqual(after.B,before.B);assert.deepEqual(after.sends,[]);assert.doesNotMatch(wire,/dsh-resource:|\n|\r|[\u2028\u2029\u202e]|\/fixture\//u);
  const output=await serialized(p,chip.ref);assert.deepEqual(output,{clipboard:wire,sent});
  const renderedChip=fixtureChips(p).last();assert.equal(await renderedChip.textContent(),label);assert.equal(await renderedChip.isVisible(),true);
  assert.equal(await renderedChip.getAttribute('data-fixture-occurrence'),String(chip.occurrenceId));await noCommentPanel(p);
  log('native-save:'+tag,{span:write.span,occurrence:chip.occurrenceId,expected:wire,actual:chip.ref,sent:output.sent,otherWrites:0,sends:0});
  return {chip,sent:output.sent};
}
async function openFile(p,key,uri,kind,name) {
  await p.evaluate(()=>fixture.ui.tab('A','files'));
  const before=await state(p);
  await p.locator(`${tab('A-files')} [data-review-open="${key}"]`).click();
  const id=`A-${key}`;
  const actual=await p.locator(owner(id)).evaluate(el=>({uri:el.dataset.textpreviewUrl,kind:el.dataset.documentPreview,opened:fixture.ui.opening.at(-1)}));
  assert.equal(actual.uri,uri);assert.equal(actual.kind,previewId+kind);
  assert.deepEqual(actual.opened.claim,{kind:'text',contentId:uri,title:name});
  assert.equal(actual.opened.uri,uri);assert.equal(actual.opened.s,'A');
  assert.equal(await p.locator(owner(id)).isVisible(),true);assert.deepEqual(await state(p),before);
  log('pinned-open',actual);
  return id;
}
async function reopen(p,tag,chip,v) {
  const before=await state(p);await activateFixtureChip(p,chip);
  await editor(p,tag,v.quote,v.loc,v.note);assert.deepEqual(await state(p),before);
}
async function edit(p,tag,target,v,note) {
  const before=await state(p),from=before.A,pos=from.occurrences.findIndex(o=>o.occurrenceId===target.occurrenceId);
  assert.ok(pos>=0);assert.deepEqual(target,from.occurrences[pos],'test must re-read the current target position');await reopen(p,tag,target,v);
  await dialog(p).getByRole('textbox').fill(note);await dialog(p).getByRole('button',{name:'Save comment'}).click();
  await dialog(p).waitFor({state:'detached'});await settle(p);
  const after=await state(p),to=after.A,edited=to.occurrences[pos], writes=to.writes.slice(from.writes.length);
  const [write,cleanup]=writes;
  const expected=target.ref.replace(`<comment>${escape(v.note)}</comment>`,`<comment>${escape(note)}</comment>`);
  assert.notEqual(expected,target.ref);assert.equal(edited.ref,expected);assert.equal(edited.clipboardText,expected);
  assert.deepEqual(to.occurrences.map((o,i)=>i===pos?target:{...o,offset:o.offset-(i>pos?expected.length-target.length:0)}),from.occurrences);
  assert.equal(to.draft,from.draft.slice(0,target.offset)+expected+from.draft.slice(target.offset+target.length));
  const at=target.offset-from.occurrences.slice(0,pos).reduce((sum,o)=>sum+o.length-1,0);
  assert.deepEqual([write.kind,write.span,write.target,write.targets,write.accepted],['reference',{start:at,end:at+1,draftRev:from.draftRev},target.ref,[target.occurrenceId],true]);
  const needsCleanup=from.draft[target.offset+target.length]!==' ';
  if(needsCleanup)assert.deepEqual([cleanup.kind,cleanup.value,cleanup.span,cleanup.target,cleanup.targets,cleanup.accepted],['text','',{start:at+1,end:at+2,draftRev:from.draftRev+1},' ',[],true]);
  assert.equal(writes.length,needsCleanup?2:1);assert.equal(to.draftRev,from.draftRev+writes.length);assert.deepEqual(to.attachments,from.attachments);
  assert.deepEqual(after.B,before.B);assert.deepEqual(after.sends,[]);
  const out=await serialized(p,edited.ref);assert.deepEqual(out,{clipboard:expected,sent:sentFor({...v,note})});
  log('native-edit:'+tag,{old:target.ref,new:edited.ref,span:write.span,target:write.targets,separatorCleanup:cleanup??null,sent:out.sent,otherWrites:0,sends:0});
  return edited;
}
async function image(p,name){await p.screenshot({path:`${dir}/${name}.png`,fullPage:true,animations:'disabled'});}

// UC-007. The real Files opener and registry deliver the exact URI, and the same owner consumes
// page 2 through the real projection (no manual joining, new CodeBlock, or reset of line origin).
test('UC-007 pinned syntax owner, physical partial drag, wrap and the accumulated prefix',async t=>{
  const p=page;await fresh(p,t);
  const id=await openFile(p,'steps',prefix+'A/src/steps.ts','code','steps.ts');
  const preview=p.locator(owner(id));
  await preview.evaluate(el=>window.heldFirstPreview=el);
  const first=await preview.locator('pre code').textContent();assert.equal(first,'// intro\nconst alpha = 1;');
  const streaming=fileCase('alpha','Streaming row',pathLabel('code','src/steps.ts',2));
  await gesture(p,'streaming line 2',codeQuote(id,2,6,11,'alpha'),streaming.loc);await save(p,'streaming line 2',streaming);
  await p.evaluate(()=>fixture.ui.appendCode(false));
  const cross=fileCase(quoteCross,'Why?',pathLabel('code','src/steps.ts',2,3));
  const both={id,expected:quoteCross,from:[codeRow(id,2),6],to:[codeRow(id,3),14],literal:true};
  assert.equal(await preview.locator('pre code').textContent(),'// intro\nconst alpha = 1;\n  return alpha + 2;');
  assert.equal(await preview.locator('pre code').count(),1);assert.equal(await preview.evaluate(el=>el===window.heldFirstPreview),true);
  await preview.locator('pre.shiki .line > span').first().waitFor({state:'visible'});
  const streamingPage=await preview.locator('pre').evaluate(el=>({clazz:el.className,rows:el.querySelectorAll('code > .line').length,tokens:el.querySelectorAll('.line > span').length}));
  assert.equal(streamingPage.rows,3);assert.ok(streamingPage.tokens>=3);assert.match(streamingPage.clazz,/shiki/);log('code-streamed-page',streamingPage);
  await gesture(p,'streaming across page join',both,cross.loc);await save(p,'streaming across page join',cross);
  // Remount CodeBody in the settled arm; do not let CodeBlock reuse cached streaming HTML.
  await p.evaluate(id=>{fixture.ui.appendCode(true);fixture.ui.replace(id);},id);
  await p.locator(`${owner(id)} pre.shiki .line > span`).first().waitFor({state:'visible'});
  const gutter=await preview.locator('pre.shiki .line').first().evaluate(el=>({content:getComputedStyle(el,'::before').content,userSelect:getComputedStyle(el,'::before').userSelect}));
  assert.deepEqual(gutter,{content:'counter(source-line)',userSelect:'none'});log('settled-shipped-gutter',gutter);
  await gesture(p,'settled syntax across source rows',both,cross.loc);await image(p,'UC-007-code');await save(p,'settled syntax across source rows',cross);
  const p2=fileCase('alpha','Page 2',pathLabel('code','src/steps.ts',3));
  await gesture(p,'settled page 2 only',codeQuote(id,3,9,14,'alpha'),p2.loc);await save(p,'settled page 2 only',p2);
  const end=fileCase('alpha = 1;\n','Half open',pathLabel('code','src/steps.ts',2));
  for(const [tag,to] of [['column zero',point(codeRow(id,3))],['direct child gap',point(codeRow(id,3),0,'before')]]) {
    await probeRange(p,tag,point(codeRow(id,2),6),to,end);await save(p,tag,end);
  }
  await p.evaluate(()=>fixture.ui.update('A','steps',{wrap:true}));
  await preview.locator('[data-code-preview]').evaluate(el=>{el.parentElement.style.width='146px';});
  const wrap=fileCase('nst alpha = 1','Soft wrap',pathLabel('code','src/steps.ts',2));
  await probeRange(p,'code physical wrap',point(codeRow(id,2),2),point(codeRow(id,2),15),wrap,{visualWrap:true});await save(p,'code physical wrap',wrap);
});

// UC-008. Real TextBody with independently seeded page offsets and an otherwise eligible broken map.
test('UC-008 pinned paged TextBody, trusted reverse drag, boundary, gap and wrap',async t=>{
  const p=page;await fresh(p,t);
  const id=await openFile(p,'text',prefix+'A/data/review.txt','text','review.txt');
  assert.deepEqual(await p.locator(`${owner(id)} pre`).evaluateAll(els=>els.map(el=>[el.dataset.textpreviewPage,Array.from(el.children,x=>[x.dataset.textpreviewLine,x.textContent])])),[['1',[['1','intro\n'],['2','prefix middle\n']]],['3',[['3','  second tail\n']]]]);
  const two=plainRow(id,2),three=plainRow(id,3);
  const across=fileCase('middle\n  second','Reverse',pathLabel('text','data/review.txt',2,3));
  await gesture(p,'reverse pointer across consecutive pages',{id,expected:across.quote,from:[three,8],to:[two,7],reverse:true,literal:true},across.loc);
  await image(p,'UC-008-text');await save(p,'reverse pointer across consecutive pages',across);
  const boundary=fileCase('middle\n','At page start',pathLabel('text','data/review.txt',2));
  await probeRange(p,'plain column zero',point(two,7),point(three),boundary);await save(p,'plain column zero',boundary);
  await probeRange(p,'plain page element zero',point(two,7),point(`${owner(id)} pre[data-textpreview-page="3"]`,0,'element'),boundary);await cancel(p);
  const noLines=fileCase(across.quote,'No guess',pathLabel('text','data/review.txt'));
  await p.locator(three).evaluate(el=>el.dataset.textpreviewLine='4');
  await probeRange(p,'plain malformed marker',point(two,7),point(plainRow(id,4),8),noLines);await save(p,'plain malformed marker',noLines);
  await p.locator(plainRow(id,4)).evaluate(el=>el.parentElement.dataset.textpreviewPage='4');
  await probeRange(p,'plain valid positions but page gap',point(two,7),point(plainRow(id,4),8),noLines);await save(p,'plain page gap',noLines);
  await p.locator(plainRow(id,4)).evaluate(el=>{el.dataset.textpreviewLine='3';el.parentElement.dataset.textpreviewPage='3';el.parentElement.previousElementSibling.remove();el.style.cssText='width:7ch;white-space:pre-wrap;overflow-wrap:anywhere';});
  const wrap=fileCase('  second tail','Later page without first',pathLabel('text','data/review.txt',3));
  await probeRange(p,'plain physical wrap in later page',point(three),point(three,13),wrap,{visualWrap:true});await save(p,'plain physical wrap in later page',wrap);
});

// UC-009. Same bona fide document URI, different selected renderer, wholly independent location expectations.
test('UC-009 pinned Markdown prose/fence and its raw plain view',async t=>{
  const p=page;await fresh(p,t);
  const id=await openFile(p,'markdown',prefix+'A/docs/review.md','markdown','review.md');
  const md=pathLabel('markdown','review.md');
  await gesture(p,'Markdown prose across strong/plain',mdQuote(id),md);await image(p,'UC-009-markdown');await save(p,'Markdown prose',fileCase(mdText,'Prose note',md));
  const fence=fileCase('fence','Fence note',md),selector=`${owner(id)} [data-document-markdown] pre code`;
  await p.locator(selector).waitFor({state:'visible'});
  await gesture(p,'Markdown fenced token',{id,expected:'fence',from:[selector,6],to:[selector,11]},md);
  await save(p,'Markdown fenced token',fence);
  await p.locator(`${owner(id)} [data-review-raw]`).click();
  assert.equal(await p.locator(owner(id)).getAttribute('data-textpreview-url'),prefix+'A/docs/review.md');
  assert.equal(await p.locator(owner(id)).getAttribute('data-document-preview'),previewId+'text');
  const raw=fileCase('const fence = 1;','Raw source',pathLabel('text','docs/review.md',4));
  await probeRange(p,'raw physical source line',point(plainRow(id,4)),point(plainRow(id,4),16),raw);await save(p,'raw physical source line',raw);
});

test('UC-010 addressed-root proof, encoded names, privacy negatives and real sent projection',async t=>{
  const p=page;await fresh(p,t);
  const local='/fixture/project', origin='/fixture/origin', fileName=(first=1)=>pathLabel('text','tool.ts',first,first,'filename');
  const rel=(value='src/tool.ts')=>pathLabel('text',value,1);
  const cases=[
    ['absolute inside own root',prefix+'A//fixture/project/src/tool.ts',undefined,local,origin,rel()],
    ['absolute outside root',prefix+'A//private/tool.ts',undefined,local,origin,fileName()],
    ['absolute prefix trap',prefix+'A//fixture/project-other/src/tool.ts',undefined,local,origin,fileName()],
    ['absolute unknown cwd',prefix+'A//fixture/project/src/tool.ts',undefined,undefined,origin,fileName()],
    ['same-session relative with unknown cwd',prefix+'A/src/tool.ts',undefined,undefined,origin,rel()],
    ['B origin absolute in A',prefix+'B//fixture/origin/src/tool.ts',undefined,local,origin,rel()],
    ['B origin relative in A',prefix+'B/src/tool.ts',undefined,local,origin,rel()],
    ['B unknown relative in A',prefix+'B/src/tool.ts',undefined,local,undefined,fileName()],
    ['B unknown absolute in A',prefix+'B//fixture/origin/src/tool.ts',undefined,local,undefined,fileName()],
    ['A root cannot prove B origin',prefix+'B//fixture/project/src/tool.ts',undefined,local,origin,fileName()],
    ['contradicting outside header',prefix+'A/src/tool.ts','/outside/src/tool.ts',local,origin,fileName()],
    ['contradicting header within same root',prefix+'A/src/tool.ts','/fixture/project/other/tool.ts',local,origin,fileName()],
    ['valid positive header',prefix+'A/src/tool.ts','/fixture/project/src/tool.ts',local,origin,rel()],
    ['drive own complete root',prefix+'A/C%3A/fixture/project/src/tool.ts',undefined,'C:\\fixture\\project',origin,rel()],
    ['drive rooted not same anchor',prefix+'A/D%3A/fixture/project/src/tool.ts',undefined,'C:\\fixture\\project',origin,fileName()],
    ['UNC own complete root',prefix+'A///srv/share/project/src/tool.ts',undefined,'\\\\srv\\share\\project',origin,rel()],
    ['drive relative parent fallback',prefix+'A/C%3Asrc/tool.ts',undefined,local,origin,fileName()],
    ['traversal parent fallback',prefix+'A/src/%2E%2E/tool.ts',undefined,local,origin,fileName()],
    ['unencoded query and fragment excluded',prefix+'A/src/tool.ts?line=59#go',undefined,local,origin,rel()],
    ['foreign resource', 'fixture:spoof/src/tool.ts', '/fixture/project/src/tool.ts',local,origin,undefined],
    ['separate absolute scope','dsh-resource://file/absolute/fixture/project/src/tool.ts',undefined,local,origin,undefined],
    ['encoded separator injection',prefix+'A/src%2Fspoof/tool.ts',undefined,local,origin,undefined],
    ['bad escape',prefix+'A/src/tool%ZZ.ts',undefined,local,origin,undefined],
  ];
  for(const [name,escapePart] of [['CR','%0D'],['LF','%0A'],['LS','%E2%80%A8'],['RLO','%E2%80%AE']]) {
    cases.push([`${name} unsafe parent falling back`,prefix+`A/src/bad${escapePart}part/tool.ts`,undefined,local,origin,fileName()]);
    cases.push([`${name} unsafe filename`,prefix+`A/src/bad${escapePart}tool.ts`,undefined,local,origin,undefined]);
  }
  await assert.rejects(p.evaluate(()=>fixture.ui.claimResult('dsh-resource://file/absolute/fixture/project/src/tool.ts')),/no registered tab type claims/);
  for(const [name,uri,header,cwdA,cwdB,loc] of cases) {
    const actual=await p.evaluate(({uri,header,cwdA,cwdB})=>{
      fixture.catalog={byId:{A:{cwd:cwdA},B:{cwd:cwdB}}};fixture.ui.probe(uri,header);
      const el=document.querySelector('[data-dockkit-content="A-probe"] [data-document-preview]');
      return {uri:el.dataset.textpreviewUrl,header:el.querySelector(':scope > .dhJKeW_header > span[data-textpreview-path][data-path-label]').getAttribute('title')};
    },{uri,header,cwdA,cwdB});
    assert.deepEqual(actual,{uri,header:header??null});
    const v=fileCase('Probe quote','Privacy note',loc);
    const text=plainRow('A-probe',1);
    log('provenance-input:'+name,{...actual,cwdA,cwdB,expected:loc??null});
    await probeRange(p,name,point(text),point(text,11),v);await save(p,name,v);
  }
  const uri=prefix+'A/x%20y/a%20%26%20%3Cq%3E%20%60%20%40%20%25%20%23%20%3F%20%E9%9B%AA.txt';
  const label='x y/a & <q> ` @ % # ? 雪.txt';
  const enc=await openFile(p,'encoded',uri,'text','a & <q> ` @ % # ? 雪.txt');
  const v=fileCase('Probe quote','Retain <note> & @raw',pathLabel('text',label,1),'x y/a & <q> ` %40 %25 # ? 雪.txt:1');
  await probeRange(p,'real producer with reserved characters',point(plainRow(enc,1)),point(plainRow(enc,1),11),v);
  await save(p,'real producer with reserved characters',v);
  const project=await openFile(p,'projector',prefix+'A/%40label%20/skill','text','skill');
  await p.locator(plainRow(project,1)).evaluate(el=>el.dataset.textpreviewLine='unreliable');
  const projectCase=fileCase('Probe quote','Note /skill @untouched',pathLabel('text','@label /skill'),'%40label%20/skill');
  await probeRange(p,'inert projector location',point(plainRow(project,'unreliable')),point(plainRow(project,'unreliable'),11),projectCase);
  const {sent}=await save(p,'inert projector location',projectCase);
  const actual=sent.split('\n')[3], unescaped='Source: @label /skill';
  assert.equal(actual,'Source: %40label%20/skill');assert.equal(decodeURIComponent(actual),unescaped);
  await p.evaluate(([a,b])=>fixture.renderProjection(a,b),[actual,unescaped]);
  const projection=await p.locator('#projection').evaluate(el=>{
    const format=id=>{const root=el.querySelector(id);return {text:root.textContent,interactive:[...root.querySelectorAll('a,button,[role=link]')].map(el=>el.tagName),chips:[...root.querySelectorAll('[data-ref-chip]')].map(el=>[el.dataset.refChip,el.title])};};
    return {escaped:format('#escaped'),unescaped:format('#unescaped'),callbacks:fixture.ui.refs};
  });
  assert.deepEqual(projection,{escaped:{text:actual,interactive:[],chips:[]},unescaped:{text:'Source: label /skill',interactive:['BUTTON'],chips:[['session','@label'],['skill','/skill']]},callbacks:[]});
  log('real-projectUserText',projection);
});

async function demote(p,tag,prior) {
  const result=await p.evaluate(()=>{
    const disposed=fixture.closeReview(), now=fixture.sessions.A.read();
    return {disposed,now,writes:fixture.sessions.A.writes,ui:document.querySelectorAll('[data-inline-comments-ui],[data-dockkit-surface],[data-fixture-chip]').length};
  });
  assert.equal(result.now.draft,prior.A.draft);
  assert.deepEqual(result.now.occurrences,prior.A.occurrences.filter(c=>c.source!==own));
  assert.deepEqual(result.now.attachments,prior.A.attachments);assert.deepEqual(result.disposed.B,['B general feedback']);
  assert.deepEqual([result.disposed.roots,result.disposed.slots,result.disposed.sources,result.disposed.sends,result.ui],[0,0,0,0,0]);
  const targets=refs(prior.A).reverse();
  assert.deepEqual(result.writes.slice(prior.A.writes.length).map(w=>[w.kind,w.value,w.targets,w.accepted,w.span.end-w.span.start]),targets.map(c=>['text',c.ref,[c.occurrenceId],true,1]));
  log('demote:'+tag,{byteHash:sha(result.now.draft),removedNative:targets.map(c=>c.occurrenceId),foreign:result.now.occurrences.map(o=>o.ref),ui:result.ui,attachments:result.now.attachments});
  return result.disposed.A;
}
async function reload(p,tag,seed,expected,wantedRefs) {
  await p.reload();await p.evaluate(A=>fixture.installReview({A}),seed);
  await p.waitForFunction(({own,n})=>fixture.sessions.A.read().occurrences.filter(o=>o.source===own).length===n,{own,n:wantedRefs.length});
  await settle(p);await noCommentPanel(p);
  const actual=await state(p), raw=await p.evaluate(()=>fixture.rawBeforeEffects);
  assert.equal(raw.draft,partsText(seed));assert.equal(actual.A.draft,expected);assert.deepEqual(refs(actual.A).map(o=>o.ref),wantedRefs);
  assert.deepEqual(actual.A.attachments,['attachment:A']);assert.deepEqual(actual.B,{draft:'B general feedback',occurrences:[],draftRev:10,phase:'plain',attachments:['attachment:B'],writes:[]});
  assert.deepEqual(actual.sends,[]);
  for(const c of refs(actual.A))assert.equal(c.ref,c.clipboardText);
  log('reload:'+tag,{rawHash:sha(raw.draft),draftHash:sha(actual.A.draft),pairs:refPairs(actual.A),nativeWrites:actual.A.writes.map(w=>[w.kind,w.span,w.accepted])});
  return actual;
}

test('UC-011 two equal quotes retain distinct origins through close, save, reload and targeted edit',async t=>{
  const p=page;await fresh(p,t,{A:['General 🧭: ',foreign,' / beside.']});
  const start=await state(p);
  const id=await openFile(p,'steps',prefix+'A/src/steps.ts','code','steps.ts');
  const a=fileCase('alpha','First note',pathLabel('code','src/steps.ts',2));
  const b=fileCase('alpha','Second note',pathLabel('code','other/steps.ts',2));
  await gesture(p,'first file before switch',codeQuote(id,2,6,11,'alpha'),a.loc);
  // Host-shaped file switch while the plugin editor (top layer) is open, not a forced click through its scrim.
  await p.evaluate(()=>{fixture.ui.open('A','other');fixture.ui.close('A','steps');});
  assert.equal(await p.locator(owner(id)).count(),0);assert.equal(await p.locator(owner('A-other')).isVisible(),true);
  await editor(p,'first file closed while editing',a.quote,a.loc);
  const one=(await save(p,'first file closed while editing',a)).chip;
  await gesture(p,'distinct second file same quote',codeQuote('A-other',2,6,11,'alpha'),b.loc);
  const two=(await save(p,'distinct second file same quote',b)).chip;
  const before=await state(p);assert.equal(before.A.draft,start.A.draft+one.ref+' '+two.ref+' ');assert.deepEqual(before.A.occurrences[0],foreignWithOffset(start));
  assert.deepEqual(before.A.attachments,start.A.attachments);
  const expected=before.A.draft, expectedRefs=[one.ref,two.ref], expectedPairs=refPairs(before.A);
  let previous=before;
  for(const n of [1,2]) {
    const raw=await demote(p,'same-quote '+n,previous);
    previous=await reload(p,'same-quote '+n,raw,expected,expectedRefs);
    assert.deepEqual(refPairs(previous.A),expectedPairs);assert.equal(await p.locator(owner(id)).count(),0);
  }
  await p.evaluate(()=>fixture.ui.open('A','other'));
  const first=refs(previous.A)[0],second=refs(previous.A)[1];
  const edited=await edit(p,'original source with other selected',first,a,'Revision to first only');
  await reopen(p,'first reopen after editing',edited,{...a,note:'Revision to first only'});await cancel(p);
  await reopen(p,'second reopen after first edit',second,b);await cancel(p);
  assert.deepEqual(await serialized(p,second.ref),{clipboard:second.ref,sent:sentFor(b)});await noCommentPanel(p);
});
function foreignWithOffset(s){return s.A.occurrences.find(c=>c.source===foreign.source);}

test('UC-012 mixed literal drafts, exact legacy and canonical v2 edit, invalid/aborted and demotion',async t=>{
  const p=page;
  const rawA='<dsh-response-comment version="1" id="legacy-raw-a" session-id="A" message-id="A-message" seq="12.125">\r\n<quote>雪\rsolo\r\n\t&lt;q&gt;</quote>\n<comment>Keep &amp;lt;\nnext</comment>\n</dsh-response-comment>';
  const rawS='<dsh-sidebar-comment version="1" id="legacy-raw-s" session-id="A">\n<quote> x\rsolo\r\n\t🌱 &amp; </quote>\n<comment>Look\t&gt;\nnext</comment>\n</dsh-sidebar-comment>';
  const compactA='<dsh-response-comment version="1" id="legacy-raw-a" session-id="A" message-id="A-message" seq="12.125"><quote>雪&#13;solo&#13;&#10;&#9;&lt;q&gt;</quote><comment>Keep &amp;lt;&#10;next</comment></dsh-response-comment>';
  const compactS='<dsh-sidebar-comment version="1" id="legacy-raw-s" session-id="A"><quote> x&#13;solo&#13;&#10;&#9;🌱 &amp; </quote><comment>Look&#9;&gt;&#10;next</comment></dsh-sidebar-comment>';
  const extraA='<dsh-response-comment version="1" id="already-a" session-id="A" message-id="m&amp;2" seq="2.125"><quote>Done &amp; ready</quote><comment>No migration</comment></dsh-response-comment>';
  const extraS='<dsh-sidebar-comment version="1" id="already-s" session-id="A"><quote>Other quote</quote><comment>Generic note</comment></dsh-sidebar-comment>';
  const v2='<dsh-sidebar-comment version="2" id="literal-location" session-id="A"><source renderer="code" file-kind="workspace-relative" first-line="4" last-line="6">src/雪% &amp; &lt;q&gt;.ts</source><quote>  alpha&#10;&#9;@label</quote><comment>Initial &amp; note</comment></dsh-sidebar-comment>';
  const invalid=[v2.replace('version="2"','version="8"'),v2.replace('src/','bad&#13;&#10;/'),v2.replace('src/','bad\u2028/'),v2.replace('src/','bad\u202e/'),v2.replace('src/','/private/'),v2.replace('last-line="6"','last-line="3"'),v2.replace('&amp;','&unknown;')];
  const parts=['Keep 🧭\n',foreign,':',rawA,'!\n\n',rawS,'?',extraA,' / ',extraS,' / ',v2,' ',invalid.join(' and '),' End'];
  const raw=partsText(parts), expected=partsText(parts.map(c=>c===rawA?compactA:c===rawS?compactS:c));
  const wanted=[compactA,compactS,extraA,extraS,v2];
  await fresh(p,t,{A:parts});await p.waitForFunction(()=>fixture.sessions.A.read().occurrences.length===6);
  let cycle=await state(p);const first=await p.evaluate(()=>fixture.rawBeforeEffects);
  assert.equal(first.draft,raw);assert.equal(cycle.A.draft,expected);assert.deepEqual(refs(cycle.A).map(o=>o.ref),wanted);
  const expectedPairs=refPairs(cycle.A), restored=cycle.A.writes.filter(w=>w.kind==='reference');assert.equal(restored.length,5);
  assert.deepEqual(restored.map(w=>[w.target,w.value.ref,w.accepted]),[[v2,v2,true],[extraS,extraS,true],[extraA,extraA,true],[rawS,compactS,true],[rawA,compactA,true]]);
  for(const w of restored){assert.equal(w.span.end-w.span.start,w.target.length);assert.equal(w.beforeRev,w.span.draftRev);}
  log('legacy-first-guard',{raw:sha(raw),compact:sha(expected),spans:restored.map(w=>[w.span,w.target,w.value.ref]),invalidRaw:invalid.length});
  for(const n of [1,2]) {
    const seed=await demote(p,'legacy '+n,cycle);
    cycle=await reload(p,'legacy '+n,seed,expected,wanted);
    assert.deepEqual(refPairs(cycle.A),expectedPairs);
  }
  assert.equal(await p.locator('[data-rightbar-col] [data-document-preview]').count(),0,'serialization without sidebar');
  const a=assistantCase('雪\rsolo\r\n\t<q>','Keep &lt;\nnext');
  const s=fileCase(' x\rsolo\r\n\t🌱 & ','Look\t>\nnext');
  const known=fileCase('  alpha\n\t@label','Initial & note',pathLabel('code','src/雪% & <q>.ts',4,6),'src/雪%25 & <q>.ts:4-6');
  const exact=[
    '\n\n### Comment on selected assistant text\nSource: message A-message, sequence 12.125\n\n> 雪\rsolo\n> \t<q>\n\nMy comment:\nKeep &lt;\nnext\n\n',
    '\n\n### Comment on selected sidebar text\n\n>  x\n> solo\n> \t🌱 & \n\nMy comment:\nLook\t>\nnext\n\n',
    '\n\n### Comment on selected assistant text\nSource: message m&2, sequence 2.125\n\n> Done & ready\n\nMy comment:\nNo migration\n\n',
    '\n\n### Comment on selected sidebar text\n\n> Other quote\n\nMy comment:\nGeneric note\n\n',
    '\n\n### Comment on selected sidebar text\nSource: src/雪%25 & <q>.ts:4-6\n\n>   alpha\n> \t@label\n\nMy comment:\nInitial & note\n\n',
  ];
  for(const [i,ref] of wanted.entries()) assert.deepEqual(await serialized(p,ref),{clipboard:ref,sent:exact[i]});
  assert.equal((await serialized(p,rawA)).sent,exact[0]);assert.equal((await serialized(p,rawS)).sent,exact[1]);
  for(const ref of invalid) {
    assert.equal(await p.evaluate(ref=>fixture.source.codec.clipboardText(ref),ref),ref);
    assert.ok((await state(p)).A.draft.includes(ref));
    assert.equal(await p.evaluate(ref=>fixture.source.openReference({sessionId:'A'},{ref}),ref),false);
    await assert.rejects(serialized(p,ref),/Invalid inline comment reference/);
  }
  for(const ref of [v2,invalid[0]]) await assert.rejects(p.evaluate(ref=>fixture.source.codec.serialize(ref,AbortSignal.abort()),ref),/AbortError/);
  log('legacy-serialization',{literalSendBytes:exact,invalidUnpromoted:invalid,abortedValidAndInvalid:true});
  await reopen(p,'legacy assistant exact editor',refs(cycle.A)[0],a);await cancel(p);
  await edit(p,'legacy sidebar edit remains v1',refs(cycle.A)[1],s,'Edited legacy <note>');
  await edit(p,'literal v2 note-only delta',refs((await state(p)).A).at(-1),known,'Updated & note\n<last>');
  await demote(p,'mixed final',await state(p));
});

// Current float remains eligible even with the host panel aria-hidden due to dock collapse.
test('UC-013 visible current float, stale/hidden/mixed navigation refusal and assistant parity',async t=>{
  const p=page;await fresh(p,t,{A:['Keep A'],B:['B general feedback']});
  const id=await openFile(p,'markdown',prefix+'A/docs/review.md','markdown','review.md');
  await p.evaluate(()=>{fixture.ui.switch('B');fixture.ui.float('B');fixture.ui.switch('A');fixture.ui.float('A');fixture.ui.expand('A',false);});
  p.reviewFloat=true;
  const start=await state(p), loc=pathLabel('markdown','float.md');
  const float='A-floating', v=fileCase(mdText,'Float A only',loc);
  assert.equal(await p.locator(owner(float)).getAttribute('data-textpreview-url'),prefix+'A/floating/float.md');
  assert.deepEqual(await p.locator(owner(float)).evaluate(el=>[el.closest('[data-sidebar-right-panel]').getAttribute('aria-hidden'),!!el.closest('[data-dockkit-float]')]),['true',true]);
  await gesture(p,'current float with collapsed dock',mdQuote(float),loc);await image(p,'UC-013-float');await save(p,'current float with collapsed dock',v);
  const frozen=await state(p);assert.deepEqual(frozen.B,start.B);assert.equal(refs(frozen.A).length,1);
  const no=async(tag,sel,end=sel)=>{
    await clear(p);await settle(p);
    const receipt=await p.evaluate(([a,b])=>{
      const from=document.querySelector(a),to=document.querySelector(b);
      if(!from||!to)throw Error(`Missing negative surface ${a} / ${b}`);
      const r=document.createRange();r.setStart(from,0);r.setEnd(to,to.childNodes.length);
      const s=getSelection();s.removeAllRanges();s.addRange(r);
      return {range:r.toString(),collapsed:!r.toString(),owner:from.closest('[data-sidebar-right-tab]')?.dataset.sidebarRightTab??null};
    },[sel,end]);
    assert.ok(receipt.range&&!receipt.collapsed,tag+' must install a non-empty native range');log('negative-native:'+tag,receipt);await reject(p,tag,frozen);
  };
  await no('hidden collapsed dock',heading(id));
  assert.deepEqual(await p.locator(tab('B-floating')).evaluate(el=>[el.inert,el.closest('.P3OORG_session').hidden]),[true,true]);
  await no('retained B float',heading('B-floating'));
  await no('current float preview chrome',`${owner(float)} .dhJKeW_header span`);
  await no('left-hand session name','#left-label');
  await no('mixed assistant to float','#done-A',heading(float));
  await p.evaluate(()=>{fixture.ui.expand('A',true);fixture.ui.tab('A','files');});
  await no('Files row',`${tab('A-files')} [data-review-open="steps"] span`);
  await no('running assistant','#running-A');await no('reasoning assistant','#reasoning-A');
  await p.evaluate(()=>fixture.ui.tab('A','markdown'));
  for(const change of ['replace','switch']) {
    await drag(p,'before '+change,mdQuote(id));await button(p).waitFor({state:'visible'});
    const attempt=await p.evaluate(({change,id})=>{
      const action=document.querySelector('.dic-selection button'), prior=document.querySelector('section[data-dockkit-content="'+id+'"] [data-document-preview]');
      if(change==='replace')fixture.ui.replace(id);else fixture.ui.switch('B');
      action.click();
      return {oldOwnerConnected:prior.isConnected,current:fixture.ui.active};
    },{change,id});
    if(change==='replace')assert.deepEqual(attempt,{oldOwnerConnected:false,current:'A'});else assert.equal(attempt.current,'B');
    log('stale-before-add:'+change,attempt);await reject(p,change+' before Add',frozen);
    await p.evaluate(()=>fixture.ui.switch('A'));await reject(p,'no resurrection after '+change,frozen);
  }
  await gesture(p,'before session switch in editor',mdQuote(id),pathLabel('markdown','review.md'));
  await dialog(p).getByRole('textbox').fill('Do not cross sessions');
  await p.evaluate(()=>{const stale=document.querySelector('[role=dialog] .dic-primary');fixture.ui.switch('B');stale.click();});
  await reject(p,'session switch with editor active and stale Save',frozen);
  await p.evaluate(()=>fixture.ui.switch('A'));await reject(p,'no resurrected editor',frozen);
  const assistant=assistantCase('Finished assistant passage.','Old assistant note');
  await gesture(p,'completed assistant v1',{id:null,expected:assistant.quote,from:['#done-A',0],to:['#done-A',27]},undefined);
  const a=(await save(p,'completed assistant v1',assistant)).chip;
  await edit(p,'assistant v1 still editable',a,assistant,'Assistant revision');
  await noCommentPanel(p);assert.deepEqual((await state(p)).sends,[]);
  p.reviewFloat=false;
});
