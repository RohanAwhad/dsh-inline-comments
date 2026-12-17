// Extract the shipped owner/renderer functions, not the personal application's boot code.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import ts from '../../../node_modules/typescript/lib/typescript.js';

export const peers = '/Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai';
const hash = s => createHash('sha256').update(s).digest('hex');
const web = join(peers, 'dsh-web-frontend/dist/assets/index-5SrrfWpU.js');
export const assets = dirname(web);
const read = p => readFileSync(p,'utf8');
const code = read(web);
assert.equal(hash(code),'af3ff948cf3f132edbddebea93e2f9f02233b390a94bd4c9842182300be811bb');
const assetDigests = {
  '../index.html':'2146ac6dd90f5b6f3896d79e6b9a933eaecb6d90525a18f8fabfc364016a5da5',
  'vendor-CCJJTK99.js':'38f95ea3ff85b49dc4d8f237db208bbaedd2cb8c31611215c246dde41786ff21',
  'index-BPHePDI_.css':'44a24dd9a31c4e74281562aca1d3d43141aa44c6f38c0fd343f576ce476d405d',
};
for(const [file,digest] of Object.entries(assetDigests)) assert.equal(hash(read(join(assets,file))),digest,file);
const manifest=read(join(assets,'../index.html'));
for(const name of ['index-5SrrfWpU.js','vendor-CCJJTK99.js','index-BPHePDI_.css']) assert.ok(manifest.includes(`./assets/${name}`));
console.log('verified-web-assets',JSON.stringify(assetDigests));


// Resolve the minified bindings with the TS binder; preserve the actual declarations, in order.
// Use the test's shared React/JSX runtime for peer hooks (no second copy of React).
export function pinnedUI() {
  const prog = ts.createProgram([web], {allowJs:true, noLib:true, noResolve:true, target:ts.ScriptTarget.ESNext});
  const file = prog.getSourceFile(web), check=prog.getTypeChecker(), bindings=new Map(), selected=new Map();
  for (const st of file.statements) {
    const ds = ts.isVariableStatement(st) ? st.declarationList.declarations : ts.isImportDeclaration(st) ? st.importClause.namedBindings.elements : st.name ? [st] : [];
    for (const d of ds) if (d.name) bindings.set(d,d.name.text);
  }
  const replacements = {j:"import * as j from 'react';",l:"import * as l from 'react/jsx-runtime';",Rf:"import * as Rf from 'react-dom';"};
  function include(d) {
    if(!bindings.has(d) || selected.has(d)) return;
    const name=bindings.get(d); selected.set(d,'');
    if (replacements[name]) { selected.set(d,replacements[name]); return; }
    if(ts.isImportSpecifier(d)) { selected.set(d,`import {${d.getText(file)}} from './vendor-CCJJTK99.js';`); return; }
    const stmt=ts.isVariableDeclaration(d) ? ((d.parent.flags & ts.NodeFlags.Const) ? 'const ' : (d.parent.flags & ts.NodeFlags.Let) ? 'let ' : 'var ') + d.getText(file) + ';' : d.getText(file);
    selected.set(d,stmt);
    function visit(n) {
      if(ts.isIdentifier(n)) {
        const sym = ts.isShorthandPropertyAssignment(n.parent) ? check.getShorthandAssignmentValueSymbol(n.parent) : check.getSymbolAtLocation(n);
        for(const ref of sym?.declarations ?? []) if (ref!==d) include(ref);
      }
      ts.forEachChild(n,visit);
    }
    ts.forEachChild(d,visit);
  }
  const exports=['DockLayout','MarkdownText','CodeBlock','languageForPath','projectUserText']; const names=exports.map(key => code.match(new RegExp('\\b'+key+':([\\w$]+),'))[1]);
  for (const n of names) { const d=[...bindings.keys()].find(d=>bindings.get(d)===n); assert.ok(d,n); include(d); }
  const ordered=[...selected].sort(([a],[b])=>a.getStart(file)-b.getStart(file)).map(([,s])=>s);
  console.log('shipped-ui',JSON.stringify({sha256:hash(code),exports:Object.fromEntries(exports.map((k,i)=>[k,names[i]])),originalDeclarations:selected.size,appBoot:false}));
  return ordered.join('\n') + `\nexport {${names.map((n,i)=>n+' as '+exports[i]).join(',')}};`;
}

export function peerStyles() {
  const right=read(join(peers,'dsh-client-ui-sidebar-right/lib/client.js')), doc=read(join(peers,'dsh-client-ui-sidebar-documentpreview/lib/client.js'));
  const sheet = read(join(assets,'index-BPHePDI_.css'));
  const built = str => [...str.matchAll(/^\s*const css(?:\$\d+)? = (".*");$/gm)].map(m=>JSON.parse(m[1]));
  const parts=[...built(right).filter(css=>css.includes('P3OORG_panel')), ...built(doc).filter(css=>css.includes('dhJKeW_preview') || css.includes('_0RKuNG_document') || css.includes('Java6a_renderer'))];
  assert.equal(parts.length,4); const mark = sheet.match(/\._markdown_(\w+?)_\d+\{/)[1];
  const codeCard=sheet.match(/\._header_(\w+?)_\d+\{[^{}]*?--dsl-code-card/); // toolbar is ancillary; numbered code + Markdown + frame rules are not.
  const hashes=['6nhg2','7gxqk',mark,codeCard?.[1]].filter(Boolean);
  const rules=[...sheet.matchAll(/[^{}]*\{[^{}]*\}/g)].map(m=>m[0]).filter(s=>hashes.some(h=>s.includes('_'+h+'_')) && !s.includes('url('));
  assert.ok(rules.some(s=>s.includes('counter(source-line)'))); assert.ok(rules.some(s=>s.includes('position:fixed') && s.includes('._float_')));
  return [...rules,...parts].join('\n');
}

export function plainRenderer() {
  const js=read(join(peers,'dsh-client-ui-sidebar-documentpreview/lib/client.js'));
  assert.equal(hash(js),'d8d2b78c89febaef7f1188c7435d01e70693d73494b8f288f09c5c6dedbd7cc5');
  const fn=name=>js.match(new RegExp('\\t\\tfunction '+name+'\\([\\s\\S]*?\\n\\t\\t\\}'))[0];
  const map=js.match(/var TextPreview_module_css_default = (\{[\s\S]*?\n\t\t\});/)[1];
  return `import * as react_jsx_runtime from 'react/jsx-runtime'; const clsx=(...s)=>s.filter(Boolean).join(' '); const TextPreview_module_css_default=${map};\n${fn('linesOf')}\n${fn('TextBody')}\nexport {TextBody};`;
}
