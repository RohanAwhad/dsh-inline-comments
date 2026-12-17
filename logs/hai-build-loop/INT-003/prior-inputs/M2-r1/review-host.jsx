import '../M1-r1/browser-host.js';
import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {DockLayout, MarkdownText, CodeBlock} from 'review:pinned-ui';
import {TextBody} from 'review:pinned-plain';

const md = 'Choose **second** phrase now.\n\nAnother paragraph.', code = 'const alpha = 1;\n  return alpha + 2;', plain = 'prefix middle\n  second tail';
const files = {md:'notes.md', code:'steps.ts', text:'review.txt'};
const renderer='@deepseek-ai/dsh-client-ui-sidebar-documentpreview/';
const labels={emptyPane:'Empty',closeTab:'Close tab',splitPane:'Split',splitUnavailableWidth:'Not enough width',splitUnavailableBudget:'Two panes',addTab:'Add tab',dockFloat:'Dock',closeMenu:'Close menu'};
const previewLabels={codeLabel:'Code',wrapLabel:'Wrap',unwrapLabel:'Unwrap',copyLabel:'Copy',copiedLabel:'Copied'};
const ui=fixture.ui={active:'B',opening:[],layouts:{},versions:{},events:[]};
const pane=(id,tabs,active,host='dock')=>({kind:'pane',id,host,tabs,activeTabId:active});
function newTab(s,k) { return {id:s+'-'+k,kind:k==='files'?'files':'document',title:k==='files'?'Files':files[k]??files.md,contentId:'fixture:'+s+'/'+(files[k]??files.md)}; }
function addFloat(s,v) {
  const id=s+'-float',tab=newTab(s,'floating');v.nodes[id]={...pane(id,[tab.id],tab.id,'float'),rect:{x:230,y:330,width:450,height:315}}; v.tabs[tab.id]=tab; v.floats=[id];
}
function layout(s) {
  const records=['files','md','code','text','twin'].map(k=>newTab(s,k));
  const p=s+'-primary',q=s+'-split'; const v={expanded:true,mode:'push',rootId:s+'-root',activePaneId:p,floats:[],tabs:Object.fromEntries(records.map(t=>[t.id,t])),nodes:{
    [s+'-root']:{id:s+'-root',kind:'split',axis:'row',children:[p,q],sizes:[.59,.41]},[p]:pane(p,records.slice(0,4).map(t=>t.id),s+'-files'),[q]:pane(q,[s+'-twin'],s+'-twin')}};
  if(s==='B')addFloat(s,v); return v;
}
ui.layouts={A:layout('A'),B:layout('B')}; const owner=(id)=>'o:'+id+':'+(ui.versions[id]??1);
let root; const refresh=()=>flushSync(()=>root.render(<Right/>));
ui.switch=id=>{ui.active=id;fixture.active(id);refresh();};
ui.expand=(id,flag)=>{ui.layouts[id].expanded=flag;document.querySelector('#frame').toggleAttribute('data-collapsed',!flag&&ui.active===id);refresh();};
ui.float=id=>{addFloat(id,ui.layouts[id]);refresh();};
ui.tab=(s,kind)=>{const id=s+'-'+kind, v=ui.layouts[s],p=v.nodes[s+'-primary']; if(!v.tabs[id]){v.tabs[id]=newTab(s,kind);p.tabs.push(id);} p.activeTabId=id;v.activePaneId=p.id;refresh();};
ui.replace=id=>{ui.versions[id]=(ui.versions[id]??1)+1;refresh();};
ui.close=(s,kind)=>{const id=s+'-'+kind,v=ui.layouts[s],p=v.nodes[s+'-primary'];p.tabs=p.tabs.filter(k=>k!==id);p.activeTabId=p.tabs[0];delete v.tabs[id];refresh();};
const intents=s=>({focusPane:pid=>{if(ui.layouts[s].activePaneId!==pid){ui.layouts[s].activePaneId=pid;refresh();}},focusTab:tid=>{const p=Object.values(ui.layouts[s].nodes).find(n=>n.tabs?.includes(tid));p.activeTabId=tid;ui.layouts[s].activePaneId=p.id;refresh();},closeTab:tid=>ui.close(s,tid.split('-')[1]),splitPane:()=>{},addTab:()=>{},floatTab:()=>{},placeTab:()=>{},dropTab:()=>{},unfloatPane:()=>{},moveFloat:()=>{},resizeFloat:()=>{},resizeSplit:()=>{}});
function FileList({s}) { return <div data-files-state="tree" data-files-root="fixture"><header>Files</header><ul>{Object.entries(files).map(([kind,name])=><li key={kind} data-files-entry="file" data-files-path={name}><button type="button" onClick={()=>{ui.opening.push([s,name]);ui.tab(s,kind);}}><span aria-hidden="true">◇</span><span>{name}</span></button></li>)}</ul></div>; }
function Preview({s,tab}) {
  const k=tab.id.split('-')[1],kind=k==='text'?'text':k==='code'?'code':'markdown';
  return <div className="dhJKeW_preview" data-textpreview-state="text" data-textpreview-url={tab.contentId} data-document-preview={renderer+kind}>
    <header className="dhJKeW_header"><span data-review-path>{tab.title}</span><button data-textpreview-tool="reload" type="button">Reload</button></header>
    <div className="dhJKeW_body" data-textpreview-body>{kind==='markdown'?<div className="_0RKuNG_document" data-document-markdown><MarkdownText text={md} streaming={false} labels={previewLabels}/></div>:kind==='code'?<div data-code-preview data-wrap={false} className="Java6a_renderer"><CodeBlock className="Java6a_code" code={code} lang="typescript" streaming={false} lineNumbers={true} wrap={false} copyLabel="Copy" copiedLabel="Copied" toolbarLabels={previewLabels}/></div>:<TextBody content={{kind:'text',pages:[{offset:1,lines:2,text:plain}]}} useTabInfo={()=>({tab:{navigation:{}}})}/>}
    {kind==='markdown'&&<p data-textpreview-failed="fixture"><span>Other status</span> <button data-textpreview-retry>Retry</button></p>}</div></div>;
}
function Right() {return ['A','B'].map(s=>{
  const v=ui.layouts[s], active=s===ui.active, mark=tab=>({'data-sidebar-right-tab':tab.id,'data-sidebar-right-occurrence':owner(tab.id)});
  return <div key={s} className="P3OORG_session" data-sidebar-right-session={s} hidden={!active}><div className="P3OORG_panel" style={{width:'var(--review-right)', '--dsh-sidebar-width':'var(--review-right)'}} data-sidebar-right-session={s} data-sidebar-right-panel="push" data-sidebar-right-open={v.expanded||undefined} aria-hidden={!v.expanded||undefined}>
    <div className="P3OORG_panelBody"><DockLayout state={structuredClone(v)} active={active} canSplit={false} canAddTab={()=>false} keepMounted={()=>true} dropZones="horizontal" labels={labels} intents={intents(s)} renderTabTitle={tab=><span className="P3OORG_tabTitle" {...mark(tab)}>{tab.title}</span>}
      renderTab={tab=><div className="P3OORG_tabBody" {...mark(tab)}>{tab.kind==='files'?<FileList s={s}/>:<Preview s={s} tab={tab}/>}</div>}/></div></div></div>;
});}
fixture.installSurfaceOnly=()=>{root=createRoot(document.querySelector('[data-rightbar-col]'));refresh();ui.switch('A');};
fixture.installReview = (seed={})=>{fixture.installSurfaceOnly();fixture.mount(seed);};
fixture.closeReview=()=>{const result=fixture.dispose();if(root){root.unmount();root=null;}return result;};
for (const t of ['pointerdown','pointerup']) document.addEventListener(t,e=>{if(e.pointerType==='mouse')ui.events.push({type:t,trusted:e.isTrusted,target:e.target.tagName,tab:e.target.closest('[data-sidebar-right-tab]')?.dataset.sidebarRightTab??null,x:e.clientX,y:e.clientY});},true);
