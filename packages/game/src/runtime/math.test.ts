import { describe, expect, it } from 'vitest';
import {
  degreesFrom,
  exactAtan2,
  headingFrom,
  linearColor,
  quaternionFrom,
  turned,
} from './math.ts';

describe('turns', () => {
  it('COME BACK AS THE DEGREES THEY WERE, over every way a person can turn a thing', () => {
    for (const given of [
      [0, 0, 0],
      [0, 90, 0],
      [30, -120, 45],
      [-60, 170, -10],
      [10, 0, 179],
    ]) {
      const back = degreesFrom(quaternionFrom(given, new Float32Array(4)));
      for (let i = 0; i < 3; i += 1) expect(back[i]).toBeCloseTo(given[i] as number, 3);
    }
  });

  it('looking straight down keeps the same direction, whatever it calls the angles', () => {
    const q = quaternionFrom([90, 40, 25], new Float32Array(4));
    const again = quaternionFrom(degreesFrom(q), new Float32Array(4));
    const a = turned(q, 0.3, 0.5, 0.8, new Float64Array(3));
    const b = turned(again, 0.3, 0.5, 0.8, new Float64Array(3));
    for (let i = 0; i < 3; i += 1) expect(b[i]).toBeCloseTo(a[i] as number, 2);
  });

  it('a quarter turn to the left faces along x', () => {
    const q = quaternionFrom([0, 90, 0], new Float32Array(4));
    expect(
      [...turned(q, 0, 0, 1, new Float64Array(3))].map((one) => Math.round(one * 1e6) / 1e6 + 0),
    ).toEqual([1, 0, 0]);
    expect(headingFrom(q)).toBeCloseTo(Math.PI / 2, 6);
  });

  it('the exact arc tangent agrees with the browser in every quarter', () => {
    for (const [y, x] of [
      [1, 2],
      [1, -2],
      [-1, -2],
      [-1, 2],
      [0, -1],
      [3, 0],
    ] as const)
      expect(exactAtan2(y, x)).toBeCloseTo(Math.atan2(y, x), 12);
  });
});

it('a colour picked by eye is darker as light', () => {
  expect(linearColor('#ffffff')).toEqual([1, 1, 1]);
  expect(linearColor('#808080')[0]).toBeCloseTo(0.2159, 3);
});
