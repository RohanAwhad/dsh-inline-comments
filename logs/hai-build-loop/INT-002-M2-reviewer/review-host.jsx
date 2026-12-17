import './browser-host.js';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {DockLayout, MarkdownText, CodeBlock, languageForPath, projectUserText} from 'review:pinned-ui';
import {TextBody} from 'review:pinned-plain';
import * as pinned from 'review:pinned-int002';

const previewId = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/';
const roots = {A:'/fixture/project', B:'/fixture/origin'};
fixture.catalog = {byId:{A:{cwd:roots.A},B:{cwd:roots.B}}};
const registry = pinned.createTextRegistry(run => run());
const CodeBody = pinned.bindCodeBody({jsxRuntime, CodeBlock, languageForPath});
const markdown = 'Choose **second** phrase now.\n\n```typescript\nconst fence = 1;\n```';
const code1 = {lines:2,text:'// intro\nconst alpha = 1;'};
const code2 = {lines:1,text:'  return alpha + 2;'};
const pages = (pages, eof=true) => ({pages,eof});
const shared = {
  steps:{kind:'code',path:'src/steps.ts',current:pages({1:code1},false)},
  other:{kind:'code',path:'other/steps.ts',current:pages({1:code1,3:code2})},
  text:{kind:'text',path:'data/review.txt',current:pages({3:{lines:1,text:'  second tail'},1:{lines:2,text:'intro\nprefix middle'}})},
  markdown:{kind:'markdown',path:'docs/review.md',current:pages({1:{lines:5,text:markdown}})},
  encoded:{kind:'text',path:'x y/a & <q> ` @ % # ? 雪.txt',current:pages({1:{lines:1,text:'Probe quote'}})},
  projector:{kind:'text',path:'@label /skill',current:pages({1:{lines:1,text:'Probe quote'}})},
  floating:{kind:'markdown',path:'floating/float.md',current:pages({1:{lines:5,text:markdown}})},
};
const labels={emptyPane:'Empty',closeTab:'Close tab',splitPane:'Split',splitUnavailableWidth:'Not enough width',splitUnavailableBudget:'Two panes',addTab:'Add tab',dockFloat:'Dock',closeMenu:'Close menu'};
const previewLabels={code:{copyLabel:'Copy',copiedLabel:'Copied',toolbarLabels:{codeLabel:'Code',wrapLabel:'Wrap',unwrapLabel:'Unwrap'}},footnotes:{}};
const ui=fixture.ui={active:'A',opening:[],layouts:{},versions:{},events:[],refs:[]};
const pane=(id,tabs,active,host='dock')=>({kind:'pane',id,host,tabs,activeTabId:active});
const files=s=>({id:s+'-files',kind:'files',title:'Files'});
const layout=s=>({expanded:true,mode:'push',rootId:s+'-primary',activePaneId:s+'-primary',floats:[],tabs:{[s+'-files']:files(s)},
  nodes:{[s+'-primary']:pane(s+'-primary',[s+'-files'],s+'-files')}});
ui.layouts={A:layout('A'),B:layout('B')};
const owner=id=>'owner:'+id+':'+(ui.versions[id]??1);
let root, projectorRoot;
const refresh=()=>flushSync(()=>root.render(<Right/>));
const frame=()=>document.querySelector('#frame').toggleAttribute('data-collapsed',!ui.layouts[ui.active].expanded);
ui.switch=s=>{ui.active=s;fixture.active(s);frame();refresh();};
ui.expand=(s,expanded)=>{ui.layouts[s].expanded=expanded;frame();refresh();};
function put(s,key,claim,fixtureData,host='dock') {
  const v=ui.layouts[s], id=s+'-'+key, tab={id,...claim,navigation:{},fixtureData};
  v.tabs[id]=tab;
  if(host==='float') {
    const pid=s+'-float'; v.nodes[pid]={...pane(pid,[id],id,'float'),rect:{x:230,y:330,width:450,height:315}}; v.floats=[pid];
  } else {
    const p=v.nodes[s+'-primary']; if(!p.tabs.includes(id)) p.tabs.push(id);
    p.activeTabId=id; v.activePaneId=p.id;
  }
  refresh();
}
function open(s,key,host='dock') {
  const data=shared[key];
  return pinned.filesOnOpen({sessionId:s,state:{root:roots[s]},tabActions:{openResource:uri=>{
    const claim=registry.claim(uri);
    ui.opening.push({s,path:roots[s]+'/'+data.path,uri,claim});
    put(s,key,claim,data,host);
  }}})(roots[s]+'/'+data.path);
}
ui.open=open;
ui.float=s=>open(s,'floating','float');
ui.probe=(uri,displayPath)=>put('A','probe',{kind:'text',title:'not-an-oracle',contentId:uri},
  {kind:'text',header:displayPath,current:pages({1:{lines:1,text:'Probe quote'}})});
ui.claimResult=uri=>registry.claim(uri);
ui.update=(s,key,change)=>{
  const v=ui.layouts[s], id=s+'-'+key, old=v.tabs[id];
  v.tabs[id]={...old,fixtureData:{...old.fixtureData,...change}};
  refresh();
};
ui.appendCode=(eof=false)=>ui.update('A','steps',{current:pages({3:code2,1:code1},eof)});
ui.replace=id=>{ui.versions[id]=(ui.versions[id]??1)+1;refresh();};
ui.tab=(s,key)=>{
  const v=ui.layouts[s], tid=s+'-'+key, p=Object.values(v.nodes).find(n=>n.tabs?.includes(tid));
  p.activeTabId=tid;v.activePaneId=p.id;refresh();
};
function close(s,tid){
  const v=ui.layouts[s], p=Object.values(v.nodes).find(n=>n.tabs?.includes(tid));
  p.tabs=p.tabs.filter(id=>id!==tid); if(p.activeTabId===tid) p.activeTabId=p.tabs[0]; delete v.tabs[tid]; refresh();
}
ui.close=(s,key)=>close(s,s+'-'+key);
const intents=s=>({focusPane:pid=>{if(ui.layouts[s].activePaneId!==pid){ui.layouts[s].activePaneId=pid;refresh();}},
  focusTab:tid=>ui.tab(s,tid.slice(s.length+1)),closeTab:tid=>close(s,tid),splitPane:()=>{},addTab:()=>{},floatTab:()=>{},placeTab:()=>{},dropTab:()=>{},unfloatPane:()=>{},moveFloat:()=>{},resizeFloat:()=>{},resizeSplit:()=>{}});
function FileList({s}) {
  return <div data-files-state="tree"><header>Files</header><ul>{Object.entries(shared).map(([key,{path}])=>
    <li key={key} data-files-entry="file" data-files-path={path}><button type="button" data-review-open={key} onClick={()=>open(s,key)}><span>{path}</span></button></li>)}</ul></div>;
}
function Preview({tab}) {
  const {kind,current,wrap=false,header}=tab.fixtureData;
  const useTabInfo=()=>({tab});
  const selected={id:previewId+kind};
  const content=pinned.projectTextPages(current);
  const slot=pinned.textSlotProps(useTabInfo,{wrap},content);
  return <div {...pinned.textOwnerProps(useTabInfo,selected)}>
    <div className="dhJKeW_header"><span data-textpreview-path data-path-label title={header}>{tab.title}</span><button data-textpreview-tool="reload" type="button">Reload</button>
      {tab.id.endsWith('-markdown')&&<button data-review-raw type="button" onClick={()=>ui.update(tab.id[0],'markdown',{kind:'text'})}>Raw text</button>}
    </div>
    <div className="dhJKeW_body" data-textpreview-body>{kind==='code'?<CodeBody {...slot} t={key=>key}/>:kind==='text'?<TextBody {...slot} useTabInfo={useTabInfo}/>:
      <div className="_0RKuNG_document" data-document-markdown><MarkdownText text={content.text} streaming={false} labels={previewLabels}/></div>}
    </div>
  </div>;
}
function Right(){return ['A','B'].map(s=>{
  const v=ui.layouts[s], active=s===ui.active, mark=tab=>({'data-sidebar-right-tab':tab.id,'data-sidebar-right-occurrence':owner(tab.id)});
  return <div key={s} className="P3OORG_session" data-sidebar-right-session={s} hidden={!active}><div className="P3OORG_panel" style={{width:'var(--review-right)','--dsh-sidebar-width':'var(--review-right)'}} data-sidebar-right-session={s} data-sidebar-right-panel="push" data-sidebar-right-open={v.expanded||undefined} aria-hidden={!v.expanded||undefined}>
    <div className="P3OORG_panelBody"><DockLayout state={structuredClone(v)} active={active} canSplit={false} canAddTab={()=>false} keepMounted={()=>true} dropZones="horizontal" labels={labels} intents={intents(s)} renderTabTitle={tab=><span className="P3OORG_tabTitle" {...mark(tab)}>{tab.title}</span>}
      renderTab={tab=><div key={owner(tab.id)} className="P3OORG_tabBody" {...mark(tab)}>{tab.kind==='files'?<FileList s={s}/>:<Preview tab={tab}/>}</div>}/></div></div></div>;
});}
fixture.installSurfaceOnly=()=>{root=createRoot(document.querySelector('[data-rightbar-col]'));refresh();ui.switch('A');};
fixture.installReview=(seed={})=>{
  fixture.installSurfaceOnly();fixture.mount(seed);
  fixture.rawBeforeEffects=structuredClone(fixture.sessions.A.read());
};
fixture.closeReview=()=>{const result=fixture.dispose();if(projectorRoot){projectorRoot.unmount();projectorRoot=null;}if(root){root.unmount();root=null;}return result;};
fixture.renderProjection=(escaped,control)=>{
  projectorRoot??=createRoot(document.querySelector('#projection'));
  const references={openFile:key=>ui.refs.push(['file',key]),openSkill:key=>ui.refs.push(['skill',key])};
  flushSync(()=>projectorRoot.render(<><div id="escaped">{projectUserText(escaped,['label'],['skill'],'skill',references)}</div>
    <div id="unescaped">{projectUserText(control,['label'],['skill'],'skill',references)}</div></>));
};
for (const type of ['pointerdown','pointerup']) document.addEventListener(type,event=>{
  if(event.pointerType==='mouse')ui.events.push({type,trusted:event.isTrusted,target:event.target.tagName,tab:event.target.closest('[data-sidebar-right-tab]')?.dataset.sidebarRightTab??null,x:event.clientX,y:event.clientY});
},true);
