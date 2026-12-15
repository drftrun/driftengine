/** A folder reached through the editor's own command: what is read, what is fetched again, and what a write carries. */
import { describe, expect, it } from 'vitest';
import { stampOf } from './folder.ts';
import { servedAccess, servedFolder } from './served.ts';

const TOKEN = 'token-of-this-run';

/** The command, kept in a map, counting what it is asked for. */
function command(files: Record<string, string>) {
  const disk = new Map(
    Object.entries(files).map(([path, text]) => [
      path,
      { bytes: new TextEncoder().encode(text), at: 1000 },
    ]),
  );
  const asked: string[] = [];
  let now = 2000;
  const ask = async (url: string | URL | Request, init: RequestInit = {}): Promise<Response> => {
    const at = new URL(String(url), 'http://localhost:5700');
    const method = init.method ?? 'GET';
    asked.push(`${method} ${at.pathname}${at.search}`);
    const path = at.searchParams.get('path') ?? '';
    const token = new Headers(init.headers).get('x-drift-token');
    if (at.pathname === '/local/hello') return Response.json({ name: 'my-game', token: TOKEN });
    if (at.pathname === '/local/files')
      return Response.json(
        [...disk].map(([one, { bytes, at: mtime }]) => ({ path: one, size: bytes.length, mtime })),
      );
    if (at.pathname !== '/local/file') return new Response(null, { status: 404 });
    if (method === 'GET') {
      const one = disk.get(path);
      return one === undefined ? new Response(null, { status: 404 }) : new Response(one.bytes);
    }
    if (token !== TOKEN) return new Response(null, { status: 403 });
    if (method === 'PUT') {
      const bytes = new Uint8Array(await new Response(init.body).arrayBuffer());
      disk.set(path, { bytes, at: (now += 1) });
      return Response.json({ size: bytes.length, mtime: now });
    }
    disk.delete(path);
    return new Response(null, { status: 204 });
  };
  return { disk, asked, ask: ask as typeof fetch };
}

describe('a folder the command serves', () => {
  it('IS READ AS THE FILES OF ITS GAME, and a file that did not change is not fetched again', async () => {
    const served = command({
      'game.json': '{"name":"My game"}',
      'scenes/main.json': '{}',
      'node_modules/thing/index.js': 'x',
      '.git/HEAD': 'ref',
      'README.md': '# mine',
    });
    const folder = servedAccess({ name: 'my-game', token: TOKEN }, served.ask);
    const first = await folder.files();
    expect([...first.keys()].sort()).toEqual(['game.json', 'scenes/main.json']);
    expect(await first.get('game.json')?.text()).toBe('{"name":"My game"}');
    const fetched = served.asked.filter((one) => one.startsWith('GET /local/file?')).length;
    expect(fetched).toBe(2);
    await folder.files();
    expect(served.asked.filter((one) => one.startsWith('GET /local/file?')).length).toBe(fetched);
  });

  it('WRITES WITH THE TOKEN OF THIS RUN, and answers the stamp the next look sees', async () => {
    const served = command({ 'game.json': '{}' });
    const folder = servedAccess({ name: 'my-game', token: TOKEN }, served.ask);
    const stamp = await folder.put('scenes/sea.json', '{"name":"The sea"}');
    expect(new TextDecoder().decode(served.disk.get('scenes/sea.json')?.bytes)).toBe(
      '{"name":"The sea"}',
    );
    const seen = (await folder.files()).get('scenes/sea.json');
    if (seen === undefined) throw new Error('not listed');
    expect(stampOf(seen)).toBe(stamp);
    await folder.drop('scenes/sea.json');
    expect(served.disk.has('scenes/sea.json')).toBe(false);
    /* And one without the token is refused, which is what keeps another page from writing here. */
    const stranger = servedAccess({ name: 'my-game', token: 'guessed' }, served.ask);
    await expect(stranger.put('game.json', '{}')).rejects.toThrow(/403/);
  });

  it('is nothing on a page no command serves', async () => {
    expect(
      await servedFolder((async () => new Response(null, { status: 404 })) as typeof fetch),
    ).toBeNull();
    expect(
      await servedFolder((async () => {
        throw new TypeError('Failed to fetch');
      }) as typeof fetch),
    ).toBeNull();
    expect(await servedFolder(command({}).ask)).toEqual({ name: 'my-game', token: TOKEN });
  });
});
