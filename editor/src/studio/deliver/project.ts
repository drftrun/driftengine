/**
 * The project as a folder for a coder, a packager and an agent: the same files, with a way to run, build and ship them.
 *
 * Nothing in it belongs to the studio. `npm install`, `npm run dev` and any editor are enough, and the folder opens in
 * the studio again as it is.
 */
import { codeGuide, formatGuide, screenWayOf, scriptGuide, toFiles } from '@driftengine/game';
import type { ScreenWay } from '@driftengine/game';
import type { Session } from '../session.ts';
import { declaredIn } from '../code/library.ts';
import { languageFacts } from '../panels/language.ts';
import { iconOf, keyArt } from './art.ts';
import { creditsOf, playerFile } from './web.ts';
import type { Files, Shot } from './web.ts';

/** Reverse order, the way every store names an application, from who made it and what it is called. */
export function appId(session: Session): string {
  const part = (text: string): string =>
    text
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .replace(/^\d+/, '');
  const { game } = session.project;
  return `games.${part(game.author) || 'studio'}.${part(game.name) || 'game'}`;
}

const MAIN = `/**
 * Opens the game in this folder. Its scenes, rules, prefabs and scripts are the JSON and DriftScript files beside this, and
 * its own code, where it has any, starts in code/main.ts.
 */
import { defaultStore } from '@driftengine/core';
import { fromFiles } from '@driftengine/game';
import { openGame, roomsFor, thisPage } from '@driftengine/game/player';
import type { GameCode } from '@driftengine/game';

const codes = import.meta.glob<GameCode>(['/code/main.ts', '/code/main.js'], { import: 'default', eager: true });
const texts = import.meta.glob<string>(
  ['/game.json', '/scenes/*.json', '/prefabs/*.json', '/timelines/*.json', '/moves/*.json', '/materials/*.json', '/animations/*.json', '/scripts/**/*.drs', '/shaders/*.glsl', '/assets/credits.json'],
  { query: '?raw', import: 'default', eager: true },
);
const assets = import.meta.glob<string>(['/assets/**/*', '!/assets/credits.json'], {
  query: '?url',
  import: 'default',
  eager: true,
});

const text = (path: string): string | undefined => texts[\`/\${path}\`];
const paths = [...Object.keys(texts), ...Object.keys(assets)].map((path) => path.slice(1));
const { project, problems } = fromFiles(paths, text, () => 0);
for (const one of problems) console.error(\`\${one.path} \${one.message}\`);

const canvas = document.querySelector('canvas');
if (canvas === null) throw new Error('The page has no canvas.');

await openGame({
  canvas,
  project,
  code: Object.values(codes)[0] ?? null,
  store: defaultStore(),
  /* ?go=1 skips the first screen, for a test or an agent that wants to see the game itself. */
  immediate: new URLSearchParams(location.search).get('go') === '1',
  rooms: roomsFor(project, thisPage()),
  assets: {
    read: async (path) => {
      const url = assets[\`/\${path}\`];
      return url === undefined ? null : (await fetch(url)).blob();
    },
  },
  log: ({ level, text: said }) => console[level === 'info' ? 'info' : level === 'error' ? 'error' : 'warn'](said),
});
`;

const VITE = `import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

/** A library that was added in the studio is in code/lib/, as it was tried there. Any other comes from node_modules. */
const libraries = {
  name: 'libraries-of-the-game',
  enforce: 'pre' as const,
  resolveId(name: string): string | null {
    const own = resolve('code/lib', name, 'index.js');
    return /^[@\\w]/.test(name) && existsSync(own) ? own : null;
  },
};

export default defineConfig({
  plugins: [libraries],
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 2600 },
  worker: { format: 'es' },
});
`;

const WORKFLOW = `# Builds the game for every system it can, each on a machine of that system, and keeps the results.
#
# Run it from the Actions tab, or push a tag like v1.0.0. Nothing is sent to any store by itself.
name: Build the game
on:
  workflow_dispatch:
  push:
    tags: ['v*']
jobs:
  package:
    strategy:
      fail-fast: false
      matrix:
        include:
          - { target: win-x64, os: windows-latest }
          - { target: mac-arm64, os: macos-latest }
          - { target: linux-x64, os: ubuntu-latest }
          - { target: android, os: ubuntu-latest }
    runs-on: \${{ matrix.os }}
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with: { node-version: 22 }
      - run: npm install
      - run: npm run build
      - run: npx drift-package bootstrap --target=\${{ matrix.target }}
      - run: npx drift-package build --target=\${{ matrix.target }}
      - uses: actions/upload-artifact@v5
        with:
          name: \${{ matrix.target }}
          path: |
            out/\${{ matrix.target }}/**
            !out/**/stage/**
            !out/**/*-unpacked/**
`;

const agents = (name: string, guide: string, scripts: string): string => `# ${name}

A game made of files: JSON scenes, DriftScript where a rule is not enough, TypeScript in \`code/\` for what neither can do, and
assets. One player, \`@driftengine/game\`, runs them. The same folder opens in the DriftEngine editor: \`npx @driftengine/editor@latest .\` here, or Open a folder in DriftEngine Studio.

\`\`\`sh
npm install          # once
npm run dev          # play it, and again at every save
npm run check        # read every file, and say what is wrong in words
npm run look         # photograph it on WebGPU and WebGL2, into .driftengine/look
npm run build        # a web build in dist/
npm run package      # an application for this computer, in out/
\`\`\`

- Change the game in \`scenes/\`, \`prefabs/\`, \`timelines/\`, \`moves/\`, \`materials/\`, \`animations/\`, \`scripts/\`, \`shaders/\`, \`code/\` and \`game.json\`. \`src/main.ts\` only opens it.
- Run \`npm run check\` after every change. It names the file, the thing and what is wrong.
- The \`driftengine\` MCP server in \`.mcp.json\` gives an agent the same check as \`check_game\`, plays the game without a
  picture as \`try_game\` to prove that it can be won, and answers with photographs of it as \`look\`.
  \`?go=1\` after the address skips the first screen.

${guide}
${codeGuide()}
${scripts}`;

const CHECK = `// Reads every file of the game and says what is wrong, without drawing anything.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'vite';
import { compileScripts, fromFiles, kindsOfShaders, useOwnKinds, validate } from '@driftengine/game';

const walk = (folder) =>
  existsSync(folder)
    ? readdirSync(folder, { withFileTypes: true }).flatMap((one) => (one.isDirectory() ? walk(\`\${folder}/\${one.name}\`) : [\`\${folder}/\${one.name}\`]))
    : [];
const paths = ['game.json', ...['scenes', 'prefabs', 'timelines', 'moves', 'screens', 'materials', 'animations', 'scripts', 'code', 'shaders', 'assets'].flatMap(walk)];
const { project, problems } = fromFiles(paths, (path) => readFileSync(path, 'utf8'), (path) => statSync(path).size);
const compiled = await compileScripts(project.scripts);

/* The game's own code is run as far as what it says of itself, since its components are known by nothing else. */
const wrong = [];
const shaders = kindsOfShaders(project.shaders);
useOwnKinds(shaders);
const main = ['code/main.ts', 'code/main.js'].find((path) => existsSync(path));
if (main !== undefined) {
  const typed = spawnSync(process.execPath, ['node_modules/typescript/bin/tsc', '--noEmit', '-p', '.'], { encoding: 'utf8' });
  wrong.push(...(typed.stdout ?? '').split('\\n').filter((line) => line.includes('error TS')).map((line) => \`error   \${line}\`));
  const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
  try {
    useOwnKinds([...((await server.ssrLoadModule(\`/\${main}\`)).default?.components ?? []), ...shaders]);
  } catch (error) {
    wrong.push(\`error   \${main} \${error instanceof Error ? error.message : error}\`);
  } finally {
    await server.close();
  }
}

const found = [
  ...wrong,
  ...problems.map((one) => \`error   \${one.path} \${one.message}\`),
  ...compiled.diagnostics.map((one) => \`\${one.severity.padEnd(7)} \${one.path}:\${one.line}:\${one.column} \${one.message}\`),
  ...validate(project, new Set(compiled.components.map((one) => one.name))).map((one) => \`\${one.severity.padEnd(7)} \${one.path.join('.')} \${one.message}\`),
];
console.log(found.length === 0 ? 'Nothing is wrong that can be seen without playing it.' : found.join('\\n'));
process.exit(found.some((one) => one.startsWith('error')) ? 1 : 0);
`;

const LOOK = `// Photographs the game on both backends and says what it saw: an error, an empty picture, a loop that stopped.
import { createServer } from 'vite';
import { formatLook, look } from '@driftengine/core/scripts/look.mjs';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'warn' });
await server.listen();
const report = await look({ url: \`\${server.resolvedUrls.local[0]}?go=1\`, out: '.driftengine/look' });
console.log(formatLook(report));
await server.close();
process.exit(report.ok ? 0 : 1);
`;

/** The packager's words for how a phone is held: on its side is either side, as the phone is turned. */
const ON_ANDROID: Readonly<Record<ScreenWay, string>> = {
  landscape: 'sensorLandscape',
  portrait: 'portrait',
  any: 'unspecified',
};

export interface ProjectOptions {
  /** The engine version the project is pinned to. */
  readonly engine: string;
}

export async function buildProject(
  session: Session,
  shot: Shot,
  options: ProjectOptions,
): Promise<Files> {
  const { project } = session;
  const { game } = project;
  const files: Files = new Map(toFiles(project));
  for (const path of Object.keys(project.assets)) {
    const blob = session.assets.get(path);
    if (blob !== undefined) files.set(path, blob);
  }
  const art = await keyArt(session, shot);
  files.set('icon.png', await iconOf(session, 1024, art));
  const own = `^${options.engine}`;
  const title = game.name.replace(/[&<>"]/g, '');
  files.set(
    'package.json',
    `${JSON.stringify(
      {
        name: game.id,
        private: true,
        version: game.version,
        type: 'module',
        scripts: {
          dev: 'vite',
          build: 'vite build',
          preview: 'vite preview',
          check: 'node tools/check.mjs',
          look: 'node tools/look.mjs',
          package: 'npm run build && drift-package build',
          doctor: 'drift-package doctor',
        },
        dependencies: { '@driftengine/core': own, '@driftengine/game': own },
        devDependencies: {
          '@driftengine/mcp': own,
          '@driftengine/package': own,
          typescript: '^7.0.2',
          vite: '^8.3.5',
        },
      },
      null,
      2,
    )}\n`,
  );
  files.set(
    'drift.package.json',
    `${JSON.stringify(
      {
        id: appId(session),
        name: game.name,
        entry: 'dist/index.html',
        publisher: game.author === '' ? game.name : game.author,
        icon: 'icon.png',
        window: { width: 1600, height: 900, mode: 'windowed', resizable: true },
        backend: { webgpu: 'prefer', allowSoftwareRenderer: false },
        features: { gamepad: true },
        targets: ['win-x64', 'mac-arm64', 'linux-x64', 'android'],
        android: { orientation: ON_ANDROID[screenWayOf(game.settings)] },
        ios: { orientation: screenWayOf(game.settings) },
        steam: { appId: null },
      },
      null,
      2,
    )}\n`,
  );
  files.set(
    'index.html',
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${title}</title>
    <link rel="icon" href="/icon.png" />
    <style>
      html, body { margin: 0; height: 100%; background: #0b0b0d; overflow: hidden; }
      #game { position: fixed; inset: 0; }
      canvas { display: block; width: 100%; height: 100%; touch-action: none; outline: none; }
    </style>
  </head>
  <body>
    <div id="game"><canvas tabindex="0"></canvas></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`,
  );
  files.set('src/main.ts', MAIN);
  files.set('vite.config.ts', VITE);
  files.set(
    'tsconfig.json',
    `${JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', strict: true, skipLibCheck: true, allowImportingTsExtensions: true, resolveJsonModule: true, paths: { '*': ['./code/lib/*/index.d.ts'] }, types: ['vite/client'], noEmit: true }, include: ['src', 'code'] }, null, 2)}\n`,
  );
  const declared = declaredIn(project.code);
  if (declared !== '') files.set('src/libraries.d.ts', declared);
  files.set('tools/check.mjs', CHECK);
  files.set('tools/look.mjs', LOOK);
  files.set('.gitignore', 'node_modules/\ndist/\nout/\n.driftengine/\n');
  files.set('.github/workflows/build.yml', WORKFLOW);
  const server = {
    command: 'node',
    args: ['node_modules/@driftengine/mcp/bin/driftengine-mcp.mjs'],
  };
  for (const path of ['.mcp.json', '.cursor/mcp.json'])
    files.set(path, `${JSON.stringify({ mcpServers: { driftengine: server } }, null, 2)}\n`);
  files.set(
    '.codex/config.toml',
    `[mcp_servers.driftengine]\ncommand = "node"\nargs = ${JSON.stringify(server.args)}\ntool_timeout_sec = 180\n`,
  );
  const known = await languageFacts();
  files.set('AGENTS.md', agents(game.name, formatGuide(), scriptGuide(known.functions)));
  /* The other name agents look for, saying to read the first. */
  files.set(['CLAUDE', 'md'].join('.'), '@AGENTS.md\n');
  files.set('CREDITS.txt', creditsOf(session));
  /* In public/, so that a build and an application made from it carry it along. */
  files.set('public/LICENSES.txt', await playerFile('LICENSES.txt'));
  files.set(
    'README.md',
    `# ${game.name}\n\n${game.description}\n\n\`\`\`sh\nnpm install\nnpm run dev\n\`\`\`\n\nMade with [DriftEngine](https://driftengine.dev). The folder opens in its studio as it is.\n\n## Ship it\n\n- **Web:** \`npm run build\`, then upload \`dist/\` anywhere.\n- **Windows, macOS, Linux, Android:** push the folder to GitHub and run **Build the game** in its Actions tab, or run \`npm run package\` on each system.\n- \`npx drift-package doctor\` says what this computer can build and how it would be signed.\n`,
  );
  return files;
}
