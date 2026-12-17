import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {build} from '../../../node_modules/esbuild/lib/main.js';
import {chromium} from '../../../.hai/node_modules/playwright/index.mjs';
import {pinnedUI,plainRenderer,peerStyles,assets,peers} from './peer-source.mjs';
import {pinnedFixtureSource,pinnedHashes} from '../INT-002-pinned-fixture/pinned-source.mjs';
const W=fileURLToPath(new URL('../../../',import.meta.url));
const base=fileURLToPath(new URL('./',import.meta.url));
const dep=resolve(base,'../M1-r1/fixture-deps/node_modules');
export const expectedSha='2a1152b22f2eb35ce7dfafac03056bc7e9dcce5697e12053ea5a30507c8ce7aa';
const origin='https://int002-review.invalid';
const main=s=>`<div data-fixture-session="${s}" ${s==='B'?'hidden':''}><div data-conversation-content data-conversation-session="${s}" data-conversation-region="chat"><div data-conversation-scroll><section data-chat-flow-kind="assistant-step" data-chat-node-key="${s}-done"><p id="done-${s}">Finished assistant passage.</p></section><section data-chat-flow-kind="assistant-step" data-chat-node-key="${s}-running"><p id="running-${s}">Streaming assistant passage.</p></section><section data-chat-flow-kind="assistant-step" data-chat-node-key="${s}-done"><div data-chat-group-part="reasoning"><p id="reasoning-${s}">Private reasoning passage.</p></div></section><div data-composer-seat data-conversation-region="composer"><div id="dock-${s}"></div><textarea aria-label="Composer ${s}"></textarea></div></div></div></div>`;
const markup=css=>`<!doctype html><html lang="en"><meta charset="utf-8"><link rel="icon" href="data:,"><title>M2 isolated review</title><style>${css}\n:root{--review-right:760px;--dsw-font-family:system-ui;--dsw-font-mono:monospace;--dsw-font-markdown-code-block:16px/23px monospace;--dsw-alias-bg-base:#fff;--dsw-alias-bg-overlay:#fff;--dsw-alias-label-primary:#132039;--dsw-alias-brand-primary:#14556e;--dsw-alias-label-secondary:#30455d}body{margin:0;font:16px/1.45 system-ui}#frame{display:grid;grid-template-columns:155px minmax(0,1fr) var(--review-right);height:100vh;position:relative;overflow:hidden}#frame[data-collapsed]{grid-template-columns:155px minmax(0,1fr) 0}main,aside{min-width:0;padding:12px}main{padding-top:54px}button,textarea{font:inherit}main textarea{max-width:100%}#left-label{font:inherit}aside [role=button]{cursor:pointer}</style>
<div id="frame" class="pI_x6G_frame"><aside class="pI_x6G_sidebarCol" aria-label="Project sessions"><p id="neutral">Project</p><div role="button" tabindex="0" aria-current="page"><span id="left-label">second phrase</span></div></aside><main class="pI_x6G_centerCol">${main('A')}${main('B')}<div id="imitation" data-document-preview="@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown"><div data-textpreview-body><div data-document-markdown><p>Choose <strong>second</strong> phrase now.</p></div></div></div></main><div class="pI_x6G_rightbarCol" data-rightbar-col></div><div class="pI_x6G_overlayLayer" data-shell-overlay></div></div>
<div id="projection"></div><script src="/host.js"></script><script src="/client.js"></script></html>`;
export async function start(t) {
  assert.equal(resolve(W),process.cwd());assert.equal(process.version,'v24.21.0');
  assert.equal(process.env.HAI_LEGACY_CLIENT,undefined);
  const plugin=readFileSync(resolve(W,'client.js'));
  assert.equal(createHash('sha256').update(plugin).digest('hex'),expectedSha);
  const sources={'review:pinned-ui':pinnedUI(),'review:pinned-plain':plainRenderer(),'review:pinned-int002':pinnedFixtureSource(process.env.DSH_PINNED??peers)};
  console.log('pinned-source-module',JSON.stringify({peers,pinnedHashes}));
  const output=(await build({entryPoints:[resolve(base,'review-host.jsx')],write:false,bundle:true,format:'iife',platform:'browser',target:'chrome120',nodePaths:[dep],define:{'process.env.NODE_ENV':'"production"','import.meta.url':JSON.stringify(origin+'/host.js')}, plugins:[{name:'pinned-review',setup(b){
    b.onResolve({filter:/^review:pinned-/},a=>({path:a.path,namespace:'isolated-peer'}));
    b.onLoad({filter:/.*/,namespace:'isolated-peer'},a=>({contents:sources[a.path],resolveDir:assets,loader:'js'}));
  }}]})).outputFiles[0].contents;
  const html=markup(peerStyles()+'\n'+readFileSync(resolve(base,'17-peer-frame.css'),'utf8'));
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-automation','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--force-webrtc-ip-handling-policy=disable_non_proxied_udp','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND']});
  let pid,profile,surfaceOnly=false;const baselineAX=new Set(),audit={requests:[],unexpected:[],failed:[],sockets:[],rtc:[],errors:[],console:[],matchedPeerAX:[]};
  let context;
  t.after(async()=>{await context?.close();await browser.close();const alive=pid&&spawnSync('/bin/ps',['-p',String(pid),'-o','pid=']).status===0;const profileExists=!!profile&&existsSync(profile);console.log('cleanup',JSON.stringify({pid,alive,profileExists,...audit}));assert.equal(alive,false);assert.equal(profileExists,false);for(const k of ['unexpected','failed','sockets','rtc','errors','console'])assert.deepEqual(audit[k],[],k);});
  const cdp=await browser.newBrowserCDPSession();pid=(await cdp.send('SystemInfo.getProcessInfo')).processInfo.find(p=>p.type==='browser').id;
  const args=(await cdp.send('Browser.getBrowserCommandLine')).arguments,headlessFlag=args.find(a=>a==='--headless'||a==='--headless=new');assert.ok(headlessFlag,'CDP must attest an actual headless Chrome process');console.log('M2 fixture actual CDP mode:',headlessFlag);await cdp.detach();
  profile=args.find(a=>a.startsWith('--user-data-dir=')).slice(16);assert.ok(profile.includes('playwright_chromiumdev_profile'));assert.ok(existsSync(profile));
  context=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce',serviceWorkers:'block',offline:true});
  await context.exposeBinding('reportReviewerRtc',(_source,name)=>audit.rtc.push(name));
  await context.addInitScript(()=>{
    for (const name of ['RTCPeerConnection','webkitRTCPeerConnection']) Object.defineProperty(window,name,{configurable:false,value:function(){
      void window.reportReviewerRtc(name);throw new Error('WebRTC disabled for offline reviewer');
    }});
    window.addEventListener('unhandledrejection',event=>{throw event.reason;});
  });
  const routes=new Map([['/',['text/html; charset=utf-8',html]],['/host.js',['application/javascript; charset=utf-8',Buffer.from(output)]],['/client.js',['application/javascript; charset=utf-8',plugin]]]);
  await context.route('**/*',route=>{const req=route.request(),u=new URL(req.url()),a=req.method()==='GET'&&u.origin===origin&&!u.search&&routes.get(u.pathname);if(!a){audit.unexpected.push([req.method(),u.origin,u.pathname]);return route.abort('blockedbyclient');}audit.requests.push(u.pathname);return route.fulfill({status:200,contentType:a[0],body:a[1]});});
  await context.routeWebSocket('**/*',s=>{audit.sockets.push(new URL(s.url()).origin);s.close();});
  const page=await context.newPage();page.setDefaultTimeout(3500);
  page.on('pageerror',e=>{audit.errors.push(e.message);console.log('page-error',e.stack);});page.on('console',m=>{if(!['warning','error'].includes(m.type()))return;const msg=m.text();if(surfaceOnly && m.type()==='warning' && msg.startsWith('Blocked aria-hidden on an element because its descendant retained focus.') && msg.endsWith('Element with focus: <section._tabHost_6nhg2_162 _float_6nhg2_156>\nAncestor with aria-hidden: <div.P3OORG_panel>'))baselineAX.add(msg);else if(!surfaceOnly && page.reviewFloat && m.type()==='warning' && baselineAX.has(msg))audit.matchedPeerAX.push(msg);else audit.console.push({type:m.type(),msg});});page.on('requestfailed',r=>audit.failed.push([new URL(r.url()).pathname,r.failure()?.errorText]));
  await page.goto(origin+'/');await page.waitForFunction(()=>!!window.fixture?.plugin);
  console.log('environment',JSON.stringify({pid,chrome:browser.version(),node:process.version,playwright:JSON.parse(readFileSync(resolve(W,'.hai/node_modules/playwright/package.json'))).version,react:JSON.parse(readFileSync(resolve(dep,'react/package.json'))).version,sha256:createHash('sha256').update(plugin).digest('hex'),isolatedProfile:true,network:'offline; three intercepted assets only',servers:0}));
  // Control run: no plugin apply/slots/source/listeners. Ask Chrome for its AX tree with an actual
  // focused DockKit float under the peer's collapsed panel. Do not remove aria-hidden or hide a warning.
  surfaceOnly=true;
  await page.evaluate(()=>{fixture.installSurfaceOnly();fixture.ui.float('A');fixture.ui.expand('A',false);});
  const control=page.locator('section[data-dockkit-content="A-floating"] [data-document-markdown] strong');await control.click();
  const ax=await context.newCDPSession(page);await ax.send('Accessibility.enable');await ax.send('Accessibility.getFullAXTree');await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
  const hostOnly=await page.evaluate(()=>({slots:fixture.slots.size,source:!!fixture.source,roots:fixture.roots.length,focused:document.activeElement?.dataset.dockkitContent,panelHidden:document.activeElement?.closest('[data-sidebar-right-panel]')?.getAttribute('aria-hidden')}));
  console.log('peer-only-AX-control',JSON.stringify({...hostOnly,observed:[...baselineAX]}));assert.deepEqual(hostOnly,{slots:0,source:false,roots:0,focused:'A-floating',panelHidden:'true'});await ax.detach();await page.reload();surfaceOnly=false;
  return page;
}
