import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

// Paths are relative to this file, so the build is the same from any folder.
// The bundle is written to the repository root, where the release takes it.
const here = (path) => fileURLToPath(new URL(path, import.meta.url));

const production = process.argv[2] === 'production';

const context = await esbuild.context({
  entryPoints: [here('src/main.ts')],
  bundle: true,
  // Node built-ins (`node:child_process`, `node:path`...) stay external on this platform.
  platform: 'node',
  external: ['obsidian', 'electron', '@codemirror/*', '@lezer/*'],
  format: 'cjs',
  target: 'es2022',
  logLevel: 'info',
  sourcemap: production ? false : 'inline',
  minify: false,
  treeShaking: true,
  outfile: here('../main.js'),
});

if (production) {
  await context.rebuild();
  await context.dispose();
} else {
  await context.watch();
}
