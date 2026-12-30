import { expect, test } from 'vitest';
import { BetweenSteps } from './betweenSteps.ts';

/** How far a number goes in each picture, at so many pictures a second and sixty steps. */
function goes(hz: number, read: (value: BetweenSteps, alpha: number) => number): number[] {
  const value = new BetweenSteps();
  const out: number[] = [];
  let [owed, steps, last] = [0, 0, 0];
  for (let k = 0; k < hz; k += 1) {
    owed += 1 / hz;
    while (owed >= 1 / 60 - 1e-9) {
      steps += 1;
      value.step(steps / 60);
      owed -= 1 / 60;
    }
    const now = read(value, owed * 60);
    out.push(now - last);
    last = now;
  }
  return out.slice(5);
}

test('WHAT IS COUNTED IN STEPS GOES ON EVENLY AT ANY RATE OF PICTURES, and as it is it does not', () => {
  for (const hz of [45, 57, 144]) {
    const even = goes(hz, (value, alpha) => value.at(alpha));
    for (const one of even) expect(one, `${hz}`).toBeCloseTo(1 / hz, 9);
    const jolts = goes(hz, (value) => value.now);
    expect(Math.max(...jolts) - Math.min(...jolts)).toBeGreaterThan(0.9 / 60);
  }
  /* At sixty the two are the same, which is why nobody sees it there. */
  expect(goes(60, (value) => value.now).every((one) => Math.abs(one - 1 / 60) < 1e-9)).toBe(true);
});

test('one that begins anew does not run back through what it was', () => {
  const value = new BetweenSteps(0.2);
  expect(value.at(0.5)).toBe(0.2);
  value.step(1);
  expect(value.at(0.5)).toBeCloseTo(0.6, 9);
  value.cut(0);
  expect(value.at(0.5)).toBe(0);
});
