import { expect, it } from 'vitest';
import { boxAlong, turnOf } from './carried.ts';

/** A quarter turn about y, two metres up, with ways three long. */
const PLACED = [0, 0, -3, 0, 0, 3, 0, 0, 3, 0, 0, 0, 0, 2, 0, 1];

it('a line meets a turned box on its near side, and misses one beside it', () => {
  /* Its z is along the world's x here, so it is a metre long that way and a tenth thick the other. */
  const half = [0.1, 0.1, 0.5];
  expect(boxAlong(PLACED, half, [0, 0, 0], [0, 2, 10], [0, 2, -10])).toBeCloseTo(9.9 / 20, 6);
  expect(boxAlong(PLACED, half, [0, 0, 0], [10, 2, 0], [-10, 2, 0])).toBeCloseTo(9.5 / 20, 6);
  expect(boxAlong(PLACED, half, [0, 0, 0], [0.6, 2, 10], [0.6, 2, -10])).toBeNull();
  expect(boxAlong(PLACED, half, [0, 0.5, 0], [0, 2, 10], [0, 2, -10])).toBeNull();
});

it('reads the turn out of a matrix whatever its scale', () => {
  const turn = turnOf(PLACED);
  expect(turn[0]).toBeCloseTo(0, 6);
  expect(Math.abs(turn[1])).toBeCloseTo(Math.SQRT1_2, 6);
  expect(turn[1] * turn[3]).toBeCloseTo(0.5, 6);
});
