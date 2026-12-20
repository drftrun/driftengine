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

export const USAGE = `driftengine-editor [folder] [--port N]

  The DriftEngine editor on this computer, working in a folder of games: the
  folder given, or this one. A game in it opens at once; with none, one begun
  in the editor is kept there. Open the address it prints in any browser.

  --port N   where to listen, 5700 unless said; a port in use moves on`;

export async function main(
  args: readonly string[],
  cwd: string,
  say: (line: string) => void = (line) => console.log(line),
): Promise<number> {
  if (args.includes('--help') || args.includes('-h')) {
    say(USAGE);
    return 0;
  }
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
  if (existsSync(where) && !statSync(where).isDirectory()) {
    say(`${where} is a file, and the editor works in a folder.`);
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
  const serving = await serveEditor({ folder: where, app, port });
  say(`DriftEngine Editor: ${serving.url}\nWorking in ${where}. Ctrl+C stops it.`);
  const stop = (): void => void serving.close().then(() => process.exit(0));
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  return 0;
}
