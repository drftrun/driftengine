import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RoomsHere, attend } from '@driftengine/network';
import type { Crowd, OnlinePlace } from '@driftengine/network';
import { Standing } from './standing.ts';

let place: OnlinePlace;
beforeEach(() => {
  vi.useFakeTimers();
  place = {
    relay: 'wss://rooms.example',
    game: 'lamp-walk',
    code: null,
    watch: false,
    link: (code) => code,
    pass: () => Promise.resolve(null),
    socket: new RoomsHere().socket,
  };
});
afterEach(() => {
  vi.useRealTimers();
});
const wait = (): Promise<unknown> => vi.advanceTimersByTimeAsync(1200);

it('SOMEBODY AT THE FIRST SCREEN IS COUNTED FOR AS LONG AS IT IS OPEN AND IS LOOKED AT', async () => {
  const others: (Crowd | null)[] = [];
  attend(place, { heard: (one) => others.push(one), signal: new AbortController().signal });
  const mine: (Crowd | null)[] = [];
  let seen = true;
  const standing = new Standing(
    place,
    (one) => mine.push(one),
    () => seen,
  );
  const here = async (): Promise<number | undefined> => {
    await wait();
    return others.at(-1)?.here;
  };
  expect(await here()).toBe(1);
  standing.at(true);
  expect(await here()).toBe(2);
  expect(mine.at(-1)).toEqual({ waiting: 0, playing: 0, here: 2 });
  /* The same screen again, as after a name that was left empty, is the same line and not another. */
  const { length } = mine;
  standing.at(true);
  standing.look();
  expect(await here()).toBe(2);
  expect(mine).toHaveLength(length);
  seen = false;
  standing.look();
  expect(await here()).toBe(1);
  seen = true;
  standing.look();
  expect(await here()).toBe(2);
  standing.at(false);
  expect(await here()).toBe(1);
  /* Nor does coming back to the page count somebody who has gone on to play. */
  standing.look();
  expect(await here()).toBe(1);
});
