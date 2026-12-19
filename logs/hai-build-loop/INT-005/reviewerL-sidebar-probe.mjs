import { chromium } from '/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments/.hai/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
const HOST='http://127.0.0.1:52233';
const cookieFile=readFileSync('/tmp/opencode/dsh-int004-live/cookie.txt','utf8').trim();
const eq=cookieFile.indexOf('='); const cookie={name:cookieFile.slice(0,eq),value:cookieFile.slice(eq+1),domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Strict'};
const SESSION='session-7af8cc8d-5601-4ace-bcd6-86e0d81f47e6';
const log=(...a)=>console.log(new Date().toISOString(),...a);
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,args:['--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:1500,height:1000},permissions:['clipboard-read','clipboard-write']});
await context.addCookies([cookie]);
const page=await context.newPage();
await page.goto(`${HOST}/`,{waitUntil:'domcontentloaded',timeout:60000}); await page.waitForTimeout(3000);
const notice=page.getByRole('button',{name:/^Continue$/}); if(await notice.count()){await notice.first().click();await page.waitForTimeout(300);}
await page.locator('button[aria-label="Choose workspace"]').first().waitFor({state:'visible',timeout:30000});
const chooser=page.locator('button[aria-label="Choose workspace"]').first();
if((await chooser.innerText().catch(()=>'')).trim()!=='dsh_plugins'){await chooser.click();await page.waitForTimeout(350);await page.getByRole('menuitem',{name:'dsh_plugins',exact:true}).first().click();await page.waitForTimeout(1200);}
const row=page.locator(`[role="treeitem"][data-row-key="session:${SESSION}"]`).first(); await row.waitFor({state:'visible',timeout:15000}); await row.click(); await page.waitForTimeout(1500);
const tabs=()=>page.evaluate(()=>[...document.querySelectorAll('[role="tab"]')].map(t=>({text:(t.innerText||'').trim().slice(0,80),selected:t.getAttribute('aria-selected'),aria:t.getAttribute('aria-label'),title:t.getAttribute('title'),cls:t.className.slice(0,80)})));
const fileEntries=()=>page.evaluate(()=>[...document.querySelectorAll('li[data-files-entry]')].slice(0,40).map(e=>({entry:e.getAttribute('data-files-entry'),path:e.getAttribute('data-files-path'),text:(e.innerText||'').trim().slice(0,100)})));
const buttonSummaries=()=>page.evaluate(()=>[...document.querySelectorAll('button')].map(b=>({aria:b.getAttribute('aria-label'),title:b.getAttribute('title'),text:(b.innerText||'').trim().slice(0,40),cls:(b.getAttribute('class')||'').slice(0,60)})).filter(b=>/file|start|sidebar|workspace|tab|close|collapse|open/i.test(`${b.aria||''} ${b.title||''} ${b.text||''}`)).slice(0,80));
log('TABS initial', JSON.stringify(await tabs()));
log('FILES initial', JSON.stringify(await fileEntries()));
log('BUTTONS initial', JSON.stringify(await buttonSummaries()));
const chips=await page.evaluate(()=>[...document.querySelectorAll('[data-chat-flow-kind="assistant-step"] button[class*="_fileMention_"]')].map(b=>({cls:b.getAttribute('class'),text:b.innerText,rect:b.getBoundingClientRect().toJSON(),userSelect:getComputedStyle(b).userSelect,pointerEvents:getComputedStyle(b).pointerEvents,parentTag:b.parentElement?.tagName,parentRect:b.parentElement?.getBoundingClientRect().toJSON()})));
log('CHIPS', JSON.stringify(chips));
const points=await page.evaluate(()=>{
  const row=document.querySelector('[data-chat-flow-kind="assistant-step"]:has(.katex):has(code button)');
  if(!row) return {error:'no row'};
  const walker=document.createTreeWalker(row,NodeFilter.SHOW_TEXT); const nodes=[]; let n; while(walker.nextNode()){n=walker.currentNode; if(n.data.length) nodes.push(n);}
  const startIdx=nodes.findIndex(x=>x.data===' in ');
  const chip=[...row.querySelectorAll('button[class*="_fileLink_"]')].find(b=>!b.closest('code'));
  if(startIdx<0||!chip) return {error:'missing start/chip', texts:nodes.map(x=>x.data)};
  const startNode=nodes[startIdx]; const r1=document.createRange(); r1.setStart(startNode,1); r1.setEnd(startNode,2); const s=r1.getBoundingClientRect();
  const cw=document.createTreeWalker(chip,NodeFilter.SHOW_TEXT); let labelNode; let t; while(cw.nextNode()){t=cw.currentNode; if(t.data.trim()) labelNode=t;}
  const label=labelNode.data; const r2=document.createRange(); r2.setStart(labelNode,label.length-1); r2.setEnd(labelNode,label.length); const e=r2.getBoundingClientRect();
  return {start:{x:s.left+2,y:s.top+s.height/2},end:{x:e.right-2,y:e.top+e.height/2},label,startNode:startNode.data,chipRect:chip.getBoundingClientRect().toJSON()};
});
log('POINTS combined', JSON.stringify(points));
if(!points.error){
  await page.mouse.move(points.start.x,points.start.y); await page.mouse.down(); await page.waitForTimeout(100);
  for(let i=1;i<=30;i++){await page.mouse.move(points.start.x+(points.end.x-points.start.x)*i/30,points.start.y+(points.end.y-points.start.y)*i/30);await page.waitForTimeout(9);}
  await page.waitForTimeout(80); await page.mouse.up(); await page.waitForTimeout(700);
  const sel=await page.evaluate(()=>{const s=window.getSelection();return {text:s?s.toString():'',collapsed:s?s.isCollapsed:null,rangeCount:s?s.rangeCount:0};});
  const popup=await page.evaluate(()=>[...document.querySelectorAll('[data-inline-comments-ui][popover]')].map(e=>({open:e.matches(':popover-open'),text:(e.innerText||'').trim().slice(0,40)})));
  log('COMBINED selection', JSON.stringify(sel), 'popup', JSON.stringify(popup));
}
log('TABS after combined drag', JSON.stringify(await tabs()));
log('FILES after combined drag', JSON.stringify(await fileEntries()));
// Try opening right sidebar / Files tool states.
const filesTabLoc=page.locator('[role="tab"]').filter({hasText:/^Files$/}).first();
if(await filesTabLoc.count()){await filesTabLoc.click(); await page.waitForTimeout(800); log('TABS after Files tab click', JSON.stringify(await tabs())); log('FILES after Files tab click', JSON.stringify(await fileEntries()));}
const collapse=page.locator('button[aria-label="Collapse right sidebar"]');
log('collapse count', await collapse.count());
if(await collapse.count()){await collapse.first().click(); await page.waitForTimeout(500); log('TABS after collapse', JSON.stringify(await tabs())); log('FILES after collapse', JSON.stringify(await fileEntries()));}
const open=page.locator('button[aria-label="Open right sidebar"]');
log('open count', await open.count());
if(await open.count()){await open.first().click(); await page.waitForTimeout(700); log('TABS after reopen', JSON.stringify(await tabs())); log('FILES after reopen', JSON.stringify(await fileEntries())); log('BUTTONS after reopen', JSON.stringify(await buttonSummaries()));}
await browser.close();
