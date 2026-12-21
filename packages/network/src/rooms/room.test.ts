import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BROADCAST } from '../transport.ts';
import { RoomsHere } from './here.ts';
import { LONGEST_SAID, NotLetIn, Room } from './room.ts';
import type { MeetOptions } from './room.ts';

let rooms: RoomsHere;
beforeEach(() => {
  vi.useFakeTimers();
  rooms = new RoomsHere();
});
afterEach(() => {
  vi.useRealTimers();
});

const as = (name: string, more: Partial<MeetOptions> = {}): MeetOptions => ({
  relay: 'wss://rooms.example',
  game: 'lamp-walk',
  made: 'same',
  version: '1.0.0',
  name,
  most: 2,
  socket: rooms.socket,
  ...more,
});
/** Until it has happened: what is on the way arrives, and as much time goes by as is said. */
const wait = (ms = 20): Promise<unknown> => vi.advanceTimersByTimeAsync(ms);
const soon = async <T>(one: Promise<T>): Promise<T> => {
  const settled = one.catch(() => undefined);
  await wait();
  await settled;
  return one;
};
const heardBy = (room: Room): [number, number[]][] => {
  const all: [number, number[]][] = [];
  room.transport().drain((from, message) => all.push([from, [...message]]));
  return all;
};

it('TWO IN A ROOM ARE A TRANSPORT AT ONCE, and each is known by their seat', async () => {
  const ana = await soon(Room.make(as('Ana')));
  const bo = await soon(Room.join(as('Bo'), ana.code));
  await wait();
  expect([ana.seat, bo.seat]).toEqual([0, 1]);
  const [a, b] = [ana.transport(), bo.transport()];
  expect([a.self, b.self, a.state]).toEqual([0, 1, 'open']);
  a.send(BROADCAST, new Uint8Array([1, 2, 3]));
  b.send(0, new Uint8Array([4]));
  await wait();
  expect(heardBy(bo)).toEqual([[0, [1, 2, 3]]]);
  expect(heardBy(ana)).toEqual([[1, [4]]]);
});

it('WHO WATCHES HEARS BOTH, WITH NOTHING MISSING AND IN ORDER, and has no seat', async () => {
  const ana = await soon(Room.make(as('Ana', { watchers: 4 })));
  const bo = await soon(Room.join(as('Bo'), ana.code));
  const cy = await soon(Room.watch(as('Cy'), ana.code));
  await wait();
  expect([cy.seat, ana.watchers, ana.list().map((one) => one.name)]).toEqual([
    -1,
    1,
    ['Ana', 'Bo'],
  ]);
  const [a, b, c] = [ana.transport(), bo.transport(), cy.transport()];
  for (let i = 0; i < 30; i += 1) {
    a.send(BROADCAST, new Uint8Array([i]));
    b.send(BROADCAST, new Uint8Array([100 + i]));
    c.send(BROADCAST, new Uint8Array([200]));
    await wait(16);
  }
  await wait(200);
  const heard = heardBy(cy);
  const numbers = Array.from({ length: 30 }, (_, i) => i);
  expect(heard.filter(([from]) => from === 0).map(([, [one]]) => one)).toEqual(numbers);
  expect(heard.filter(([from]) => from === 1).map(([, [one]]) => one)).toEqual(
    numbers.map((i) => 100 + i),
  );
  expect(heardBy(ana).some(([, [one]]) => one === 200)).toBe(false);
});

it('WHO COMES TO WATCH IN THE MIDDLE MISSES NOTHING BETWEEN BEING SEEN BY THE ONE AND BY THE OTHER', async () => {
  const ana = await soon(Room.make(as('Ana', { watchers: 4 })));
  const bo = await soon(Room.join(as('Bo'), ana.code));
  await wait();
  const seen: number[] = [];
  ana.listen({ watched: (id) => seen.push(id) });
  const [a, b] = [ana.transport(), bo.transport()];
  for (let i = 0; i < 300; i += 1) {
    a.send(BROADCAST, new Uint8Array([i % 250]));
    b.send(BROADCAST, new Uint8Array([i % 250]));
    await wait(16);
  }
  const cy = await soon(Room.watch(as('Cy'), ana.code));
  cy.transport();
  a.send(BROADCAST, new Uint8Array([251]));
  b.send(BROADCAST, new Uint8Array([251]));
  await wait(200);
  expect(seen).toEqual([cy.id]);
  const heard = heardBy(cy).filter(([from]) => from === 1);
  expect(heard.length).toBeGreaterThan(250);
  const first = heard[0]?.[1][0] ?? 0;
  expect(heard.slice(0, -1).map(([, [one]]) => one)).toEqual(
    heard.slice(0, -1).map((_, i) => (first + i) % 250),
  );
});

it('THE SERVER BEGINS AGAIN AND WHOEVER WATCHES HAS EVERYTHING THAT WAS SAID MEANWHILE', async () => {
  const ana = await soon(Room.make(as('Ana', { watchers: 4 })));
  const bo = await soon(Room.join(as('Bo'), ana.code));
  const cy = await soon(Room.watch(as('Cy'), ana.code));
  await wait();
  const [a, b, c] = [ana.transport(), bo.transport(), cy.transport()];
  const had = [new Set<number>(), new Set<number>()];
  for (let i = 0; i < 400; i += 1) {
    const said = new Uint8Array([i >> 8, i & 255]);
    a.send(BROADCAST, said);
    b.send(BROADCAST, said);
    if (i === 100) rooms.cut(true);
    c.drain((from, [high = 0, low = 0]) => had[from]?.add(high * 256 + low));
    await wait(16);
  }
  await wait(300);
  c.drain((from, [high = 0, low = 0]) => had[from]?.add(high * 256 + low));
  expect(had.map((one) => one.size)).toEqual([400, 400]);
});

it('and so has one whose own line broke, for as long as there is a place for them', async () => {
  const ana = await soon(Room.make(as('Ana', { watchers: 4 })));
  let last: WebSocket | null = null;
  let blocked = false;
  const { socket } = rooms;
  const options = as('Cy', {
    socket: (address) => {
      if (blocked) throw new Error('no network');
      return (last = socket(address));
    },
  });
  const cy = await soon(Room.watch(options, ana.code));
  await wait();
  const [a, c] = [ana.transport(), cy.transport()];
  const had = new Set<number>();
  for (let i = 0; i < 600; i += 1) {
    a.send(BROADCAST, new Uint8Array([i >> 8, i & 255]));
    if (i === 100) {
      (last as unknown as { cut(forgotten: boolean): void }).cut(false);
      blocked = true;
    }
    if (i === 350) blocked = false;
    c.drain((_, [high = 0, low = 0]) => had.add(high * 256 + low));
    await wait(16);
  }
  await wait(300);
  c.drain((_, [high = 0, low = 0]) => had.add(high * 256 + low));
  expect(had.size).toBe(600);
});

it('what is said arrives once and in order, to one of them or to all', async () => {
  const ana = await soon(Room.make(as('Ana', { watchers: 4 })));
  const bo = await soon(Room.join(as('Bo'), ana.code));
  const cy = await soon(Room.watch(as('Cy'), ana.code));
  await wait();
  const heard: unknown[][] = [[], []];
  for (const [i, room] of [bo, cy].entries())
    room.listen({ said: (id, message) => heard[i]?.push([id, message]) });
  ana.say(0, { ready: true });
  ana.say(bo.id, 'only you');
  await wait();
  expect(heard).toEqual([
    [
      [1, { ready: true }],
      [1, 'only you'],
    ],
    [[1, { ready: true }]],
  ]);
});

it('A MESSAGE TOO LONG FOR THE ROOM IS REFUSED WHERE IT IS SAID, and not lost on the way without a word', async () => {
  const ana = await soon(Room.make(as('Ana')));
  const bo = await soon(Room.join(as('Bo'), ana.code));
  await wait();
  const heard: number[] = [];
  bo.listen({ said: (_, message) => heard.push(String(message).length) });
  /* The limit is of the message as JSON, which is what a sender can measure: two quotes around a string. */
  const most = 'x'.repeat(LONGEST_SAID - 2);
  ana.say(0, most);
  expect(() => ana.say(0, `${most}x`)).toThrow(RangeError);
  expect(() => ana.say(0, `${most}x`)).toThrow(/64 KB/);
  await wait();
  expect(heard).toEqual([LONGEST_SAID - 2]);
});

it('THE SERVER BEGINS AGAIN AND NOBODY NOTICES: the same room, the same seats, and the game goes on', async () => {
  const ana = await soon(Room.make(as('Ana')));
  const bo = await soon(Room.join(as('Bo'), ana.code));
  await wait();
  const told: string[] = [];
  for (const [who, room] of [
    ['ana', ana],
    ['bo', bo],
  ] as const)
    room.listen({
      gone: () => told.push(`${who}: gone`),
      closed: () => told.push(`${who}: closed`),
      host: () => told.push(`${who}: host`),
      said: (_, message) => told.push(`${who}: ${String(message)}`),
    });
  ana.transport();
  bo.transport();
  rooms.cut(true);
  /* Said while there is no line: it is kept until there is one. */
  ana.say(0, 'still here');
  await wait(3000);
  expect([ana.id, ana.seat, bo.id, bo.seat, bo.host]).toEqual([1, 0, 2, 1, 1]);
  ana.transport().send(BROADCAST, new Uint8Array([7]));
  await wait(20_000);
  expect(heardBy(bo)).toEqual([[0, [7]]]);
  expect(told).toEqual(['bo: still here']);
});

it('A LINE THAT BREAKS FOR ONE IS NO GOODBYE, and somebody who leaves has left at once', async () => {
  const ana = await soon(Room.make(as('Ana')));
  const bo = await soon(Room.join(as('Bo'), ana.code));
  await wait();
  const told: string[] = [];
  ana.listen({ gone: (id) => told.push(`gone ${id}`) });
  rooms.cut();
  await wait(20_000);
  expect([told, ana.list().length]).toEqual([[], 2]);
  bo.leave();
  await wait();
  expect([told, ana.list().length]).toEqual([['gone 2'], 1]);
});

it('WHOEVER LEAVES THE PAGE HAS LEFT, also where the browser keeps it with its line open', async () => {
  const page = new EventTarget();
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page));
  vi.stubGlobal('removeEventListener', page.removeEventListener.bind(page));
  const bo = await (async () => {
    const ana = await soon(Room.make(as('Ana')));
    vi.unstubAllGlobals();
    const other = await soon(Room.join(as('Bo'), ana.code));
    let why = '';
    ana.listen({ closed: (said) => (why = said) });
    const gone: number[] = [];
    other.listen({ gone: (id) => gone.push(id) });
    page.dispatchEvent(new Event('pagehide'));
    await wait();
    expect([why, gone]).toEqual(['You left the page.', [1]]);
    return other;
  })();
  /* And no more is made of it than that. */
  await wait(30_000);
  expect(bo.list().map((one) => one.name)).toEqual(['Bo']);
});

it('who cannot come back is out, and is told', async () => {
  const ana = await soon(Room.make(as('Ana')));
  let why = '';
  ana.listen({ closed: (said) => (why = said) });
  let broken = false;
  const { socket } = rooms;
  const closing = as('Bo', {
    socket: (address) => {
      if (broken) throw new Error('no network');
      return socket(address);
    },
  });
  const bo = await soon(Room.join(closing, ana.code));
  let said = '';
  bo.listen({ closed: (one) => (said = one) });
  broken = true;
  rooms.cut();
  await wait(30_000);
  expect([said, why, ana.list().length]).toEqual(['The line to the room was lost.', '', 1]);
});

it('A SERVER THAT NEVER LEARNT TO ANSWER IS NOT TAKEN FOR A DEAD ONE, and one that stops answering is', async () => {
  const alive = async (deafAfter: number): Promise<number> => {
    let opened = 0;
    const { socket } = rooms;
    const ana = await soon(
      Room.make(
        as('Ana', {
          socket: (address) => {
            opened += 1;
            const one = socket(address);
            const from = performance.now();
            const send = one.send.bind(one);
            one.send = (data) => {
              if (data === '{"t":"ping"}' && performance.now() - from >= deafAfter) return;
              send(data);
            };
            return one;
          },
        }),
      ),
    );
    await wait(100_000);
    ana.leave();
    return opened;
  };
  expect(await alive(0)).toBe(1);
  expect(await alive(20_000)).toBeGreaterThan(1);
});

it('two parts of a game can listen, and each can stop', async () => {
  const ana = await soon(Room.make(as('Ana')));
  const heard: string[] = [];
  const stop = ana.listen({ changed: () => heard.push('a') });
  ana.listen({ changed: () => heard.push('b') });
  const bo = await soon(Room.join(as('Bo'), ana.code));
  await wait();
  stop();
  bo.leave();
  await wait();
  expect(heard).toEqual(['a', 'b', 'b']);
});

it('why somebody is not let in is said for a program and for a person', async () => {
  const ana = await soon(Room.make(as('Ana')));
  const refused = await soon(
    Room.join(as('Bo', { made: 'other', version: '2.0.0' }), ana.code),
  ).catch((error: unknown) => error);
  expect(refused).toBeInstanceOf(NotLetIn);
  expect((refused as NotLetIn).why).toBe('other');
  expect((refused as NotLetIn).message).toContain('They play version 1.0.0');
});
