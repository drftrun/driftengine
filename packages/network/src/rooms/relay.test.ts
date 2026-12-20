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
  expect(a.heard.at(-1)).toEqual({ t: 'in', id: 2, name: 'Bo', seat: 1 });
  expect(b.heard).toEqual([
    {
      t: 'you',
      id: 2,
      host: 1,
      seat: 1,
      who: [
        { id: 1, name: 'Ana', seat: 0 },
        { id: 2, name: 'Bo', seat: 1 },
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

it('EVERY PLAYER HAS A SEAT, the lowest that is free, and it is theirs while they are there', () => {
  const room = new RelayRoom(() => 0);
  expect(room.enter(hi({ making: true }), end())).toMatchObject({ id: 1, seat: 0 });
  expect(room.enter(hi(), end())).toMatchObject({ id: 2, seat: 1 });
  room.leave(1);
  const late = end();
  expect(room.enter(hi(), late)).toMatchObject({ seat: 0 });
  expect(late.heard[0]).toMatchObject({ t: 'you', seat: 0 });
});

it('A WATCHER HEARS THE PLAYERS AND IS HEARD BY NOBODY, takes no seat and fills no room', () => {
  const room = new RelayRoom(() => 0);
  const [a, b, w] = [end(), end(), end()];
  room.enter(hi({ making: true, most: 2, watchers: 1 }), a);
  expect(room.enter(hi({ watch: true }), w)).toMatchObject({ id: 2, seat: -1, watch: true });
  expect(room.enter(hi(), b)).toMatchObject({ id: 3, seat: 1 });
  expect(a.heard).toContainEqual({ t: 'in', id: 2, name: 'Ana', seat: -1, watch: true });

  room.bytes(1, new Uint8Array([254, 9]));
  expect([b.bytes.length, [...(w.bytes[0] ?? [])]]).toEqual([0, [1, 9]]);
  room.bytes(1, new Uint8Array([253, 8]));
  expect([[...(b.bytes[0] ?? [])], w.bytes.length]).toEqual([[1, 8], 1]);

  const before = a.heard.length;
  room.bytes(2, new Uint8Array([1, 7]));
  room.text(2, JSON.stringify({ t: 'to', id: 1, say: 'let me' }));
  expect([a.bytes.length, a.heard.length]).toEqual([0, before]);

  /* One may watch here, and in a room that says nothing of it nobody may. */
  const more = end();
  expect(room.enter(hi({ watch: true }), more)).toBeNull();
  expect(more.heard.at(-1)).toEqual({ t: 'no', why: 'full' });
  /* Whoever runs it goes: that is never somebody who watches. */
  expect(room.leave(1)).toMatchObject({ id: 3, host: true });
});

it('nobody can watch a room that did not say so', () => {
  const room = new RelayRoom(() => 0);
  room.enter(hi({ making: true }), end());
  const one = end();
  expect(room.enter(hi({ watch: true }), one)).toBeNull();
  expect(one.heard.at(-1)).toEqual({ t: 'no', why: 'full' });
});

it('A ROOM MADE FOR A MATCH TAKES THE TWO IT IS FOR, whoever of them is first, in the seats they were given', () => {
  const room = new RelayRoom(() => 0);
  const inMatch = (seat: number): string => hi({ match: 'm1', seat, most: 2 });
  expect(room.enter(inMatch(1), end())).toMatchObject({ id: 1, seat: 1, host: true });
  const guest = end();
  expect(room.enter(hi(), guest)).toBeNull();
  expect(guest.heard.at(-1)).toEqual({ t: 'no', why: 'shut' });
  const other = end();
  expect(room.enter(hi({ match: 'm2', seat: 0 }), other)).toBeNull();
  expect(other.heard.at(-1)).toEqual({ t: 'no', why: 'taken' });
  expect(room.enter(inMatch(0), end())).toMatchObject({ id: 2, seat: 0, host: false });
});

it('what is said to nobody in particular is said to all of them', () => {
  const room = new RelayRoom(() => 0);
  const [a, b, c] = [end(), end(), end()];
  room.enter(hi({ making: true }), a);
  room.enter(hi(), b);
  room.enter(hi(), c);
  room.text(1, JSON.stringify({ t: 'to', id: 0, say: 'ready' }));
  for (const one of [b, c]) expect(one.heard.at(-1)).toEqual({ t: 'from', id: 1, say: 'ready' });
  expect(a.heard.some((one) => one.t === 'from')).toBe(false);
});

it('WHO LOST THE LINE COMES BACK AS WHO THEY WERE, and the others are not told that they went', () => {
  let now = 0;
  const room = new RelayRoom(() => now);
  const [a, b, again] = [end(), end(), end()];
  room.enter(hi({ making: true, key: 'ka' }), a);
  room.enter(hi({ name: 'Bo', key: 'kb' }), b);
  room.leave(1, false);
  expect(b.heard.at(-1)).toEqual({ t: 'away', id: 1 });
  now = 14_000;
  expect(room.tidy()).toBeGreaterThan(0);
  expect(room.enter(hi({ key: 'ka', back: { id: 1, seat: 0, host: 1 } }), again)).toMatchObject({
    id: 1,
    seat: 0,
    host: true,
  });
  expect(b.heard.at(-1)).toEqual({ t: 'in', id: 1, name: 'Ana', seat: 0, back: true });
  expect(b.heard.some((one) => one.t === 'out' || one.t === 'host')).toBe(false);
  room.text(2, JSON.stringify({ t: 'to', id: 1, say: 1 }));
  expect(again.heard.at(-1)).toEqual({ t: 'from', id: 2, say: 1 });
});

it('a server that slept meanwhile still waits for somebody, and for no longer', () => {
  let now = 0;
  const first = new RelayRoom(() => now);
  const [a, b] = [end(), end()];
  const ana = first.enter(hi({ making: true, key: 'ka' }), a);
  const bo = first.enter(hi({ key: 'kb' }), b);
  if (ana === null || bo === null) throw new Error('they came');
  const second = new RelayRoom(() => now);
  second.restore(bo, b);
  second.restore(ana, null);
  now = 5000;
  expect(second.enter(hi({ key: 'ka', back: { id: 1, seat: 0, host: 1 } }), end())).toMatchObject({
    id: 1,
    host: true,
  });
  second.leave(1, false);
  const until = second.awayUntil(1);
  expect([until, second.awayUntil(2)]).toEqual([20_000, null]);
  now = 19_000;
  /* Asleep once more, and they have no longer for it. */
  const third = new RelayRoom(() => now);
  third.restore(bo, b);
  third.restore(ana, null, until ?? 0);
  expect(third.tidy()).toBe(1000);
  now = 20_001;
  third.tidy();
  expect(b.heard.at(-1)).toEqual({ t: 'host', id: 2 });
});

it('NOBODY COMES BACK AS SOMEBODY ELSE, and who does not come back in time has gone', () => {
  let now = 0;
  const room = new RelayRoom(() => now);
  const [b, thief] = [end(), end()];
  room.enter(hi({ making: true, key: 'ka' }), end());
  room.enter(hi({ key: 'kb' }), b);
  room.leave(1, false);
  expect(room.enter(hi({ key: 'guess', back: { id: 1, seat: 0, host: 1 } }), thief)).toBeNull();
  expect(thief.heard.at(-1)).toEqual({ t: 'no', why: 'none' });
  now = 15_001;
  expect(room.tidy()).toBeNull();
  expect(b.heard.slice(-2)).toEqual([
    { t: 'out', id: 1 },
    { t: 'host', id: 2 },
  ]);
  expect(room.size).toBe(1);
});

it('A ROOM THAT WAS FORGOTTEN IS THE SAME ROOM AGAIN, whoever of them comes back first', () => {
  let now = 0;
  /* A server that began again: nothing is known of who was here. */
  const room = new RelayRoom(() => now);
  const [a, b] = [end(), end()];
  const back = (id: number): string =>
    hi({ key: `k${id}`, name: `P${id}`, back: { id, seat: id - 1, host: 1 } });
  expect(room.enter(back(2), b)).toMatchObject({ id: 2, seat: 1, host: false });
  expect(b.heard.at(-1)).toMatchObject({ t: 'you', id: 2, host: 1 });
  expect(room.enter(back(1), a)).toMatchObject({ id: 1, seat: 0, host: true });
  expect(b.heard.at(-1)).toEqual({ t: 'in', id: 1, name: 'P1', seat: 0, back: true });
  now = 60_000;
  expect(room.tidy()).toBeNull();
  expect(b.heard.some((one) => one.t === 'out')).toBe(false);
});

it('A ROOM THAT KNOWS WHO WAS IN IT TAKES NOBODY FOR SOMEBODY IT NEVER SAW', () => {
  const room = new RelayRoom(() => 0);
  room.enter(hi({ making: true }), end());
  room.text(1, JSON.stringify({ t: 'shut', on: true }));
  const one = end();
  expect(room.enter(hi({ key: 'x', back: { id: 2, seat: 1, host: 1 } }), one)).toBeNull();
  expect(one.heard.at(-1)).toEqual({ t: 'no', why: 'none' });
});
