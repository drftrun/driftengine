/**
 * `driftengine-editor [folder] [--port N]`: the DriftEngine editor on this computer, working in a folder of games.
 *
 * Node, as the server is, and run by `bin/driftengine-editor.mjs` from the build. A folder that is not there yet is made,
 * so `npx @driftengine/editor@latest my-game` begins one; a folder with a game in it opens on that game.
 */
import { existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveEditor } from './server.ts';

/** What the workshop opens by itself. */
const MODEL = /\.(drft|glb|gltf|fbx|obj|stl|usdz|usda|3mf|blend)$/i;

export const USAGE = `driftengine-editor [folder] [--port N]
driftengine-editor <model> [--port N]
driftengine-editor publish <folder> [--news "what is new"] [--words] [--over] [--dry] [--most 60]

  The DriftEngine editor on this computer, working in a folder of games: the
  folder given, or this one. A game in it opens at once; with none, one begun
  in the editor is kept there. Open the address it prints in any browser.

  Given a model, hall.glb or hall.drft, it opens that by itself: its parts,
  shapes, surfaces, light and movements. What is kept is hall.drft beside it.

  --port N   where to listen, 5700 unless said; a port in use moves on

  publish sends a new version of the game in a folder to DriftEngine Studio,
  with the key of that game in DRIFTENGINE_KEY. It is made on the game's page.

  --news     what is new in it, for whoever plays it
  --words    the name and description in game.json go to its page too
  --over     over a version that somebody made in the studio meanwhile
  --dry      say what would be sent and what of it the studio would refuse, and send nothing
  --most     how many MB the game may have, where it may have more than anybody's 60`;

export async function main(
  args: readonly string[],
  cwd: string,
  say: (line: string) => void = (line) => console.log(line),
  env: Readonly<Record<string, string | undefined>> = process.env,
  /** Where the publishing code comes from: the bundle beside the pages, or for a test in this checkout, its source. */
  publishing: () => Promise<Publisher | null> = builtPublisher,
): Promise<number> {
  if (args.includes('--help') || args.includes('-h')) {
    say(USAGE);
    return 0;
  }
  if (args[0] === 'publish') return publish(args.slice(1), cwd, say, env, publishing);
  let port = 5700;
  let folder = '.';
  for (let i = 0; i < args.length; i += 1) {
    const one = args[i] as string;
    if (one === '--port') port = Number(args[(i += 1)]);
    else if (one.startsWith('--port=')) port = Number(one.slice('--port='.length));
    else if (one.startsWith('-')) {
      say(`There is no option ${one}.\n\n${USAGE}`);
      return 2;
    } else folder = one;
  }
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    say(`${String(port)} is not a port.`);
    return 2;
  }
  const where = path.resolve(cwd, folder);
  const isFile = existsSync(where) && !statSync(where).isDirectory();
  if (isFile && !MODEL.test(where)) {
    say(`${where} is a file, and the editor works in a folder, or on a model.`);
    return 2;
  }
  if (!existsSync(where)) {
    mkdirSync(where, { recursive: true });
    say(`Made the folder ${where}.`);
  }
  const app = fileURLToPath(new URL('../../app/', import.meta.url));
  if (!existsSync(path.join(app, 'studio.html'))) {
    say(
      "The editor's pages are not built here. In the engine's own checkout, `npm run editor` runs it from its source.",
    );
    return 1;
  }
  const serving = await serveEditor(
    isFile
      ? { folder: path.dirname(where), app, port, model: path.basename(where) }
      : { folder: where, app, port },
  );
  say(
    `DriftEngine Editor: ${serving.url}\nWorking ${isFile ? 'on' : 'in'} ${where}. Ctrl+C stops it.`,
  );
  const stop = (): void => void serving.close().then(() => process.exit(0));
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  return 0;
}

/** What the publishing code offers: see `editor/src/publish/publish.ts`. */
export interface Publisher {
  readonly STUDIO: string;
  readonly PublishRefused: new (message: string) => Error;
  sendFolder(
    folder: string,
    options: {
      readonly key?: string | undefined;
      readonly to?: string;
      readonly news?: string | undefined;
      readonly words?: boolean;
      readonly over?: boolean;
      readonly dry?: boolean;
      readonly tell?: (line: string) => void;
    },
  ): Promise<Record<string, unknown> | null>;
}

/**
 * The publishing code is the editor application's, which knows a game's files; it is bundled beside the pages as
 * `app/publish.mjs`, because this package cannot name the engine package it reads them with without a cycle (game needs
 * script, which needs this). Null where it is not built, as in the engine's own checkout, which says so as the pages do.
 *
 * **Only the bundle, and never the source beside it.** This reached for `editor/src/publish/publish.ts` by a path
 * out of the package where the bundle was missing, which a package never has: the clean room refused the tarball for
 * naming a module it does not carry, and rightly. A test in the checkout hands `main` the source instead.
 */
async function builtPublisher(): Promise<Publisher | null> {
  const built = new URL('../../app/publish.mjs', import.meta.url);
  return existsSync(fileURLToPath(built)) ? ((await import(built.href)) as Publisher) : null;
}

/** `publish <folder>`: see `editor/src/publish/publish.ts`. `--to` is another studio, for trying it. */
async function publish(
  args: readonly string[],
  cwd: string,
  say: (line: string) => void,
  env: Readonly<Record<string, string | undefined>>,
  publishing: () => Promise<Publisher | null>,
): Promise<number> {
  const valued = ['--news', '--to', '--most'];
  const value = (name: string): string | undefined => {
    const at = args.indexOf(name);
    return at < 0 ? undefined : args[at + 1];
  };
  const folder = args.find(
    (one, at) => !one.startsWith('--') && !valued.includes(args[at - 1] ?? ''),
  );
  const unknown = args.find(
    (one) => one.startsWith('--') && ![...valued, '--words', '--over', '--dry'].includes(one),
  );
  if (folder === undefined || unknown !== undefined) {
    say(
      `${unknown === undefined ? 'Say which folder.' : `There is no option ${unknown}.`}\n\n${USAGE}`,
    );
    return 2;
  }
  const loaded = await publishing();
  if (loaded === null) {
    say(
      "The publishing code is not built here. In the engine's own checkout, `node editor/scripts/app.mjs` builds it.",
    );
    return 1;
  }
  const { PublishRefused, STUDIO, sendFolder } = loaded;
  const to = new URL(value('--to') ?? STUDIO).origin;
  try {
    const said = await sendFolder(path.resolve(cwd, folder), {
      key: env['DRIFTENGINE_KEY'],
      to,
      news: value('--news'),
      words: args.includes('--words'),
      over: args.includes('--over'),
      dry: args.includes('--dry'),
      ...(value('--most') === undefined ? {} : { mostMB: Number(value('--most')) }),
      tell: say,
    });
    if (said === null) return 0;
    say(
      said['state'] === 'draft'
        ? `Version ${String(said['version'])} is there as a draft: nobody else can open the game.`
        : `Version ${String(said['version'])} is there, and waits to be looked at.`,
    );
    say(`${to}/g/${String(said['slug'])}`);
    return 0;
  } catch (error) {
    say(error instanceof PublishRefused ? error.message : String(error));
    return 1;
  }
}
