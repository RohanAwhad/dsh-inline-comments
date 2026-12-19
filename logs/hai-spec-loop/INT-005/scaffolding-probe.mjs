import { readFileSync } from 'node:fs';
import { chromium } from '/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments/.hai/node_modules/playwright/index.mjs';
const vendor=readFileSync('/tmp/katex-asar/vendor-DcuzkuQH.js','utf8');
const css=readFileSync('/tmp/katex-asar/vendor-DV2921Zo.css','utf8');
const fixture=JSON.parse(readFileSync('/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-005-file-math-comments/logs/hai-spec-loop/INT-005/pins/katex-0.18.7-renders.json','utf8'));
const x2=fixture.renders['x^2 | display=false'], display=fixture.renders['x^2 | display=true'], frac=fixture.renders['\\frac{1}{2} | display=false'], phantom=fixture.renders['\\phantom{x} | display=false'];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking']});
const context=await browser.newContext({offline:true,serviceWorkers:'block'});
await context.route('**/*', route=>{const u=route.request().url(); if(u==='https://probe.invalid/') return route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><link rel="stylesheet" href="https://probe.invalid/vendor.css"></head><body><div id="root"></div></body></html>'}); if(u==='https://probe.invalid/vendor.mjs') return route.fulfill({contentType:'text/javascript',body:vendor}); if(u==='https://probe.invalid/vendor.css') return route.fulfill({contentType:'text/css',body:css}); return route.abort();});
const page=await context.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(String(e))); await page.goto('https://probe.invalid/');
const result=await page.evaluate(async ({x2,display,frac,phantom})=>{
 const root=document.getElementById('root');
 const BLOCK='p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,pre,.katex-display';
 const isRootScaffold=(t)=>t.nodeValue==='\n' && t.parentElement?.matches('div._markdown_1ypvv_5');
 const isScaffold=(t)=>t.nodeValue==='\n' && (isRootScaffold(t) || (t.parentElement && (t.parentElement.localName==='blockquote' || t.parentElement.localName==='li')));
 function project(range, target, mode){
   const doc=target.ownerDocument;
   const all=[]; const walker=doc.createTreeWalker(target, NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
   let brSince=0, leadingBr=0, trailingHr=false, prevBlock=null;
   for(let n=walker.nextNode(); n; n=walker.nextNode()){
     if(n.nodeType===Node.ELEMENT_NODE){
       if(n.localName==='br' && range.intersectsNode(n)){ brSince += 1; }
       else if(n.localName==='hr' && range.intersectsNode(n)){ if(all.length>0) trailingHr=true; }
       continue;
     }
     const text=n; if(!range.intersectsNode(text)) continue;
     if(text.parentElement?.closest('.katex-mathml')) continue;
     if(mode!=='naive' && isScaffold(text)) continue;
     let s=text.nodeValue;
     if(text===range.startContainer) s=s.slice(range.startOffset);
     if(text===range.endContainer) s=s.slice(0,range.endOffset);
     if(mode!=='naive' && brSince>0 && s.startsWith('\n')) s=s.slice(1);
     if(text.parentElement?.closest('.katex-html')) s=s.replaceAll('\u200b','');
     if(s==='') continue;
     if(all.length===0 && brSince>0){ leadingBr += brSince; }
     const block=blockOf(text);
     all.push({s,block,brBefore:brSince,text});
     prevBlock=block; brSince=0;
     if(mode==='sd016' || mode==='v12'){ trailingHr=false; }
   }
   function blockOf(text){ return text.parentElement?.closest(BLOCK) ?? null; }
   // v12 separator construction
   function cellInfo(block){
     if(!block || !(block.localName==='td' || block.localName==='th')) return null;
     const tr=block.closest('tr'); if(!tr) return null;
     const cells=[...tr.children].filter(c=>c.localName==='td'||c.localName==='th');
     return { tr, index: cells.indexOf(block) };
   }
   function lastSelectedCellIndex(tr){
     const cells=[...tr.children].filter(c=>c.localName==='td'||c.localName==='th');
     let last=-1;
     for(let i=0;i<cells.length;i++) if(range.intersectsNode(cells[i])) last=i;
     return last;
   }
   function trailingTabsForRow(tr, lastContentIdx){
     const last=lastSelectedCellIndex(tr);
     return Math.max(0, last - lastContentIdx);
   }
   let out='';
   if(mode==='simple' || mode==='naive'){
     // simple: skip scaffold/post-br newline but no synthesized separators; naive: keep all text nodes verbatim
     for(const x of all) out+=x.s;
     return out;
   }
   if(mode==='sd016') return all.map((x,i)=> (i?x.sep:'') + x.s).join(''); // not used
   for(let i=0;i<leadingBr;i++) out+='\n';
   let prev=null, prevCell=null, prevTrailingDone=false;
   for(let i=0;i<all.length;i++){
     const cur=all[i]; const curCell=cellInfo(cur.block);
     if(i>0){
       let sep='';
       if(cur.block===prev.block){
         if(cur.brBefore>0) sep='\n'.repeat(cur.brBefore);
       } else {
         const prevCellInfo=prevCell;
         // trailing empty cells in previous row before leaving it
         let trail='';
         if(prevCellInfo){
           const last=lastSelectedCellIndex(prevCellInfo.tr);
           if(last>prevCellInfo.index) trail='\t'.repeat(last-prevCellInfo.index);
         }
         if(prevCellInfo && curCell && prevCellInfo.tr===curCell.tr && !(prevCellInfo.index===curCell.index && prev.block===cur.block)){
           sep='\t'.repeat(Math.max(1, curCell.index - prevCellInfo.index));
         } else {
           // row change or other block change: trailing tabs then block sep
           let blockSep;
           if(prev.block && (prev.block.matches('p') || prev.block.matches('blockquote'))) blockSep='\n\n';
           else blockSep='\n';
           sep=trail + '\n'.repeat(Math.max(0, cur.brBefore - 1)) + blockSep;
         }
       }
       out+=sep;
     }
     out+=cur.s;
     prev=cur; prevCell=curCell;
   }
   // trailing empty table cells in the last row
   if(prevCell){
     const last=lastSelectedCellIndex(prevCell.tr);
     if(last>prevCell.index) out+='\t'.repeat(last-prevCell.index);
   }
   // trailing empty selected table rows after last visible slice: one newline
   if(prevCell && all.length>0){
     const table=prevCell.tr.closest('table');
     if(table){
       const rows=[...table.querySelectorAll('tr')];
       const idx=rows.indexOf(prevCell.tr);
       let found=false;
       for(let j=idx+1;j<rows.length;j++) if(range.intersectsNode(rows[j])) { found=true; break; }
       if(found) out+='\n';
     }
   }
   // trailing selected br run: max(0,k-1) newlines
   if(all.length>0 && brSince>0) out += '\n'.repeat(Math.max(0, brSince-1));
   // trailing selected hr after last visible slice: separator based on preceding block
   if(trailingHr && prev){
     out += (prev.block && (prev.block.matches('p') || prev.block.matches('blockquote'))) ? '\n\n' : '\n';
   }
   // empty li edges: leading once, trailing one based on preceding block
   if(all.length>0){
     const firstText=all[0].text, lastText=all[all.length-1].text;
     let leadingEmptyLi=false, trailingEmptyLi=false;
     for(const li of target.querySelectorAll('li')){
       if(!range.intersectsNode(li)) continue;
       if(all.some(x=>li.contains(x.text))) continue;
       if(li.compareDocumentPosition(firstText) & Node.DOCUMENT_POSITION_FOLLOWING) leadingEmptyLi=true;
       if(lastText.compareDocumentPosition(li) & Node.DOCUMENT_POSITION_FOLLOWING) trailingEmptyLi=true;
     }
     if(leadingEmptyLi) out='\n'+out;
     if(trailingEmptyLi && prev){
       out += (prev.block && (prev.block.matches('p') || prev.block.matches('blockquote'))) ? '\n\n' : '\n';
     }
   }
   return out;
 }
 const cases=[
   // v10 baseline (display goldens corrected)
   ['top-paragraphs','<div class="_markdown_1ypvv_5"><p>a</p>\n<p>b</p></div>','a\n\nb'],
   ['top-three-paragraphs','<div class="_markdown_1ypvv_5"><p>a</p>\n<p>b</p>\n<p>c</p></div>','a\n\nb\n\nc'],
   ['streaming-top-paragraphs','<div class="_markdown_1ypvv_5"><p>a</p>\n<p>b</p></div>','a\n\nb'],
   ['streaming-frozen-tail-nomath','<div class="_markdown_1ypvv_5"><p>frozen1</p>\n<p>frozen2</p>\n<p>tail</p></div>','frozen1\n\nfrozen2\n\ntail'],
   ['streaming-frozen-tail-math',`<div class="_markdown_1ypvv_5"><p>frozen1</p>\n<p>frozen2</p>\n<p>tail ${x2}</p></div>`,'frozen1\n\nfrozen2\n\ntail x2'],
   ['blockquote','<div class="_markdown_1ypvv_5"><blockquote>\n<p>a</p>\n<p>b</p>\n</blockquote></div>','a\n\nb'],
   ['br','<div class="_markdown_1ypvv_5"><p>a<br>\nb</p></div>','a\nb'],
   ['tight-list','<div class="_markdown_1ypvv_5"><ul><li>a</li><li>b</li></ul></div>','a\nb'],
   ['loose-list','<div class="_markdown_1ypvv_5"><ul><li>\n<p>a</p>\n</li><li>\n<p>b</p>\n</li></ul></div>','a\n\nb'],
   ['loose-list-same-li','<div class="_markdown_1ypvv_5"><ul><li>\n<p>a</p>\n<p>b</p>\n</li></ul></div>','a\n\nb'],
   ['heading-paragraph','<div class="_markdown_1ypvv_5"><h2>a</h2>\n<p>b</p></div>','a\nb'],
   ['table','<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></tbody></table></div>','a\tb\nc\td'],
   ['nested-blockquote-list','<div class="_markdown_1ypvv_5"><blockquote>\n<ul><li>\n<p>a</p>\n</li><li>\n<p>b</p>\n</li></ul>\n</blockquote></div>','a\n\nb'],
   ['p-ul','<div class="_markdown_1ypvv_5"><p>a</p>\n<ul><li>x</li><li>y</li></ul></div>','a\n\nx\ny'],
   ['ul-p','<div class="_markdown_1ypvv_5"><ul><li>a</li></ul>\n<p>b</p></div>','a\nb'],
   ['p-table','<div class="_markdown_1ypvv_5"><p>a</p>\n<table><tbody><tr><td>b</td></tr></tbody></table></div>','a\n\nb'],
   ['table-p','<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td></tr></tbody></table>\n<p>b</p></div>','a\nb'],
   ['h3-p','<div class="_markdown_1ypvv_5"><h3>a</h3>\n<p>b</p></div>','a\nb'],
   ['p-h2','<div class="_markdown_1ypvv_5"><p>a</p>\n<h2>b</h2></div>','a\n\nb'],
   ['blockquote-p','<div class="_markdown_1ypvv_5"><blockquote>\n<p>a</p>\n</blockquote>\n<p>b</p></div>','a\n\nb'],
   ['top-inline-math',`<div class="_markdown_1ypvv_5"><p>a ${x2} end</p>\n<p>b</p></div>`,'a x2 end\n\nb'],
   ['top-display-math',`<div class="_markdown_1ypvv_5"><p>a</p>\n${display}\n<p>b</p></div>`,'a\n\nx2\nb'],
   ['before-display-after',`<div class="_markdown_1ypvv_5"><p>Before para.</p>\n${display}\n<p>After para.</p></div>`,'Before para.\n\nx2\nAfter para.'],
   ['see-inline-here',`<div class="_markdown_1ypvv_5"><p>See ${x2} here</p></div>`,'See x2 here'],
   ['blockquote-inline-math',`<div class="_markdown_1ypvv_5"><blockquote>\n<p>a ${x2}</p>\n<p>b</p>\n</blockquote></div>`,'a x2\n\nb'],
   ['blockquote-display-math',`<div class="_markdown_1ypvv_5"><blockquote>\n<p>a</p>\n${display}\n<p>b</p>\n</blockquote></div>`,'a\n\nx2\nb'],
   ['br-math',`<div class="_markdown_1ypvv_5"><p>a<br>\n${x2} b</p></div>`,'a\nx2 b'],
   ['tight-list-math',`<div class="_markdown_1ypvv_5"><ul><li>a ${x2}</li><li>b</li></ul></div>`,'a x2\nb'],
   ['loose-list-math',`<div class="_markdown_1ypvv_5"><ul><li>\n<p>a ${x2}</p>\n</li><li>\n<p>b</p>\n</li></ul></div>`,'a x2\n\nb'],
   ['heading-paragraph-math',`<div class="_markdown_1ypvv_5"><h2>a</h2>\n<p>${x2} b</p></div>`,'a\nx2 b'],
   ['table-math',`<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td><td>${x2}</td></tr><tr><td>c</td><td>d</td></tr></tbody></table></div>`,'a\tx2\nc\td'],
   ['math-only-inline',`<div class="_markdown_1ypvv_5">${x2}</div>`,'x2'],
   ['math-only-display',`<div class="_markdown_1ypvv_5">${display}</div>`,'x2'],
   ['partial-superscript',`<div class="_markdown_1ypvv_5"><p>See ${x2} here</p></div>`,'2'],
   ['fraction',`<div class="_markdown_1ypvv_5"><p>Before ${frac} after</p></div>`,'Before 21 after'],
   ['phantom',`<div class="_markdown_1ypvv_5"><p>Before ${phantom} after</p></div>`,'Before x after'],
   // display transitions
   ['display-p',`<div class="_markdown_1ypvv_5">${display}<p>b</p></div>`,'x2\nb'],
   ['p-display',`<div class="_markdown_1ypvv_5"><p>a</p>${display}</div>`,'a\n\nx2'],
   ['display-heading',`<div class="_markdown_1ypvv_5">${display}<h2>b</h2></div>`,'x2\nb'],
   ['display-list',`<div class="_markdown_1ypvv_5">${display}<ul><li>b</li><li>c</li></ul></div>`,'x2\nb\nc'],
   ['display-blockquote',`<div class="_markdown_1ypvv_5">${display}<blockquote><p>b</p></blockquote></div>`,'x2\nb'],
   ['display-table',`<div class="_markdown_1ypvv_5">${display}<table><tbody><tr><td>b</td></tr></tbody></table></div>`,'x2\nb'],
   ['display-pre',`<div class="_markdown_1ypvv_5">${display}<pre><code>b</code></pre></div>`,'x2\nb'],
   ['heading-display',`<div class="_markdown_1ypvv_5"><h2>a</h2>${display}<p>b</p></div>`,'a\nx2\nb'],
   ['list-display',`<div class="_markdown_1ypvv_5"><ul><li>a</li></ul>${display}<p>b</p></div>`,'a\nx2\nb'],
   ['blockquote-display',`<div class="_markdown_1ypvv_5"><blockquote><p>a</p></blockquote>${display}<p>b</p></div>`,'a\n\nx2\nb'],
   ['table-display',`<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td></tr></tbody></table>${display}<p>b</p></div>`,'a\nx2\nb'],
   ['p-display-list',`<div class="_markdown_1ypvv_5"><p>a</p>${display}<ul><li>b</li></ul></div>`,'a\n\nx2\nb'],
   ['blockquote-p-display-p',`<div class="_markdown_1ypvv_5"><blockquote><p>a</p>${display}<p>b</p></blockquote></div>`,'a\n\nx2\nb'],
   ['tight-list-display',`<div class="_markdown_1ypvv_5"><ul><li>a ${x2}</li></ul>${display}<p>b</p></div>`,'a x2\nx2\nb'],
   // empty table cells
   ['table-empty-middle','<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td><td></td><td>b</td></tr></tbody></table></div>','a\t\tb'],
   ['table-empty-first','<div class="_markdown_1ypvv_5"><table><tbody><tr><td></td><td>b</td></tr></tbody></table></div>','b'],
   ['table-empty-last','<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td><td></td></tr></tbody></table></div>','a\t'],
   ['table-empty-last-row','<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td><td>b</td><td></td></tr><tr><td>c</td><td>d</td><td>e</td></tr></tbody></table></div>','a\tb\t\nc\td\te'],
   ['table-empty-head','<div class="_markdown_1ypvv_5"><table><thead><tr><th>a</th><th></th><th>b</th></tr></thead><tbody><tr><td>c</td><td></td><td>d</td></tr></tbody></table></div>','a\t\tb\nc\t\td'],
   ['table-empty-all','<div class="_markdown_1ypvv_5"><table><tbody><tr><td></td><td></td></tr></tbody></table></div>',''],
   ['table-math-empty',`<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td><td></td><td>${x2}</td></tr><tr><td></td><td>d</td><td></td></tr></tbody></table></div>`,'a\t\tx2\nd\t'],
   ['table-in-list','<div class="_markdown_1ypvv_5"><ul><li><table><tbody><tr><td>a</td><td></td><td>b</td></tr></tbody></table></li></ul></div>','a\t\tb'],
   ['table-in-blockquote','<div class="_markdown_1ypvv_5"><blockquote><table><tbody><tr><td>a</td><td></td><td>b</td></tr></tbody></table></blockquote></div>','a\t\tb'],
   // selection edges
   ['leading-br','<div class="_markdown_1ypvv_5"><p><br>\na</p><p>b</p></div>','\na\n\nb'],
   ['trailing-br','<div class="_markdown_1ypvv_5"><p>a<br></p><p>b</p></div>','a\n\nb'],
   ['trailing-br-alone','<div class="_markdown_1ypvv_5"><p>a<br></p></div>','a'],
   ['trailing-hr','<div class="_markdown_1ypvv_5"><p>a</p><hr></div>','a\n\n'],
   ['leading-hr','<div class="_markdown_1ypvv_5"><hr><p>a</p></div>','a'],
   ['hr-middle','<div class="_markdown_1ypvv_5"><p>a</p><hr><p>b</p></div>','a\n\nb'],
   ['empty-p-middle','<div class="_markdown_1ypvv_5"><p>a</p><p></p><p>b</p></div>','a\n\nb'],
   ['empty-p-end','<div class="_markdown_1ypvv_5"><p>a</p><p></p></div>','a'],
   ['trailing-empty-cell','<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td><td></td></tr></tbody></table></div>','a\t'],
   ['leading-empty-cell','<div class="_markdown_1ypvv_5"><table><tbody><tr><td></td><td>a</td></tr></tbody></table></div>','a'],
   ['leading-br-math',`<div class="_markdown_1ypvv_5"><p><br>\n${x2} b</p></div>`,'\nx2 b'],
   ['trailing-hr-math',`<div class="_markdown_1ypvv_5"><p>a ${x2}</p><hr></div>`,'a x2\n\n'],
   // F-027 trailing empty table rows
   ['table-trailing-empty-row','<div class="_markdown_1ypvv_5"><table><thead><tr><th>a</th></tr></thead><tbody><tr><td></td></tr></tbody></table></div>','a\n'],
   ['table-trailing-empty-row-two','<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td></tr><tr><td></td></tr><tr><td></td></tr></tbody></table></div>','a\n'],
   ['table-trailing-empty-row-twocell','<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td><td>b</td></tr><tr><td></td><td></td></tr></tbody></table></div>','a\tb\n'],
   ['table-trailing-empty-after-empty-cell','<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td><td></td></tr><tr><td></td></tr></tbody></table></div>','a\t\n'],
   ['table-empty-middle-row','<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td></tr><tr><td></td></tr><tr><td>c</td></tr></tbody></table></div>','a\nc'],
   ['table-leading-empty-row','<div class="_markdown_1ypvv_5"><table><tbody><tr><td></td></tr><tr><td>a</td></tr></tbody></table></div>','a'],
   ['table-trailing-empty-row-math',`<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td><td></td><td>${x2}</td></tr><tr><td></td><td>d</td><td></td></tr><tr><td></td><td></td></tr></tbody></table></div>`,'a\t\tx2\nd\t\n'],
   ['table-trailing-empty-row-scroll','<div class="_markdown_1ypvv_5"><div class="_tableScroll_1ypvv_192"><table><tbody><tr><td>a</td></tr><tr><td></td></tr></tbody></table></div></div>','a\n'],
   ['table-end-row-start','<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td></tr><tr><td></td></tr></tbody></table></div>','a\n'],
   ['table-end-td-start','<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td></tr><tr><td></td></tr></tbody></table></div>','a\n'],
   ['table-end-before-row','<div class="_markdown_1ypvv_5"><table><tbody><tr><td>a</td></tr><tr><td></td></tr></tbody></table></div>','a'],
   // F-028 br runs
   ['br-double-middle','<div class="_markdown_1ypvv_5"><p>a<br>\n<br>\nb</p></div>','a\n\nb'],
   ['br-triple-middle','<div class="_markdown_1ypvv_5"><p>a<br>\n<br>\n<br>\nb</p></div>','a\n\n\nb'],
   ['br-double-trailing','<div class="_markdown_1ypvv_5"><p>a<br>\n<br>\n</p></div>','a\n'],
   ['br-triple-trailing','<div class="_markdown_1ypvv_5"><p>a<br>\n<br>\n<br>\n</p></div>','a\n\n'],
   ['br-double-before-p','<div class="_markdown_1ypvv_5"><p>a<br>\n<br>\n</p><p>b</p></div>','a\n\n\nb'],
   ['br-one-before-p','<div class="_markdown_1ypvv_5"><p>a<br>\n</p><p>b</p></div>','a\n\nb'],
   ['br-double-before-heading','<div class="_markdown_1ypvv_5"><p>a<br>\n<br>\n</p><h2>b</h2></div>','a\n\n\nb'],
   ['br-double-before-list','<div class="_markdown_1ypvv_5"><p>a<br>\n<br>\n</p><ul><li>b</li></ul></div>','a\n\n\nb'],
   ['br-leading-double','<div class="_markdown_1ypvv_5"><p><br>\n<br>\na</p></div>','\n\na'],
   ['br-double-trailing-math',`<div class="_markdown_1ypvv_5"><p>a ${x2}<br>\n<br>\n</p></div>`,'a x2\n'],
   ['br-double-middle-math',`<div class="_markdown_1ypvv_5"><p>a<br>\n<br>\n${x2}</p></div>`,'a\n\nx2'],
   // F-029 empty li
   ['li-leading-empty','<div class="_markdown_1ypvv_5"><ul><li></li><li>a</li></ul></div>','\na'],
   ['li-leading-two-empty','<div class="_markdown_1ypvv_5"><ul><li></li><li></li><li>a</li></ul></div>','\na'],
   ['li-trailing-empty','<div class="_markdown_1ypvv_5"><ul><li>a</li><li></li></ul></div>','a\n'],
   ['li-trailing-two-empty','<div class="_markdown_1ypvv_5"><ul><li>a</li><li></li><li></li></ul></div>','a\n'],
   ['li-middle-empty','<div class="_markdown_1ypvv_5"><ul><li>a</li><li></li><li>b</li></ul></div>','a\nb'],
   ['li-loose-trailing-empty','<div class="_markdown_1ypvv_5"><ul><li>\n<p>a</p>\n</li><li>\n</li></ul></div>','a\n\n'],
   ['li-after-p','<div class="_markdown_1ypvv_5"><p>a</p><ul><li></li></ul></div>','a\n\n'],
   ['li-after-blockquote','<div class="_markdown_1ypvv_5"><blockquote><p>a</p></blockquote><ul><li></li></ul></div>','a\n\n'],
   ['li-empty-only','<div class="_markdown_1ypvv_5"><ul><li></li></ul></div>',''],
   ['li-trailing-empty-math',`<div class="_markdown_1ypvv_5"><ul><li>a ${x2}</li><li></li></ul></div>`,'a x2\n'],
   ['li-leading-empty-math',`<div class="_markdown_1ypvv_5"><ul><li></li><li>${x2} b</li></ul></div>`,'\nx2 b'],
 ];
 const out=[];
 for(const [name,html,expected] of cases){
   root.innerHTML=html; const target=root.firstElementChild;
   const r=document.createRange(); r.selectNodeContents(target);
   if(name==='partial-superscript'){
     const walker=document.createTreeWalker(target, NodeFilter.SHOW_TEXT); let two=null;
     while(walker.nextNode()){const n=walker.currentNode; if(n.nodeValue.includes('2') && n.parentElement.closest('.katex-html')){two=n;break;}}
     r.setStart(two,two.nodeValue.indexOf('2')); r.setEnd(two,two.nodeValue.indexOf('2')+1);
   } else if(name==='table-end-row-start'){
     const tr2=target.querySelectorAll('tr')[1]; r.setEnd(tr2,0);
   } else if(name==='table-end-td-start'){
     const td2=target.querySelectorAll('tr')[1].querySelector('td'); r.setEnd(td2,0);
   } else if(name==='table-end-before-row'){
     const tr1=target.querySelectorAll('tr')[0]; r.setEnd(tr1,tr1.childNodes.length);
   }
   const s=getSelection(); s.removeAllRanges(); s.addRange(r);
   const proj=project(r,target,'v12');
   out.push({name, golden:expected, native:s.toString(), range:r.toString(), naive:project(r,target,'naive'), v12:proj, pass:proj===expected, nativeEqGolden:s.toString()===expected});
 }
 return out;
},{x2,display,frac,phantom});
console.log(JSON.stringify({errors,result},null,2));
await browser.close();
