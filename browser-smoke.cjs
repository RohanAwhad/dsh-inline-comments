const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {mkdtempSync} = require('node:fs');
const {join,delimiter} = require('node:path');
const {chromium} = require('playwright');
const {build} = require('esbuild');
const out = process.cwd(), origin = 'https://inline-comments-smoke.invalid';
const git = (...args) => execFileSync('git',['-C',process.env.SMOKE_REPO,...args]);
const sha = buf => createHash('sha256').update(buf).digest('hex');
const refs = {before:'572123e',after:'8f5f35a'};
const historic = '5347c1f3d5260d77e216219f3dbdf651d7969cb3:logs/hai-build-loop/M1-r1/browser-host.js';
const src = 'dsh-inline-comments';
const aq = 'Keep retry delays bounded.', ac = 'Add a maximum delay.';
const sq = 'Timeouts are measured in seconds.', sc = 'Document the default.', updated = 'Specify the 30-second default.';
const assistant = `<dsh-response-comment version="1" id="a1" session-id="A" message-id="A-message" seq="12.125"><quote>${aq}</quote><comment>${ac}</comment></dsh-response-comment>`;
const sidebar = `<dsh-sidebar-comment version="1" id="s1" session-id="A"><quote>${sq}</quote><comment>${sc}</comment></dsh-sidebar-comment>`;
const prefix = 'Please review: ', suffix = ' before release.';
const draft = prefix+assistant+' '+sidebar+suffix, bDraft = 'Keep this separate draft unchanged.';
const dimensions = {width:1080,height:720};
const hold = ms => new Promise(f=>setTimeout(f,ms)); // readable video only, never an assertion wait
// Minimal host chip view only. The product renders BOTH the dock and the editor and performs the edit.
const chipView = `
host.renderComposer = () => {
  const s = host.sessions.A; host.clicks = [];
  function Composer() {
    s.props.useInput(x=>x);
    return React.createElement('div',{className:'draft-line'},...s.parts().map(p=>typeof p==='string'?p:
      React.createElement('button',{key:p.occurrenceId,type:'button',className:'reference','data-fixture-ref':p.source,
        onClick:e=>host.clicks.push({id:p.occurrenceId,ref:p.ref,trusted:e.nativeEvent.isTrusted,ok:host.source.openReference({sessionId:'A'},{ref:p.ref})})},p.label)));
  }
  const root=createRoot(document.querySelector('#composer'));root.render(React.createElement(Composer));host.roots.push(root);
};`;
const html = kind => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Inline comments · offline smoke</title><link rel="icon" href="data:,"><style>
:root{--dsw-alias-bg-base:white;--dsw-alias-bg-overlay:white;--dsw-alias-bg-layer-1:#f8f9fb;--dsw-alias-bg-layer-2:#e9edf1;--dsw-alias-label-primary:#192b40;--dsw-alias-label-secondary:#53647b;--dsw-alias-border-l1:#d6dfe7;--dsw-alias-border-l2:#b9c7d5;--dsw-alias-brand-primary:#246760}
*{box-sizing:border-box}body{margin:0;background:#f2f5f6;color:#192b40;font:16px/1.5 system-ui,sans-serif}main{width:min(900px,94vw);margin:38px auto;background:white;border:1px solid #d6dfe7;border-radius:15px;overflow:hidden}.top{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #dce3e9;padding:17px 28px}.eyebrow{color:#4f6175;font-size:11px;font-weight:650;letter-spacing:.1em;text-transform:uppercase}.rev{font:12px ui-monospace,monospace;border:1px solid #bfcfd0;border-radius:30px;color:#245a55;padding:5px 12px}h1{font-size:25px;margin:0 0 15px}.content{padding:23px 28px 26px}.context{display:grid;grid-template-columns:1fr 1fr;gap:20px;padding:0 0 18px;border-bottom:1px solid #dce3e9}.context p{margin:4px 0;color:#31485c;font-size:15px}.box{margin-top:16px}.box-title{margin:0 0 8px;font-size:15px}.entry{border:1px solid #aabfc7;border-radius:10px;padding:14px 16px;min-height:80px}.draft-line{font-size:15px;line-height:2.3}.reference{vertical-align:middle;font:600 13px system-ui;border:1px solid #a8c8c9;border-radius:6px;background:#e8f3f2;color:#205453;padding:4px 8px;cursor:pointer}.reference:focus-visible{outline:2px solid #246760}.foot{color:#687887;font-size:12px;margin:15px 0 0}.slot:has(> :not([hidden])){margin-bottom:10px}
</style></head><body><main><div class="top"><span class="eyebrow">Offline browser fixture · synthetic data</span><span class="rev">${kind.toUpperCase()} &nbsp; ${refs[kind]}</span></div><div class="content" data-conversation-content data-conversation-session="A" data-conversation-region="chat"><h1>Inline comment draft</h1><div class="context"><div><span class="eyebrow">Assistant reply</span><p>${aq}</p></div><div><span class="eyebrow">Sidebar document</span><p>${sq}</p></div></div><section class="box" data-composer-seat data-conversation-region="composer"><h2 class="box-title">Message</h2><div class="slot" id="dock-A"></div><div class="entry" id="composer" aria-label="Synthetic composer"></div></section><p class="foot">Isolated session A · Host renders chips; the plugin renders the dock and editor.</p></div><div data-conversation-content data-conversation-session="B" hidden><div id="dock-B"></div></div><div data-shell-overlay></div></main><script src="/${kind}/host.js"></script><script src="/${kind}/client.js"></script></body></html>`;
(async () => {
  const routes=new Map(), loaded=[], issues=[];
  const fx=git('show',historic);
  const host=(await build({stdin:{contents:fx.toString()+chipView,resolveDir:out},bundle:true,write:false,platform:'browser',format:'iife',nodePaths:(process.env.NODE_PATH||'').split(delimiter).filter(Boolean),define:{'process.env.NODE_ENV':'"production"'}})).outputFiles[0].contents;
  console.log(`Historical session facade: ${historic} sha256=${sha(fx)}`);
  for(const [kind,rev] of Object.entries(refs)){
    const commit=git('rev-parse',`${rev}^{commit}`).toString().trim(), bytes=git('show',`${commit}:client.js`);
    console.log(`${kind}: ${commit} client.js sha256=${sha(bytes)} (${bytes.length} bytes; no rebuild)`);
    for(const [path,mime,data] of [['/','text/html; charset=utf-8',html(kind)],['/host.js','application/javascript',Buffer.from(host)],['/client.js','application/javascript',bytes]])routes.set(`${origin}/${kind}${path}`,{status:200,contentType:mime,body:data});
  }
  const browser=await chromium.launch({channel:process.env.SMOKE_CHANNEL||'chrome',headless:process.env.SMOKE_HEADLESS==='1',args:['--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND']});
  console.log(`Chrome ${browser.version()}, React ${require('react/package.json').version}, React DOM ${require('react-dom/package.json').version}, Playwright ${require('playwright/package.json').version}`);
  try {
    const context=await browser.newContext({viewport:dimensions,deviceScaleFactor:1,offline:true,serviceWorkers:'block',reducedMotion:'reduce',recordVideo:{dir:mkdtempSync(join(out,'raw-video-')),size:dimensions}});
    await context.route('**/*',r=>{const req=r.request(),asset=routes.get(req.url());if(!asset||req.method()!=='GET'){issues.push('unexpected request');return r.abort('blockedbyclient');}loaded.push(new URL(req.url()).pathname);return r.fulfill(asset);});
    await context.routeWebSocket('**/*',ws=>{issues.push('websocket');ws.close();});
    const page=await context.newPage(),video=page.video();page.setDefaultTimeout(6500);
    page.on('console',m=>{if(['warning','error'].includes(m.type()))issues.push(m.type()+': '+m.text());});page.on('pageerror',e=>issues.push(e.message));page.on('requestfailed',r=>issues.push('failed: '+r.url()));
    const shot=name=>page.screenshot({path:join(out,name+'.png'),fullPage:true,animations:'disabled'});
    const snapshot=()=>page.evaluate(()=>({a:fixture.sessions.A.read(),b:fixture.sessions.B.read(),aWrites:fixture.sessions.A.writes,bWrites:fixture.sessions.B.writes,sends:fixture.sends.length,clicks:fixture.clicks}));
    for(const kind of Object.keys(refs)){
      await page.goto(`${origin}/${kind}/`);await page.evaluate(({draft,bDraft})=>{fixture.mount({A:[draft],B:[bDraft]});fixture.renderComposer();},{draft,bDraft});
      const chips=page.locator('#composer [data-fixture-ref]'),panel=page.locator('#dock-A > [data-inline-comments-dock]');
      const sidebarChip=page.getByRole('button',{name:'Comment: '+sc,exact:true});await sidebarChip.waitFor();await page.getByRole('button',{name:'Comment: '+ac,exact:true}).waitFor();await panel.waitFor({state:'attached'});
      assert.deepEqual(await chips.allTextContents(),['Comment: '+ac,'Comment: '+sc]);const start=await snapshot();assert.equal(start.a.draft,draft);assert.deepEqual(start.a.occurrences.map(o=>[o.source,o.ref]),[[src,assistant],[src,sidebar]]);assert.equal(start.b.draft,bDraft);assert.equal(start.bWrites.length,0);assert.equal(start.sends,0);
      if(kind==='before'){
        assert.ok(await panel.isVisible());assert.equal(await panel.getAttribute('aria-label'),'Comments · 2');assert.deepEqual(await panel.locator('article blockquote').allTextContents(),[aq,sq]);assert.deepEqual(await panel.locator('article p').allTextContents(),[ac,sc]);assert.equal(await panel.locator('article:visible').count(),2);
        console.log('PASS base: two restored refs, two visible composer chips AND the visible Comments · 2 panel repeating both quotes and comments');
      }else{
        assert.ok(await panel.evaluate(m=>m.hidden&&m.childElementCount===0));assert.equal(await panel.boundingBox(),null);assert.equal(await page.locator('[data-inline-comments-dock]:visible').count(),0);assert.equal(await page.getByText('Comments · 2',{exact:true}).count(),0);
        console.log('PASS head: same two refs and visible chips; session marker is empty/hidden and no comment panel is visible');
      }
      await shot(kind);await hold(1450);if(kind==='before')continue;
      await sidebarChip.click();const dialog=page.getByRole('dialog',{name:'Edit comment',exact:true}),box=dialog.getByRole('textbox',{name:'Your comment'});await box.waitFor();assert.equal(await dialog.locator('blockquote').innerText(),sq);assert.equal(await box.inputValue(),sc);await shot('editor');await hold(850);
      await box.fill('');await box.pressSequentially(updated,{delay:42});await hold(600);await dialog.getByRole('button',{name:'Save comment',exact:true}).click();await dialog.waitFor({state:'detached'});await page.getByRole('button',{name:'Comment: '+updated,exact:true}).waitFor();
      const end=await snapshot(),newRef=sidebar.replace(sc,updated),old=start.a.occurrences[1];
      assert.deepEqual(end.clicks,[{id:old.occurrenceId,ref:sidebar,trusted:true,ok:true}]);assert.equal(end.a.draft,prefix+assistant+' '+newRef+suffix);assert.equal(end.a.draftRev,start.a.draftRev+1);assert.deepEqual(end.a.occurrences[0],start.a.occurrences[0]);assert.equal(end.a.occurrences.length,2);assert.equal(end.a.occurrences[1].ref,newRef);assert.notEqual(end.a.occurrences[1].occurrenceId,old.occurrenceId);assert.deepEqual(end.a.attachments,start.a.attachments);assert.deepEqual(end.b,start.b);assert.deepEqual(end.bWrites,[]);
      const ops=end.aWrites.slice(start.aWrites.length);assert.deepEqual(ops.map(o=>[o.kind,o.targets,o.accepted]),[['reference',[old.occurrenceId],true]]);assert.equal(await chips.count(),2);assert.equal(await page.locator('[data-inline-comments-dock]:visible').count(),0);assert.equal(end.sends,0);
      console.log('PASS head: trusted sidebar chip click opened the registered plugin editor with exact quote and comment; Save replaced only its occurrence');console.log('PASS preservation: assistant occurrence, surrounding text, attachment and complete inactive draft unchanged; one edit write, zero sends');await shot('saved');await hold(1250);
    }
    assert.deepEqual(issues,[]);assert.deepEqual([...loaded].sort(),[...routes.keys()].map(u=>new URL(u).pathname).sort());await context.close();await video.saveAs(join(out,'walkthrough.webm'));
    console.log('PASS isolation: exactly six fixture GETs fulfilled in memory; zero unexpected requests, websockets, failed requests, page errors or console warnings/errors');console.log('Full-page PNGs: before.png, after.png, editor.png, saved.png | Playwright recording: walkthrough.webm');
  }finally{await browser.close();}
})();
