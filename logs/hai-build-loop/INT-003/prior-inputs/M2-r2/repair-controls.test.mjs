import assert from 'node:assert/strict';
import test from 'node:test';
import '../headless.mjs';
import {chromium} from '../../../.hai/node_modules/playwright/index.mjs';
import {start} from '../M2-r1/fixture.mjs';
import {button,dialog,drag,entered,fresh,gestures,log,mp,openFile,reject,saveNew,selection,settle,state} from '../M2-r1/oracle.mjs';

// A real row click, with no selection mutation between hiding the occurrence and reopening it.
async function reopen(p, initial, sticky) {
  await openFile(p,'md'); const q=gestures.md(); await drag(p,'pre-reopen',q); await button(p).waitFor();
  await p.evaluate(()=>fixture.ui.tab('A','files')); await reject(p,'document hidden',initial); const hidden=await selection(p);
  await openFile(p,'md'); const shown=await selection(p); await reject(p,'real Files reopen with no new selection',initial);
  log('retained-range',{hidden:[hidden.rangeText,hidden.visibleText,hidden.rect?.width],shown:[shown.rangeText,shown.visibleText,shown.rect?.width],add:0,writes:0});
  if (sticky) {
    assert.deepEqual([hidden.rangeText,hidden.visibleText,hidden.rect.width,shown.visibleText],[q.expected,'',0,q.expected]);
    assert.deepEqual(shown.anchor,hidden.anchor); assert.deepEqual(shown.focus,hidden.focus); assert.ok(shown.rect.width>0);
  }
  return q;
}
const topHit=loc=>loc.evaluate(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2),open=e.closest(':popover-open'); return {tag:hit?.tagName,hit:e.contains(hit),open:open?.getAttribute('popover'),owned:open?.hasAttribute('data-inline-comments-ui')};});

// Independent sentinels: a normal shell-overlay child *under* the real float, and a separate
// already-open host popover. The selection and editor must not elevate their parent or alter either.
function mountWitnesses() {
  const shell=document.querySelector('[data-shell-overlay]'),float=document.querySelector('section[data-dockkit-content="A-floating"]');
  const r=float.getBoundingClientRect(), ordinary=document.createElement('button'), other=document.createElement('div');
  ordinary.id='ordinary-host-overlay';ordinary.textContent='Host sibling';ordinary.style.cssText=`position:fixed;left:${r.right-65}px;top:${r.bottom-28}px;width:60px;height:22px;z-index:9999`;
  other.id='other-host-popover';other.popover='manual';other.textContent='Host popup';other.style.cssText='position:fixed;inset:12px 12px auto auto;margin:0';
  shell.append(ordinary,other);other.showPopover();
  const mutations=[];const mo=new MutationObserver(m=>mutations.push(...m.map(x=>[x.target.id||'shell',x.type,x.attributeName])));
  mo.observe(shell,{attributes:true});for(const el of [ordinary,other])mo.observe(el,{attributes:true,subtree:true,childList:true,characterData:true});
  window.witnessState=()=>{const d=ordinary.getBoundingClientRect(),stack=document.elementsFromPoint(d.x+d.width/2,d.y+d.height/2),fi=stack.findIndex(e=>e===float||float.contains(e)),oi=stack.indexOf(ordinary),panel=float.closest('[data-sidebar-right-panel]');return {shell:[shell.className,shell.getAttribute('style'),getComputedStyle(shell).zIndex,getComputedStyle(shell).pointerEvents],ordinary:[ordinary.outerHTML,fi>=0&&oi>fi],other:[other.outerHTML,other.matches(':popover-open')],panel:[panel.getAttribute('aria-hidden'),panel.hasAttribute('data-sidebar-right-open'),float.closest('[data-rightbar-col]').getBoundingClientRect().width],mutations:[...mutations]};};
  window.clearWitnesses=()=>{mo.disconnect();other.remove();ordinary.remove();};
}

test('R2: Files reopen, repeat pointer selection, and plugin-only top layer',async t=>{
  const p=await start(t);
  for(const reverse of [false,true]) await t.test('same text after reopening, '+(reverse?'backward':'forward')+' pointer drag',async sub=>{
    await fresh(p,sub);const initial=await state(p),q=await reopen(p,initial,true);
    const next=reverse?{...q,from:q.to,to:q.from,reverse:true}:q;
    const selected=await drag(p,'genuine repeat '+(reverse?'backward':'forward'),next);
    await entered(p,next,selected);await saveNew(p,next,'Fresh '+(reverse?'backward':'forward'));
  });
  await t.test('collapsed float: unforced Add, editable textbox and Save above float; unrelated shell overlays unchanged',async sub=>{
    p.reviewFloat=true;sub.after(()=>{p.reviewFloat=false;});await fresh(p,sub);await openFile(p,'md');
    await p.evaluate(()=>{fixture.ui.float('A');fixture.ui.expand('A',false);});await settle(p);await p.evaluate(mountWitnesses);await settle(p);
    sub.after(()=>p.evaluate(()=>window.clearWitnesses?.()));
    const witness=()=>p.evaluate(()=>witnessState()),base=await witness();assert.deepEqual(base.shell.slice(2),['20','none']);assert.ok(base.ordinary[1]&&base.other[1]);assert.deepEqual(base.panel,['true',false,0]);assert.deepEqual(base.mutations,[]);
    const q=gestures.md('A-floating'),sel=await drag(p,'top-layer float',q);await button(p).waitFor();
    const add=await topHit(button(p));assert.deepEqual([add.hit,add.open,add.owned],[true,'manual',true]);assert.deepEqual(await witness(),base);
    const d=await entered(p,q,sel),box=d.getByRole('textbox'),save=d.getByRole('button',{name:'Add comment'}),editor=await topHit(box),note='Float with host overlays';
    assert.deepEqual(editor,{tag:'TEXTAREA',hit:true,open:'manual',owned:true});await box.click();await box.pressSequentially(note);assert.equal(await box.inputValue(),note);
    const submit=await topHit(save);assert.deepEqual(submit,{tag:'BUTTON',hit:true,open:'manual',owned:true});assert.deepEqual(await witness(),base);
    await saveNew(p,q,note);assert.deepEqual(await witness(),base);assert.equal(await p.locator('[data-inline-comments-ui]:popover-open').count(),0);
    log('layer-control',{add,editor,save:submit,ordinaryRemainsBelowFloat:base.ordinary[1],otherPopoverStillOpen:base.other[1],shell:base.shell,closedPanel:base.panel,foreignMutations:base.mutations,afterSaveOwnedOpen:0});
  });
});

test('R2: keyboard-only backward extension after normal Files reopen',async t=>{
  // Set only the isolated browser accessibility option. The preloaded launch shim still forces and attests headless.
  const launch=chromium.launch;chromium.launch=options=>{chromium.launch=launch;return launch({...options,headless:true,args:[...options.args,'--enable-caret-browsing']});};
  const p=await start(t),cdp=await p.context().browser().newBrowserCDPSession();const args=(await cdp.send('Browser.getBrowserCommandLine')).arguments;await cdp.detach();assert.ok(args.includes('--enable-caret-browsing'));
  await t.test('native click places a caret; thirteen trusted Shift+Left keys produce exactly second phrase and save to A',async sub=>{
    await fresh(p,sub);const initial=await state(p),q=await reopen(p,initial,false);
    await p.locator('#neutral').click();const point=await p.locator(mp('A-md')).first().evaluate(p=>{const r=document.createRange();r.setStart(p.lastChild,6);r.setEnd(p.lastChild,7);assertLastChar(r.toString());function assertLastChar(s){if(s!=='e')throw Error('Expected last glyph of phrase');}const b=r.getBoundingClientRect();return [b.right-.2,b.y+b.height/2];});
    await p.mouse.click(...point);await settle(p);const caret=await selection(p);assert.equal(caret.collapsed,true);assert.equal(caret.focus.lineOffset,20);assert.equal(await button(p).count(),0);
    await p.evaluate(()=>{window.keyReceipt=[];document.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')keyReceipt.push([e.key,e.shiftKey,e.isTrusted]);},true);});
    await p.keyboard.down('Shift');for(let i=0;i<q.expected.length;i++)await p.keyboard.press('ArrowLeft');await p.keyboard.up('Shift');await settle(p);
    const s=await selection(p),keys=await p.evaluate(()=>keyReceipt);const expected=Array.from(q.expected,()=>['ArrowLeft',true,true]);assert.deepEqual(keys,expected);
    log('keyboard-control',{keys:keys.length,trusted:keys.every(k=>k[2]),caretOffset:caret.focus.lineOffset,expected:q.expected,actual:s.visibleText,anchor:s.anchor,focus:s.focus,direction:s.direction});
    assert.deepEqual([s.ranges,s.collapsed,s.direction,s.visibleText,s.anchor.owner,s.focus.owner,s.anchor.lineOffset,s.focus.lineOffset],[1,false,'backward',q.expected,q.id,q.id,20,7]);assert.ok(s.rect.width>0&&s.rect.height>0);assert.deepEqual(await state(p),initial);
    await entered(p,q,s);await saveNew(p,q,'Fresh keyboard');
  });
});
