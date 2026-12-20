import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { serveGame } from './relayServer.ts';

const hello = (name: string, making: boolean): string =>
  JSON.stringify({ t: 'hi', name, made: 'a', version: '1.0.0', most: 4, making });

interface Talk {
  readonly socket: WebSocket;
  next(): Promise<unknown>;
}

/** Node's own WebSocket, which is written by others and keeps to the rules. */
function talk(url: string): Promise<Talk> {
  const socket = new WebSocket(url);
  socket.binaryType = 'arraybuffer';
  const come: unknown[] = [];
  const waiting: ((said: unknown) => void)[] = [];
  socket.addEventListener('message', ({ data }) => {
    const said: unknown =
      typeof data === 'string' ? JSON.parse(data) : [...new Uint8Array(data as ArrayBuffer)];
    const one = waiting.shift();
    if (one === undefined) come.push(said);
    else one(said);
  });
  return new Promise((resolve, reject) => {
    socket.addEventListener('error', () => reject(new Error('it would not open')));
    socket.addEventListener('open', () =>
      resolve({
        socket,
        next: () =>
          come.length > 0
            ? Promise.resolve(come.shift())
            : new Promise((heard) => waiting.push(heard)),
      }),
    );
  });
}

it('ONE COMMAND HANDS OUT A GAME AND KEEPS ITS ROOMS, with nothing installed', async () => {
  const folder = mkdtempSync(path.join(tmpdir(), 'rooms-'));
  writeFileSync(path.join(folder, 'index.html'), '<h1>A game</h1>');
  const server = await serveGame({ folder, port: 0, host: '127.0.0.1' });
  const at = `127.0.0.1:${server.port}`;
  try {
    expect(await (await fetch(`http://${at}/`)).text()).toBe('<h1>A game</h1>');
    for (const bad of [
      '/../../etc/passwd',
      '/%2e%2e/%2e%2e/etc/passwd',
      '/nothing.js',
      '/%E0%A4%A',
    ])
      expect((await fetch(`http://${at}${bad}`)).status, bad).not.toBe(500);
    expect((await fetch(`http://${at}/%2e%2e%2f%2e%2e%2fetc%2fpasswd`)).status).toBe(404);

    const ana = await talk(`ws://${at}/room/my-game/ABCDE`);
    ana.socket.send(hello('Ana', true));
    expect(await ana.next()).toMatchObject({ t: 'you', id: 1, host: 1 });
    const bo = await talk(`ws://${at}/room/my-game/abcde`);
    bo.socket.send(hello('Bo', false));
    expect(await bo.next()).toMatchObject({ t: 'you', id: 2, host: 1 });
    expect(await ana.next()).toEqual({ t: 'in', id: 2, name: 'Bo', seat: 1 });
    /* Large enough that its length is written in eight bytes, and it arrives in many pieces. */
    const large = new Uint8Array(90_000).fill(5);
    large[0] = 1;
    bo.socket.send(large);
    const got = (await ana.next()) as number[];
    expect([got.length, got[0], got[89_999]]).toEqual([90_000, 2, 5]);
    ana.socket.close();
    expect(await bo.next()).toEqual({ t: 'out', id: 1 });
    expect(await bo.next()).toEqual({ t: 'host', id: 2 });
    bo.socket.close();

    /* And whoever looks for somebody to play with finds them here too. */
    const look = JSON.stringify({ t: 'find', name: 'Cy', made: 'a', version: '1', kind: 'quick' });
    const cy = await talk(`ws://${at}/find/my-game`);
    cy.socket.send(look);
    expect(await cy.next()).toMatchObject({ t: 'here', waiting: 1 });
    expect(await (await fetch(`http://${at}/find/my-game`)).json()).toMatchObject({ waiting: 1 });
    const di = await talk(`ws://${at}/find/my-game`);
    di.socket.send(look);
    for (const one of [cy, di]) {
      let said = (await one.next()) as { t: string };
      while (said.t === 'here') said = (await one.next()) as { t: string };
      expect(said).toMatchObject({ t: 'match', others: [{ name: 'Cy' }] });
      one.socket.close();
    }
    await expect(talk(`ws://${at}/room/my-game/nonsense`)).rejects.toThrow();
  } finally {
    await server.close();
    rmSync(folder, { recursive: true, force: true });
  }
});
