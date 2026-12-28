// Builds the page every delivered game runs on, with a list of its files: into editor/public/player for a game made of
// files, and into editor/public/player-code for one that has code of its own.
//
//   node editor/scripts/player.mjs
//
// The studio copies one of them into a web build and the hub serves both, so they are built with the studio and never by
// hand. Not committed: they are the engine's own code, minified.
import { readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { build as bundle } from 'esbuild';
import { build } from 'vite';
import { splashPlate } from '../../packages/core/src/ui/splashPlate.ts';
import { collectLicences } from './licences.mjs';

const root = new URL('../../', import.meta.url).pathname;
const { version } = JSON.parse(readFileSync(`${root}package.json`, 'utf8'));

const walk = (folder, prefix = '') =>
  readdirSync(folder, { withFileTypes: true }).flatMap((one) =>
    one.isDirectory()
      ? walk(`${folder}${one.name}/`, `${prefix}${one.name}/`)
      : [`${prefix}${one.name}`],
  );

/**
 * The files that only a part of the engine brings, by the name a game's code imports it under: a game is delivered with the
 * ones it asks for. Everything else of the page is in every game that has code.
 */
function partsOf(out) {
  const manifest = JSON.parse(readFileSync(`${out}.vite/manifest.json`, 'utf8'));
  const isPart = (key) => key.includes('/code/engine/');
  const filesFrom = (start) => {
    const seen = new Set();
    const files = new Set();
    const go = (key) => {
      if (seen.has(key)) return;
      seen.add(key);
      const { file, imports = [], dynamicImports = [], assets = [], css = [] } = manifest[key];
      for (const one of [file, ...assets, ...css]) files.add(one);
      for (const one of [...imports, ...dynamicImports.filter((one) => !isPart(one))]) go(one);
    };
    go(start);
    return files;
  };
  const page = filesFrom('index.html');
  const registry = readFileSync(`${root}editor/src/studio/code/engine.ts`, 'utf8');
  const parts = {};
  for (const [, name, path] of registry.matchAll(
    /'([^']+)': \(\) => import\('\.\/(engine\/[^']+)'\)/g,
  )) {
    const key = Object.keys(manifest).find((one) => one.endsWith(`/code/${path}`));
    if (key === undefined) throw new Error(`${name} is in no file of the player.`);
    parts[name] = [...filesFrom(key)].filter((file) => !page.has(file)).sort();
  }
  return parts;
}

async function buildPlayer(folder, entry) {
  const out = `${root}editor/public/${folder}/`;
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
    plugins: [
      licences.plugin,
      {
        name: 'the-player-asked-for',
        transformIndexHtml: {
          order: 'pre',
          handler: (html) => html.replace('/src/main.ts', `/src/${entry}`),
        },
      },
      {
        name: 'the-badge-on-the-page',
        transformIndexHtml: {
          order: 'post',
          handler: (html) => {
            if (!html.includes('<!--PLATE-->'))
              throw new Error('The page has no room for its plate.');
            return html.replace('<!--PLATE-->', () => splashPlate('Loading the game'));
          },
        },
      },
    ],
    worker: { format: 'es', plugins: () => [licences.gather] },
    build: {
      outDir: out,
      emptyOutDir: true,
      target: 'es2022',
      chunkSizeWarningLimit: 2600,
      manifest: true,
    },
  });
  const parts = entry === 'code.ts' ? partsOf(out) : {};
  rmSync(`${out}.vite`, { recursive: true });

  const all = walk(out).sort();
  const hash = createHash('sha256');
  for (const file of all) hash.update(readFileSync(out + file));
  const apart = new Set(Object.values(parts).flat());
  /* What makes shaders from their files. A web build holds them made; the hub's player makes them in the page. */
  const making = all.filter((one) => /^assets\/(naga|translate)-/.test(one));
  if (making.length !== 2) throw new Error(`The translator of shaders is not two files: ${making}`);
  writeFileSync(
    `${out}files.json`,
    `${JSON.stringify({ version, build: hash.digest('hex').slice(0, 12), files: all.filter((one) => !apart.has(one) && !making.includes(one)), making, parts }, null, 2)}\n`,
  );
  const size = all.reduce((sum, file) => sum + statSync(out + file).size, 0);
  console.log(
    `${folder}: ${all.length} files, ${(size / 1024 / 1024).toFixed(1)} MB, build ${version}`,
  );
}

await buildPlayer('player', 'main.ts');
await buildPlayer('player-code', 'code.ts');
/* The server that a web build of a game for several carries. It is for Node, so it is no part of the page. */
for (const folder of ['player', 'player-code'])
  await bundle({
    entryPoints: [`${root}editor/player/src/serve.ts`],
    outfile: `${root}editor/public/${folder}/serve.mjs`,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    conditions: ['drift-source'],
    banner: { js: '// Runs this game, and the rooms it is played in: node serve.mjs' },
    logLevel: 'warning',
  });
