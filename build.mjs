import { build } from 'esbuild';

await build({
  entryPoints: ['src/client.tsx'],
  outfile: 'client.js',
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  external: ['react'],
  jsx: 'transform',
  jsxFactory: 'React.createElement',
  jsxFragment: 'React.Fragment',
  loader: { '.css': 'text' },
  legalComments: 'none',
  banner: { js: "window.__ModuleLoader__.load({ id: '@rohanawhad/dsh-inline-comments', factory(require) { const module = { exports: {} };" },
  footer: { js: 'return module.exports; } });' },
});
