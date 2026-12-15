// Writes what the code editor knows about the engine, into editor/public/code/types.json: the declarations of every
// package a game's own code may import, with the comments that explain them, and those of the language and the browser.
//
//   node editor/scripts/types.mjs
//
// Out of the source and not out of a build of it, so what completes is what runs. Built with the studio, and not committed.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const root = new URL('../../', import.meta.url).pathname;
const read = (path) => readFileSync(path, 'utf8');
const walk = (folder, prefix = '') =>
  readdirSync(folder, { withFileTypes: true }).flatMap((one) =>
    one.isDirectory()
      ? walk(`${folder}/${one.name}`, `${prefix}${one.name}/`)
      : [`${prefix}${one.name}`],
  );

const asked = [
  ...read(`${root}editor/src/studio/code/engine.ts`).matchAll(/^ {2}'([^']+)': \(\)/gm),
]
  .map(([, name]) => name)
  .filter((name) => name.startsWith('@driftengine/'));
/* And those that a project with a program of its own may have beside them. */
const MORE = ['script', 'tools', 'capture', 'editor'];
const packages = [...new Set([...asked.map((name) => name.split('/')[1]), ...MORE])];

const out = mkdtempSync(`${tmpdir()}/driftengine-types-`);
const files = {};
/* A shader or a table is declared as the whole of its own text, which nobody completes from. */
const lean = (text) =>
  text.replace(/(: |= )"(?:[^"\\]|\\.){400,}"/g, (_, before) =>
    before === ': ' ? ': string' : ': string',
  );
try {
  writeFileSync(
    `${out}/tsconfig.json`,
    JSON.stringify({
      extends: `${root}tsconfig.json`,
      compilerOptions: {
        noEmit: false,
        declaration: true,
        emitDeclarationOnly: true,
        outDir: `${out}/types`,
        rootDir: `${root}packages`,
      },
      include: packages.map((name) => `${root}packages/${name}/src`),
      /* The server of rooms and the editor's own server are Node's, and no page can import them. */
      exclude: [
        `${root}**/*.test.ts`,
        `${root}packages/game/src/roomsEntry.ts`,
        `${root}packages/game/src/online/relayServer.ts`,
        `${root}packages/editor/src/serve/**`,
      ],
    }),
  );
  execFileSync(`${root}node_modules/.bin/tsc`, ['-p', `${out}/tsconfig.json`], {
    stdio: 'inherit',
  });
  for (const name of packages) {
    const at = `${out}/types/${name}/src`;
    for (const path of walk(at))
      if (path.endsWith('.d.ts'))
        files[`/node_modules/@driftengine/${name}/${path}`] = lean(read(`${at}/${path}`));
    const { exports } = JSON.parse(read(`${root}packages/${name}/package.json`));
    const entries = Object.entries(exports).flatMap(([door, to]) => {
      const source = to?.['drift-source'];
      return source === undefined
        ? []
        : [[door, { types: source.replace('./src/', './').replace(/\.ts$/, '.d.ts') }]];
    });
    files[`/node_modules/@driftengine/${name}/package.json`] = JSON.stringify({
      name: `@driftengine/${name}`,
      type: 'module',
      exports: Object.fromEntries(entries),
    });
  }
} finally {
  rmSync(out, { recursive: true, force: true });
}

const matrix = `${root}node_modules/gl-matrix`;
files['/node_modules/gl-matrix/index.d.ts'] = read(`${matrix}/index.d.ts`);
files['/node_modules/gl-matrix/package.json'] = JSON.stringify({
  name: 'gl-matrix',
  types: 'index.d.ts',
});

const lib = `${root}editor/node_modules/typescript/lib`;
for (const path of readdirSync(lib))
  if (
    /^lib\.(es5|es20\d\d(\..+)?|esnext(\..+)?|dom|dom\.iterable|dom\.asynciterable|decorators(\.legacy)?)\.d\.ts$/.test(
      path,
    )
  )
    files[`/lib/${path}`] = read(`${lib}/${path}`);

mkdirSync(`${root}editor/public/code`, { recursive: true });
const text = JSON.stringify(files);
writeFileSync(`${root}editor/public/code/types.json`, text);
console.log(
  `${Object.keys(files).length} declarations, ${(text.length / 1024 / 1024).toFixed(1)} MB`,
);
