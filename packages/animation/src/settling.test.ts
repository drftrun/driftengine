import { expect, test } from 'vitest';

import { Settling, overBy, settle } from './settling.ts';

/** On to `to` over a second at so many pictures of it, and where it is and how fast it goes then. */
const after = (hz: number, runs = 0, seconds = 0.2): readonly [number, number] => {
  const [is, goes] = [new Float64Array([1]), new Float64Array([0])];
  const count = Math.round(seconds * hz);
  for (let k = 1; k <= count; k += 1) settle(is, goes, 0, (runs * k) / hz, 10, 1 / hz, runs);
  return [is[0]!, goes[0]!];
};

test('IT BEGINS FROM REST: its first picture is its slowest and not its quickest, which is what a share of the way there is', () => {
  const [is, goes] = [new Float64Array(1), new Float64Array(1)];
  const steps: number[] = [];
  let was = 0;
  for (let k = 0; k < 12; k += 1) {
    settle(is, goes, 0, 1, 10, 1 / 60);
    steps.push(is[0]! - was);
    was = is[0]!;
  }
  /* 1 - (1 + 1/6) e^(-1/6), and a share of the way would have been 1 - e^(-1/6) = 0.1535. */
  expect(steps[0]).toBeCloseTo(0.01243, 4);
  expect(steps[1]).toBeGreaterThan(steps[0]! * 2);
  /* Quickest a tenth of a second on, which is one over its haste. */
  expect(Math.max(...steps)).toBe(steps[6]);
});

test('IT IS THE SAME AT ANY RATE, to a place that stays and to one that goes evenly, and never past it', () => {
  /* (1 + 2) e^-2, and -(10 * 2) e^-2. */
  for (const hz of [30, 60, 145, 1000]) {
    expect(after(hz)[0]).toBeCloseTo(0.40601, 5);
    expect(after(hz)[1]).toBeCloseTo(-2.70671, 5);
  }
  const [a, b] = [after(30, 3), after(1000, 3)];
  expect(a[0]).toBeCloseTo(b[0], 9);
  /* With what it runs after told, it is no hand's breadth behind that for good. */
  expect(after(60, 3, 2)[0]).toBeCloseTo(6, 6);
  expect(after(60, 3, 2)[1]).toBeCloseTo(3, 6);
});

test('several at once are each by itself, are put where they are to be without a way there, and keep how fast they go as the goal changes', () => {
  const one = new Settling(3);
  one.put([1, 2, 3]);
  one.comes([1, 2, 5], 8, 1 / 60);
  expect([...one.is].slice(0, 2)).toEqual([1, 2]);
  const fast = one.goes[2]!;
  expect(fast).toBeGreaterThan(0);
  one.comes([1, 2, one.is[2]!], 8, 1e-6);
  expect(one.goes[2]).toBeCloseTo(fast, 3);
  expect(one.isAt([1, 2, 5], 1e-3)).toBe(false);
  for (let k = 0; k < 200; k += 1) one.comes([1, 2, 5], 8, 1 / 60);
  expect(one.isAt([1, 2, 5], 1e-3)).toBe(true);
});

test('WHAT IS PAST A LIMIT COMES IN WITHOUT A CORNER: nothing before, all of it after, and never another slope from one place to the next', () => {
  expect([-3, -2, 0, 2, 3].map((x) => overBy(x, 2))).toEqual([0, 0, 0.5, 2, 3]);
  let last = 0;
  for (let x = -3; x < 3; x += 0.01) {
    const slope = (overBy(x + 0.01, 2) - overBy(x, 2)) / 0.01;
    /* A hundredth on it is steeper by a two hundredth, and by all of one at a corner. */
    expect(slope - last).toBeLessThan(0.0051);
    expect(slope).toBeGreaterThanOrEqual(last - 1e-9);
    last = slope;
  }
  expect(last).toBeCloseTo(1, 6);
});
