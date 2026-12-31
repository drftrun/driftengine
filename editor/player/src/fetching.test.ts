import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Fetching } from './fetching.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());
const soon = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

it('WHAT IS HERE STAYS HERE where a line is gone: only what did not come is asked for again, once whoever waits says so', async () => {
  const asked: string[] = [];
  let isGone = true;
  let goOn = (): void => undefined;
  const load = async (path: string, came?: (bytes: number) => void): Promise<void> => {
    asked.push(path);
    await soon(100);
    if (isGone && path > 'c') {
      came?.(0);
      throw new Error(`${path} did not load.`);
    }
    came?.(10);
  };
  const why: unknown[] = [];
  const fetching = new Fetching({ load }, (wrong) => {
    why.push(wrong);
    return new Promise((done) => (goOn = done));
  });
  const files = [...'abcdefghij'].map((path) => [path, 10] as const);
  const said: number[] = [];
  let isDone = false;
  void fetching.all(files, (have) => said.push(have)).then(() => (isDone = true));
  await vi.advanceTimersByTimeAsync(5000);
  expect([isDone, why.length, said.at(-1)]).toEqual([false, 1, 30]);
  asked.length = 0;
  isGone = false;
  goOn();
  await vi.advanceTimersByTimeAsync(5000);
  expect([isDone, said.at(-1)]).toEqual([true, 100]);
  expect(asked.sort()).toEqual([...'defghij']);
});

it('SAYS WHERE NOTHING COMES, and how much is here as it comes and not a file at a time', async () => {
  const load = async (_path: string, came?: (bytes: number) => void): Promise<void> => {
    for (let k = 1; k <= 4; k += 1) {
      await soon(500);
      came?.(k * 10);
    }
    await soon(15_000);
    came?.(100);
  };
  const said: (readonly [number, boolean])[] = [];
  let isDone = false;
  void new Fetching({ load }, () => Promise.resolve())
    .all([['hall.bin', 100]], (have, isQuiet) => said.push([have, isQuiet]))
    .then(() => (isDone = true));
  await vi.advanceTimersByTimeAsync(2100);
  expect(said).toEqual([10, 20, 30, 40].map((have) => [have, false]));
  await vi.advanceTimersByTimeAsync(9000);
  expect(said.at(-1)).toEqual([40, false]);
  await vi.advanceTimersByTimeAsync(2000);
  expect(said.at(-1)).toEqual([40, true]);
  await vi.advanceTimersByTimeAsync(6000);
  expect([isDone, said.at(-1)]).toEqual([true, [100, false]]);
});

it('and what a file has more than it was said to have is not counted', async () => {
  const said: number[] = [];
  const load = async (_path: string, came?: (bytes: number) => void): Promise<void> => came?.(500);
  await new Fetching({ load }, () => Promise.resolve()).all(
    [
      ['a', 100],
      ['b', 50],
    ],
    (have) => said.push(have),
  );
  expect(said.at(-1)).toBe(150);
});
