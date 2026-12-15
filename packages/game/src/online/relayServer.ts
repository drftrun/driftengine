/**
 * Rooms for a game on a computer of your own, with nothing to install but Node.
 *
 * It hands out the files of a game as well, so one command is all a game played with others needs: `serveGame`. A
 * WebSocket is little enough to be written out here, and it is, so that a folder somebody downloads works by itself.
 */
import { createHash } from 'node:crypto';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import path from 'node:path';
import type { Duplex } from 'node:stream';
import { RelayRoom, readCode } from './relay.ts';
import type { RelaySocket } from './relay.ts';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const LONGEST = 2 * 1024 * 1024;
const [TEXT, BINARY, CLOSE, PING, PONG] = [1, 2, 8, 9, 10];

function frame(kind: number, data: Uint8Array): Buffer {
  const { length } = data;
  const head =
    length < 126
      ? Buffer.from([0x80 | kind, length])
      : length < 65_536
        ? Buffer.from([0x80 | kind, 126, length >> 8, length & 255])
        : Buffer.concat([Buffer.from([0x80 | kind, 127, 0, 0, 0, 0]), Buffer.alloc(4)]);
  if (length >= 65_536) head.writeUInt32BE(length, 6);
  return Buffer.concat([head, data]);
}

/** Reads the frames a browser sends. What breaks the rules ends the connection. */
function listen(
  socket: Duplex,
  heard: { text(words: string): void; bytes(data: Uint8Array): void; gone(): void },
): RelaySocket {
  let held: Buffer = Buffer.alloc(0);
  let parts: Buffer[] = [];
  let kind = 0;
  let over = false;
  const end = (): void => {
    if (over) return;
    over = true;
    heard.gone();
    socket.end();
  };
  const read = (): void => {
    while (!over && held.length >= 2) {
      const [a, b] = [held[0] as number, held[1] as number];
      let length = b & 127;
      let at = 2;
      if (length === 126) {
        if (held.length < 4) return;
        length = held.readUInt16BE(2);
        at = 4;
      } else if (length === 127) {
        if (held.length < 10) return;
        length = held.readUInt32BE(2) > 0 ? Number.POSITIVE_INFINITY : held.readUInt32BE(6);
        at = 10;
      }
      if ((b & 128) === 0 || length > LONGEST) return end();
      if (held.length < at + 4 + length) return;
      const mask = held.subarray(at, at + 4);
      const data = Buffer.from(held.subarray(at + 4, at + 4 + length));
      for (let i = 0; i < data.length; i += 1)
        data[i] = (data[i] as number) ^ (mask[i % 4] as number);
      held = held.subarray(at + 4 + length);
      const op = a & 15;
      if (op === CLOSE) return end();
      if (op === PING) {
        socket.write(frame(PONG, data));
        continue;
      }
      if (op === PONG) continue;
      if (op !== 0) kind = op;
      parts.push(data);
      if (parts.reduce((sum, one) => sum + one.length, 0) > LONGEST) return end();
      if ((a & 128) === 0) continue;
      const whole = Buffer.concat(parts);
      parts = [];
      if (kind === TEXT) heard.text(whole.toString('utf8'));
      else if (kind === BINARY) heard.bytes(new Uint8Array(whole));
    }
  };
  socket.on('data', (chunk: Buffer) => {
    held = held.length === 0 ? chunk : Buffer.concat([held, chunk]);
    read();
  });
  socket.on('close', end);
  socket.on('error', end);
  return {
    send(data) {
      if (over) return;
      socket.write(
        typeof data === 'string' ? frame(TEXT, Buffer.from(data, 'utf8')) : frame(BINARY, data),
      );
    },
    close(code, reason) {
      if (over) return;
      const said = Buffer.alloc(2 + Buffer.byteLength(reason));
      said.writeUInt16BE(code, 0);
      said.write(reason, 2);
      socket.write(frame(CLOSE, said));
      end();
    },
  };
}

/** Keep rooms on a server that is there already. They are at `/room/<game>/<code>`. Answers how many there are. */
export function keepRooms(server: Server): () => number {
  const rooms = new Map<string, RelayRoom>();
  server.on('upgrade', (request: IncomingMessage, socket: Duplex) => {
    const { pathname } = new URL(request.url ?? '/', 'http://here');
    const [, game, typed] = /^\/room\/([\w-]{1,80})\/([\w-]{1,20})$/.exec(pathname) ?? [];
    const code = typed === undefined ? null : readCode(typed);
    const key = request.headers['sec-websocket-key'];
    if (game === undefined || code === null || typeof key !== 'string') {
      socket.end('HTTP/1.1 404 Not Found\r\n\r\n');
      return;
    }
    const answer = createHash('sha1').update(`${key}${GUID}`).digest('base64');
    socket.write(
      `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${answer}\r\n\r\n`,
    );
    const name = `${game}/${code}`;
    let room = rooms.get(name);
    if (room === undefined) rooms.set(name, (room = new RelayRoom(() => performance.now())));
    const here = room;
    let id = 0;
    const clear = (): void => {
      if (here.size === 0 && rooms.get(name) === here) rooms.delete(name);
    };
    const end = listen(socket, {
      text(words) {
        if (id > 0) here.text(id, words);
        else {
          id = here.enter(words, end)?.id ?? 0;
          clear();
        }
      },
      bytes: (data) => {
        if (id > 0) here.bytes(id, data);
      },
      gone() {
        if (id > 0) here.leave(id);
        clear();
      },
    });
  });
  return () => rooms.size;
}

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

/** Hand out a folder with a game in it, and keep its rooms. Port 0 takes one that is free. */
export function serveGame(options: {
  readonly folder: string;
  readonly port: number;
  readonly host?: string;
}): Promise<{ readonly port: number; readonly close: () => Promise<void> }> {
  const root = path.resolve(options.folder);
  const server = createServer((request: IncomingMessage, response: ServerResponse) => {
    let asked: string;
    try {
      asked = decodeURIComponent(new URL(request.url ?? '/', 'http://here').pathname);
    } catch {
      asked = '/';
    }
    const file = path.join(root, asked.endsWith('/') ? `${asked}index.html` : asked);
    const inside = file === root || file.startsWith(root + path.sep);
    const about = inside ? statSync(file, { throwIfNoEntry: false }) : undefined;
    if (about?.isFile() !== true) {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('There is nothing here.');
      return;
    }
    /* The page is told that rooms are kept here too, so that a folder that was made for any host uses its own. */
    if (path.extname(file) === '.html') {
      const said = readFileSync(file, 'utf8').replace(
        /<head[^>]*>/i,
        (head) => `${head}<meta name="rooms" content="here">`,
      );
      response.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-cache' });
      response.end(request.method === 'HEAD' ? undefined : said);
      return;
    }
    response.writeHead(200, {
      'content-type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
      'content-length': about.size,
      'cache-control': 'no-cache',
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(file).pipe(response);
  });
  keepRooms(server);
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(options.port, options.host, () => {
      const at = server.address();
      resolve({
        port: typeof at === 'object' && at !== null ? at.port : options.port,
        close: () =>
          new Promise((done) => {
            server.closeAllConnections();
            server.close(() => done());
          }),
      });
    });
  });
}
