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
const dump=async(label)=>log(label, JSON.stringify(await page.evaluate(()=>{
  const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0;};
  const tabs=[...document.querySelectorAll('[role="tab"]')].map(t=>({text:(t.innerText||'').trim().slice(0,60),selected:t.getAttribute('aria-selected'),visible:vis(t),parentAttrs:[...t.parentElement.attributes].map(a=>`${a.name}=${a.value.slice(0,60)}`),side:t.closest('[data-sidebar-right-panel],[data-sidebar-right],[data-rightbar-col],[data-dockkit-pane],[data-dockkit-float]')?'right-sidebar':(t.closest('[data-chat-flow-kind]')?'chat':'main')}));
  const buttons=['Open right sidebar','Collapse right sidebar','Collapse sidebar'].map(aria=>{const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')===aria);return {aria,count:[...document.querySelectorAll('button')].filter(x=>x.getAttribute('aria-label')===aria).length,visible:b?vis(b):null,disabled:b?b.disabled:null};});
  const fileEntries=[...document.querySelectorAll('[data-files-entry]')].slice(0,20).map(e=>({entry:e.getAttribute('data-files-entry'),path:e.getAttribute('data-files-path'),text:(e.innerText||'').trim().slice(0,80),tag:e.tagName}));
  const fixtureText=[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&(e.textContent||'').includes('dsh-int005-live-fixtures-reviewerL-20261219')).slice(0,10).map(e=>({tag:e.tagName,cls:(e.className&&e.className.toString().slice(0,80))||'',text:(e.textContent||'').slice(0,120),visible:vis(e)}));
  const mainTexts=[...document.querySelectorAll('[role="tabpanel"]')].map(p=>({text:(p.innerText||'').slice(0,300),visible:vis(p),attrs:[...p.attributes].map(a=>`${a.name}=${a.value.slice(0,60)}`)}));
  return {tabs,buttons,fileEntries,fixtureText,mainTexts};
})));
await dump('STATE initial');
// click the conversation Files tab
const filesTab=page.locator('[role="tab"]').filter({hasText:/^Files$/}).first();
if(await filesTab.count()){await filesTab.click();await page.waitForTimeout(1200);await dump('STATE after conversation Files tab');}
// Open right sidebar if visible
const open=page.locator('button[aria-label="Open right sidebar"]');
log('open visible count', await open.count(), 'first visible', await open.first().isVisible().catch(()=>false));
if(await open.count() && await open.first().isVisible()){await open.first().click();await page.waitForTimeout(1000);await dump('STATE after Open right sidebar');}
// Click Start tab if visible (any role=tab with Start)
const startTabs=page.locator('[role="tab"]').filter({hasText:/^Start$/});
log('start tab count', await startTabs.count());
for(let i=0;i<await startTabs.count();i++){if(await startTabs.nth(i).isVisible()){await startTabs.nth(i).click();await page.waitForTimeout(800);await dump(`STATE after Start tab ${i}`);}}
// Look for Workspace files entry
const ws=page.locator('button, [role="button"]').filter({hasText:/Workspace files/});
log('workspace files entries', await ws.count());
for(let i=0;i<await ws.count();i++){if(await ws.nth(i).isVisible()){await ws.nth(i).click();await page.waitForTimeout(1000);await dump('STATE after Workspace files click');break;}}
// Re-dump after any interactions
await dump('STATE final');
await browser.close();
