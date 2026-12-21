/** What `driftengine-editor publish` makes of a folder and sends, against a studio that only listens. */
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { IncomingMessage, Server } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readFolder, sendFolder } from './publish.ts';

const made: string[] = [];
const servers: Server[] = [];
afterEach(() => {
  for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true });
  for (const server of servers.splice(0)) server.close();
});

/** A game of files with code of its own, a comment in it, and one picture. */
function folder(): string {
  const at = mkdtempSync(path.join(tmpdir(), 'publish-'));
  made.push(at);
  mkdirSync(path.join(at, 'code'));
  mkdirSync(path.join(at, 'assets'));
  writeFileSync(
    path.join(at, 'game.json'),
    JSON.stringify({
      format: 1,
      id: 'own',
      name: 'Lamps',
      version: '1.2.0',
      description: 'Find them.',
      start: 'main',
      custom: true,
    }),
  );
  writeFileSync(
    path.join(at, 'code/main.ts'),
    '// Remember to hide the key under the third lamp.\nexport default { run() { return 1; } };\n',
  );
  writeFileSync(path.join(at, 'assets/lamp.png'), Buffer.from([137, 80, 78, 71, 1, 2, 3]));
  writeFileSync(path.join(at, 'cover.webp'), Buffer.from('RIFF....WEBPVP8 '));
  return at;
}

interface Heard {
  readonly method: string;
  readonly path: string;
  readonly key: string;
  readonly body: Buffer;
}

/** A studio that has none of the files yet, and answers a version as the real one does. */
async function studio(heard: Heard[]): Promise<string> {
  const server = createServer((request: IncomingMessage, response) => {
    const parts: Buffer[] = [];
    request.on('data', (part: Buffer) => parts.push(part));
    request.on('end', () => {
      const body = Buffer.concat(parts);
      heard.push({
        method: request.method ?? '',
        path: request.url ?? '',
        key: request.headers.authorization ?? '',
        body,
      });
      response.setHeader('content-type', 'application/json');
      if (request.url === '/api/assets/missing')
        response.end(
          JSON.stringify({ missing: (JSON.parse(body.toString()) as { hashes: string[] }).hashes }),
        );
      else if (request.method === 'PUT') response.writeHead(204).end();
      else
        response
          .writeHead(201)
          .end(JSON.stringify({ id: 'g', slug: 'lamps', version: '1.2.0', state: 'pending' }));
    });
  });
  servers.push(server);
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const address = server.address();
  return `http://127.0.0.1:${typeof address === 'object' && address !== null ? address.port : 0}`;
}

describe('a game published from its folder', () => {
  it('IS SENT AS THE STUDIO MAKES IT AGAIN: its files once each, its code without its comments, and with its key', async () => {
    const at = folder();
    const read = await readFolder(at);
    expect(Object.keys(read.project.assets)).toEqual(['assets/lamp.png']);
    expect(read.code?.code).toContain('return 1');
    expect(read.code?.code).not.toContain('third lamp');
    const heard: Heard[] = [];
    const to = await studio(heard);
    const said = await sendFolder(at, { key: 'driftkey_abc', to, news: 'Two more lamps.' });
    expect(said).toMatchObject({ slug: 'lamps', state: 'pending' });
    expect(
      heard.map((one) => `${one.method} ${one.path.replace(/[0-9a-f]{64}/, '<hash>')}`),
    ).toEqual([
      'POST /api/assets/missing',
      'PUT /api/assets/<hash>?name=lamp.png',
      'POST /api/games',
    ]);
    expect(new Set(heard.map((one) => one.key))).toEqual(new Set(['Bearer driftkey_abc']));
    const version = JSON.parse(heard.at(-1)?.body.toString() ?? '{}') as {
      news: string;
      code: { code: string };
      cover: string;
      files: Record<string, string>;
    };
    expect(version.news).toBe('Two more lamps.');
    expect(version.code.code).not.toContain('third lamp');
    expect(Object.keys(version.files)).toEqual(['assets/lamp.png']);
    expect(version.cover).toBe(Buffer.from('RIFF....WEBPVP8 ').toString('base64'));
  });
});
