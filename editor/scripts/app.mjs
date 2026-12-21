// The editor's pages, built into @driftengine/editor's app/ for its command (`driftengine-editor <folder>`) to serve.
//
//   node editor/scripts/app.mjs        before packing @driftengine/editor, whose prepack runs it
//
// From this folder's source and every engine package's, as `npm run editor` serves them, with the player, the
// declarations the code editor reads and the starters' pictures beside them, and the licences of everything it bundled.
// The same pages the Studio on driftengine.dev builds from, without what the Studio adds around them.
import { execFileSync } from 'node:child_process';
import { cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build as bundle } from 'esbuild';
import { build } from 'vite';
import { collectLicences } from './licences.mjs';

const engine = fileURLToPath(new URL('../../', import.meta.url));
const out = `${engine}packages/editor/app/`;
for (const made of ['player', 'types'])
  execFileSync('node', [`editor/scripts/${made}.mjs`], {
    cwd: engine,
    stdio: ['ignore', 'ignore', 'inherit'],
  });
const licences = collectLicences();
await build({
  configFile: false,
  root: `${engine}editor/`,
  base: '/',
  /* Named below rather than the whole folder: public/ also holds what a checkout keeps for itself and never ships. */
  publicDir: false,
  logLevel: 'warn',
  resolve: {
    conditions: ['drift-source', 'module', 'browser', 'development|production'],
    alias: [
      { find: /^@driftengine\/([a-z0-9-]+)$/, replacement: `${engine}packages/$1/src/index.ts` },
    ],
  },
  plugins: [licences.plugin],
  worker: { format: 'es', plugins: () => [licences.gather] },
  build: {
    outDir: out,
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 4000,
    rollupOptions: { input: `${engine}editor/studio.html` },
  },
});
for (const folder of ['player', 'player-code', 'code', 'templates', 'fonts'])
  cpSync(`${engine}editor/public/${folder}`, `${out}${folder}`, { recursive: true });
cpSync(`${engine}editor/public/mark.svg`, `${out}mark.svg`);
/*
 * `driftengine-editor publish`, for Node: what reads a game's files and makes its code, beside the pages, since the package
 * cannot name the one it reads them with (see `packages/editor/src/serve/cli.ts`). TypeScript stays outside, as the
 * package's own pinned dependency: the studio's review page makes the module again with that very version.
 */
await bundle({
  entryPoints: [`${engine}editor/src/publish/publish.ts`],
  outfile: `${out}publish.mjs`,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  external: ['typescript'],
  conditions: ['drift-source'],
  logLevel: 'warning',
});
console.log(`app: ${out}`);
