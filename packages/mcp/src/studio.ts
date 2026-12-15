/**
 * `driftengine-mcp studio`: a game's own development server, with what the studio needs on its page.
 *
 * **The project is run as it is.** Its own Vite and its own configuration, with one thing added for as long as this runs: a
 * script at the top of each page, before any of the game's, that lets the studio holding the page see what a frame is drawn
 * with and change it. Nothing is written to the project, and a build never has it.
 */
import { createServer as createHttp } from 'node:http';
import type { Server } from 'node:http';
import path from 'node:path';

import { inPage } from './frameProbe.ts';
import { liveProbe } from './liveProbe.ts';
import type { Project } from './project.ts';

/** Who may hold the page and be answered: the studio, and one that runs on this computer. */
export const STUDIOS = [
  'https://studio.driftengine.dev',
  'http://localhost:*',
  'http://127.0.0.1:*',
] as const;

/** Where the studio asks which game is running here, and the few after it where that is taken. */
export const ANNOUNCED = 47190;
const TRIES = 8;

interface ViteServer {
  listen(): Promise<unknown>;
  close(): Promise<void>;
  readonly resolvedUrls: { readonly local: string[] } | null;
}

/** A plugin of any version of Vite, as far as this one goes. */
export const livePlugin = (): {
  readonly name: string;
  readonly apply: 'serve';
  readonly transformIndexHtml: { order: 'pre'; handler: () => object[] };
} => ({
  name: 'driftengine-studio',
  apply: 'serve',
  transformIndexHtml: {
    order: 'pre',
    handler: () => [
      { tag: 'script', injectTo: 'head-prepend', children: inPage(liveProbe, STUDIOS) },
    ],
  },
});

const isStudio = (origin: string): boolean =>
  STUDIOS.some((one) =>
    one.endsWith(':*') ? origin.replace(/:\d+$/, '') === one.slice(0, -2) : origin === one,
  );

/** Say which game runs here to a studio that asks, and to nobody else. */
export function announce(about: () => object, port = ANNOUNCED): Promise<Server | null> {
  const server = createHttp((request, answer) => {
    const origin = request.headers.origin ?? '';
    if (!isStudio(origin)) {
      answer.writeHead(403).end();
      return;
    }
    answer.setHeader('access-control-allow-origin', origin);
    /* A page from the web may ask a computer it runs on only where that computer says so. */
    answer.setHeader('access-control-allow-private-network', 'true');
    answer.setHeader('vary', 'origin');
    if (request.method === 'OPTIONS') answer.writeHead(204).end();
    else {
      answer.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      answer.end(JSON.stringify(about()));
    }
  });
  const listen = (at: number): Promise<Server | null> =>
    new Promise((resolve) => {
      server.once('error', () => resolve(at - port >= TRIES ? null : listen(at + 1)));
      server.listen(at, '127.0.0.1', () => resolve(server));
    });
  return listen(port);
}

/** Run the game of `project` for the studio, until what it answers is called. */
export async function runForStudio(
  project: Project,
  say: (line: string) => void,
  port?: number,
): Promise<() => Promise<void>> {
  const vite = await project.load<{ createServer(options: object): Promise<ViteServer> }>(
    'vite',
    'running the game for the studio',
  );
  const server = await vite.createServer({
    root: project.root,
    plugins: [livePlugin()],
    ...(port === undefined ? {} : { server: { port, strictPort: true } }),
  });
  await server.listen();
  const url = server.resolvedUrls?.local[0];
  if (url === undefined) throw new Error('The development server did not say where it is.');
  const told = await announce(() => ({
    name: path.basename(project.root),
    root: project.root,
    url,
    engine: project.engineVersion(),
  }));
  say(`The game runs at ${url}`);
  say('Open https://studio.driftengine.dev/make, choose Open a folder, and this folder.');
  if (told === null)
    say(`The studio will ask for that address: ${ANNOUNCED} and the ports after it are taken.`);
  return async () => {
    told?.close();
    await server.close();
  };
}
