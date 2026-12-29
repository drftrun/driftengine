import { expect, it } from 'vitest';

import { alongPath, pathOf } from './pathKeys.ts';

it('A PATH GOES THROUGH ITS KEYS AND NEVER PAST THEM, and what is the same at two of them stands still', () => {
  const path = pathOf([
    [0, 0, 5],
    [1, 2, 5],
    [1.2, 3, 5],
    [3, 3, -1],
  ]);
  const out = new Float64Array(2);
  const at = (t: number): readonly [number, number] => {
    alongPath(path, 2, t, out);
    return [out[0]!, out[1]!];
  };
  expect(at(1)).toEqual([2, 5]);
  expect(at(-1)).toEqual([0, 5]);
  expect(at(9)).toEqual([3, -1]);
  let last = 0;
  for (let t = 0; t <= 3; t += 0.01) {
    const [a, b] = at(t);
    expect(a).toBeGreaterThanOrEqual(last - 1e-12);
    expect(a).toBeLessThanOrEqual(3 + 1e-12);
    if (t < 1.2) expect(b).toBeCloseTo(5, 12);
    last = a;
  }
  /* And has no corner where it goes on through one. */
  const fast = (t: number): number => (at(t + 1e-4)[0] - at(t - 1e-4)[0]) / 2e-4;
  expect(fast(1 - 2e-4)).toBeCloseTo(fast(1 + 2e-4), 1);
});
