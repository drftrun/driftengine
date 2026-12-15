// @vitest-environment node
/** The editor's own server: what it gives a page, what it writes, and what it never reaches. */
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  statSync,
  symlinkSync,
  writeFileSync,
  existsSync,
} from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { serveEditor } from './server.ts';
import type { Serving } from './server.ts';

const made: Serving[] = [];
afterEach(async () => {
  for (const one of made.splice(0)) await one.close();
});

async function start(): Promise<{
  serving: Serving;
  folder: string;
  outside: string;
  ask: (at: string, init?: RequestInit, host?: string) => Promise<Response>;
}> {
  const root = mkdtempSync(path.join(tmpdir(), 'editor-serve-'));
  const folder = path.join(root, 'my-game');
  const outside = path.join(root, 'outside');
  const app = path.join(root, 'app');
  for (const one of [
    folder,
    outside,
    app,
    path.join(folder, 'scenes'),
    path.join(folder, 'node_modules', 'x'),
  ])
    mkdirSync(one, { recursive: true });
  writeFileSync(path.join(folder, 'game.json'), '{"name":"My game"}');
  writeFileSync(path.join(folder, 'scenes', 'main.json'), '{}');
  writeFileSync(path.join(folder, 'node_modules', 'x', 'index.js'), 'x');
  writeFileSync(path.join(outside, 'secret.txt'), 'mine');
  symlinkSync(outside, path.join(folder, 'link'));
  writeFileSync(path.join(app, 'studio.html'), '<!doctype html><title>DriftEngine Editor</title>');
  const serving = await serveEditor({ folder, app, port: 0 });
  made.push(serving);
  /* Through node:http, which sends the Host it is given: fetch puts the address's own there, whatever it was asked. */
  const ask = (
    at: string,
    init: RequestInit = {},
    host = `localhost:${serving.port}`,
  ): Promise<Response> =>
    new Promise((resolve, reject) => {
      const sent = request(
        {
          host: '127.0.0.1',
          port: serving.port,
          path: at,
          method: init.method ?? 'GET',
          headers: { ...(init.headers as Record<string, string>), host },
        },
        (got) => {
          const parts: Buffer[] = [];
          got.on('data', (part: Buffer) => parts.push(part));
          got.on('end', () => {
            const headers = new Headers();
            for (const [name, value] of Object.entries(got.headers))
              if (typeof value === 'string') headers.set(name, value);
            const status = got.statusCode ?? 0;
            resolve(
              new Response(status === 204 ? null : Buffer.concat(parts), { status, headers }),
            );
          });
        },
      );
      sent.on('error', reject);
      sent.end(typeof init.body === 'string' ? init.body : undefined);
    });
  return { serving, folder, outside, ask };
}

const file = (one: string) => `/local/file?path=${encodeURIComponent(one)}`;

describe('the editor served on a folder', () => {
  it('GIVES A PAGE THE FOLDER, and writes only what carries the token of this run', async () => {
    const { serving, folder, ask } = await start();
    expect(await (await ask('/local/hello')).json()).toEqual({
      name: 'my-game',
      token: serving.token,
    });
    const listed = (await (await ask('/local/files')).json()) as {
      path: string;
      size: number;
      mtime: number;
    }[];
    expect(listed.map((one) => one.path).sort()).toEqual(['game.json', 'scenes/main.json']);
    expect(await (await ask(file('game.json'))).text()).toBe('{"name":"My game"}');

    expect((await ask(file('scenes/sea.json'), { method: 'PUT', body: '{}' })).status).toBe(403);
    expect(existsSync(path.join(folder, 'scenes', 'sea.json'))).toBe(false);
    const wrote = await ask(file('scenes/sea.json'), {
      method: 'PUT',
      body: '{"name":"The sea"}',
      headers: { 'x-drift-token': serving.token },
    });
    expect(wrote.status).toBe(200);
    const stat = statSync(path.join(folder, 'scenes', 'sea.json'));
    expect(await wrote.json()).toEqual({ size: stat.size, mtime: Math.floor(stat.mtimeMs) });
    expect(readFileSync(path.join(folder, 'scenes', 'sea.json'), 'utf8')).toBe(
      '{"name":"The sea"}',
    );
    expect(
      (
        await ask(file('scenes/sea.json'), {
          method: 'DELETE',
          headers: { 'x-drift-token': serving.token },
        })
      ).status,
    ).toBe(204);
    expect(existsSync(path.join(folder, 'scenes', 'sea.json'))).toBe(false);
    expect((await ask('/')).headers.get('content-type')).toMatch(/text\/html/);
  });

  it('NEVER REACHES OUTSIDE ITS FOLDER, by a climb, by a whole path or through a link', async () => {
    const { serving, outside, ask } = await start();
    const token = { 'x-drift-token': serving.token };
    for (const one of [
      '../outside/secret.txt',
      '/etc/hostname',
      'scenes/../../outside/secret.txt',
      'link/secret.txt',
      'scenes\\..\\..\\x',
    ])
      expect((await ask(file(one))).status, one).toBeGreaterThanOrEqual(400);
    for (const one of ['../outside/new.txt', 'link/new.txt', 'link/deeper/new.txt'])
      expect(
        (await ask(file(one), { method: 'PUT', body: 'x', headers: token })).status,
        one,
      ).toBeGreaterThanOrEqual(400);
    expect(existsSync(path.join(outside, 'new.txt'))).toBe(false);
    expect(existsSync(path.join(outside, 'deeper'))).toBe(false);
    expect(readFileSync(path.join(outside, 'secret.txt'), 'utf8')).toBe('mine');
  });

  it('ANSWERS ONLY TO ITS OWN NAME, so a page that rebinds a name of its own to this computer gets nothing', async () => {
    const { serving, ask } = await start();
    expect((await ask('/local/hello', {}, `evil.example:${serving.port}`)).status).toBe(403);
    expect((await ask('/local/hello', {}, `127.0.0.1:${serving.port}`)).status).toBe(200);
  });
});
