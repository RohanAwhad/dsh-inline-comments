# Optional I-004 fixture primitives (DSH 0.2.0-rc.2)

Use with the bounded fixture in [approved spec v2](/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-002-sidebar-comment-locations/spec.md#L158-L163), not as evidence of product behavior. No change to the prior fixture or I-005.

- [pinned-source.mjs](<./pinned-source.mjs#L7-L31>) checks exact file bytes against SHA-256 before slicing. Use `loadPinnedFixture()` for Node, or return `pinnedFixtureSource(process.env.DSH_PINNED)` as the JavaScript `contents` of a new `review:pinned-int002` case in the reviewer's copy of the [existing in-memory loader](<../M2-r1/fixture.mjs#L18-L25>). The generated module uses no Node APIs; only the source loader does.
- In the reviewer-owned copy of [the pinned web extractor](<../M2-r1/peer-source.mjs#L10-L14>), append `,'languageForPath','projectUserText'` after `'CodeBlock'` in [the exports array](<../M2-r1/peer-source.mjs#L42>). The existing binder takes the actual declarations and their dependencies from the checked web entry (`languageForPath` → `lc`, `projectUserText` → `Tk`). Keep the binder's normal dependency traversal in the browser fixture.

## Wiring inside the existing fixture

```jsx
import * as f from 'review:pinned-int002';
import { CodeBlock, languageForPath, projectUserText } from 'review:pinned-ui';
import * as jsxRuntime from 'react/jsx-runtime';

const registry = f.createTextRegistry(run => run());
const CodeBody = f.bindCodeBody({ jsxRuntime, CodeBlock, languageForPath });
const catalog = { byId: { A: { cwd: '/fixture/project' } } };
const onOpen = f.filesOnOpen({
  sessionId: 'A',
  state: { root: catalog.byId.A.cwd }, // already seeded Files state
  tabActions: { openResource: uri => mountClaim({ id: 'A-code', ...registry.claim(uri) }) },
});
// Attach to the existing fixture row's click, not a manually fabricated URI:
// onOpen('/fixture/project/src/steps.ts');

function PreviewBody({ tab, current }) { // keep `tab` and its owner stable as `current.pages` changes
  const useTabInfo = () => ({ tab }); // tab record actually delivered to mountClaim
  const selected = { id: '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/code' };
  const content = f.projectTextPages(current); // already-selected text-pages state
  return <div {...f.textOwnerProps(useTabInfo, selected)}>
    <div className="dhJKeW_body" data-textpreview-body>
      {content && <CodeBody {...f.textSlotProps(useTabInfo, { wrap: false }, content)} t={key => key}/>}
    </div>
  </div>;
}
const page1 = { pages: { 1: { lines: 2, text: '// intro\nconst alpha = 1;' } }, eof: false };
const page2 = { pages: { ...page1.pages, 3: { lines: 1, text: '  return alpha + 2;' } }, eof: true };
// Rerender the same owner with page2. Do not mount two CodeBodies or pre-join the strings.
```

`mountClaim` is the reviewer's local DockLayout store update; keep the claim's `kind`, `title` and `contentId` unchanged. `textSlotProps` accepts `{bindScrollport, add, set}` as its optional fourth argument for the fixture's existing callbacks. Use the existing real TextBody/MarkdownText wiring for other renderers; the owner helper works with their selected IDs too. For UC-010, render the real `projectUserText(sentSource, ['label'], ['skill'], 'skill', references)` on codec output and an independently known unescaped control. Supply inert, recorded `openFile`/`openSkill` callbacks if modeling the [sent bubble's references](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-chat/lib/client.js#L1370-L1376>).

| Boundary | Pinned source (inclusive shipped lines) |
|---|---|
| File opener and producer | [FilesBody `onOpen`](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-files/lib/client.js#L649-L651>) → [workspace-path functions](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-files/lib/client.js#L363-L417>) |
| Registered sidebar claim/session-only address filter | [SidebarRightTabRegistry and bundled matcher](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-right/lib/client.js#L6755-L8851>), [parser](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js#L34-L95>), [textDefinition](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js#L1052-L1088>) and [its registration](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js#L6806-L6811>) |
| Owner uses claimed tab | [useTabInfo binding](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js#L595-L601>) → [settled owner props](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js#L835-L839>) |
| Pages → slot → one CodeBlock | [loadedPages](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js#L459-L464>), [memo callback](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js#L645-L646>), [text branch](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js#L769-L775>), [slot props](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js#L971-L979>), [CodeBody](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-sidebar-documentpreview/lib/client.js#L5034-L5060>) |
| Sent-text projector | [Readable primitives source](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-client-ui-primitives/lib/index.js#L6684-L6790>), executable `Tk` from the checked [web manifest entry](</Users/rawhad/.npm/_npx/1e7f6d9597241db0/node_modules/@deepseek-ai/dsh-web-frontend/dist/index.html#L10-L13>) |

## Smoke and limits

```sh
'/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin/node' logs/hai-build-loop/INT-002-pinned-fixture/smoke.mjs
```

[Smoke](<./smoke.mjs>) uses Node only, with the real JSX runtime and pinned projector; it checks `CodeBody` props against the actual (unmounted) `CodeBlock` declaration. The smoke leaves out the render-only dependencies because the shipped vendor chunk needs a DOM. No browser was started and no product bundle was built or loaded.

Only the loaded `text-pages` branch and settled owner expressions are extracted, not the full FilesBody, navigator, TextPreview hooks, renderer selection, or read/reload lifecycle. The claim checks URI scope, not catalog presence or origin versus foreground owner. Use explicitly separate negative fixtures for states unreachable through the seeded opener (e.g. an unknown Files cwd or a rejected `absolute` scope). The reviewer still owns mounted DOM, selection, draft/codec assertions, exact attribution oracles, and every I-004 gate.
