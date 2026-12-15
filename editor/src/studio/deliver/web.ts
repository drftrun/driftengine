/**
 * A finished game as a folder for any web host: one page, the player beside it, and the game's files.
 *
 * Every path is relative and the page is at the top, so the same ZIP is taken by a store that hosts games in a page,
 * opened under any folder of a site, and wrapped by the engine's packager.
 */
import { onlineOf } from '@driftengine/game';
import type { Session } from '../session.ts';
import { homeOf, librariesIn } from '../code/library.ts';
import { iconOf, keyArt, picture } from './art.ts';

export type Files = Map<string, Blob | string>;
export type Shot = (width: number, height: number) => Promise<Blob | null>;

interface PlayerFiles {
  readonly version: string;
  readonly build: string;
  readonly files: readonly string[];
  /** What each part of the engine brings with it, where a game's code may ask for parts. */
  readonly parts: Readonly<Record<string, readonly string[]>>;
}

const escaped = (text: string): string =>
  text.replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string,
  );

/** The player a game needs: one for a game of files, and a larger one for a game that has code of its own. */
async function playerFiles(
  code = false,
): Promise<{ readonly list: PlayerFiles; readonly base: string }> {
  const base = new URL(code ? './player-code/' : './player/', document.baseURI).href;
  const answer = await fetch(`${base}files.json`);
  if (!answer.ok || !(answer.headers.get('content-type') ?? '').includes('json'))
    throw new Error('The studio was built without its player. Run node editor/scripts/player.mjs.');
  return { list: (await answer.json()) as PlayerFiles, base };
}

/** One file of the player the studio was built with. */
export async function playerFile(path: string): Promise<Blob> {
  const { base } = await playerFiles();
  const answer = await fetch(base + path);
  if (!answer.ok) throw new Error(`The studio's player is missing ${path}.`);
  return answer.blob();
}

/** Who made what is in the game, which the licences of most of it ask to be told. */
export function creditsOf(session: Session): string {
  const { project } = session;
  const credited = Object.entries(project.assets).filter(
    ([, one]) => one.credit !== undefined && one.credit !== '',
  );
  const libraries = Object.entries(librariesIn(project.code));
  return [
    project.game.name,
    project.game.author === '' ? '' : `by ${project.game.author}`,
    '',
    ...(credited.length > 0
      ? [
          'Made with the work of:',
          '',
          ...credited.map(([path, one]) => `${path.replace('assets/', '')}: ${one.credit}`),
          '',
        ]
      : []),
    ...(libraries.length > 0
      ? [
          'Its code uses:',
          '',
          ...libraries.map(
            ([name, one]) =>
              `${name} ${one.version}, ${one.license}${one.from === '' ? '' : `, ${one.from}`}`,
          ),
          '',
        ]
      : []),
    'Runs on DriftEngine, https://driftengine.dev',
    'Copyright 2026 Drift Technologies. Licensed under the Apache License, Version 2.0:',
    'https://www.apache.org/licenses/LICENSE-2.0',
    'That licence, and those of the other software in it, are in LICENSES.txt.',
    '',
    /* Most of them ask that their own words go wherever they do. */
    ...libraries.flatMap(([name]) => {
      const text = project.code[homeOf(name).replace(/index\.js$/, 'LICENSE.txt')];
      return text === undefined ? [] : [`---- ${name}`, '', text.trim(), ''];
    }),
  ].join('\n');
}

const README = (name: string, online: boolean): string => `${name}

To put it online, upload this folder as it is to any web host, or this ZIP to a store that takes HTML5 games.
index.html is the page to open.

To play it here, it has to be served: a browser refuses a game opened straight from a file. With Node installed, run
this in the folder and open the address it prints:

  ${online ? 'node serve.mjs' : 'npx serve'}
${
  online
    ? `
That also keeps the rooms it is played in, for a server of your own. On any other host DriftEngine's rooms are used, which
introduce the players to each other and then get out of the way.
`
    : ''
}
Once it has been opened from a real address it can be installed, and it then plays with no network.
`;

/** Everything a web build holds, by path. */
export async function buildWeb(
  session: Session,
  shot: Shot,
  progress: (words: string) => void = () => undefined,
): Promise<Files> {
  const { project } = session;
  const { game } = project;
  const files: Files = new Map();

  progress('Compiling the scripts');
  const [compiled, own] = await Promise.all([session.compile(), session.compileCode()]);
  const shaded = await session.shade();
  const [unmade] = shaded.problems;
  if (unmade !== undefined)
    throw new Error(
      `${unmade.path}:${unmade.line} ${unmade.message} A game is delivered once its shaders are right.`,
    );
  const broken = compiled.diagnostics.filter((one) => one.severity === 'error');
  if (broken.length > 0)
    throw new Error(
      `${broken[0]?.path}:${broken[0]?.line} ${broken[0]?.message} A game is delivered once its scripts compile.`,
    );

  const [wrong] = own.problems;
  if (session.hasCode && (own.bundle === null || wrong !== undefined))
    throw new Error(
      `${wrong?.path ?? 'code/main.ts'}:${wrong?.line ?? 1} ${wrong?.message ?? 'It could not be made.'} A game is delivered once its code runs.`,
    );

  progress('Taking pictures');
  const art = await keyArt(session, shot);
  for (const size of [192, 512]) files.set(`icon-${size}.png`, await iconOf(session, size, art));
  files.set('cover.jpg', await picture(art, 1200, 630, { title: game.name, type: 'image/jpeg' }));

  progress('Packing the player');
  const { list, base } = await playerFiles(own.bundle !== null);
  const needed = new Set([
    ...list.files,
    ...(own.bundle?.needs ?? []).flatMap((name) => list.parts[name] ?? []),
  ]);
  const accent = String(game.settings['accent'] ?? '#35e0b0');
  for (const path of needed) {
    const answer = await fetch(base + path);
    if (!answer.ok) throw new Error(`The studio's player is missing ${path}.`);
    if (path !== 'index.html') {
      files.set(path, await answer.blob());
      continue;
    }
    const head = [
      `<meta name="description" content="${escaped(game.description.slice(0, 200))}" />`,
      `<meta name="theme-color" content="#0b0b0d" />`,
      `<meta property="og:title" content="${escaped(game.name)}" />`,
      `<meta property="og:description" content="${escaped(game.description.slice(0, 200))}" />`,
      `<meta property="og:image" content="cover.jpg" />`,
      `<link rel="icon" href="icon-192.png" />`,
      `<link rel="apple-touch-icon" href="icon-192.png" />`,
      `<link rel="manifest" href="manifest.webmanifest" />`,
      `<style>:root{--accent:${/^#[0-9a-f]{6}$/i.test(accent) ? accent : '#35e0b0'}}#loading{background-image:linear-gradient(#0006,#000c),url(cover.jpg)}</style>`,
    ].join('\n    ');
    files.set(
      'index.html',
      (await answer.text()).replaceAll('__NAME__', escaped(game.name)).replace('<!--HEAD-->', head),
    );
  }

  progress('Packing the game');
  /* The code goes as the one module it was made into, and not beside it once more as it was written. */
  files.set(
    'game/game.json',
    JSON.stringify({
      project: { ...project, code: {} },
      scripts: compiled.scripts,
      shaders: shaded.shaders,
      ...(own.bundle === null ? {} : { code: own.bundle }),
    }),
  );
  for (const path of Object.keys(project.assets)) {
    const blob = session.assets.get(path);
    if (blob !== undefined) files.set(`game/${path}`, blob);
  }
  const landscape =
    game.settings['screen'] === 'landscape'
      ? 'landscape'
      : game.settings['screen'] === 'portrait'
        ? 'portrait'
        : 'any';
  files.set(
    'manifest.webmanifest',
    JSON.stringify({
      name: game.name,
      short_name: game.name.slice(0, 12),
      description: game.description,
      start_url: './',
      display: 'fullscreen',
      orientation: landscape,
      background_color: '#0b0b0d',
      theme_color: '#0b0b0d',
      categories: ['games'],
      icons: [192, 512].map((size) => ({
        src: `icon-${size}.png`,
        sizes: `${size}x${size}`,
        type: 'image/png',
        purpose: 'any',
      })),
    }),
  );
  files.set('CREDITS.txt', creditsOf(session));
  const cached = [...files.keys()].filter((path) => path !== 'cover.jpg');
  files.set(
    'sw.js',
    worker(`${game.id}-${game.version}-${list.build}-${Date.now().toString(36)}`, cached),
  );
  const online = onlineOf(game) !== null;
  if (online) {
    const server = await fetch(`${base}serve.mjs`);
    if (server.ok) files.set('serve.mjs', await server.blob());
  }
  files.set('README.txt', README(game.name, online));
  return files;
}

/** Keep every file of this build, and let go of the last one's. */
const worker = (
  name: string,
  files: readonly string[],
): string => `const NAME = ${JSON.stringify(name)};
const FILES = ${JSON.stringify(['./', ...files.map((path) => `./${path.split('/').map(encodeURIComponent).join('/')}`)])};
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(NAME).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  const ours = ${JSON.stringify(name.split('-').slice(0, -3).join('-'))};
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((one) => one !== NAME && one.startsWith(ours)).map((one) => caches.delete(one))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request, { ignoreSearch: true }).then((held) => held || fetch(event.request)));
});
`;
