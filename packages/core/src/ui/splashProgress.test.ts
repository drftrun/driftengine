import { expect, test } from 'vitest';

import type { SplashSays } from './splashPlate.ts';
import { SplashProgress } from './splashProgress.ts';

const listening = () => {
  const said: SplashSays[] = [];
  return { said, say: (says: SplashSays): void => void said.push(says) };
};

test('SEVERAL WAITS ARE ONE BAR, each its own share of it, whichever comes first', () => {
  const { said, say } = listening();
  const load = new SplashProgress({ files: 6, models: 3, start: 1 }, say);
  load.set('files', 0.5, 'Downloading');
  load.set('models', 1);
  load.set('files', 1);
  load.set('start', 1, 'Starting');
  expect(said.map((one) => one.done?.toFixed(2))).toEqual(['0.30', '0.60', '0.90', '1.00']);
  /* Words are said where there are some, and stand where there are not. */
  expect(said.map((one) => one.words)).toEqual(['Downloading', undefined, undefined, 'Starting']);
});

test('THE BAR NEVER GOES BACK, though what is waited for turned out to be more', () => {
  const { said, say } = listening();
  const load = new SplashProgress({ files: 1 }, say);
  load.set('files', 0.8);
  load.set('files', 0.4);
  load.set('files', Number.NaN);
  expect(said.map((one) => one.done)).toEqual([0.8, 0.8, 0.8]);
  load.set('files', 2);
  expect(load.done).toBe(1);
});

test('a share of nothing takes no room, and nothing at all is no division by it', () => {
  const { say } = listening();
  const load = new SplashProgress({ files: 0, start: 2 }, say);
  load.set('files', 1);
  expect(load.done).toBe(0);
  const none = new SplashProgress({ files: 0 }, say);
  none.set('files', 1);
  expect(none.done).toBe(0);
});
