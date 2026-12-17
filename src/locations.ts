export type Lines = Readonly<{ first: number; last: number }>;
type Filename = Readonly<{ kind: 'filename'; value: string }>;
export type FileLabel = Filename | Readonly<{ kind: 'workspace-relative'; value: string }>;
export type SidebarLocation = Readonly<
  | { renderer: 'markdown' | 'pdf' | 'office'; file: Filename; lines?: never }
  | { renderer: 'code' | 'text'; file: FileLabel; lines?: Lines }
>;

const PREFIX = 'dsh-resource://file/session/';
const SEPARATOR = /[\\/]/;
const UNSAFE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\p{Bidi_Control}]/u;
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const safeSegment = (value: string): boolean => !!value.trim() && value !== '.' && value !== '..'
  && !SEPARATOR.test(value) && !UNSAFE.test(value) && !SCHEME.test(value.trimStart());

/** Decode exactly one URI component; malformed escapes cannot supply a filename. */
function decodeSegment(raw: string): string | undefined {
  let invalid = false;
  const value = raw.replace(/(?:%[\da-f]{2})+|%/gi, run => {
    if (run === '%') { invalid = true; return ''; }
    const bytes = Uint8Array.from(run.slice(1).split('%'), hex => parseInt(hex, 16));
    const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
    // Keep a genuine U+FFFD but reject a decoder replacement for malformed UTF-8.
    if (text.includes('\uFFFD')) {
      const encoded = new TextEncoder().encode(text);
      if (encoded.length !== bytes.length || !encoded.every((byte, i) => byte === bytes[i])) invalid = true;
    }
    return text;
  });
  return invalid || SEPARATOR.test(value) ? undefined : value;
}

function cleanSegments(segments: readonly string[]): string[] | undefined {
  const parts = segments.filter(segment => segment !== '' && segment !== '.');
  return parts.every(safeSegment) ? parts : undefined;
}

function rootedPath(path: string): { anchor: string; segments: string[]; safeAnchor: boolean } | undefined {
  // Three or more forward slashes denote a POSIX root, not a UNC server/share.
  if (path.startsWith('///')) return { anchor: '/', segments: path.slice(1).split('/'), safeAnchor: true };
  const value = /^(?:[a-z]:[/\\]|[/\\]{2})/i.test(path) ? path.replaceAll('\\', '/') : path;
  if (value.startsWith('//')) {
    const root = /^\/\/([^/]+)(\/+)([^/]+)(?:\/|$)/.exec(value);
    if (!root) return { anchor: '//', segments: [], safeAnchor: false };
    const [prefix, server, separator, share] = root;
    return { anchor: `//${server}/${share}`, segments: value.slice(prefix.length).split('/'),
      safeAnchor: separator === '/' && safeSegment(server) && safeSegment(share) };
  }
  const anchor = /^(?:[a-z]:)?\//i.exec(value)?.[0];
  if (anchor) return { anchor, segments: value.slice(anchor.length).split('/'), safeAnchor: true };
}

const startsWithParts = (parts: readonly string[], prefix: readonly string[]): boolean => prefix.every((part, i) => parts[i] === part);

function addressedFile(resource: string | undefined) {
  if (!resource?.startsWith(PREFIX)) return;
  const components = resource.slice(PREFIX.length).split(/[?#]/, 1)[0].split('/').map(decodeSegment);
  if (components.length < 2 || !components.every(part => part !== undefined)) return;
  const [sessionId, ...decoded] = components;
  if (!sessionId.trim() || sessionId === '.' || sessionId === '..' || UNSAFE.test(sessionId)) return;

  const absolute = rootedPath(decoded.join('/'));
  const segments = absolute?.segments ?? decoded;
  const basename = segments.at(-1);
  if (!basename || !safeSegment(basename)) return;
  return { sessionId, absolute, segments, filename: { kind: 'filename', value: basename } satisfies Filename };
}

export function resolveFilename(resource: string | undefined): Filename | undefined {
  return addressedFile(resource)?.filename;
}

/** Header metadata only vetoes a candidate derived from the address and addressed session. */
export function resolveFileLabel(resource: string | undefined, destinationSessionId: string,
  cwdOfResourceSession: (sessionId: string) => string | undefined, headerPath?: string): FileLabel | undefined {
  const addressed = addressedFile(resource);
  if (!addressed) return;
  const { sessionId, absolute, segments, filename } = addressed;
  const parts = cleanSegments(segments);
  if (!parts || absolute?.safeAnchor === false) return filename;

  const cwd = rootedPath(cwdOfResourceSession(sessionId) ?? '');
  const root = cwd?.safeAnchor ? cleanSegments(cwd.segments) : undefined;
  let relative = parts;
  if (absolute) {
    if (!root || absolute.anchor !== cwd?.anchor || !startsWithParts(parts, root) || parts.length === root.length) return filename;
    relative = parts.slice(root.length);
  } else if (sessionId !== destinationSessionId && !root) return filename;

  const header = rootedPath(headerPath ?? '');
  if (header) {
    // With no known cwd, an incompatible suffix can still disprove same-session naming.
    const shown = cleanSegments(header.segments);
    if (!header.safeAnchor || !shown || !startsWithParts(shown.slice(-relative.length), relative)
      || (root && (header.anchor !== cwd?.anchor || shown.length !== root.length + relative.length || !startsWithParts(shown, root)))) return filename;
  }
  return { kind: 'workspace-relative', value: relative.join('/') };
}

export function isSidebarLocation(value: unknown): value is SidebarLocation {
  if (!value || typeof value !== 'object' || !('renderer' in value) || !('file' in value)) return false;
  const { renderer, file } = value;
  if (!file || typeof file !== 'object' || !('kind' in file) || !('value' in file) || typeof file.value !== 'string') return false;
  const lines = 'lines' in value ? value.lines : undefined;
  if (renderer === 'markdown' || renderer === 'pdf' || renderer === 'office') {
    return file.kind === 'filename' && lines === undefined && safeSegment(file.value);
  }
  if (renderer !== 'code' && renderer !== 'text') return false;
  if (file.kind === 'filename' ? !safeSegment(file.value)
    : file.kind !== 'workspace-relative' || !file.value.split('/').every(safeSegment)) return false;
  return lines === undefined || (lines !== null && typeof lines === 'object' && 'first' in lines && 'last' in lines
    && typeof lines.first === 'number' && typeof lines.last === 'number' && Number.isSafeInteger(lines.first)
    && Number.isSafeInteger(lines.last) && lines.first >= 1 && lines.first <= lines.last);
}

export function formatLocation({ file, lines }: SidebarLocation): string {
  return file.value + (lines ? `:${lines.first}${lines.first === lines.last ? '' : `-${lines.last}`}` : '');
}
