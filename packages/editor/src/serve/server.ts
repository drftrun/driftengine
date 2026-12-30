/**
 * The editor on this computer: its pages, and one folder of games for them to work in, served on localhost only.
 *
 * Node, and never imported by the package's barrel, which is a page's. What a page asks of the folder goes through four
 * calls under `/local/`: what it is, its files, one file, and writing or taking one away. Three things keep it the
 * person's own: it listens on 127.0.0.1 and answers only to a request that names this computer, so a page elsewhere that
 * points a name of its own here (DNS rebinding) is refused; a write carries a token made for this run, which only the
 * page the server gave it to can read; and no path reaches outside the folder, by a climb, a whole path or a link in it.
 *
 * What it gives up: one folder a run, and no watching of the disk. The page asks for the listing once a second, which is
 * cheap at a game's size and is how the folder store follows a browser's own folders too.
 */
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readdir, realpath, stat, unlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import path from 'node:path';

export interface Serving {
  readonly url: string;
  readonly port: number;
  readonly token: string;
  close(): Promise<void>;
}

export interface ServeOptions {
  /** The folder of games the page works in. */
  readonly folder: string;
  /** One model of the folder, to be worked on by itself. */
  readonly model?: string;
  /** The built editor's pages. */
  readonly app: string;
  /** 0 asks the system for any free port; a port in use moves on to the next of the following twenty. */
  readonly port?: number;
}

/** Folders that hold what a program keeps beside a game, and are not looked into. */
const SKIP = new Set(['node_modules', '.git', 'dist']);
/** A folder bigger than any game is not listed to the end. */
const MOST_FILES = 20000;

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.drft': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

export async function serveEditor({
  folder,
  app,
  port = 5700,
  model,
}: ServeOptions): Promise<Serving> {
  const root = await realpath(folder);
  const pages = await realpath(app);
  const token = randomUUID();
  let bound = 0;
  const server = createServer((request, response) => {
    answer(request, response).catch((error: unknown) => {
      if (!response.headersSent) response.writeHead(500, { 'content-type': 'text/plain' });
      response.end(error instanceof Error ? error.message : String(error));
    });
  });

  const answer = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const host = request.headers.host ?? '';
    if (host !== `localhost:${bound}` && host !== `127.0.0.1:${bound}`)
      return refuse(response, 403, 'Not this computer.');
    const asked = new URL(request.url ?? '/', `http://${host}`);
    const method = request.method ?? 'GET';
    if (!asked.pathname.startsWith('/local/')) return page(asked.pathname, response);
    if (asked.pathname === '/local/hello')
      return json(response, {
        name: path.basename(root),
        token,
        ...(model === undefined ? {} : { model }),
      });
    if (asked.pathname === '/local/files') return json(response, await listed(root));
    if (asked.pathname !== '/local/file') return refuse(response, 404, 'Nothing here.');
    const where = await inside(root, asked.searchParams.get('path') ?? '');
    if (where === null) return refuse(response, 400, 'That is not a file of this folder.');
    if (method === 'GET') {
      const found = await stat(where).catch(() => null);
      if (found === null || !found.isFile()) return refuse(response, 404, 'No such file.');
      response.writeHead(200, {
        'content-type': 'application/octet-stream',
        'content-length': found.size,
      });
      createReadStream(where).pipe(response);
      return;
    }
    if (request.headers['x-drift-token'] !== token)
      return refuse(response, 403, 'Not from this run of the editor.');
    if (method === 'PUT') {
      await mkdir(path.dirname(where), { recursive: true });
      /* The folders just made may have been made through a link: ask again where it landed before writing. */
      if ((await inside(root, path.relative(root, where))) === null)
        return refuse(response, 400, 'That is not a file of this folder.');
      await writeFile(where, await body(request));
      const done = await stat(where);
      return json(response, { size: done.size, mtime: Math.floor(done.mtimeMs) });
    }
    if (method === 'DELETE') {
      await unlink(where).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error;
      });
      response.writeHead(204).end();
      return;
    }
    return refuse(response, 405, 'Not that.');
  };

  const page = async (asked: string, response: ServerResponse): Promise<void> => {
    const name = asked === '/' ? 'studio.html' : decodeURIComponent(asked.slice(1));
    const where = await inside(pages, name);
    const found = where === null ? null : await stat(where).catch(() => null);
    if (where === null || found === null || !found.isFile())
      return refuse(response, 404, 'No such page.');
    response.writeHead(200, {
      'content-type': TYPES[path.extname(where).toLowerCase()] ?? 'application/octet-stream',
      'content-length': found.size,
      'cache-control': 'no-cache',
    });
    createReadStream(where).pipe(response);
  };

  bound = await listen(server, port);
  return {
    url: `http://localhost:${bound}/`,
    port: bound,
    token,
    close: () =>
      new Promise((resolve) => {
        server.close(() => resolve());
        /* A page's idle connections would hold the close for their own five seconds. */
        server.closeAllConnections();
      }),
  };
}

/** Where a path the page gave lands, or null where that is not under `root`, by any route a link could take. */
async function inside(root: string, asked: string): Promise<string | null> {
  if (asked === '' || asked.includes('\\') || asked.includes('\0') || path.isAbsolute(asked))
    return null;
  const parts = asked.split('/');
  if (parts.some((part) => part === '' || part === '.' || part === '..')) return null;
  const where = path.join(root, ...parts);
  /* The deepest part that exists, read through any link, has to be the folder or under it. */
  let real = where;
  for (;;) {
    const found = await realpath(real).catch(() => null);
    if (found !== null) {
      real = found;
      break;
    }
    const up = path.dirname(real);
    if (up === real) return null;
    real = up;
  }
  return real === root || real.startsWith(`${root}${path.sep}`) ? where : null;
}

/** Every file under the folder but what a program keeps beside a game, with its size and its time. */
async function listed(root: string): Promise<{ path: string; size: number; mtime: number }[]> {
  const out: { path: string; size: number; mtime: number }[] = [];
  const walk = async (dir: string, prefix: string): Promise<void> => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (out.length >= MOST_FILES || entry.name.startsWith('.') || SKIP.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full, `${prefix}${entry.name}/`);
      else if (entry.isFile()) {
        const found = await stat(full);
        out.push({
          path: `${prefix}${entry.name}`,
          size: found.size,
          mtime: Math.floor(found.mtimeMs),
        });
      }
    }
  };
  await walk(root, '');
  return out;
}

function body(request: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const parts: Buffer[] = [];
    request.on('data', (part: Buffer) => parts.push(part));
    request.on('end', () => resolve(Buffer.concat(parts)));
    request.on('error', reject);
  });
}

function json(response: ServerResponse, value: unknown): void {
  const text = JSON.stringify(value);
  response.writeHead(200, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  response.end(text);
}

function refuse(response: ServerResponse, status: number, words: string): void {
  response.writeHead(status, { 'content-type': 'text/plain; charset=utf-8' });
  response.end(words);
}

/** Listen on this computer only, at `port` or the first free one of the twenty after it; 0 lets the system choose. */
async function listen(server: Server, port: number): Promise<number> {
  for (let tried = 0; ; tried += 1) {
    const at = port === 0 ? 0 : port + tried;
    const ok = await new Promise<boolean>((resolve, reject) => {
      const failed = (error: NodeJS.ErrnoException): void => {
        server.off('listening', done);
        if (error.code === 'EADDRINUSE' && port !== 0 && tried < 20) resolve(false);
        else reject(error);
      };
      const done = (): void => {
        server.off('error', failed);
        resolve(true);
      };
      server.once('error', failed);
      server.once('listening', done);
      server.listen(at, '127.0.0.1');
    });
    if (ok) {
      const address = server.address();
      return typeof address === 'object' && address !== null ? address.port : at;
    }
  }
}
