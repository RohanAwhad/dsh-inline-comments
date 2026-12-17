import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveFileLabel, resolveFilename } from '../src/locations.ts';

const address = (path: string, id = 'A') => `dsh-resource://file/session/${id}/${path}`;
const filename = (value: string) => ({ kind: 'filename', value });
const relative = (value: string) => ({ kind: 'workspace-relative', value });
const noCwd = () => undefined;

test('decodes pinned URI components once and strips only raw query and fragment suffixes', () => {
  const lookups: string[] = [];
  const resource = 'dsh-resource://file/session/B%23%3F/./src//./a%20%26%20%3Cq%3E%60%40%25%23%3F%E6%96%87%F0%9F%90%8B%252F.ts?ignore=%GG#frag';
  assert.deepEqual(resolveFileLabel(resource, 'A', id => { lookups.push(id); return '/b/workspace'; }),
    relative('src/a & <q>`@%#?文🐋%2F.ts'));
  assert.deepEqual(lookups, ['B#?']);
  assert.deepEqual(resolveFileLabel(address('src/a%23b.ts#frag'), 'A', noCwd), relative('src/a#b.ts'));
  assert.deepEqual(resolveFileLabel(address('src/%EF%BB%BFa%EF%BF%BD.txt'), 'A', noCwd), relative('src/\uFEFFa\uFFFD.txt'));
});

test('a relative transfer needs the addressed root, never the foreground root or the display path', () => {
  const moved = address('src/tool.ts', 'B');
  assert.deepEqual(resolveFileLabel(address('src/tool.ts'), 'A', noCwd), relative('src/tool.ts'));
  assert.deepEqual(resolveFileLabel(moved, 'A', id => id === 'A' ? '/a/project' : undefined, '/a/project/src/tool.ts'), filename('tool.ts'));
  assert.deepEqual(resolveFileLabel(moved, 'A', id => id === 'B' ? '/b/project' : '/a/project', '/b/project/src/tool.ts'), relative('src/tool.ts'));
  assert.deepEqual(resolveFileLabel(moved, 'A', () => 'not-an-absolute-cwd'), filename('tool.ts'));
  assert.deepEqual(resolveFileLabel(address('/b/project/src/tool.ts', 'B'), 'A', id => id === 'B' ? '/b/project' : '/a/project'), relative('src/tool.ts'));
  assert.deepEqual(resolveFileLabel(address('/a/project/src/tool.ts', 'B'), 'A', id => id === 'B' ? '/b/project' : '/a/project'), filename('tool.ts'));
});

test('rooted addresses subtract only provable complete POSIX, drive, or UNC components', () => {
  const cases = [
    ['/fixture/project/src/tool.ts', '/fixture/project/', relative('src/tool.ts')],
    ['/fixture/project-other/src/tool.ts', '/fixture/project', filename('tool.ts')],
    ['/src/tool.ts', '/', relative('src/tool.ts')],
    ['/fixture/project/src/tool.ts', undefined, filename('tool.ts')],
    ['C:/Work/Repo/src/tool.ts', 'C:\\Work\\Repo', relative('src/tool.ts')],
    ['C:/Work/Repo/src/tool.ts', 'c:\\Work\\Repo', filename('tool.ts')],
    ['C:/Work/Repo/src/tool.ts', 'C:\\work\\Repo', filename('tool.ts')],
    ['C:/Work/Repo/src/tool.ts', '/Work/Repo', filename('tool.ts')],
    ['//Server/share/Repo/src/tool.ts', '\\\\Server\\share\\Repo', relative('src/tool.ts')],
    ['//Server/share/Repo/src/tool.ts', '//Server/share/', relative('Repo/src/tool.ts')],
    ['//Server/share-other/Repo/src/tool.ts', '\\\\Server\\share', filename('tool.ts')],
    ['//Server/share/Repo/src/tool.ts', '/Server/share/Repo', filename('tool.ts')],
    ['/fixture/project/../outside/tool.ts', '/fixture/project', filename('tool.ts')],
    ['/fixture/project/src/tool.ts', '/fixture/../fixture/project', filename('tool.ts')],
    ['src/%2e%2e/tool.ts', '/fixture/project', filename('tool.ts')],
    ['C:private/tool.ts', '/fixture/project', filename('tool.ts')],
    ['file://private/tool.ts', '/fixture/project', filename('tool.ts')],
    ['C:tool.ts', '/fixture/project', undefined],
    ['//Server/share', '//Server/share', undefined],
  ] as const;
  for (const [path, cwd, expected] of cases) assert.deepEqual(resolveFileLabel(address(path), 'A', () => cwd), expected, path);
});

test('repeated POSIX slashes preserve file identity and ambiguous UNC prefixes never expose directories', () => {
  const cwd = () => '/fixture/project';
  const resource = 'dsh-resource://file/session/A////fixture/project/src/tool.ts';
  assert.deepEqual(resolveFileLabel(resource, 'A', cwd), relative('src/tool.ts'));
  assert.deepEqual(resolveFileLabel(resource, 'A', noCwd), filename('tool.ts'));
  assert.deepEqual(resolveFileLabel(address('////fixture/project-other/private/tool.ts'), 'A', cwd), filename('tool.ts'));
  assert.deepEqual(resolveFileLabel(address('///tool.ts'), 'A', noCwd), filename('tool.ts'));
  assert.deepEqual(resolveFileLabel(address('//Server//share/private/tool.ts'), 'A', () => '//Server/share'), filename('tool.ts'));
  for (const path of ['//Server', '//Server/share', '//Server/share/', '//Server//share', '//Server//share/',
    '///fixture/project/src/', '///fixture/project/src/tool%0A.ts']) {
    assert.equal(resolveFileLabel(address(path), 'A', cwd), undefined, path);
  }
});

test('the scoped rooted header can veto both conflicting roots and same-root wrong suffixes', () => {
  const cwd = () => '/fixture/project';
  for (const path of ['src/tool.ts', '/fixture/project/src/tool.ts']) {
    assert.deepEqual(resolveFileLabel(address(path), 'A', cwd, '/fixture/project/src/tool.ts'), relative('src/tool.ts'));
    assert.deepEqual(resolveFileLabel(address(path), 'A', cwd, '/outside/src/tool.ts'), filename('tool.ts'));
    assert.deepEqual(resolveFileLabel(address(path), 'A', cwd, '/fixture/project/other/tool.ts'), filename('tool.ts'));
    assert.deepEqual(resolveFileLabel(address(path), 'A', cwd, '/fixture/project/src/not-the-resource.ts'), filename('tool.ts'));
    assert.deepEqual(resolveFileLabel(address(path), 'A', cwd, 'relative/display.ts'), relative('src/tool.ts'));
  }
  assert.deepEqual(resolveFileLabel(address('src/tool.ts'), 'A', noCwd, '/unpublished/root/src/tool.ts'), relative('src/tool.ts'));
  assert.deepEqual(resolveFileLabel(address('src/tool.ts'), 'A', noCwd, '/unpublished/root/else/tool.ts'), filename('tool.ts'));
  assert.deepEqual(resolveFileLabel(address('/fixture/project/src/tool.ts'), 'A', noCwd, '/fixture/project/src/tool.ts'), filename('tool.ts'));
});

test('unsafe decoded parent segments yield only a safe terminal filename; unsafe terminal values yield none', () => {
  for (const control of ['\0', '\r', '\n', '\t', '\x7f', '\x85', '\u2028', '\u2029', '\u202E', '\u2066']) {
    const one = encodeURIComponent(control);
    assert.deepEqual(resolveFileLabel(address(`src/bad${one}parent/tool.ts`), 'A', noCwd), filename('tool.ts'), one);
    assert.deepEqual(resolveFileLabel(address(`/bad${one}root/src/tool.ts`), 'A', () => `/bad${control}root`), filename('tool.ts'), one);
    assert.equal(resolveFileLabel(address(`src/tool${one}.ts`), 'A', noCwd), undefined, one);
  }
  for (const path of ['', 'src/', 'src/.', 'src/%2e%2e', 'src/%20', 'src/C:tool.ts']) {
    assert.equal(resolveFileLabel(address(path), 'A', noCwd), undefined, path);
  }
});

test('foreign, malformed and separator-injected addresses have no recoverable identity', () => {
  for (const resource of [undefined, 'file:fixture', 'file:///fixture/project/tool.ts',
    'dsh-resource://file/absolute/fixture/project/tool.ts', 'dsh-resource://other/session/A/src/tool.ts',
    'dsh-resource://file/session/A', address('tool.ts', ''), address('tool.ts', '%20'), address('tool.ts', 'A%2FB'),
    address('tool.ts', 'A%5CB'), address('tool.ts', 'A%0AB'), address('bad%/tool.ts'), address('bad%GG/tool.ts'),
    address('bad%C0%AF/tool.ts'), address('bad%F0%9F%90/tool.ts'), address('bad%ED%A0%80/tool.ts'),
    address('bad%2Fparent/tool.ts'), address('bad%5cparent/tool.ts'), address('src/tool%2Fname.ts'), address('bad\\parent/tool.ts')]) {
    assert.equal(resolveFileLabel(resource, 'A', () => '/fixture/project', '/fixture/project/src/tool.ts'), undefined, resource);
  }
});

test('rendered filenames keep only a safe decoded terminal component of the original session URI', () => {
  for (const path of ['docs/Team%20%E9%9B%AA%25%23%3F%40%252F.Docx', '/private/cache/Team%20%E9%9B%AA%25%23%3F%40%252F.Docx',
    'C:/Work/Team%20%E9%9B%AA%25%23%3F%40%252F.Docx', '//Server/share/Team%20%E9%9B%AA%25%23%3F%40%252F.Docx']) {
    assert.deepEqual(resolveFilename(address(`${path}?query=%invalid#ignore`, 'B')), filename('Team 雪%#?@%2F.Docx'));
  }
  for (const path of ['docs/', 'docs/.', 'docs/%20', 'docs/%2e%2E', 'docs/C:report.pptx', 'docs/report%2F.PDF', 'docs/report%5c.PDF',
    'docs/report%0A.PPTX', 'docs/report%E2%80%AE.docx', 'docs/bad%GG.pdf', 'docs/%C0%AF.pdf']) {
    assert.equal(resolveFilename(address(path)), undefined, path);
  }
  for (const resource of [undefined, 'file:///private/cache/converted.pdf', address('docs/report.docx', '%0A')]) {
    assert.equal(resolveFilename(resource), undefined);
  }
});
