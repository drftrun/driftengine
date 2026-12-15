import { expect, it } from 'vitest';
import { TUNES } from '../project/soundNames.ts';
import type { TuneName } from '../project/soundNames.ts';
import { TUNE_RATE, tuneSamples } from './tunes.ts';

const names = Object.keys(TUNES) as TuneName[];

it.each(names)(
  '%s JOINS ITS END TO ITS START, is heard all the way through and never cuts off',
  (name) => {
    const made = tuneSamples(name);
    const seconds = made.length / TUNE_RATE;
    expect(seconds).toBeGreaterThan(6);
    expect(seconds).toBeLessThan(20);
    let most = 0;
    let leap = 0;
    for (let i = 0; i < made.length; i += 1) {
      const now = made[i] as number;
      most = Math.max(most, Math.abs(now));
      if (i > 0) leap = Math.max(leap, Math.abs(now - (made[i - 1] as number)));
    }
    expect(most).toBeGreaterThan(0.5);
    expect(most).toBeLessThan(0.83);
    /* The join is no greater a step than the music takes by itself, or it is a click once a round. */
    expect(Math.abs((made[0] as number) - (made.at(-1) as number))).toBeLessThanOrEqual(leap);
    /* No second of it is silence. */
    for (let s = 0; s + 1 < seconds; s += 1) {
      let sum = 0;
      for (let i = s * TUNE_RATE; i < (s + 1) * TUNE_RATE; i += 1) sum += (made[i] as number) ** 2;
      expect([s, Math.sqrt(sum / TUNE_RATE) > 0.02]).toEqual([s, true]);
    }
  },
);

it('each is as loud as the others, and is the same every time', () => {
  const loud = names.map((name) => {
    const made = tuneSamples(name);
    return Math.sqrt(made.reduce((sum, one) => sum + one * one, 0) / made.length);
  });
  expect(Math.max(...loud) / Math.min(...loud)).toBeLessThan(2.6);
  expect(tuneSamples('calm')).toEqual(tuneSamples('calm'));
});
