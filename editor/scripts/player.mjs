// Builds the page every delivered game runs on, into editor/public/player, with a list of its files.
//
//   node editor/scripts/player.mjs
//
// The studio copies it into a web build and the hub serves it, so it is built with the studio and never by hand.
// Not committed: it is the engine's own code, minified.
import { readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { build } from 'vite';
import { collectLicences } from './licences.mjs';

const root = new URL('../../', import.meta.url).pathname;
const out = `${root}editor/public/player/`;

rmSync(out, { recursive: true, force: true });
const licences = collectLicences();
await build({
  root: `${root}editor/player`,
  base: './',
  configFile: false,
  logLevel: 'warn',
  resolve: {
    conditions: ['drift-source', 'module', 'browser', 'development|production'],
    alias: [
      {
        find: /^@driftengine\/([a-z0-9-]+)$/,
        replacement: `${root}packages/$1/src/index.ts`,
      },
    ],
  },
  plugins: [licences.plugin],
  worker: { format: 'es', plugins: () => [licences.gather] },
  build: { outDir: out, emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 2600 },
});

const walk = (folder, prefix = '') =>
  readdirSync(folder, { withFileTypes: true }).flatMap((one) =>
    one.isDirectory()
      ? walk(`${folder}${one.name}/`, `${prefix}${one.name}/`)
      : [`${prefix}${one.name}`],
  );
const files = walk(out).sort();
const hash = createHash('sha256');
for (const file of files) hash.update(readFileSync(out + file));
const { version } = JSON.parse(readFileSync(`${root}package.json`, 'utf8'));
writeFileSync(
  `${out}files.json`,
  `${JSON.stringify({ version, build: hash.digest('hex').slice(0, 12), files }, null, 2)}\n`,
);
const size = files.reduce((sum, file) => sum + statSync(out + file).size, 0);
console.log(`${files.length} files, ${(size / 1024 / 1024).toFixed(1)} MB, build ${version}`);
