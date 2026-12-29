window.__ModuleLoader__.load({ id: '@rohanawhad/dsh-inline-comments', factory(require) { const module = { exports: {} };
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client.tsx
var client_exports = {};
__export(client_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(client_exports);
var React = __toESM(require("react"), 1);

// src/locations.ts
var PREFIX = "dsh-resource://file/session/";
var SEPARATOR = /[\\/]/;
var UNSAFE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\p{Bidi_Control}]/u;
var SCHEME = /^[a-z][a-z0-9+.-]*:/i;
var safeSegment = (value) => !!value.trim() && value !== "." && value !== ".." && !SEPARATOR.test(value) && !UNSAFE.test(value) && !SCHEME.test(value.trimStart());
function decodeSegment(raw) {
  let invalid = false;
  const value = raw.replace(/(?:%[\da-f]{2})+|%/gi, (run) => {
    if (run === "%") {
      invalid = true;
      return "";
    }
    const bytes = Uint8Array.from(run.slice(1).split("%"), (hex) => parseInt(hex, 16));
    const text = new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes);
    if (text.includes("\uFFFD")) {
      const encoded = new TextEncoder().encode(text);
      if (encoded.length !== bytes.length || !encoded.every((byte, i) => byte === bytes[i])) invalid = true;
    }
    return text;
  });
  return invalid || SEPARATOR.test(value) ? void 0 : value;
}
function cleanSegments(segments) {
  const parts = segments.filter((segment) => segment !== "" && segment !== ".");
  return parts.every(safeSegment) ? parts : void 0;
}
function rootedPath(path) {
  if (path.startsWith("///")) return { anchor: "/", segments: path.slice(1).split("/"), safeAnchor: true };
  const value = /^(?:[a-z]:[/\\]|[/\\]{2})/i.test(path) ? path.replaceAll("\\", "/") : path;
  if (value.startsWith("//")) {
    const root = /^\/\/([^/]+)(\/+)([^/]+)(?:\/|$)/.exec(value);
    if (!root) return { anchor: "//", segments: [], safeAnchor: false };
    const [prefix, server, separator, share] = root;
    return {
      anchor: `//${server}/${share}`,
      segments: value.slice(prefix.length).split("/"),
      safeAnchor: separator === "/" && safeSegment(server) && safeSegment(share)
    };
  }
  const anchor = /^(?:[a-z]:)?\//i.exec(value)?.[0];
  if (anchor) return { anchor, segments: value.slice(anchor.length).split("/"), safeAnchor: true };
}
var startsWithParts = (parts, prefix) => prefix.every((part, i) => parts[i] === part);
function addressedFile(resource) {
  if (!resource?.startsWith(PREFIX)) return;
  const components = resource.slice(PREFIX.length).split(/[?#]/, 1)[0].split("/").map(decodeSegment);
  if (components.length < 2 || !components.every((part) => part !== void 0)) return;
  const [sessionId, ...decoded] = components;
  if (!sessionId.trim() || sessionId === "." || sessionId === ".." || UNSAFE.test(sessionId)) return;
  const absolute = rootedPath(decoded.join("/"));
  const segments = absolute?.segments ?? decoded;
  const basename = segments.at(-1);
  if (!basename || !safeSegment(basename)) return;
  return { sessionId, absolute, segments, filename: { kind: "filename", value: basename } };
}
function resolveFilename(resource) {
  return addressedFile(resource)?.filename;
}
function resolveFileLabel(resource, destinationSessionId, cwdOfResourceSession, headerPath2) {
  const addressed = addressedFile(resource);
  if (!addressed) return;
  const { sessionId, absolute, segments, filename } = addressed;
  const parts = cleanSegments(segments);
  if (!parts || absolute?.safeAnchor === false) return filename;
  const cwd = rootedPath(cwdOfResourceSession(sessionId) ?? "");
  const root = cwd?.safeAnchor ? cleanSegments(cwd.segments) : void 0;
  let relative = parts;
  if (absolute) {
    if (!root || absolute.anchor !== cwd?.anchor || !startsWithParts(parts, root) || parts.length === root.length) return filename;
    relative = parts.slice(root.length);
  } else if (sessionId !== destinationSessionId && !root) return filename;
  const header = rootedPath(headerPath2 ?? "");
  if (header) {
    const shown = cleanSegments(header.segments);
    if (!header.safeAnchor || !shown || !startsWithParts(shown.slice(-relative.length), relative) || root && (header.anchor !== cwd?.anchor || shown.length !== root.length + relative.length || !startsWithParts(shown, root))) return filename;
  }
  return { kind: "workspace-relative", value: relative.join("/") };
}
function isSidebarLocation(value) {
  if (!value || typeof value !== "object" || !("renderer" in value) || !("file" in value)) return false;
  const { renderer, file } = value;
  if (!file || typeof file !== "object" || !("kind" in file) || !("value" in file) || typeof file.value !== "string") return false;
  const lines = "lines" in value ? value.lines : void 0;
  if (renderer === "markdown" || renderer === "pdf" || renderer === "office") {
    return file.kind === "filename" && lines === void 0 && safeSegment(file.value);
  }
  if (renderer !== "code" && renderer !== "text") return false;
  if (file.kind === "filename" ? !safeSegment(file.value) : file.kind !== "workspace-relative" || !file.value.split("/").every(safeSegment)) return false;
  return lines === void 0 || lines !== null && typeof lines === "object" && "first" in lines && "last" in lines && typeof lines.first === "number" && typeof lines.last === "number" && Number.isSafeInteger(lines.first) && Number.isSafeInteger(lines.last) && lines.first >= 1 && lines.first <= lines.last;
}
function formatLocation({ file, lines }) {
  return file.value + (lines ? `:${lines.first}${lines.first === lines.last ? "" : `-${lines.last}`}` : "");
}

// src/comments.ts
var SOURCE = "dsh-inline-comments";
var escapeXml = (value) => value.replace(/[&<>"'\n\r\t]/g, (char) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
  "\n": "&#10;",
  "\r": "&#13;",
  "	": "&#9;"
})[char]);
var ENTITY = /&(amp|lt|gt|quot|apos|#10|#13|#9);/g;
var unescapeXml = (value) => value.replace(ENTITY, (entity) => ({
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
  "&#10;": "\n",
  "&#13;": "\r",
  "&#9;": "	"
})[entity]);
var PATTERN = '<dsh-(response|sidebar)-comment version="([12])" id="([^"<>]+)" session-id="([^"<>]+)"(?: message-id="([^"<>]+)" seq="([0-9]+(?:\\.[0-9]+)?(?:e[+-]?[0-9]+)?)")?>\\s*(?:<source renderer="(code|text|markdown|pdf|office)" file-kind="(workspace-relative|filename)"(?: first-line="([0-9]+)" last-line="([0-9]+)")?>([^<]*)<\\/source>\\s*)?<quote>([^<]*)<\\/quote>\\s*<comment>([^<]*)<\\/comment>\\s*<\\/dsh-\\1-comment>';
var validSeq = (seq) => Number.isFinite(seq) && seq >= 0 && seq <= Number.MAX_SAFE_INTEGER;
function serializeComment(note) {
  const sidebar2 = note.origin === "sidebar";
  const location = sidebar2 ? note.location : void 0;
  const validSource = sidebar2 ? note.id.trim() && note.sessionId.trim() : note.id && note.sessionId && note.messageId && validSeq(note.seq);
  if (!validSource || !note.quote.trim() || !note.comment.trim()) {
    throw new Error("A comment needs source coordinates, a quote, and nonempty comment text.");
  }
  if (location !== void 0 && !isSidebarLocation(location)) throw new Error("Invalid sidebar comment location.");
  const tag = sidebar2 ? "dsh-sidebar-comment" : "dsh-response-comment";
  const coordinates = sidebar2 ? "" : ` message-id="${escapeXml(note.messageId)}" seq="${note.seq}"`;
  const lines = location?.lines ? ` first-line="${location.lines.first}" last-line="${location.lines.last}"` : "";
  const source = location ? `<source renderer="${location.renderer}" file-kind="${location.file.kind}"${lines}>${escapeXml(location.file.value)}</source>` : "";
  return `<${tag} version="${location ? 2 : 1}" id="${escapeXml(note.id)}" session-id="${escapeXml(note.sessionId)}"${coordinates}>${source}<quote>${escapeXml(note.quote)}</quote><comment>${escapeXml(note.comment)}</comment></${tag}>`;
}
function formatComment(note) {
  const sidebar2 = note.origin === "sidebar";
  const heading = sidebar2 ? "selected sidebar text" : `selected assistant text
Source: message ${note.messageId}, sequence ${note.seq}`;
  const source = sidebar2 && note.location ? `
Source: ${formatLocation(note.location).replace(/[%@]|\s+(?=\/)/gu, encodeURIComponent)}` : "";
  const quote = note.quote.replace(sidebar2 ? /\r\n?|\n/g : /\r?\n/g, "\n> ");
  return `

### Comment on ${heading}${source}

> ${quote}

My comment:
${note.comment}

`;
}
function fromMatch([ref, kind, version, id, sessionId, messageId, rawSeq, renderer, fileKind, first, last, file, quote, comment]) {
  if (ref.replace(ENTITY, "").includes("&")) return void 0;
  const located = version === "2";
  if (located !== (renderer !== void 0) || located && kind !== "sidebar") return void 0;
  const note = { id: unescapeXml(id), sessionId: unescapeXml(sessionId), quote: unescapeXml(quote), comment: unescapeXml(comment) };
  if (!note.quote.trim() || !note.comment.trim()) return void 0;
  if (kind === "sidebar") {
    if (messageId || !note.id.trim() || !note.sessionId.trim()) return void 0;
    if (!located) return { ...note, origin: "sidebar" };
    const location = {
      renderer,
      file: { kind: fileKind, value: unescapeXml(file) },
      ...first === void 0 ? {} : { lines: { first: Number(first), last: Number(last) } }
    };
    return isSidebarLocation(location) ? { ...note, origin: "sidebar", location } : void 0;
  }
  const seq = Number(rawSeq);
  return messageId && validSeq(seq) ? { ...note, messageId: unescapeXml(messageId), seq } : void 0;
}
function parseComment(value) {
  const trimmed = value.trim();
  const match = new RegExp(`^${PATTERN}$`).exec(trimmed);
  return match && match[0] === trimmed ? fromMatch(match) : void 0;
}
function overlapsOccurrence(state, start, end) {
  return state.occurrences.some((item) => item.offset < end && item.offset + item.length > start);
}
function persistedComments(state) {
  const response = [], sidebar2 = [];
  const spans = [];
  const opaque = [...state.occurrences].sort((a, b) => a.offset - b.offset);
  let islandStart = 0;
  for (const { offset, length } of [...opaque, { offset: state.draft.length, length: 0 }]) {
    for (const match of state.draft.slice(islandStart, offset).matchAll(/<(\/?)dsh-(response|sidebar)-comment(?=[\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>/g)) {
      const [tag, closing, kind] = match;
      const start = islandStart + match.index;
      const end = start + tag.length;
      if (overlapsOccurrence(state, start, end)) continue;
      const open = kind === "response" ? response : sidebar2;
      if (closing) {
        const opening = open.pop();
        if (opening !== void 0) spans.push({ start: opening, end });
      } else if (!tag.endsWith("/>")) open.push(start);
    }
    islandStart = Math.max(islandStart, offset + length);
  }
  const result = [];
  let coveredUntil = 0;
  for (const { start, end } of spans.sort((a, b) => a.start - b.start)) {
    const nested = start < coveredUntil;
    coveredUntil = Math.max(coveredUntil, end);
    if (nested || overlapsOccurrence(state, start, end)) continue;
    const ref = state.draft.slice(start, end);
    const note = parseComment(ref);
    if (note) result.push({ note, start, end, draftRev: state.draftRev, ref });
  }
  return result;
}
function detectOffset(state, clipboardOffset) {
  let removed = 0;
  for (const item of state.occurrences) {
    if (clipboardOffset <= item.offset) break;
    if (clipboardOffset < item.offset + item.length) return item.offset - removed + 1;
    removed += item.length - 1;
  }
  return clipboardOffset - removed;
}
function spanFor(state, start, end = start) {
  return { start: detectOffset(state, start), end: detectOffset(state, end), draftRev: state.draftRev };
}
function ownedOccurrence(state, target) {
  return state.occurrences.find((item) => item.occurrenceId === target.occurrenceId && item.ref === target.ref && item.source === SOURCE);
}
function occurrenceSpan(state, target) {
  const current = ownedOccurrence(state, target);
  return current && spanFor(state, current.offset, current.offset + current.length);
}
function popupPosition(anchor, size, viewport) {
  const margin = 12;
  const left = Math.max(margin, Math.min((anchor.left + anchor.right - size.width) / 2, viewport.width - size.width - margin));
  const above = anchor.top - size.height - 8;
  const preferred = above >= margin ? above : anchor.bottom + 8;
  return { left, top: Math.max(margin, Math.min(preferred, viewport.height - size.height - margin)) };
}

// src/draft.ts
function createDraftBridge(ctx, sessionId, t, insertText) {
  const input = () => {
    const scope = ctx.sessions.scope(sessionId);
    return scope?.get("conversation")?.input.for(scope);
  };
  return {
    read: () => input()?.state.getSnapshot(),
    put(note, target) {
      const facade = input();
      const state = facade?.state.getSnapshot();
      if (!facade || !state || state.phase !== "plain") return false;
      const { draft, draftRev, occurrences } = state;
      const ref = serializeComment(note);
      let start = draft.length, end = start;
      let replacedId;
      if (target && "draftRev" in target) {
        ({ start, end } = target);
        const original = target.ref ?? ref;
        if (target.draftRev !== draftRev || start < 0 || end > draft.length || draft.slice(start, end) !== original || overlapsOccurrence(state, start, end)) return false;
        const captured = parseComment(original);
        if (!captured || serializeComment(captured) !== ref) return false;
      } else if (target) {
        const old = ownedOccurrence(state, target);
        if (!old) return false;
        start = old.offset;
        end = start + old.length;
        replacedId = old.occurrenceId;
      }
      const addsSpace = target && (draft[end] !== " " || occurrences.some((item) => item.offset === end));
      if (addsSpace && !insertText) return false;
      const preview = note.comment.replace(/\s+/g, " ").slice(0, 36);
      const applied = facade.insertReference({ source: SOURCE, ref, label: t("chip", { preview }), clipboardText: ref }, spanFor(state, start, end));
      if (!applied || !addsSpace || !insertText) return applied;
      const current = facade.state.getSnapshot();
      const after = start + ref.length;
      if (current.phase === "plain" && current.draftRev === draftRev + 1 && current.occurrences.length === occurrences.length + (replacedId === void 0 ? 1 : 0) && current.draft === draft.slice(0, start) + ref + " " + draft.slice(end) && !overlapsOccurrence(current, after, after + 1)) {
        const chip = current.occurrences.find((item) => item.source === SOURCE && item.ref === ref && item.offset === start && item.length === ref.length);
        if (chip && !occurrences.some((item) => item.occurrenceId === chip.occurrenceId) && !current.occurrences.some((item) => item.occurrenceId === replacedId)) {
          insertText("", spanFor(current, after, after + 1));
        }
      }
      return true;
    }
  };
}
function demoteComments(bridge, insertText) {
  const targets = bridge.read()?.occurrences.filter((item) => item.source === SOURCE).reverse() ?? [];
  for (const target of targets) {
    const current = bridge.read();
    if (!current || current.phase !== "plain") return false;
    const span = occurrenceSpan(current, target);
    if (span && !insertText(target.ref, span)) return false;
  }
  return true;
}

// src/selection.ts
var CONVERSATION = "[data-conversation-content][data-conversation-session]";
var PDF = "[data-pdf-preview]";
var RENDERER = `[data-document-markdown],[data-code-preview],[data-textpreview-plain],${PDF}`;
var CODE_SURFACE = "[data-code-block-content] pre code";
var TAB = "[data-sidebar-right-tab][data-sidebar-right-occurrence]";
var PANE = "[data-dockkit-pane],[data-dockkit-float]";
var OWNER = `${RENDERER},[data-textpreview-body],[data-document-preview],${TAB},${PANE},[data-sidebar-right-panel],[data-sidebar-right-session],[data-rightbar-col]`;
var CONTROL = 'button,input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="tab"],[role="toolbar"],[role="textbox"],[role="status"],[data-dockkit-float-title],[data-code-block-banner],[data-inline-comments-ui],iframe,object,embed,img,svg,canvas,video,audio';
var PREVIEW = "@deepseek-ai/dsh-client-ui-sidebar-documentpreview/";
var PDF_PAGE = "[data-pdf-page]";
var PDF_TEXT = "[data-pdf-text]";
var ZOOM_FRAME = "[data-document-zoom-frame]";
var ZOOM_PORT = "[data-document-zoom-scrollport]";
var ZOOM_SURFACE = "[data-document-zoom-surface]";
var PDF_STATUS = '[role="alert"],[role="status"],[data-textpreview-failed],[data-textpreview-meta-failed]';
var PDF_SENTINEL = "div.endOfContent:empty";
var PDF_WRAPPER = "span.markedContent";
var DOCUMENT_SLOT = "sidebar.right.tab.document";
var OFFICE_NATIVE_SLOT = "sidebar.right.tab.document.office.native";
var OFFICE_PDF_SLOT = "sidebar.right.tab.document.office.pdf";
var SVG_NS = "http://www.w3.org/2000/svg";
var HTML_NS = "http://www.w3.org/1999/xhtml";
var GLYPH_SHAPES = /* @__PURE__ */ new Set(["path", "circle", "ellipse", "line", "polyline", "polygon", "rect"]);
var GLYPH_SVG_ATTRS = /* @__PURE__ */ new Set(["width", "height", "viewBox", "fill", "xmlns", "class", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "fill-rule", "clip-rule", "aria-hidden"]);
var GLYPH_SHAPE_ATTRS = /* @__PURE__ */ new Set(["d", "cx", "cy", "r", "rx", "ry", "x", "y", "x1", "y1", "x2", "y2", "points", "width", "height", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "fill-rule", "clip-rule", "transform"]);
var LINK_SHAPE_ATTRS = /* @__PURE__ */ new Set([...GLYPH_SHAPE_ATTRS, "vector-effect"]);
var FILE_MENTION = "_fileMention_1ypvv_85";
var FILE_LINK = "_fileLink_1ypvv_59";
var LINK_ICON = "_linkIcon_1ypvv_94";
var FILE_MENTION_V3 = "G5Nw3G_fileMention";
var FILE_LINK_V3 = "G5Nw3G_fileLink";
var LINK_ICON_V3 = "G5Nw3G_linkIcon";
var MARKDOWN_ROOT_V3 = "G5Nw3G_markdown";
var MATHML_NS = "http://www.w3.org/1998/Math/MathML";
var BLOCKS = "p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,pre,.katex-display";
var MATH_WRAPPERS = ".katex,.katex-display,.katex-mathml,.katex-html,.katex-error,math";
var RESERVED_MATH = /* @__PURE__ */ new Set(["katex", "katex-display", "katex-mathml", "katex-html", "katex-error"]);
var MATHML_ELEMENTS = /* @__PURE__ */ new Set(["math", "semantics", "annotation", "mrow", "mi", "mn", "mo", "mtext", "mspace", "mfrac", "msqrt", "mroot", "mstyle", "merror", "mpadded", "mphantom", "mtable", "mtr", "mtd", "munder", "mover", "munderover", "msub", "msup", "msubsup", "mmultiscripts", "mprescripts", "none", "menclose", "mstack", "mlongdiv", "msgroup", "msrow", "mscarries", "mscarry", "msline"]);
var MATHML_ATTRS = /* @__PURE__ */ new Set(["mathvariant", "mathsize", "mathcolor", "mathbackground", "stretchy", "symmetric", "lspace", "rspace", "minsize", "maxsize", "width", "height", "depth", "voffset", "linethickness", "scriptlevel", "displaystyle", "movablelimits", "accent", "accentunder", "notation", "columnspacing", "rowspacing", "columnlines", "rowlines", "frame", "framespacing", "columnalign", "rowalign", "columnspan", "rowspan", "align", "separator", "form", "fence"]);
var MATH_SPAN_ATTRS = /* @__PURE__ */ new Set(["class", "style"]);
var MATH_HTML_ATTRS = /* @__PURE__ */ new Set(["class", "style", "aria-hidden"]);
var MATH_SVG_ATTRS = /* @__PURE__ */ new Set([...[...GLYPH_SVG_ATTRS].filter((name) => name !== "aria-hidden"), "preserveAspectRatio", "style"]);
var MATH_SHAPE_ATTRS = /* @__PURE__ */ new Set([...GLYPH_SHAPE_ATTRS, "preserveAspectRatio", "style"]);
var STYLE_LENGTH_PROPS = /* @__PURE__ */ new Set(["border-bottom-width", "border-right-width", "border-top-width", "border-width", "bottom", "height", "left", "margin", "margin-left", "margin-right", "margin-top", "min-width", "padding-left", "top", "vertical-align", "width"]);
var STYLE_COLOR_PROPS = /* @__PURE__ */ new Set(["background-color", "border-color", "color"]);
var STYLE_LENGTH = /^[-+]?(?:0|[0-9]+(?:\.[0-9]+)?)(?:em|pt|px|ex|%)?$/;
var STYLE_COLOR = /^(?:#[0-9A-Fa-f]{3,8}|[A-Za-z]+|(?:rgb|rgba|hsl|hsla)\([0-9.,%\s]+\))$/;
var MSTYLE_STYLE = /^text-shadow: 0\.02em 0\.01em 0\.04px;?$/;
var MPADDED_STYLE = /^border: (?:0|[0-9]+(?:\.[0-9]+)?)em solid (?:#[0-9A-Fa-f]{3,8}|[A-Za-z]+);?$/;
function concealed(el, collapsedPanel, glyphRoot = false) {
  if (el.matches("[hidden],[inert]") || !glyphRoot && el !== collapsedPanel && el.getAttribute("aria-hidden") === "true") return true;
  const style = getComputedStyle(el);
  return style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse" || style.contentVisibility === "hidden" || style.opacity === "0";
}
function visible(el, collapsedPanel, exempt) {
  if (!el.isConnected) return false;
  for (let p = el; p; p = p.parentElement) if (concealed(p, collapsedPanel, !!exempt?.(p))) return false;
  return true;
}
function foregroundConversation(dock, sessionId) {
  const room = dock?.closest(CONVERSATION);
  if (!room || room.dataset.conversationSession !== sessionId || !dock?.parentElement || !visible(dock.parentElement)) return;
  const rooms = [...room.ownerDocument.querySelectorAll(CONVERSATION)].filter((el) => !el.parentElement?.closest(CONVERSATION) && visible(el));
  if (rooms.length === 1 && rooms[0] === room && room.querySelectorAll("[data-inline-comments-dock]").length === 1) return room;
}
var elementOf = (node) => node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
function edge(node, offset, end) {
  let child = node.childNodes[offset - Number(end)];
  if (!child) return elementOf(node);
  while (end ? child.lastChild : child.firstChild) child = end ? child.lastChild : child.firstChild;
  return elementOf(child);
}
function clipBounds(start) {
  let left = 0, top = 0, right = innerWidth, bottom = innerHeight;
  for (let el = start; el; el = el.parentElement) {
    const { overflowX, overflowY, position, display } = getComputedStyle(el);
    if (display !== "contents" && (overflowX !== "visible" || overflowY !== "visible")) {
      const r = el.getBoundingClientRect();
      if (overflowX !== "visible") {
        left = Math.max(left, r.left);
        right = Math.min(right, r.right);
      }
      if (overflowY !== "visible") {
        top = Math.max(top, r.top);
        bottom = Math.min(bottom, r.bottom);
      }
    }
    if (position === "fixed") break;
  }
  return { left, top, right, bottom };
}
function placementGeometry(range, start) {
  const box = range.getBoundingClientRect();
  if (!hasArea(box)) return;
  let x = 0, y = 0, fixed = false;
  for (let el = start; el; el = el.parentElement) {
    const style = getComputedStyle(el);
    if (style.position === "fixed") {
      fixed = true;
      break;
    }
    if (style.overflowX !== "visible") x += el.scrollLeft;
    if (style.overflowY !== "visible") y += el.scrollTop;
  }
  if (!fixed) {
    x += window.scrollX;
    y += window.scrollY;
  }
  return [box.left + x, box.top + y, box.right + x, box.bottom + y];
}
function visibleAnchor(range, start) {
  const { left, top, right, bottom } = clipBounds(start);
  if (right <= left || bottom <= top || ![...range.getClientRects()].some((r2) => r2.width > 0 && r2.height > 0 && r2.right > left && r2.bottom > top && r2.left < right && r2.top < bottom)) return;
  const r = range.getBoundingClientRect();
  return { left: Math.max(left, r.left), top: Math.max(top, r.top), right: Math.min(right, r.right), bottom: Math.min(bottom, r.bottom) };
}
function textAnchor(range, start) {
  const bounds = clipBounds(start);
  if (bounds.right <= bounds.left || bounds.bottom <= bounds.top) return;
  const root = elementOf(range.commonAncestorContainer) ?? start;
  const doc = root.ownerDocument;
  const slice = doc.createRange();
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
  });
  let union, hit = false, brSince = 0;
  const add = (text, from, to) => {
    slice.setStart(text, from);
    slice.setEnd(text, to);
    for (const r of slice.getClientRects()) {
      union = union ? { left: Math.min(union.left, r.left), top: Math.min(union.top, r.top), right: Math.max(union.right, r.right), bottom: Math.max(union.bottom, r.bottom) } : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      if (hasArea(r) && r.right > bounds.left && r.bottom > bounds.top && r.left < bounds.right && r.top < bounds.bottom) hit = true;
    }
  };
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node;
      if (el.namespaceURI === HTML_NS && el.localName === "br" && range.intersectsNode(el)) brSince++;
      continue;
    }
    const text = node, svg = text.parentElement?.closest("svg");
    if (svg && toleratedGlyph(svg)) continue;
    let from = text === range.startContainer ? range.startOffset : 0;
    const to = text === range.endContainer ? range.endOffset : text.length;
    if (from >= to) continue;
    if (text.parentElement?.closest(".katex-mathml") || isScaffoldNewline(text)) continue;
    if (brSince > 0 && text.data.startsWith("\n", from)) from++;
    if (from >= to) continue;
    let kept = false;
    if (text.parentElement?.closest(".katex-html")) {
      let run = from;
      for (let i = from; i < to; i++) {
        if (text.data.charCodeAt(i) !== 8203) continue;
        if (i > run) {
          add(text, run, i);
          kept = true;
        }
        run = i + 1;
      }
      if (to > run) {
        add(text, run, to);
        kept = true;
      }
    } else {
      add(text, from, to);
      kept = true;
    }
    if (kept) brSince = 0;
  }
  if (!union || !hit) return;
  const clipped = {
    left: Math.max(bounds.left, union.left),
    top: Math.max(bounds.top, union.top),
    right: Math.min(bounds.right, union.right),
    bottom: Math.min(bounds.bottom, union.bottom)
  };
  return hasArea(clipped) ? clipped : void 0;
}
function cleanRange(range, surface, plain, collapsedPanel, allowGlyph = false, allowChip = false, allowMath = false) {
  const common = elementOf(range.commonAncestorContainer);
  const root = common && surface.contains(common) ? common : surface;
  if (root.closest("[data-ref-chip]") || (allowChip || allowMath) && root.closest("form")) return;
  const mathCache = /* @__PURE__ */ new Map();
  const chipCache = /* @__PURE__ */ new Map();
  const mathOf = (el) => {
    const mroot = outerMathRoot(el, surface);
    if (!mroot || mroot.closest("form")) return;
    if (!mathCache.has(mroot)) mathCache.set(mroot, validMathRoot(mroot) ?? null);
    return mathCache.get(mroot) ?? void 0;
  };
  const chipOf = (el) => {
    if (!allowChip) return;
    const button = el.closest("button");
    if (!button || !surface.contains(button)) return;
    if (!chipCache.has(button)) chipCache.set(button, validChip(button) ?? null);
    const check = chipCache.get(button);
    return check && chipPlacement(button, surface) ? { button, check } : void 0;
  };
  const features = { glyph: allowGlyph && selectedGlyph(range, surface), chip: false, math: false };
  for (const el of surface.querySelectorAll(MATH_WRAPPERS)) {
    if (!range.intersectsNode(el)) continue;
    if (!allowMath || el.matches(".katex-error") || !mathOf(el)) return;
    features.math = true;
  }
  const rootMath = mathOf(root);
  if (!visible(root, collapsedPanel, (el) => el === rootMath?.html)) return;
  const closest = root.closest(CONTROL);
  if (closest && !(allowChip && chipOf(closest)?.button === closest)) return;
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | (plain ? NodeFilter.SHOW_TEXT : 0), {
    acceptNode: (n) => range.intersectsNode(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
  });
  for (let n = root; n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) {
      if (!n.parentElement?.closest("pre[data-textpreview-page] [data-textpreview-line]")) return;
      continue;
    }
    const el = n;
    if (el.matches("[data-ref-chip]") || (allowChip || allowMath) && el.matches("form")) return;
    const chip = chipOf(el);
    const math = allowMath ? mathOf(el) : void 0;
    const svg = allowGlyph ? el.closest("svg") : null;
    const glyph = svg && toleratedGlyph(svg) ? svg : null;
    const allowed = !!glyph || !!chip || !!math;
    if ((el.namespaceURI === MATHML_NS || el.namespaceURI === SVG_NS) && !allowed) return;
    if (el.matches(CONTROL) && !allowed) return;
    const hiddenMathml = !!math && !!el.closest(".katex-mathml");
    if (el !== surface && el.matches(`${OWNER},[data-chat-flow-kind],[data-chat-group-part="reasoning"]`) || !hiddenMathml && concealed(el, collapsedPanel, el === glyph || el === chip?.check.icon || el === math?.html || !!math && el.localName === "svg") || getComputedStyle(el).userSelect === "none") return;
  }
  if (allowChip) {
    for (const button of surface.querySelectorAll("button")) {
      if (!range.intersectsNode(button)) continue;
      if (!chipOf(button)) return;
      features.chip = true;
    }
  }
  return features;
}
function sidebar(start, end, room) {
  const above = (el) => el?.parentElement?.closest(OWNER);
  const renderer = start.closest(OWNER), body = above(renderer), preview = above(body), tab = above(preview);
  const pane = above(tab), panel = above(pane), view = above(panel), column = above(view);
  if (!renderer?.matches(RENDERER) || !body?.hasAttribute("data-textpreview-body") || !preview?.hasAttribute("data-document-preview") || !tab?.matches(TAB) || !pane?.matches(PANE) || !panel?.hasAttribute("data-sidebar-right-panel") || !view?.hasAttribute("data-sidebar-right-session") || !column?.hasAttribute("data-rightbar-col") || above(column) || !column.parentElement?.contains(room) || column.contains(room) || !column.parentElement.querySelector(":scope > [data-shell-overlay]") || column.parentElement.querySelectorAll(":scope > [data-rightbar-col]").length !== 1 || panel.dataset.sidebarRightSession !== room.dataset.conversationSession || view.dataset.sidebarRightSession !== room.dataset.conversationSession) return;
  const views = [...column.querySelectorAll("[data-sidebar-right-session]:not([data-sidebar-right-panel])")].filter((el) => above(el) === column && visible(el));
  if (views.length !== 1 || views[0] !== view) return;
  const float = pane.hasAttribute("data-dockkit-float"), paneId = float ? pane.dataset.dockkitFloat : pane.dataset.dockkitPane;
  const host = pane.closest("[data-dockkit-host]")?.dataset.dockkitHost;
  const collapsed = !panel.hasAttribute("data-sidebar-right-open");
  if (!paneId || float && pane.hasAttribute("data-dockkit-pane") || host !== void 0 && host !== (float ? "float" : "dock") || collapsed && !float || tab.closest("[data-dockkit-tab],[data-dockkit-float-title]")) return;
  const collapsedPanel = collapsed && float ? panel : void 0;
  const bodies = [...panel.querySelectorAll(`div${TAB}`)].filter((el) => {
    const parent = above(el);
    return parent?.matches(PANE) && above(parent) === panel && (!collapsed || parent.hasAttribute("data-dockkit-float")) && (parent === pane || el.dataset.sidebarRightOccurrence === tab.dataset.sidebarRightOccurrence) && visible(el, collapsedPanel);
  });
  if (bodies.length !== 1 || bodies[0] !== tab) return;
  const heads = [...pane.querySelectorAll(float ? "[data-dockkit-float-title]" : '[data-dockkit-tab][role="tab"][aria-selected="true"]')].filter((head) => head.closest(PANE) === pane && !head.closest(TAB) && visible(head, collapsedPanel));
  const title = heads[0]?.querySelector(TAB);
  const { sidebarRightTab: id, sidebarRightOccurrence: occurrence } = tab.dataset;
  if (!id || !occurrence || heads.length !== 1 || !title || title.dataset.sidebarRightTab !== id || title.dataset.sidebarRightOccurrence !== occurrence || !float && heads[0].dataset.dockkitTab !== id || pane.dataset.dockkitContent !== void 0 && pane.dataset.dockkitContent !== id || !visible(title, collapsedPanel)) return;
  const plain = renderer.hasAttribute("data-textpreview-plain"), code = renderer.hasAttribute("data-code-preview");
  const selected = preview.dataset.documentPreview;
  const kind = renderer.matches(PDF) ? selected === PREVIEW + "office" ? "office" : "pdf" : plain ? "text" : code ? "code" : "markdown";
  if (selected !== PREVIEW + kind) return;
  const surface = code ? start.closest(CODE_SURFACE) : renderer;
  if (!surface || !renderer.contains(surface) || !surface.contains(end)) return;
  return {
    renderer: kind,
    root: renderer,
    surface,
    owner: preview,
    body,
    pane,
    title,
    collapsedPanel,
    version: JSON.stringify([paneId, id, occurrence, preview.dataset.documentPreview, preview.dataset.textpreviewUrl])
  };
}
var emptyNode = (node) => node.nodeType === Node.COMMENT_NODE || node.nodeType === Node.TEXT_NODE && !node.nodeValue;
var allowlisted = (el, names) => [...el.attributes].every((attr) => names.has(attr.name));
function glyphShape(el, link = false) {
  if (el.namespaceURI !== SVG_NS || !GLYPH_SHAPES.has(el.localName)) return false;
  const vector = link && el.localName === "path" && el.hasAttribute("vector-effect");
  if (!allowlisted(el, vector ? LINK_SHAPE_ATTRS : GLYPH_SHAPE_ATTRS)) return false;
  if (vector && el.getAttribute("vector-effect") !== "non-scaling-stroke") return false;
  return [...el.childNodes].every(emptyNode);
}
function glyphGroup(el, link = false) {
  if (el.namespaceURI !== SVG_NS || el.localName !== "g" || !allowlisted(el, GLYPH_SHAPE_ATTRS)) return false;
  return [...el.childNodes].every((node) => emptyNode(node) || node instanceof Element && glyphShape(node, link));
}
function glyphTree(svg, link = false) {
  if (svg.namespaceURI !== SVG_NS || svg.localName !== "svg" || svg.getAttribute("aria-hidden") !== "true" || !allowlisted(svg, GLYPH_SVG_ATTRS)) return false;
  return [...svg.childNodes].every((node) => emptyNode(node) || node instanceof Element && (node.localName === "g" ? glyphGroup(node, link) : glyphShape(node, link)));
}
function toleratedGlyph(svg) {
  if (!glyphTree(svg, true)) return false;
  const anchor = svg.parentElement;
  if (!anchor || anchor.namespaceURI !== HTML_NS || anchor.localName !== "a" || !anchor.hasAttribute("href")) return false;
  for (let sibling = svg.previousSibling; sibling; sibling = sibling.previousSibling) if (!emptyNode(sibling)) return false;
  return true;
}
function selectedGlyph(range, surface) {
  return [...surface.querySelectorAll("svg")].some((svg) => range.intersectsNode(svg) && toleratedGlyph(svg));
}
var classTokens = (el) => (el.getAttribute("class") ?? "").trim().split(/\s+/).filter(Boolean);
var exactAttributes = (el, names) => {
  const actual = el.getAttributeNames();
  return actual.length === names.length && names.every((name) => actual.includes(name));
};
var htmlElement = (el, name) => el.namespaceURI === HTML_NS && el.localName === name;
function chipIcon(svg, v3) {
  return svg.getAttribute("class") === (v3 ? LINK_ICON_V3 : LINK_ICON) && glyphTree(svg, v3);
}
function validHtmlStyle(style) {
  if (style === "") return true;
  const parts = style.split(";");
  if (parts[parts.length - 1] === "") parts.pop();
  if (!parts.length) return false;
  for (const raw of parts) {
    const colon = raw.indexOf(":");
    if (colon <= 0) return false;
    const property = raw.slice(0, colon).trim();
    const value = raw.slice(colon + 1).trim();
    if (!property || !value) return false;
    if (STYLE_LENGTH_PROPS.has(property)) {
      const tokens = value.split(/\s+/);
      if (tokens.length > 4 || !tokens.every((token) => STYLE_LENGTH.test(token))) return false;
    } else if (STYLE_COLOR_PROPS.has(property)) {
      if (!STYLE_COLOR.test(value)) return false;
    } else if (property === "border-right-style" || property === "border-style") {
      if (value !== "solid") return false;
    } else if (property === "position") {
      if (value !== "relative") return false;
    } else if (property === "text-shadow") {
      const tokens = value.split(/\s+/);
      if (tokens.length !== 3 || !tokens.every((token) => STYLE_LENGTH.test(token))) return false;
    } else return false;
  }
  return true;
}
function validMathStyle(el) {
  const style = el.getAttribute("style");
  if (style === null) return true;
  if (el.localName === "mstyle") return MSTYLE_STYLE.test(style);
  if (el.localName === "mpadded") return MPADDED_STYLE.test(style);
  return false;
}
function mathmlTree(el) {
  if (el.namespaceURI !== MATHML_NS || !MATHML_ELEMENTS.has(el.localName)) return false;
  if (el.localName === "annotation") {
    return exactAttributes(el, ["encoding"]) && el.getAttribute("encoding") === "application/x-tex" && [...el.childNodes].every((node) => node.nodeType === Node.TEXT_NODE);
  }
  for (const attr of el.attributes) {
    const name = attr.name;
    if (name === "style") {
      if (!validMathStyle(el)) return false;
      continue;
    }
    if (name === "linebreak") {
      if (el.localName !== "mspace" || attr.value !== "newline") return false;
      continue;
    }
    if (name === "largeop") {
      if (el.localName !== "mo" || attr.value !== "false") return false;
      continue;
    }
    if (name === "xmlns") {
      if (el.localName !== "math" || attr.value !== MATHML_NS) return false;
      continue;
    }
    if (name === "display") {
      if (el.localName !== "math" || attr.value !== "block") return false;
      continue;
    }
    if (name === "encoding" || !MATHML_ATTRS.has(name)) return false;
  }
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) continue;
    if (node.nodeType !== Node.ELEMENT_NODE) return false;
    const child = node;
    if (child.localName === "math" || !mathmlTree(child)) return false;
  }
  return true;
}
function katexShape(el) {
  if (el.namespaceURI !== SVG_NS || el.localName !== "path" && el.localName !== "line") return false;
  if (!allowlisted(el, MATH_SHAPE_ATTRS)) return false;
  if (el.hasAttribute("style") && !validHtmlStyle(el.getAttribute("style"))) return false;
  return el.childNodes.length === 0;
}
function katexHtmlNode(node) {
  if (node.nodeType === Node.TEXT_NODE) return true;
  if (node.nodeType !== Node.ELEMENT_NODE) return false;
  const el = node;
  if (el.namespaceURI === HTML_NS && el.localName === "span") {
    if (!allowlisted(el, MATH_SPAN_ATTRS)) return false;
    if (el.hasAttribute("style") && !validHtmlStyle(el.getAttribute("style"))) return false;
    if (classTokens(el).some((token) => RESERVED_MATH.has(token))) return false;
    return [...el.childNodes].every(katexHtmlNode);
  }
  if (el.namespaceURI === SVG_NS && el.localName === "svg") {
    if (!allowlisted(el, MATH_SVG_ATTRS)) return false;
    if (el.hasAttribute("style") && !validHtmlStyle(el.getAttribute("style"))) return false;
    if (classTokens(el).some((token) => RESERVED_MATH.has(token))) return false;
    return [...el.childNodes].every((child) => child.nodeType === Node.ELEMENT_NODE && (child.localName === "path" || child.localName === "line") && katexShape(child));
  }
  return false;
}
function validKatexHtmlRoot(root) {
  if (!htmlElement(root, "span") || root.getAttribute("class") !== "katex-html" || root.getAttribute("aria-hidden") !== "true" || !allowlisted(root, MATH_HTML_ATTRS)) return false;
  if (root.hasAttribute("style") && !validHtmlStyle(root.getAttribute("style"))) return false;
  return [...root.childNodes].every(katexHtmlNode);
}
function validKatexRoot(root) {
  if (!htmlElement(root, "span") || root.getAttribute("class") !== "katex" || root.getAttributeNames().length !== 1) return;
  if (root.childNodes.length !== 2) return;
  const mathml = root.childNodes[0], html = root.childNodes[1];
  if (!(mathml instanceof Element) || !htmlElement(mathml, "span") || mathml.getAttribute("class") !== "katex-mathml" || mathml.getAttributeNames().length !== 1) return;
  if (!(html instanceof Element) || !validKatexHtmlRoot(html)) return;
  if (mathml.childNodes.length !== 1) return;
  const math = mathml.firstChild;
  if (!(math instanceof Element) || math.namespaceURI !== MATHML_NS || math.localName !== "math" || math.getAttribute("xmlns") !== MATHML_NS || !mathmlTree(math)) return;
  return { html };
}
function validMathRoot(root) {
  if (htmlElement(root, "span") && root.getAttribute("class") === "katex-display") {
    if (root.getAttributeNames().length !== 1 || root.childNodes.length !== 1) return;
    const child = root.firstChild;
    if (!(child instanceof Element) || !htmlElement(child, "span") || child.getAttribute("class") !== "katex") return;
    return validKatexRoot(child);
  }
  return validKatexRoot(root);
}
function outerMathRoot(el, surface) {
  let root;
  for (let p = el; p && surface.contains(p); p = p.parentElement) {
    if (p.matches(".katex,.katex-display")) root = p;
    if (p === surface) break;
  }
  return root;
}
function allowedInlineNode(node) {
  if (node.nodeType === Node.TEXT_NODE) return true;
  if (node.nodeType !== Node.ELEMENT_NODE) return false;
  const el = node;
  if (el.namespaceURI !== HTML_NS) return false;
  if (el.localName === "strong" || el.localName === "em" || el.localName === "del") {
    return el.attributes.length === 0 && [...el.childNodes].every(allowedInlineNode);
  }
  if (el.localName === "code") return el.attributes.length === 0 && [...el.childNodes].every((child) => child.nodeType === Node.TEXT_NODE);
  if (el.localName === "br") return el.attributes.length === 0 && el.childNodes.length === 0;
  if (el.localName === "span") {
    if (el.getAttribute("class") !== "katex" || el.getAttributeNames().length !== 1 || el.parentElement?.closest(".katex-display")) return false;
    return !!validKatexRoot(el);
  }
  return false;
}
function chipLabelText(button, icon) {
  const walker = button.ownerDocument.createTreeWalker(button, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node;
    if (icon.contains(text) || text.parentElement?.closest(".katex-mathml")) continue;
    if (text.data.replaceAll("\u200B", "").trim().length > 0) return true;
  }
  return false;
}
function validChip(button) {
  if (!htmlElement(button, "button") || button.getAttribute("type") !== "button") return;
  const parent = button.parentElement;
  const children = [...button.childNodes];
  let index = 0;
  while (index < children.length && emptyNode(children[index])) index++;
  if (index >= children.length) return;
  const icon = children[index];
  if (!(icon instanceof Element)) return;
  const chipAttributes = (required) => {
    const names = button.getAttributeNames(), tabindex = names.includes("tabindex");
    if (tabindex && button.getAttribute("tabindex") !== "0") return false;
    const allowed = tabindex ? [...required, "tabindex"] : required;
    return names.length === allowed.length && allowed.every((name) => names.includes(name));
  };
  if (parent && htmlElement(parent, "code")) {
    if (parent.attributes.length !== 0 || parent.childNodes.length !== 1 || parent.firstChild !== button || !chipAttributes(["type", "class", "title", "aria-label"]) || !button.getAttribute("title") || !button.getAttribute("aria-label")) return;
    const v32 = button.getAttribute("class") === FILE_MENTION_V3;
    if (!v32 && button.getAttribute("class") !== FILE_MENTION || !chipIcon(icon, v32)) return;
    const rest = children.slice(index + 1);
    if (rest.length !== 1 || rest[0].nodeType !== Node.TEXT_NODE || !rest[0].nodeValue.replaceAll("\u200B", "").trim()) return;
    return { icon };
  }
  if (button.closest("code") || !chipAttributes(["type", "class", "title"]) || !button.getAttribute("title")) return;
  const tokens = classTokens(button);
  if (tokens.length !== 2 || tokens[0] === tokens[1]) return;
  const v3 = tokens.includes(FILE_MENTION_V3) && tokens.includes(FILE_LINK_V3);
  if (!v3 && !(tokens.includes(FILE_MENTION) && tokens.includes(FILE_LINK)) || !chipIcon(icon, v3)) return;
  if (!children.slice(index + 1).every(allowedInlineNode) || !chipLabelText(button, icon)) return;
  return { icon };
}
function chipPlacement(button, surface) {
  if (!surface.contains(button) || button.closest("form")) return false;
  for (let p = button.parentElement; p && p !== surface; p = p.parentElement) {
    if (p.matches(`a,form,[data-ref-chip],${CONTROL}`)) return false;
  }
  return true;
}
var isScaffoldNewline = (text) => {
  if (text.data !== "\n" || !text.parentElement || text.parentElement.namespaceURI !== HTML_NS) return false;
  const parent = text.parentElement;
  return parent.localName === "blockquote" || parent.localName === "li" || parent.matches(`div._markdown_1ypvv_5,div.${MARKDOWN_ROOT_V3}`);
};
var sameRowCells = (a, b) => {
  if (!a || !b || a === b || a.localName !== "td" && a.localName !== "th" || b.localName !== "td" && b.localName !== "th") return false;
  const row = a.closest("tr");
  return !!row && row === b.closest("tr");
};
var blockOf = (text) => text.parentElement?.closest(BLOCKS) ?? null;
function projectSelection(range, root) {
  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
  });
  let text = "", brSince = 0, visible2 = false, hidden = false, previous = null, hasPrevious = false;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node;
      if (el.namespaceURI === HTML_NS && el.localName === "br" && range.intersectsNode(el)) brSince++;
      continue;
    }
    const slice = node;
    const from = slice === range.startContainer ? range.startOffset : 0;
    const to = slice === range.endContainer ? range.endOffset : slice.length;
    if (from >= to) continue;
    if (slice.parentElement?.closest(".katex-mathml")) {
      hidden = true;
      continue;
    }
    const inHtml = !!slice.parentElement?.closest(".katex-html");
    if (inHtml) visible2 = true;
    if (isScaffoldNewline(slice)) continue;
    let value = slice.data.slice(from, to);
    if (brSince > 0 && value.startsWith("\n")) value = value.slice(1);
    if (inHtml) value = value.replaceAll("\u200B", "");
    if (!value) continue;
    const block = blockOf(slice);
    if (hasPrevious) {
      if (block !== previous) text += sameRowCells(previous, block) ? "	" : previous?.matches("p,blockquote") ? "\n\n" : "\n";
      else if (brSince > 0) text += "\n".repeat(brSince);
    }
    text += value;
    previous = block;
    hasPrevious = true;
    brSince = 0;
  }
  return { text, visible: visible2, hidden };
}
var onlyRangeChildren = (range, parent, ...allowed) => [...parent.childNodes].every((node) => emptyNode(node) || node instanceof Element && allowed.includes(node) || !range.intersectsNode(node));
function pdfPage(range, page) {
  if (page.matches(`${OWNER},${CONTROL}`)) return;
  if (onlyRangeChildren(range, page)) return null;
  const surface = page.firstElementChild, canvas = surface?.firstElementChild, overlay = canvas?.nextElementSibling;
  const layer = overlay?.firstElementChild;
  if (!(surface instanceof HTMLElement) || !surface.matches(ZOOM_SURFACE) || !onlyRangeChildren(range, page, surface) || !canvas?.matches("canvas") || canvas.hasChildNodes() || !overlay?.matches(PDF_TEXT) || surface.childElementCount !== 2 || !(layer instanceof HTMLElement) || !layer.matches(".textLayer") || overlay.childElementCount !== 1 || !onlyRangeChildren(range, surface, canvas, overlay) || !onlyRangeChildren(range, overlay, layer) || [surface, overlay, layer].some((el) => el.matches(`${OWNER},${CONTROL}`))) return;
  const glyphs = [];
  const walker = layer.ownerDocument.createTreeWalker(layer, NodeFilter.SHOW_ALL, {
    acceptNode: (node) => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (emptyNode(node)) continue;
    if (node instanceof Text) {
      const from = node === range.startContainer ? range.startOffset : 0;
      const to = node === range.endContainer ? range.endOffset : node.length;
      if (from >= to) continue;
      const span = node.parentElement;
      if (!span.matches('span[role="presentation"]:not(.markedContent)') || span.childNodes.length !== 1 || getComputedStyle(span).userSelect === "none") return;
      glyphs.push({ text: node, from, to });
    } else if (!(node instanceof HTMLElement) || node.matches(`${OWNER},${CONTROL},${PDF_PAGE},${PDF_TEXT},${ZOOM_FRAME},${ZOOM_PORT},${ZOOM_SURFACE}`) || !(node.parentElement === layer || node.parentElement?.matches(PDF_WRAPPER)) || !(node.matches(`${PDF_WRAPPER},${PDF_SENTINEL},br[role="presentation"]:empty`) || node.matches('span[role="presentation"]') && node.childNodes.length === 1 && node.firstChild instanceof Text)) return;
  }
  if (!glyphs.length) return null;
  const sentinels = layer.querySelectorAll(".endOfContent");
  if (page.childElementCount !== 1 || page.querySelector(PDF_STATUS) || page.querySelectorAll(".textLayer").length !== 1 || page.querySelectorAll(PDF_TEXT).length !== 1 || page.querySelectorAll(ZOOM_SURFACE).length !== 1 || sentinels.length !== 1 || !sentinels[0].matches(PDF_SENTINEL) || !(sentinels[0].parentElement === layer || sentinels[0].parentElement?.matches(PDF_WRAPPER))) return;
  return { surface, layer, glyphs };
}
function clipRect(a, b, x = true, y = true) {
  return {
    left: x ? Math.max(a.left, b.left) : a.left,
    right: x ? Math.min(a.right, b.right) : a.right,
    top: y ? Math.max(a.top, b.top) : a.top,
    bottom: y ? Math.min(a.bottom, b.bottom) : a.bottom
  };
}
var rectValues = ({ left, top, right, bottom }) => [left, top, right, bottom];
var hasArea = (r) => r.right > r.left && r.bottom > r.top && rectValues(r).every(Number.isFinite);
function clientRect(el) {
  const { left, top, width, height } = el.getBoundingClientRect();
  const x = el.offsetWidth ? width / el.offsetWidth : 0, y = el.offsetHeight ? height / el.offsetHeight : 0;
  const l = left + el.clientLeft * x, t = top + el.clientTop * y;
  return { left: l, top: t, right: l + el.clientWidth * x, bottom: t + el.clientHeight * y };
}
function hostSlot(el, name) {
  return !!el && el.localName === "div" && el.namespaceURI === HTML_NS && el.getAttribute("data-slot") === name && !el.matches(`${OWNER},${CONTROL}`);
}
function officeBodyContainer(el, body) {
  return !!el && el !== body && el.localName === "div" && el.namespaceURI === HTML_NS && !el.hasAttribute("data-slot") && !el.matches(`${OWNER},${CONTROL}`);
}
function officeNativeChain(frame, body) {
  const pdf = frame.parentElement, container = pdf?.parentElement ?? null;
  const native = container?.parentElement ?? null, documentSlot = native?.parentElement ?? null;
  if (!hostSlot(pdf, OFFICE_PDF_SLOT) || !officeBodyContainer(container, body) || !hostSlot(native, OFFICE_NATIVE_SLOT) || !documentSlot || !hostSlot(documentSlot, DOCUMENT_SLOT) || documentSlot.parentElement !== body) return false;
  const slots = [...body.querySelectorAll("[data-slot]")];
  return slots.length === 3 && slots[0] === documentSlot && slots[1] === native && slots[2] === pdf;
}
function frameInBody(frame, body, renderer) {
  const parent = frame.parentElement;
  if (!parent) return false;
  if (renderer === "pdf") return parent === body || hostSlot(parent, DOCUMENT_SLOT) && parent.parentElement === body;
  const container = hostSlot(parent, OFFICE_PDF_SLOT) ? parent.parentElement : parent;
  if (!officeBodyContainer(container, body)) return false;
  const above = container.parentElement;
  if (above === body || !!above && hostSlot(above, DOCUMENT_SLOT) && above.parentElement === body) return true;
  return renderer === "office" && officeNativeChain(frame, body);
}
function previewFrameBody(body, owner) {
  const bodies = owner.querySelectorAll("[data-textpreview-body]");
  if (bodies.length !== 1 || bodies[0] !== body) return false;
  const wrappers = owner.querySelectorAll("[data-textpreview-content]");
  if (body.parentElement === owner) return wrappers.length === 0;
  const wrapper = body.parentElement;
  return wrapper !== null && wrapper.parentElement === owner && htmlElement(wrapper, "div") && wrapper.hasAttribute("data-textpreview-content") && wrappers.length === 1 && wrappers[0] === wrapper;
}
function pdfSelection(range, passage, room) {
  const { root, body, owner, pane, title, collapsedPanel } = passage;
  const port = root.parentElement, frame = port?.parentElement;
  if (!port?.matches(ZOOM_PORT) || !frame?.matches(ZOOM_FRAME) || frame.closest(CONTROL) || !previewFrameBody(body, owner) || !frameInBody(frame, body, passage.renderer) || [PDF, ZOOM_FRAME, ZOOM_PORT].some((marker) => body.querySelectorAll(marker).length !== 1) || !onlyRangeChildren(range, port, root) || !visible(root, collapsedPanel) || [...owner.querySelectorAll(PDF_STATUS)].some((el) => !root.contains(el))) return;
  const mode = frame.dataset.documentZoomMode, zoom = Number(getComputedStyle(frame).getPropertyValue("--document-zoom"));
  if (mode !== "fit-width" && mode !== "fixed" || !Number.isFinite(zoom) || zoom <= 0) return;
  const pages = [], nodes = /* @__PURE__ */ new Set(), content = [];
  const track = (el) => {
    for (let parent = el; parent && !nodes.has(parent); parent = parent.parentElement) nodes.add(parent);
  };
  track(title);
  track(room);
  const portBox = clientRect(port), paneBox = clientRect(pane);
  if (!hasArea(portBox) || !hasArea(paneBox)) return;
  const paneClip = clipRect(clipRect({ left: 0, top: 0, right: innerWidth, bottom: innerHeight }, portBox), paneBox);
  const layout = [mode, zoom, innerWidth, innerHeight, port.scrollLeft, port.scrollTop, ...rectValues(portBox), ...rectValues(paneBox)];
  const numbers = /* @__PURE__ */ new Map();
  for (const page of root.querySelectorAll(PDF_PAGE)) {
    const number = page.dataset.pdfPage;
    numbers.set(number, (numbers.get(number) ?? 0) + 1);
  }
  const slice = root.ownerDocument.createRange();
  let previous, anchor, painted = false;
  for (const page of root.childNodes) {
    if (emptyNode(page) || !range.intersectsNode(page)) continue;
    if (!(page instanceof HTMLElement) || !page.matches(PDF_PAGE)) return;
    const selected = pdfPage(range, page);
    if (selected === void 0) return;
    if (!selected) {
      if (!page.contains(range.startContainer) && !page.contains(range.endContainer)) return;
      continue;
    }
    const number = positiveLine(page.dataset.pdfPage);
    if (number === void 0 || numbers.get(String(number)) !== 1 || previous !== void 0 && number !== previous + 1) return;
    previous = number;
    pages.push(page);
    content.push(number);
    const { layer, surface, glyphs } = selected;
    if (!visible(layer, collapsedPanel)) return;
    const box = surface.getBoundingClientRect();
    if (!hasArea(box)) return;
    layout.push(number, ...rectValues(box));
    for (const { text, from, to } of glyphs) {
      let clip = clipRect(paneClip, box);
      const span = text.parentElement;
      for (let el = span; el; el = el.parentElement) {
        const style = getComputedStyle(el);
        if (el !== collapsedPanel && concealed(el, collapsedPanel)) return;
        const x = style.overflowX !== "visible", y = style.overflowY !== "visible";
        if ((x || y) && style.display !== "contents") clip = clipRect(clip, clientRect(el), x, y);
        if (style.position === "fixed") break;
      }
      track(span);
      nodes.add(text);
      layout.push(from, to, text.data.slice(from, to), ...rectValues(clip));
      content.push(from, to, text.data.slice(from, to));
      slice.setStart(text, from);
      slice.setEnd(text, to);
      for (const rect of slice.getClientRects()) {
        if (!hasArea(rect)) continue;
        painted = true;
        layout.push(...rectValues(rect));
        const fragment = clipRect(clip, rect);
        if (!anchor && hasArea(fragment)) anchor = fragment;
      }
    }
  }
  if (!pages.length || !painted) return;
  return { ...anchor ? { anchor } : {}, pdf: { body, root, pages, nodes: [...nodes], layout, content, mode, zoom } };
}
var textOf = (node) => node instanceof Element || node.nodeType === Node.TEXT_NODE ? node.textContent ?? "" : "";
function selectedTextSpan(surface, range, length) {
  const prefix = surface.ownerDocument.createRange();
  prefix.selectNodeContents(surface);
  if (!surface.contains(range.startContainer)) return { start: 0, end: length };
  prefix.setEnd(range.startContainer, range.startOffset);
  const start = prefix.toString().length;
  return { start, end: start + length };
}
function codeLines({ root, surface }, { start, end }) {
  const block = surface.closest("[data-code-block-content]")?.parentElement;
  if (!surface.parentElement?.matches("pre") || !block?.matches('[data-line-numbers="true"]') || !root.contains(block) || root.querySelectorAll(CODE_SURFACE).length !== 1) return;
  let offset = 0, line = 0, first = 0, last = 0, expectRow = true;
  for (const node of surface.childNodes) {
    const text = textOf(node);
    if (node instanceof Element && node.matches("span.line")) {
      if (!expectRow || text.includes("\n")) return;
      line++;
      expectRow = false;
    } else if (text) {
      if (expectRow || node.nodeType !== Node.TEXT_NODE || text !== "\n") return;
      expectRow = true;
    }
    offset += text.length;
    if (text && offset > start) {
      first ||= line;
      last = line;
    }
    if (offset >= end) return first ? { first, last } : void 0;
  }
}
function positiveLine(raw) {
  const line = Number(raw);
  if (Number.isSafeInteger(line) && line > 0 && String(line) === raw) return line;
}
function plainLines(surface, { start, end }) {
  let offset = 0, first = 0, last = 0;
  for (const page of surface.childNodes) {
    const size = textOf(page).length;
    if (!size || offset + size <= start) {
      offset += size;
      continue;
    }
    if (!(page instanceof HTMLElement) || !page.matches("pre[data-textpreview-page]")) return;
    const pageStart = positiveLine(page.dataset.textpreviewPage);
    if (pageStart === void 0) return;
    let index = 0;
    for (const row of page.childNodes) {
      const text = textOf(row);
      if (row instanceof HTMLElement && row.matches("div[data-textpreview-line]")) {
        if (!text.endsWith("\n") || text.indexOf("\n") !== text.length - 1) return;
        if (offset + text.length > start) {
          const line = positiveLine(row.dataset.textpreviewLine);
          if (line === void 0 || line !== pageStart + index || last && line !== last + 1) return;
          first ||= line;
          last = line;
        }
        index++;
      } else if (text) return;
      offset += text.length;
      if (offset >= end) return first ? { first, last } : void 0;
    }
  }
}
function headerPath(owner) {
  const labels = owner.querySelectorAll(":scope > :not([data-textpreview-body]) > span[data-textpreview-path][data-path-label]");
  if (labels.length === 1) return labels[0].getAttribute("title") ?? void 0;
}
function resolveSidebarLocation(passage, range, length, destinationSessionId, cwdOfResourceSession) {
  const { owner, renderer, surface } = passage;
  if (renderer === "pdf" || renderer === "office") {
    const file2 = resolveFilename(owner.dataset.textpreviewUrl);
    return file2 && { renderer, file: file2 };
  }
  const file = resolveFileLabel(owner.dataset.textpreviewUrl, destinationSessionId, cwdOfResourceSession, headerPath(owner));
  if (!file) return;
  if (renderer === "markdown") return { renderer, file: { kind: "filename", value: file.value.slice(file.value.lastIndexOf("/") + 1) } };
  const span = selectedTextSpan(surface, range, length);
  const lines = renderer === "code" ? codeLines(passage, span) : plainLines(surface, span);
  return lines ? { renderer, file, lines } : { renderer, file };
}
function pdfRootOf(range) {
  const common = elementOf(range.commonAncestorContainer);
  return common?.closest(PDF) ?? (common?.matches(ZOOM_PORT) ? common.querySelector(`:scope > ${PDF}`) : void 0);
}
function rangeBounds(range) {
  const { startContainer, startOffset, endContainer, endOffset } = range;
  const withoutSentinel = (node, offset) => node instanceof HTMLElement && node.matches(`.textLayer,${PDF_WRAPPER}`) && node.closest(".textLayer")?.parentElement?.matches(PDF_TEXT) && node.closest(PDF) ? offset - [...node.children].filter((child) => child.matches(PDF_SENTINEL) && [...node.childNodes].indexOf(child) < offset).length : offset;
  return { startContainer, startOffset: withoutSentinel(startContainer, startOffset), endContainer, endOffset: withoutSentinel(endContainer, endOffset) };
}
function resolve(selection, room, nodes, cwdOfResourceSession, requireAnchor) {
  if (!room || selection?.rangeCount !== 1 || selection.isCollapsed) return;
  const range = selection.getRangeAt(0);
  const { startContainer, startOffset, endContainer, endOffset } = range;
  if (!startContainer.isConnected || !endContainer.isConnected || startContainer.ownerDocument !== room.ownerDocument || endContainer.ownerDocument !== room.ownerDocument) return;
  const bounds = rangeBounds(range), pdfRoot = pdfRootOf(range);
  if (pdfRoot) {
    const passage2 = sidebar(pdfRoot, pdfRoot, room);
    if (!passage2) return;
    const rendered = pdfSelection(range, passage2, room);
    if (!rendered || requireAnchor && !rendered.anchor) return;
    const geometry2 = placementGeometry(range, passage2.root);
    const quote2 = selection.toString();
    if (!quote2.trim()) return;
    const location2 = resolveSidebarLocation(passage2, range, quote2.length, room.dataset.conversationSession, cwdOfResourceSession);
    const source2 = location2 ? { origin: "sidebar", location: location2 } : { origin: "sidebar" };
    return { source: source2, quote: quote2, owner: passage2.owner, version: passage2.version, bounds, ...rendered, ...geometry2 ? { geometry: geometry2 } : {} };
  }
  const start = edge(startContainer, startOffset, false), end = edge(endContainer, endOffset, true);
  if (!start || !end || !start.isConnected || !end.isConnected || start.ownerDocument !== room.ownerDocument || end.ownerDocument !== room.ownerDocument) return;
  const boundsStart = elementOf(range.commonAncestorContainer) ?? start;
  const visibleRect = visibleAnchor(range, boundsStart);
  if (requireAnchor && (!visibleRect || visibleRect.right <= visibleRect.left || visibleRect.bottom <= visibleRect.top)) return;
  if (!requireAnchor && ![...range.getClientRects()].some(hasArea)) return;
  const geometry = placementGeometry(range, boundsStart);
  const row = start.closest("[data-chat-flow-kind]");
  if (row) {
    const key = row.dataset.chatNodeKey, node = key && nodes.get(key);
    if (row.closest(CONVERSATION) !== room || end.closest("[data-chat-flow-kind]") !== row || row.dataset.chatFlowKind !== "assistant-step" || start.closest('[data-chat-group-part="reasoning"]') || !node || node.kind !== "assistant-step" || node.data.status === "running" || !node.data.finalNode) return;
    const features2 = cleanRange(range, row, false, void 0, true, true, true);
    if (!features2) return;
    const projected2 = features2.math ? projectSelection(range, boundsStart) : void 0;
    if (projected2?.hidden && !projected2.visible) return;
    const anchor2 = features2.glyph || features2.chip || features2.math ? textAnchor(range, boundsStart) : visibleRect;
    if (requireAnchor && !anchor2) return;
    const { seq, messageId = key } = node.data.finalNode;
    const quote2 = projected2?.visible ? projected2.text.trim() : selection.toString().trim();
    if (quote2) return {
      source: { messageId, seq },
      quote: quote2,
      owner: row,
      version: JSON.stringify([key, messageId, seq]),
      bounds,
      ...anchor2 ? { anchor: anchor2 } : {},
      ...geometry ? { geometry } : {}
    };
    return;
  }
  const passage = sidebar(start, end, room);
  if (!passage || passage.renderer === "pdf" || passage.renderer === "office") return;
  const markdown = passage.renderer === "markdown";
  const features = cleanRange(range, passage.surface, passage.renderer === "text", passage.collapsedPanel, markdown, false, markdown);
  if (!features) return;
  const projected = features.math ? projectSelection(range, boundsStart) : void 0;
  if (projected?.hidden && !projected.visible) return;
  const anchor = markdown && (features.glyph || features.math) ? textAnchor(range, boundsStart) : visibleRect;
  if (requireAnchor && !anchor) return;
  const quote = markdown ? projected?.visible ? projected.text : selection.toString() : range.toString();
  if (!quote.trim()) return;
  const location = resolveSidebarLocation(passage, range, quote.length, room.dataset.conversationSession, cwdOfResourceSession);
  const source = location ? { origin: "sidebar", location } : { origin: "sidebar" };
  return {
    source,
    quote,
    owner: passage.owner,
    version: passage.version,
    bounds,
    ...anchor ? { anchor } : {},
    ...geometry ? { geometry } : {}
  };
}
function resolveSelection(selection, room, nodes, cwdOfResourceSession = () => void 0) {
  const resolved = resolve(selection, room, nodes, cwdOfResourceSession, true);
  return resolved?.anchor ? { ...resolved, anchor: resolved.anchor } : void 0;
}
function sameBounds(a, b) {
  return a === b || !!a && !!b && a.startContainer === b.startContainer && a.startOffset === b.startOffset && a.endContainer === b.endContainer && a.endOffset === b.endOffset;
}
function sameLocation(a, b) {
  const left = "origin" in a ? a.location : void 0, right = "origin" in b ? b.location : void 0;
  return left === right || !!left && !!right && left.renderer === right.renderer && left.file.kind === right.file.kind && left.file.value === right.file.value && left.lines?.first === right.lines?.first && left.lines?.last === right.lines?.last;
}
var sameItems = (a, b) => a.length === b.length && a.every((value, i) => value === b[i]);
var sameCore = (a, b) => a.owner === b.owner && a.version === b.version && a.quote === b.quote && sameBounds(a.bounds, b.bounds) && sameLocation(a.source, b.source);
var samePdfIdentity = (a, b) => a === b || !!a && !!b && a.body === b.body && a.root === b.root && a.mode === b.mode && a.zoom === b.zoom && sameItems(a.nodes, b.nodes) && sameItems(a.content, b.content);
function sameSelectionIdentity(a, b) {
  return !!b && sameCore(a, b) && samePdfIdentity(a.pdf, b.pdf);
}
function sameSelection(a, b) {
  return !!b && sameCore(a, b) && (a.pdf === b.pdf || !!a.pdf && !!b.pdf && sameItems(a.pdf.nodes, b.pdf.nodes) && sameItems(a.pdf.layout, b.pdf.layout)) && a.anchor.left === b.anchor.left && a.anchor.top === b.anchor.top && a.anchor.right === b.anchor.right && a.anchor.bottom === b.anchor.bottom;
}
function sameGeometry(a, b) {
  return a === b || !!a && !!b && a.length === b.length && a.every((value, index) => Math.abs(value - b[index]) <= 1);
}
function selectionSurvives(pending, next, resized = false) {
  if (resized) return next.placement === "visible" && sameSelection(pending, next.candidate);
  if (next.placement === "hidden") return sameGeometry(pending.geometry, next.geometry);
  if (sameSelection(pending, next.candidate)) return true;
  return !!(pending.geometry && next.candidate.geometry && sameGeometry(pending.geometry, next.candidate.geometry));
}
function verifiedPlacement(pending, visible2, next, resized = false) {
  if (!selectionSurvives(pending, next, resized)) return { kind: "invalid" };
  if (resized) return { kind: "unchanged" };
  if (next.placement === "hidden") return visible2 ? { kind: "hidden" } : { kind: "unchanged" };
  if (!visible2 || !sameSelection(pending, next.candidate) || !sameGeometry(pending.geometry, next.candidate.geometry)) {
    return { kind: "visible", anchor: next.candidate.anchor, candidate: next.candidate };
  }
  return { kind: "unchanged" };
}
function scrolledPlacement(pending, visible2, next) {
  if (!next) return { kind: "invalid" };
  if (next.placement === "hidden") return visible2 ? { kind: "hidden" } : { kind: "unchanged" };
  if (visible2 && sameSelection(pending, next.candidate)) return { kind: "unchanged" };
  return { kind: "visible", anchor: next.candidate.anchor, candidate: next.candidate };
}
function clickableSelection(pending, records, next) {
  return !invalidatedPdf(pending, records) && !!next && next.placement === "visible";
}
function refreshSelection(pending, selection, room, nodes, cwdOfResourceSession = () => void 0) {
  const resolved = resolve(selection, room, nodes, cwdOfResourceSession, false);
  if (!resolved || !sameSelectionIdentity(pending, resolved)) return;
  return resolved.anchor ? { placement: "visible", candidate: { ...resolved, anchor: resolved.anchor } } : { placement: "hidden", ...resolved.geometry ? { geometry: resolved.geometry } : {} };
}
function scrollTouchesOwner(target, owner) {
  const doc = owner.ownerDocument;
  return target === doc || target === doc.defaultView || target === doc.documentElement || target === doc.body || target instanceof Element && (target.contains(owner) || owner.contains(target));
}
var intersectsRect = (a, b) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
function firstVisibleLine(rects, visible2) {
  const fragments = rects.filter((rect) => rect.width > 0 && rect.height > 0 && intersectsRect(rect, visible2));
  const first = fragments.shift();
  if (!first) return;
  const line = { left: first.left, top: first.top, right: first.right, bottom: first.bottom };
  for (const rect of fragments) {
    if ((Math.min(rect.bottom, first.bottom) - Math.max(rect.top, first.top)) * 2 <= Math.max(rect.height, first.height)) continue;
    line.left = Math.min(line.left, rect.left);
    line.right = Math.max(line.right, rect.right);
    line.top = Math.min(line.top, rect.top);
    line.bottom = Math.max(line.bottom, rect.bottom);
  }
  return line;
}
function composerSeat(root) {
  const scope = root.closest("[data-conversation-scroll]") ?? root.closest(CONVERSATION);
  return scope?.querySelector("[data-composer-seat]") ?? null;
}
function assistantSourceRoot(owner, range) {
  const closest = (node, selector) => node.closest?.(selector) ?? node.parentElement?.closest(selector) ?? null;
  const marked = closest(range.startContainer, "[data-text-interaction-source]");
  if (marked && owner.contains(marked)) return marked;
  const markdown = closest(range.startContainer, `._markdown_1ypvv_5,.${MARKDOWN_ROOT_V3}`);
  if (markdown && owner.contains(markdown)) return markdown;
  return owner;
}
function chatVisibleBounds(owner, source) {
  const view = owner.ownerDocument.defaultView;
  if (!view) return;
  const root = owner.getBoundingClientRect();
  const bounds = { left: Math.max(0, root.left), right: Math.min(view.innerWidth, root.right), top: 0, bottom: view.innerHeight };
  for (let node = source; node; node = node.parentElement) {
    const style = view.getComputedStyle(node), rect = node.getBoundingClientRect();
    if (/(auto|scroll|hidden|clip)/u.test(style.overflowX)) {
      bounds.left = Math.max(bounds.left, rect.left);
      bounds.right = Math.min(bounds.right, rect.right);
    }
    if (/(auto|scroll|hidden|clip)/u.test(style.overflowY)) {
      bounds.top = Math.max(bounds.top, rect.top);
      bounds.bottom = Math.min(bounds.bottom, rect.bottom);
    }
  }
  const composer = composerSeat(owner)?.getBoundingClientRect();
  if (composer && composer.height > 0 && composer.right > bounds.left && composer.left < bounds.right) {
    bounds.bottom = Math.min(bounds.bottom, composer.top);
  }
  return bounds;
}
function assistantAddPlacement(selection, owner, size) {
  if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return;
  if (!(Number.isFinite(size.width) && Number.isFinite(size.height) && size.width > 0 && size.height > 0)) return;
  const range = selection.getRangeAt(0);
  const source = assistantSourceRoot(owner, range);
  const bounds = chatVisibleBounds(owner, source);
  const nativeHeight = 30, gap = 8;
  if (!bounds || !(bounds.right > bounds.left) || !(bounds.bottom > bounds.top) || bounds.bottom - bounds.top < nativeHeight) return;
  const rects = [...range.getClientRects()];
  if (!rects.length) rects.push(range.getBoundingClientRect());
  const anchor = firstVisibleLine(rects, bounds);
  if (!anchor || !intersectsRect(anchor, bounds)) return;
  const above = anchor.top - gap - nativeHeight;
  const preferred = above >= bounds.top ? above : anchor.bottom + gap;
  const nativeTop = Math.max(bounds.top, Math.min(preferred, bounds.bottom - nativeHeight));
  const nativeBottom = nativeTop + nativeHeight;
  const fits = (left, top) => left >= bounds.left && left + size.width <= bounds.right && top >= bounds.top && top + size.height <= bounds.bottom && (top + size.height <= nativeTop || top >= nativeBottom);
  const primaryTop = above >= bounds.top ? anchor.bottom + gap : anchor.top - gap - size.height;
  const primaryLeft = Math.max(bounds.left, Math.min((anchor.left + anchor.right - size.width) / 2, bounds.right - size.width));
  if (fits(primaryLeft, primaryTop)) return { left: primaryLeft, top: primaryTop };
  const sideTop = above >= bounds.top ? anchor.top : anchor.bottom - size.height;
  for (const left of [anchor.right + gap, anchor.left - gap - size.width]) {
    if (fits(left, sideTop)) return { left, top: sideTop };
  }
  for (const top of [nativeBottom + gap, nativeTop - gap - size.height, nativeBottom, nativeTop - size.height]) {
    if (fits(primaryLeft, top)) return { left: primaryLeft, top };
  }
}
var VIEW_ATTR = /^(?:style|class|role|hidden|inert|aria-hidden|aria-selected|data-(?:main-rotation|conversation-.+|sidebar-right-.+|dockkit-.+|document-(?:preview|zoom-.+)|pdf-.+|textpreview-(?:body|url|state|(?:meta-)?failed)))$/;
function invalidatedPdf(candidate, records) {
  const pdf = candidate.pdf;
  if (!pdf || !records.length) return false;
  const tracked = new Set(pdf.nodes);
  const statusArea = (node) => pdf.body.contains(node) && !pdf.root.contains(node) || pdf.pages.some((page) => page.contains(node));
  return records.some((record) => {
    const { target, oldValue, attributeName } = record;
    if (record.type === "characterData") return tracked.has(target) && oldValue !== target.nodeValue;
    if (record.type === "childList") {
      return [...record.removedNodes].some((node) => tracked.has(node)) || statusArea(target) && [...record.addedNodes, ...record.removedNodes].some((node) => node instanceof Element && (node.matches(PDF_STATUS) || node.querySelector(PDF_STATUS)));
    }
    if (!(target instanceof Element) || !attributeName || !VIEW_ATTR.test(attributeName)) return false;
    const current = target.getAttribute(attributeName);
    if (oldValue === current) return false;
    if (!tracked.has(target)) return statusArea(target) && (target.matches(PDF_STATUS) || attributeName === "role" && (oldValue === "alert" || oldValue === "status") || attributeName === "data-textpreview-failed" || attributeName === "data-textpreview-meta-failed");
    if (attributeName === "class" && target.matches(".textLayer")) {
      const withoutSelecting = (value) => value?.split(/\s+/).filter((name) => name !== "selecting").join(" ");
      return withoutSelecting(oldValue) !== withoutSelecting(current);
    }
    return true;
  });
}
function observeSelection(change, dismiss, placement) {
  const rangeOf = (s) => s?.rangeCount === 1 && !s.isCollapsed ? s.getRangeAt(0) : void 0;
  const snapshot = (r) => r && rangeBounds(r);
  const inPopup = (e) => e.target instanceof Element && e.target.closest("[data-inline-comments-ui]");
  let seen = snapshot(rangeOf(document.getSelection()));
  let pressed, started;
  let frame = 0;
  const scrolled = /* @__PURE__ */ new Set();
  const flush = () => {
    frame = 0;
    const targets = new Set(scrolled);
    scrolled.clear();
    if (targets.size) placement?.(targets);
  };
  const scroll = (e) => {
    if (!placement || !(e.target instanceof EventTarget)) return;
    scrolled.add(e.target);
    if (!frame) frame = requestAnimationFrame(flush);
  };
  const sample = (from, freshStart) => {
    const selection = document.getSelection(), range = rangeOf(selection), bounds = snapshot(range);
    const changed = !sameBounds(seen, bounds);
    seen = bounds;
    if ((!from || range?.intersectsNode(from)) && (changed || freshStart && range?.intersectsNode(freshStart))) change(selection);
  };
  const nativeChange = () => {
    if (!pressed) sample();
  };
  const down = (e) => {
    if (e.button !== 0 || inPopup(e) || !(e.target instanceof Node)) return;
    pressed = e.target;
    started = void 0;
    seen = snapshot(rangeOf(document.getSelection()));
    dismiss();
  };
  const start = (e) => {
    if (pressed && e.target instanceof Node) started = e.target;
  };
  const up = () => {
    if (pressed) sample(pressed, started);
    pressed = started = void 0;
  };
  const cancel = () => {
    pressed = started = void 0;
    seen = snapshot(rangeOf(document.getSelection()));
    dismiss();
  };
  document.addEventListener("selectionchange", nativeChange);
  document.addEventListener("pointerdown", down, true);
  document.addEventListener("selectstart", start, true);
  document.addEventListener("pointerup", up, true);
  document.addEventListener("pointercancel", cancel, true);
  if (placement) {
    document.addEventListener("scroll", scroll, true);
  }
  return () => {
    document.removeEventListener("selectionchange", nativeChange);
    document.removeEventListener("pointerdown", down, true);
    document.removeEventListener("selectstart", start, true);
    document.removeEventListener("pointerup", up, true);
    document.removeEventListener("pointercancel", cancel, true);
    if (placement) {
      document.removeEventListener("scroll", scroll, true);
    }
    if (frame) cancelAnimationFrame(frame);
  };
}

// src/styles.css
var styles_default = ".dic-selection,.dic-editor{box-sizing:border-box;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.5}\n.dic-selection::backdrop,.dic-scrim::backdrop{background:transparent;pointer-events:none}\n.dic-selection{position:fixed;inset:auto;margin:0;pointer-events:auto;z-index:1100;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-overlay);padding:3px}\n.dic-button{display:inline-flex;align-items:center;justify-content:center;gap:6px;flex-shrink:0;border:0;border-radius:6px;background:none;color:var(--dsw-alias-label-primary);font:inherit;padding:5px 9px;cursor:pointer;white-space:nowrap}\n.dic-button:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2)}\n.dic-button:focus-visible,.dic-editor textarea:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}\n.dic-button:disabled{opacity:.45;cursor:default}\n.dic-scrim{position:fixed;inset:0;margin:0;width:auto;height:auto;padding:0;border:0;pointer-events:auto;z-index:1101;background:color-mix(in srgb,var(--dsw-alias-bg-base) 20%,transparent)}\n.dic-editor{position:fixed;width:min(400px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-overlay);padding:16px}\n.dic-title{display:inline-flex;align-items:center;gap:7px;font-weight:600}\n.dic-source{margin:8px 0 0;font-size:12px;color:var(--dsw-alias-label-secondary);white-space:pre-wrap;overflow-wrap:anywhere}\n.dic-quote{margin:10px 0;padding:3px 0 3px 10px;border-left:2px solid var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-secondary);white-space:pre-wrap;overflow-wrap:anywhere;max-height:100px;overflow:auto}\n.dic-label{display:block;margin:12px 0 5px;font-size:12px;color:var(--dsw-alias-label-secondary)}\n.dic-editor textarea{display:block;box-sizing:border-box;width:100%;min-height:90px;max-height:220px;resize:vertical;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;line-height:1.5;padding:9px}\n.dic-editor textarea::placeholder{color:var(--dsw-alias-label-secondary)}\n.dic-footer{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:7px;margin-top:12px}\n.dic-footer .dic-hint{flex:1 1 100%;margin-bottom:3px}\n.dic-primary{background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base)}\n.dic-primary:hover:not(:disabled){background:var(--dsw-alias-brand-primary);opacity:.88}\n.dic-hint{font-size:11px;color:var(--dsw-alias-label-secondary)}\n.dic-error{font-size:12px;color:var(--dsw-alias-state-error-primary);margin:8px 0}\n@media(max-width:480px){.dic-editor{padding:12px}}\n";

// src/client.tsx
var NS = "inlineComments";
var en = {
  add: "Add comment",
  save: "Save comment",
  cancel: "Cancel",
  hint: "Sent together with your next message.",
  placeholder: "What would you like to say about this passage?",
  title: "Comment on selection",
  editTitle: "Edit comment",
  label: "Your comment",
  source: "Source: {location}",
  changed: "The draft changed or is unavailable. Your comment is still here; close and try again.",
  chip: "Comment: {preview}"
};
var zh = {
  add: "\u6DFB\u52A0\u8BC4\u8BBA",
  save: "\u4FDD\u5B58\u8BC4\u8BBA",
  cancel: "\u53D6\u6D88",
  hint: "\u968F\u4E0B\u4E00\u6761\u6D88\u606F\u4E00\u8D77\u53D1\u9001\u3002",
  placeholder: "\u4F60\u60F3\u5BF9\u8FD9\u6BB5\u5185\u5BB9\u8BF4\u4E9B\u4EC0\u4E48\uFF1F",
  title: "\u8BC4\u8BBA\u6240\u9009\u5185\u5BB9",
  editTitle: "\u7F16\u8F91\u8BC4\u8BBA",
  label: "\u4F60\u7684\u8BC4\u8BBA",
  source: "\u6765\u6E90\uFF1A{location}",
  changed: "\u8349\u7A3F\u5DF2\u66F4\u6539\u6216\u6682\u4E0D\u53EF\u7528\u3002\u8BC4\u8BBA\u4ECD\u4FDD\u7559\u5728\u8FD9\u91CC\uFF1B\u8BF7\u5173\u95ED\u540E\u91CD\u8BD5\u3002",
  chip: "\u8BC4\u8BBA\uFF1A{preview}"
};
function createPopupStore() {
  let value;
  const listeners = /* @__PURE__ */ new Set();
  return {
    getSnapshot: () => value,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    set(next) {
      value = next;
      for (const listener of listeners) listener();
    }
  };
}
function CommentIcon() {
  return /* @__PURE__ */ React.createElement("svg", { width: "15", height: "15", viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: "1.5", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M3 3.5h14v10H9l-4 3v-3H3z" }), /* @__PURE__ */ React.createElement("path", { d: "M6 7h8M6 10h5" }));
}
function usePopupPosition(anchor) {
  const ref = React.useRef(null);
  const [position, setPosition] = React.useState({ left: 12, top: 12 });
  React.useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const popup = element.closest("[data-inline-comments-ui][popover]");
    if (popup?.showPopover && !popup.matches(":popover-open")) popup.showPopover();
    const update = () => setPosition(popupPosition(anchor, element.getBoundingClientRect(), { width: window.innerWidth, height: window.innerHeight }));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [anchor]);
  return { ref, style: position };
}
function useSelectionPosition(popup) {
  const ref = React.useRef(null);
  const [position, setPosition] = React.useState({ left: 12, top: 12 });
  const [placed, setPlaced] = React.useState(true);
  const size = React.useRef(null);
  React.useLayoutEffect(() => {
    const element = ref.current;
    if (element) {
      const popupElement = element.closest("[data-inline-comments-ui][popover]");
      if (popupElement?.showPopover && !popupElement.matches(":popover-open")) popupElement.showPopover();
    }
    const update = () => {
      const element2 = ref.current;
      if (element2) {
        const rect = element2.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) size.current = { width: rect.width, height: rect.height };
      }
      const measured = size.current;
      if (!measured || !popup.selection) return;
      const next = "messageId" in popup.selection.candidate.source ? assistantAddPlacement(window.getSelection(), popup.selection.candidate.owner, measured) : popupPosition(popup.anchor, measured, { width: window.innerWidth, height: window.innerHeight });
      if (!next) {
        setPlaced(false);
        return;
      }
      setPosition((previous) => previous.left === next.left && previous.top === next.top ? previous : next);
      setPlaced(true);
    };
    update();
    const observer = new ResizeObserver(update);
    const watched = /* @__PURE__ */ new Set();
    if (element) watched.add(element);
    const owner = popup.selection?.candidate.owner;
    if (owner) {
      const scroll = owner.closest("[data-conversation-scroll]");
      const room = owner.closest("[data-conversation-content][data-conversation-session]");
      const composer = (scroll ?? room)?.querySelector("[data-composer-seat]");
      watched.add(owner);
      if (room) watched.add(room);
      if (scroll) watched.add(scroll);
      if (composer) watched.add(composer);
    }
    for (const target of watched) observer.observe(target);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [popup.anchor, popup.selection, popup.visible, placed]);
  return { ref, style: position, placed };
}
function CommentEditor({ popup, store, t }) {
  const [text, setText] = React.useState(popup.note.comment);
  const [changed, setChanged] = React.useState(false);
  const textarea = React.useRef(null);
  const position = usePopupPosition(popup.anchor);
  const location = popup.note.origin === "sidebar" ? popup.note.location : void 0;
  React.useLayoutEffect(() => {
    const previous = document.activeElement;
    textarea.current?.focus({ preventScroll: true });
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  const save = () => {
    if (!text.trim() || store.getSnapshot() !== popup) return;
    if (!popup.destination()) {
      store.set(void 0);
      return;
    }
    if (!popup.bridge.put({ ...popup.note, comment: text.trim() }, popup.target)) {
      setChanged(true);
      return;
    }
    store.set(void 0);
    window.getSelection()?.removeAllRanges();
  };
  return /* @__PURE__ */ React.createElement("div", { className: "dic-scrim", popover: "manual", "data-inline-comments-ui": "" }, /* @__PURE__ */ React.createElement(
    "div",
    {
      ...position,
      className: "dic-editor",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": t(popup.target ? "editTitle" : "title"),
      onKeyDown: (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          store.set(void 0);
        }
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
          event.preventDefault();
          save();
        }
        if (event.key === "Tab") {
          const controls = [...event.currentTarget.querySelectorAll("textarea,button:not(:disabled)")];
          const index = controls.indexOf(document.activeElement);
          const next = event.shiftKey ? (index + controls.length - 1) % controls.length : (index + 1) % controls.length;
          event.preventDefault();
          controls[next]?.focus();
        }
      }
    },
    /* @__PURE__ */ React.createElement("div", { className: "dic-title" }, /* @__PURE__ */ React.createElement(CommentIcon, null), t(popup.target ? "editTitle" : "title")),
    location && /* @__PURE__ */ React.createElement("p", { className: "dic-source" }, t("source", { location: formatLocation(location) })),
    /* @__PURE__ */ React.createElement("blockquote", { className: "dic-quote" }, popup.note.quote),
    /* @__PURE__ */ React.createElement("label", { className: "dic-label", htmlFor: "dic-comment-text" }, t("label")),
    /* @__PURE__ */ React.createElement("textarea", { ref: textarea, id: "dic-comment-text", rows: 4, value: text, placeholder: t("placeholder"), onChange: (event) => {
      setText(event.target.value);
      setChanged(false);
    } }),
    changed && /* @__PURE__ */ React.createElement("p", { className: "dic-error", role: "alert" }, t("changed")),
    /* @__PURE__ */ React.createElement("div", { className: "dic-footer" }, /* @__PURE__ */ React.createElement("span", { className: "dic-hint" }, t("hint")), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dic-button", onClick: () => store.set(void 0) }, t("cancel")), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dic-button dic-primary", disabled: !text.trim(), onClick: save }, t(popup.target ? "save" : "add")))
  ));
}
function SelectionButton({ popup, store, t, pendingRecords }) {
  const { ref, style, placed } = useSelectionPosition(popup);
  if (!placed) return null;
  return /* @__PURE__ */ React.createElement("div", { ref, style, className: "dic-selection", popover: "manual", "data-inline-comments-ui": "" }, /* @__PURE__ */ React.createElement("button", { className: "dic-button", type: "button", onMouseDown: (event) => event.preventDefault(), onClick: () => {
    if (store.getSnapshot() !== popup) return;
    if (!popup.selection?.clickable(pendingRecords())) {
      store.set(void 0);
      return;
    }
    store.set({ ...popup, mode: "edit", selection: void 0 });
  } }, /* @__PURE__ */ React.createElement(CommentIcon, null), t("add")));
}
function Overlay({ store, t }) {
  const popup = React.useSyncExternalStore(store.subscribe, store.getSnapshot);
  const pending = React.useRef(null);
  const history = !!popup?.selection?.candidate.pdf;
  React.useLayoutEffect(() => {
    if (!popup) return;
    const verify = (records = [], resized2 = false) => {
      const current = store.getSnapshot();
      if (!current) return;
      if (current.selection) {
        if (!current.selection.current(records, resized2)) store.set(void 0);
      } else if (!current.destination()) store.set(void 0);
    };
    const observer = new MutationObserver((records) => {
      if (records.some(({ target }) => !(target instanceof Element ? target : target.parentElement)?.closest("[data-inline-comments-ui]"))) verify(records);
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
      attributeOldValue: history,
      characterDataOldValue: history
    });
    pending.current = observer;
    const resized = () => verify(observer.takeRecords(), true);
    verify();
    window.addEventListener("resize", resized);
    return () => {
      pending.current = null;
      observer.disconnect();
      window.removeEventListener("resize", resized);
    };
  }, [!!popup, popup?.mode, history, store]);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("style", null, styles_default), popup && (popup.mode === "selection" ? popup.visible && /* @__PURE__ */ React.createElement(SelectionButton, { popup, store, t, pendingRecords: () => pending.current?.takeRecords() ?? [] }) : /* @__PURE__ */ React.createElement(CommentEditor, { key: popup.note.id, popup, store, t })));
}
function CommentsDock({ ctx, store, lifetime, ...props }) {
  const { sessionId, inputActions } = props;
  const state = props.useInput((value) => value);
  const nodes = props.useChat((value) => value.nodes);
  const liveNodes = React.useRef(nodes);
  React.useLayoutEffect(() => {
    liveNodes.current = nodes;
  }, [nodes]);
  const dock = React.useRef(null);
  const bridge = React.useMemo(() => createDraftBridge(ctx, sessionId, ctx.locale.bind(NS), inputActions.insertText), [ctx, sessionId, inputActions]);
  const room = React.useCallback(() => lifetime.active && lifetime.drafts.get(sessionId)?.bridge === bridge ? foregroundConversation(dock.current, sessionId) : void 0, [sessionId, bridge, lifetime]);
  const destination = React.useCallback(() => !!room(), [room]);
  React.useLayoutEffect(() => {
    const demote = () => {
      demoteComments(bridge, inputActions.insertText);
    };
    lifetime.drafts.set(sessionId, { bridge, destination, demote });
    return () => {
      if (lifetime.drafts.get(sessionId)?.bridge === bridge) lifetime.drafts.delete(sessionId);
      if (store.getSnapshot()?.bridge === bridge) store.set(void 0);
      demote();
    };
  }, [sessionId, bridge, destination, inputActions, lifetime, store]);
  React.useEffect(() => {
    if (!lifetime.active || state.phase !== "plain") return;
    const pending = persistedComments(state).at(-1);
    if (pending) bridge.put(pending.note, pending);
  }, [state.draft, state.draftRev, state.occurrences, state.phase, bridge]);
  React.useEffect(() => {
    const cwdOfResourceSession = (id) => {
      const byId = ctx.sessions.list?.getSnapshot().byId;
      const cwd = byId && Object.hasOwn(byId, id) ? byId[id]?.cwd : void 0;
      return typeof cwd === "string" ? cwd : void 0;
    };
    const read = (selection) => selection && !selection.isCollapsed ? resolveSelection(selection, room(), liveNodes.current, cwdOfResourceSession) : void 0;
    const stateFor = (candidate) => ({
      candidate,
      current: (records = [], resized = false) => {
        if (invalidatedPdf(candidate, records)) return false;
        const next = refreshSelection(candidate, window.getSelection(), room(), liveNodes.current, cwdOfResourceSession);
        const popup = store.getSnapshot();
        const update = next ? verifiedPlacement(candidate, popup?.visible ?? true, next, resized) : { kind: "invalid" };
        if (update.kind === "invalid") return false;
        if (popup && update.kind === "hidden") store.set({ ...popup, visible: false });
        else if (popup && update.kind === "visible") store.set({ ...popup, visible: true, anchor: update.anchor, selection: stateFor(update.candidate) });
        return true;
      },
      clickable: (records = []) => clickableSelection(
        candidate,
        records,
        refreshSelection(candidate, window.getSelection(), room(), liveNodes.current, cwdOfResourceSession)
      )
    });
    return observeSelection((selection) => {
      const current = store.getSnapshot();
      if (current?.mode === "edit") return;
      const candidate = read(selection);
      if (!candidate) {
        if (current?.bridge === bridge) store.set(void 0);
        return;
      }
      if (current?.bridge === bridge && current.selection && sameSelection(current.selection.candidate, candidate)) return;
      store.set({
        mode: "selection",
        sessionId,
        bridge,
        anchor: candidate.anchor,
        visible: true,
        destination,
        selection: stateFor(candidate),
        note: { id: crypto.randomUUID(), sessionId, ...candidate.source, quote: candidate.quote, comment: "" }
      });
    }, () => {
      const popup = store.getSnapshot();
      if (popup?.mode === "selection" && popup.bridge === bridge) store.set(void 0);
    }, (targets) => {
      const current = store.getSnapshot();
      if (current?.mode !== "selection" || current.bridge !== bridge || !current.selection) return;
      const candidate = current.selection.candidate;
      if (![...targets].some((target) => scrollTouchesOwner(target, candidate.owner))) return;
      const next = refreshSelection(candidate, window.getSelection(), room(), liveNodes.current, cwdOfResourceSession);
      const update = scrolledPlacement(candidate, current.visible, next);
      if (update.kind === "invalid") {
        store.set(void 0);
        return;
      }
      if (update.kind === "hidden") {
        store.set({ ...current, visible: false });
        return;
      }
      if (update.kind === "visible") store.set({ ...current, visible: true, anchor: update.anchor, selection: stateFor(update.candidate) });
    });
  }, [ctx, sessionId, room, bridge, destination, store]);
  return /* @__PURE__ */ React.createElement("section", { ref: dock, "data-inline-comments-dock": "", hidden: true });
}
var inject = ["slots", "sessions", "locale", "inputTriggers"];
function apply(ctx) {
  const store = createPopupStore();
  const lifetime = { active: true, drafts: /* @__PURE__ */ new Map() };
  const t = ctx.locale.bind(NS);
  ctx.effect(() => ctx.locale.register(NS, { en, zh }), "inline-comments: locale");
  ctx.effect(() => {
    const off = ctx.inputTriggers.registerSource({
      name: SOURCE,
      trigger: "@",
      candidates: async () => [],
      onPick: () => void 0,
      codec: {
        clipboardText: (ref) => ref,
        async serialize(ref, signal) {
          signal.throwIfAborted();
          const note = parseComment(ref);
          if (!note) throw new Error("Invalid inline comment reference.");
          return formatComment(note);
        }
      },
      openReference({ sessionId }, { ref }) {
        const note = parseComment(ref);
        const binding = lifetime.drafts.get(sessionId);
        if (binding && !binding.destination()) return false;
        const bridge = binding?.bridge ?? createDraftBridge(ctx, sessionId, t);
        const matches = bridge.read()?.occurrences.filter((item) => item.source === SOURCE && item.ref === ref) ?? [];
        if (!note || matches.length !== 1) return false;
        const left = window.innerWidth / 2;
        store.set({
          mode: "edit",
          sessionId,
          note,
          bridge,
          visible: true,
          destination: () => binding?.destination() === true,
          target: matches[0],
          anchor: { left, right: left, top: window.innerHeight / 2, bottom: window.innerHeight / 2 }
        });
        return true;
      }
    });
    return () => {
      lifetime.active = false;
      for (const { demote } of lifetime.drafts.values()) demote();
      off();
    };
  }, "inline-comments: reference source");
  ctx.slots.inject("shell.overlay", () => ctx.slots.register({ name: "shell.overlay", id: SOURCE, order: 30, locale: NS }, (props) => /* @__PURE__ */ React.createElement(Overlay, { ...props, store })));
  ctx.slots.inject("conversation.input.dock", () => ctx.slots.register({ name: "conversation.input.dock", id: SOURCE, order: 30, locale: NS }, (props) => /* @__PURE__ */ React.createElement(CommentsDock, { ...props, ctx, store, lifetime })));
  ctx.effect(() => () => store.set(void 0), "inline-comments: popup lifetime");
}
return module.exports; } });
