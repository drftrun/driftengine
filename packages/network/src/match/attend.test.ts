import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RoomsHere } from '../rooms/here.ts';
import { RoomsKept } from '../rooms/kept.ts';
import { attend } from './attend.ts';
import { crowd, findMatch } from './find.ts';
import type { Crowd } from './lobby.ts';
import type { OnlinePlace } from './place.ts';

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
const wait = (ms = 1200): Promise<unknown> => vi.advanceTimersByTimeAsync(ms);

/** Somebody on the game's page for playing with others. */
const stands = (at = place): { readonly heard: (Crowd | null)[]; readonly stop: () => void } => {
  const heard: (Crowd | null)[] = [];
  const stop = new AbortController();
  attend(at, { heard: (one) => heard.push(one), signal: stop.signal });
  return { heard, stop: () => stop.abort() };
};

it('TWO WHO OPEN THE PAGE SEE EACH OTHER THERE, with nothing pressed, and one who looks is seen to', async () => {
  const [ana, bo] = [stands(), stands()];
  await wait();
  expect([ana.heard.at(-1), bo.heard.at(-1)]).toEqual(
    Array(2).fill({ waiting: 0, playing: 0, here: 2 }),
  );
  bo.stop();
  void findMatch(place, { name: 'Bo', made: 'same', version: '1', kind: 'quick' });
  await wait();
  expect(ana.heard.at(-1)).toEqual({ waiting: 1, playing: 0, here: 2 });
  /* Bo was never seen to go. */
  expect(ana.heard.some((one, i) => i > 1 && one?.here === 1)).toBe(false);
  await wait(120_000);
  expect(ana.heard.at(-1)).toEqual({ waiting: 1, playing: 0, here: 2 });
});

it('who stops is there no more, and hears no more', async () => {
  const [ana, bo] = [stands(), stands()];
  await wait();
  ana.stop();
  const { length } = ana.heard;
  await wait(60_000);
  expect(bo.heard.at(-1)).toEqual({ waiting: 0, playing: 0, here: 1 });
  expect(ana.heard).toHaveLength(length);
  const over = new AbortController();
  over.abort();
  attend(place, {
    heard: () => expect.unreachable('it was over before it began'),
    signal: over.signal,
  });
  await wait();
  expect(bo.heard.at(-1)).toEqual({ waiting: 0, playing: 0, here: 1 });
});

it('A SERVICE THAT BEGINS AGAIN HAS THEM BACK, and meanwhile the numbers are not known', async () => {
  const ana = stands();
  await wait();
  rooms.cut(true);
  await wait(100);
  expect(ana.heard.at(-1)).toBeNull();
  await wait(1000);
  expect(ana.heard.at(-1)).toEqual({ waiting: 0, playing: 0, here: 1 });
  /* As soon the fifth time as the first, because each time they were there again. */
  for (let i = 0; i < 4; i += 1) {
    rooms.cut(true);
    await wait(1100);
    expect(ana.heard.at(-1)).toEqual({ waiting: 0, playing: 0, here: 1 });
  }
});

it('says every twenty seconds that they are still there, because a line with no word on it is cut on the way', async () => {
  const said: string[] = [];
  const socket = (address: string): WebSocket => {
    const one = rooms.socket(address);
    const send = one.send.bind(one);
    one.send = (words) => {
      said.push(String(words));
      send(words);
    };
    return one;
  };
  const ana = stands({ ...place, socket });
  await wait(61_000);
  expect(said).toEqual(['{"t":"attend"}', ...Array<string>(3).fill('{"t":"ping"}')]);
  ana.stop();
  await wait(60_000);
  expect(said).toHaveLength(4);
});

it('who plays is there, where nobody has looked for a match yet', () => {
  const kept = new RoomsKept({ now: () => 0, chance: () => 0.5 });
  const hi = { t: 'hi', name: 'Ana', made: 'same', version: '1', most: 2, making: true, key: 'a' };
  kept.at('/room/lamp-walk/ABCDE')?.enter(JSON.stringify(hi), {
    send: () => undefined,
    close: () => undefined,
  });
  expect(kept.crowd('/find/lamp-walk')).toEqual({ waiting: 0, playing: 1, here: 1 });
  kept.forget();
});

it('where nothing can be reached that is said once, and it is tried again for as long as they stand there', async () => {
  let tried = 0;
  const nowhere = stands({
    ...place,
    socket: () => {
      tried += 1;
      throw new Error('no network');
    },
  });
  await wait(60_000);
  expect([nowhere.heard, tried]).toEqual([[null], 6]);
  nowhere.stop();
  await wait(120_000);
  expect(tried).toBe(6);
});

it('a page that is put away says goodbye, and is there again when somebody comes back to it', async () => {
  const page = new EventTarget();
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page));
  vi.stubGlobal('removeEventListener', page.removeEventListener.bind(page));
  const ana = stands();
  vi.unstubAllGlobals();
  const bo = stands();
  await wait();
  page.dispatchEvent(new Event('pagehide'));
  await wait(900);
  expect(ana.heard.at(-1)).toBeNull();
  /* The clock of a page that is put away stands still, and goes on from here. */
  await wait(2500);
  expect([ana.heard.at(-1), bo.heard.at(-1)]).toEqual(
    Array(2).fill({ waiting: 0, playing: 0, here: 2 }),
  );
});

it('a service that does not count them yet is taken at its word for the rest', async () => {
  const old: OnlinePlace = {
    ...place,
    fetch: () =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ waiting: 1, playing: 4 }),
      }),
  };
  await expect(crowd(old)).resolves.toEqual({ waiting: 1, playing: 4, here: 5 });
});
