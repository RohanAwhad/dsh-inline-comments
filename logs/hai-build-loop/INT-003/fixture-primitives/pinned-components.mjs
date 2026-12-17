import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const pins = new URL('../../../hai-spec-loop/INT-003/pins/', import.meta.url);
export const PIN_SHA256 = Object.freeze({
  rc2: Object.freeze({
    pdf: 'ba16081d7a3d9bb41a0a10eb9b9789b9891c40738d7428a2e06ebfbac0eb542c',
    documentpreview: 'd8d2b78c89febaef7f1188c7435d01e70693d73494b8f288f09c5c6dedbd7cc5',
  }),
  rc5: Object.freeze({
    pdf: '4999b2541e43e0d71c6affd28bb60969f7a06dc2e45f78ed9d2010ae86f3ccec',
    documentpreview: '99f72f2b3f1155fa66d42ad0cd08c0439b0d92e98616af6c9bb1fa6451119035',
  }),
});

function pinnedLines(pin, chunk) {
  const name = `${pin}-${chunk}.js`;
  const bytes = readFileSync(new URL(name, pins));
  const actual = createHash('sha256').update(bytes).digest('hex');
  if (actual !== PIN_SHA256[pin][chunk]) throw new Error(`${name}: unexpected SHA-256 ${actual}`);
  const lines = bytes.toString('utf8').split('\n');
  return (first, last) => lines.slice(first - 1, last).join('\n');
}

/** @param {'rc2' | 'rc5'} pin @returns {string} classic script for the isolated browser page */
export function pinnedBrowserSource(pin) {
  if (!Object.hasOwn(PIN_SHA256, pin)) throw new Error('Expected rc2 or rc5');
  const pdf = pinnedLines(pin, 'pdf');
  const doc = pinnedLines(pin, 'documentpreview');
  const offset = pin === 'rc5' ? 398 : 0;
  const shifted = (first, last) => doc(first + offset, last + offset);
  const factory = pdf(947, 32657).replace(/^\tfactory: /, '');
  if (!factory.startsWith('(require) => {')) throw new Error('Unexpected PDF factory boundary');
  return `globalThis.createPinnedPreviewBodies = (${bindBodies.toString()})(
    ${factory},
    (require, react, react_jsx_runtime, _deepseek_ai_dsh_client_ui_primitives, _deepseek_ai_dsh_client_store) => {
      ${doc(13, 25)}
      ${doc(35, 95)}
      ${doc(121, 132)}
      ${doc(184, 214)}
      ${doc(228, 235)}
      ${doc(491, 522)}
      ${shifted(4163, 4175)}
      ${shifted(4201, 4612)}
      ${shifted(4883, 4898)}
      ${shifted(4906, 4932)}
      ${shifted(5324, 5415)}
      ${shifted(5568, 5594)}
      ${shifted(5602, 5631)}
      function textOwnerProps(useTabInfo, selected) {
        ${doc(596, 596)}
        return { ${doc(836, 839)} };
      }
      function textBodyProps(state, bindBody) {
        return { ${doc(957, 960)} };
      }
      function renderTextBodySlot(useTabInfo, selected, state, content, { renderSlot, bindScrollport, add, set, t = (key) => key }) {
        ${doc(596, 596)}
        return ${doc(971, 985).trim().slice(0, -1)};
      }
      return { OfficeBody, LazyPdfBody, LoadingIndicator, officeFace, createOfficeStore, sessionFileAddress, ZoomViewport, zoomSurfaceClass, createPdfStore, textOwnerProps, textBodyProps, renderTextBodySlot };
    }
  );`;
}

// Serialized into the page alongside the checked factories, never executed under Node.
function bindBodies(pdfFactory, documentParts) {
  return ({ React, jsxRuntime, primitives }) => {
    const { jsx } = jsxRuntime;
    const noop = () => {};
    const ui = {
      Button: ({ size, ...props }) => jsx('button', { type: 'button', ...props }),
      StateDot: () => null,
      FileTypeIcon: () => null,
      classifyFileType: () => 'fixture',
      Tooltip: ({ children }) => children,
      Menu: ({ anchor }) => anchor,
      IconChevronDownOutlineRegular: () => null,
      IconPlusOutlineRegular: () => '+',
      ...primitives,
    };
    const modules = new Map([
      ['react', React], ['react/jsx-runtime', jsxRuntime],
      ['@deepseek-ai/dsh-client-ui-primitives', ui],
    ]);
    function require(id) {
      if (!modules.has(id)) throw new Error(`Unexpected PDF dependency: ${id}`);
      return modules.get(id);
    }
    let pdf;
    require.async = async (chunk) => {
      if (chunk !== './client.pdf.js') throw new Error(`Unexpected preview chunk: ${chunk}`);
      return pdf ??= pdfFactory(require);
    };
    const parts = documentParts(require, React, jsxRuntime, ui, { defineStore: (declaration) => declaration });
    const { LazyPdfBody, OfficeBody, officeFace, createOfficeStore } = parts;
    const officeStore = createOfficeStore();
    const t = (key, args) => args?.message === undefined ? key : `${key}: ${args.message}`;
    const pdfStore = parts.createPdfStore();
    function PdfFixture(props) {
      const [state, setState] = React.useState(pdfStore.init);
      const actions = React.useMemo(() => Object.fromEntries(Object.entries(pdfStore.actions).map(
        ([name, apply]) => [name, (...args) => setState((prev) => {
          const next = { ...prev, byTab: { ...prev.byTab } };
          apply(next, ...args);
          return next;
        })],
      )), []);
      return jsx(LazyPdfBody, {
        retainTab: noop, ZoomViewport: parts.ZoomViewport, zoomSurfaceClass: parts.zoomSurfaceClass, t, actions,
        useStore: (select) => select(state), ...props, scrollportRef: props.scrollportRef ?? noop,
      });
    }

    function officePdfSlot(name, child, context) {
      if (name !== 'sidebar.right.tab.document.office.pdf' ||
          context.entryKey !== '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/office') {
        throw new Error(`Unexpected Office PDF slot: ${name}/${context.entryKey}`);
      }
      return jsx(PdfFixture, { ...child, useTabInfo: context.hookContext });
    }

    function OfficeSeat({ read, renderSlot = officePdfSlot, ...props }) {
      const [state, setState] = React.useState(officeStore.init);
      const [revision, setRevision] = React.useState(1);
      const storeActions = React.useMemo(() => Object.fromEntries(Object.entries(officeStore.actions).map(
        ([name, apply]) => [name, (...args) => setState((previous) => {
          const next = { ...previous, byTab: { ...previous.byTab } };
          apply(next, ...args);
          return next;
        })],
      )), []);
      const describe = (error) => error.message ?? error.code;
      const { load } = React.useMemo(() => officeFace(read, describe)(undefined, storeActions), [read, storeActions]);
      return jsx(OfficeBody, {
        wrap: false, retainTab: noop, t, ...props, renderSlot, load, useStore: (select) => select(state),
        content: { kind: 'renderer', revision, reload: () => setRevision((n) => n + 1), loaded: noop, failed: noop },
      });
    }

    function OfficeFixture(props) {
      return jsx(OfficeSeat, props, props.resourceAddress);
    }

    return { ...parts, officePdfSlot, OfficeFixture, PdfFixture, loadPdfBody: () => require.async('./client.pdf.js') };
  };
}
