import { expect, it } from 'vitest';
import { RelayRoom, readCode, roomCode } from './relay.ts';
import type { RelaySaid } from './relay.ts';

interface End {
  readonly heard: RelaySaid[];
  readonly bytes: Uint8Array[];
  closed: string | null;
  send(data: string | Uint8Array): void;
  close(code: number, reason: string): void;
}
const end = (): End => ({
  heard: [],
  bytes: [],
  closed: null,
  send(data) {
    if (typeof data === 'string') this.heard.push(JSON.parse(data) as RelaySaid);
    else this.bytes.push(data);
  },
  close(_, reason) {
    this.closed = reason;
  },
});
const hi = (more: object = {}): string =>
  JSON.stringify({
    t: 'hi',
    name: 'Ana',
    made: 'abc',
    version: '1.0.0',
    most: 3,
    making: false,
    ...more,
  });

it('a room is made, others come to it, and each is told who is there', () => {
  const room = new RelayRoom(() => 0);
  const [a, b] = [end(), end()];
  expect(room.enter(hi({ making: true }), a)).toMatchObject({ id: 1, host: true });
  expect(room.enter(hi({ name: ' Bo\u0007 ' }), b)).toMatchObject({
    id: 2,
    host: false,
    name: 'Bo',
  });
  expect(a.heard.at(-1)).toEqual({ t: 'in', id: 2, name: 'Bo' });
  expect(b.heard).toEqual([
    {
      t: 'you',
      id: 2,
      host: 1,
      who: [
        { id: 1, name: 'Ana' },
        { id: 2, name: 'Bo' },
      ],
    },
  ]);
});

it('nobody gets into a room that is not there, is taken, full, shut, or plays another game', () => {
  const room = new RelayRoom(() => 0);
  const why = (said: string): unknown => {
    const one = end();
    expect(room.enter(said, one)).toBeNull();
    expect(one.closed).not.toBeNull();
    return one.heard.at(-1);
  };
  expect(why(hi())).toEqual({ t: 'no', why: 'none' });
  room.enter(hi({ making: true }), end());
  expect(why(hi({ making: true }))).toEqual({ t: 'no', why: 'taken' });
  /* And it says which one it plays, so that somebody knows what to do about it. */
  expect(why(hi({ made: 'other', version: '2.0.0' }))).toEqual({
    t: 'no',
    why: 'other',
    version: '1.0.0',
  });
  expect(why('what')).toEqual({ t: 'no', why: 'rude' });
  room.enter(hi(), end());
  room.enter(hi(), end());
  expect(why(hi())).toEqual({ t: 'no', why: 'full' });
  room.leave(3);
  expect(room.text(1, JSON.stringify({ t: 'shut', on: true }))).toMatchObject({ shut: true });
  expect(why(hi())).toEqual({ t: 'no', why: 'shut' });
});

it('what one says to another gets to that one, with who it is from', () => {
  const room = new RelayRoom(() => 0);
  const [a, b, c] = [end(), end(), end()];
  room.enter(hi({ making: true }), a);
  room.enter(hi(), b);
  room.enter(hi(), c);
  room.text(2, JSON.stringify({ t: 'to', id: 1, say: { offer: 'x' } }));
  expect(a.heard.at(-1)).toEqual({ t: 'from', id: 2, say: { offer: 'x' } });
  expect(c.heard.some((one) => one.t === 'from')).toBe(false);
  room.bytes(1, new Uint8Array([3, 7, 8]));
  expect([b.bytes.length, [...(c.bytes[0] ?? [])]]).toEqual([0, [1, 7, 8]]);
  room.bytes(1, new Uint8Array([255, 9]));
  expect([[...(b.bytes[0] ?? [])], c.bytes.length]).toEqual([[1, 9], 2]);
});

it('when who runs it goes, the one who was there longest does, and everybody hears', () => {
  const room = new RelayRoom(() => 0);
  const [a, b, c] = [end(), end(), end()];
  room.enter(hi({ making: true }), a);
  room.enter(hi(), b);
  room.enter(hi(), c);
  expect(room.leave(1)).toMatchObject({ id: 2, host: true });
  expect(c.heard.slice(-2)).toEqual([
    { t: 'out', id: 1 },
    { t: 'host', id: 2 },
  ]);
  expect(room.leave(3)).toBeNull();
});

it('somebody who shouts is shown out, and may speak again a second later if they do not', () => {
  let now = 0;
  const room = new RelayRoom(() => now);
  const [a, b] = [end(), end()];
  room.enter(hi({ making: true }), a);
  room.enter(hi(), b);
  for (let i = 0; i < 300; i += 1) room.bytes(2, new Uint8Array([1, 1]));
  now = 1000;
  for (let i = 0; i < 300; i += 1) room.bytes(2, new Uint8Array([1, 1]));
  expect(b.closed).toBeNull();
  for (let i = 0; i < 200; i += 1) room.bytes(2, new Uint8Array([1, 1]));
  expect(b.closed).toBe('rude');
  expect(room.size).toBe(1);
});

it('a code can be read out loud and typed back', () => {
  let i = 0;
  const code = roomCode(() => (i += 0.17) % 1);
  expect(readCode(` ${code.slice(0, 2).toLowerCase()}-${code.slice(2)} `)).toBe(code);
  expect(readCode('ILO00')).toBeNull();
  expect(readCode('ABCD')).toBeNull();
});
