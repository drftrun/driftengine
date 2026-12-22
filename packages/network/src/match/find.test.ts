import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RoomsHere } from '../rooms/here.ts';
import { BROADCAST } from '../transport.ts';
import { findMatch } from './find.ts';
import type { FindOptions, NoMatch } from './find.ts';
import type { Crowd } from './lobby.ts';
import type { OnlinePlace } from './place.ts';
import { LONGEST_LOG, fromText, packLog, reportMatch, toText, unpackLog } from './ranked.ts';

let rooms: RoomsHere;
let place: OnlinePlace;
beforeEach(() => {
  vi.useFakeTimers();
  rooms = new RoomsHere();
  place = {
    relay: 'wss://rooms.example',
    game: 'lamp-walk',
    code: null,
    watch: false,
    link: (code) => `https://rooms.example/?room=${code}`,
    pass: () => Promise.resolve(null),
    socket: rooms.socket,
  };
});
afterEach(() => {
  vi.useRealTimers();
});
const wait = (ms = 100): Promise<unknown> => vi.advanceTimersByTimeAsync(ms);
const as = (name: string, more: Partial<FindOptions> = {}): FindOptions => ({
  name,
  made: 'same',
  version: '1.0.0',
  kind: 'quick',
  ...more,
});
/** What came of it, without a complaint about nobody having waited for it yet. */
const held = <T>(one: Promise<T>): { got: T | undefined; not: NoMatch | undefined } => {
  const out = { got: undefined as T | undefined, not: undefined as NoMatch | undefined };
  one.then(
    (got) => (out.got = got),
    (error: NoMatch) => (out.not = error),
  );
  return out;
};

it('TWO WHO LOOK FIND EACH OTHER AND CAN PLAY AT ONCE, with nothing pressed in between', async () => {
  const crowds: Crowd[] = [];
  const ana = held(findMatch(place, as('Ana', { key: 'fox', heard: (one) => crowds.push(one) })));
  await wait();
  expect(crowds.at(-1)).toEqual({ waiting: 1, playing: 0, here: 1 });
  const bo = held(findMatch(place, as('Bo', { key: 'owl' })));
  await wait();
  const [a, b] = [ana.got, bo.got];
  if (a === undefined || b === undefined) throw new Error('nobody was found');
  expect([a.seat, b.seat].sort()).toEqual([0, 1]);
  expect([a.room.seat, b.room.seat, a.room.code]).toEqual([a.seat, b.seat, b.room.code]);
  expect(a.others).toMatchObject([{ name: 'Bo', key: 'owl', seat: b.seat }]);
  expect(
    a.room
      .list()
      .map((one) => one.name)
      .sort(),
  ).toEqual(['Ana', 'Bo']);
  a.room.transport().send(BROADCAST, new Uint8Array([5]));
  await wait();
  const heard: number[][] = [];
  b.room.transport().drain((from, message) => heard.push([from, ...message]));
  expect(heard).toEqual([[a.seat, 5]]);
  /* The next one to look is told that two play. */
  held(findMatch(place, as('Cy', { heard: (one) => crowds.push(one) })));
  await wait();
  expect(crowds.at(-1)).toEqual({ waiting: 1, playing: 2, here: 3 });
  await expect(a.report({ winner: 0, log: new Uint8Array(), digest: '' })).resolves.toMatchObject({
    state: 'void',
  });
});

it('WHOSE OTHER DOES NOT COME WAITS ON, and finds the next', async () => {
  const ana = held(findMatch(place, as('Ana')));
  /* Somebody who takes the place in line and never goes into the room. */
  const socket = rooms.socket('wss://rooms.example/find/lamp-walk');
  socket.addEventListener('open', () =>
    socket.send(
      JSON.stringify({ t: 'find', name: 'Nobody', made: 'same', version: '1', kind: 'quick' }),
    ),
  );
  await wait(9000);
  expect(ana.got).toBeUndefined();
  await wait(2000);
  const bo = held(findMatch(place, as('Bo')));
  await wait();
  expect(ana.got?.others[0]?.name).toBe('Bo');
  expect(bo.got?.room.people.size).toBe(2);
});

it('THE SERVICE BEGINS AGAIN AND NOBODY LOSES THEIR PLACE', async () => {
  /* So far apart that each has to have waited for half a minute. */
  const ana = held(findMatch(place, as('Ana', { rating: 1500 })));
  const bo = held(findMatch(place, as('Bo', { rating: 2350 })));
  await wait(20_000);
  rooms.cut(true);
  await wait(9000);
  expect(ana.got).toBeUndefined();
  await wait(2500);
  expect([ana.got?.others[0]?.name, bo.got?.others[0]?.name]).toEqual(['Bo', 'Ana']);
});

it('a search that is stopped is out of the line', async () => {
  const stop = new AbortController();
  const ana = held(findMatch(place, as('Ana', { signal: stop.signal })));
  await wait();
  stop.abort();
  await wait();
  expect(ana.not?.why).toBe('stopped');
  const crowds: Crowd[] = [];
  held(findMatch(place, as('Bo', { heard: (one) => crowds.push(one) })));
  await wait(20_000);
  expect(crowds.at(-1)).toEqual({ waiting: 1, playing: 0, here: 1 });
});

it('why there is no match is said for a program and for a person', async () => {
  const ranked = held(findMatch(place, as('Ana', { kind: 'ranked' })));
  await wait();
  expect([ranked.not?.why, ranked.not?.message]).toEqual([
    'signin',
    'A ranked match needs an account.',
  ]);
  const nowhere = held(
    findMatch(
      {
        ...place,
        socket: () => {
          throw new Error('no network');
        },
      },
      as('Ana'),
    ),
  );
  await wait(60_000);
  expect(nowhere.not?.why).toBe('away');
});

it('HOW IT WENT IS SAID AGAIN UNTIL THE OTHER HAS SAID IT TOO, with the log as it was', async () => {
  const log = Uint8Array.from({ length: 70_000 }, (_, i) => (i * 7) % 256);
  vi.useRealTimers();
  const asked: { address: string; token: string | undefined; log: Uint8Array }[] = [];
  const answers = [{ state: 'waiting' }, { state: 'void', why: 'no' }];
  const settled = await reportMatch(
    {
      ...place,
      fetch: (address, init) => {
        const body = JSON.parse(init?.body ?? '{}') as { log: string };
        asked.push({ address, token: init?.headers?.['authorization'], log: fromText(body.log) });
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve(answers.shift()),
        });
      },
    },
    { token: 'abc', name: 'Ana' },
    'm1',
    { winner: 1, log, digest: 'd' },
  );
  expect(settled).toEqual({ state: 'void', why: 'no' });
  expect(asked.map((one) => [one.address, one.token])).toEqual([
    ['https://rooms.example/ranked/lamp-walk/report', 'Bearer abc'],
    ['https://rooms.example/ranked/lamp-walk/report', 'Bearer abc'],
  ]);
  expect(await unpackLog(asked[0]?.log ?? new Uint8Array())).toEqual(log);
  expect(fromText(toText(new Uint8Array()))).toEqual(new Uint8Array());
});

it('A LOG IS MADE SMALL FOR THE WAY, AND NOTHING THAT IS LONGER THAN ONE COMES OUT OF IT', async () => {
  vi.useRealTimers();
  /* Two who press something else every ten ticks, for a minute. */
  const log = Uint8Array.from(
    { length: 7200 },
    (_, i) => (Math.floor(i / 20) * 7 + (i % 2) * 3) % 16,
  );
  const packed = await packLog(log);
  expect(packed.length).toBeLessThan(log.length / 8);
  expect(await unpackLog(packed)).toEqual(log);
  await expect(unpackLog(await packLog(new Uint8Array(LONGEST_LOG + 1)))).rejects.toThrow();
  await expect(unpackLog(new Uint8Array([1, 2, 3]))).rejects.toThrow();
});
