import { expect, test } from 'vitest';

import { flipOf } from './elbowFlips.ts';

/** A hand that goes past its own shoulder: from ahead of it, twelve centimetres off to the side at the nearest, to behind it. In the chest's axes, thirty pictures. */
const past = Array.from({ length: 31 }, (_, f) => [0.12, 0, 0.3 - f * 0.02]).flat();

test('AN ELBOW THAT POINTS WHERE THE HAND GOES PAST FLIPS, and one that hangs under it does not', () => {
  /* Out to the side and a hair down: as the hand is straight out there, there is nothing left of it but the hair. */
  const flips = flipOf(past, [1, -0.02, 0], 0.56);
  const hangs = flipOf(past, [0, -1, 0], 0.56);
  /* An arm of 56 centimetres folded to twelve has its elbow 27 off the line: from one side of it to the other is up to twice that. */
  expect(flips).toBeGreaterThan(0.1);
  expect(flips).toBeLessThan(0.56);
  expect(hangs).toBeLessThan(0.03);
});

test('A HAND THAT LIES STILL THROWS NO ELBOW, wherever that points, and one that is out of reach has none to throw', () => {
  const still = Array.from({ length: 9 }, () => [0.1, -0.2, 0.3]).flat();
  for (const way of [
    [1, 0, 0],
    [0, -1, 0],
    [0.1, -0.2, 0.3],
  ] as const)
    expect(flipOf(still, way, 0.56)).toBe(0);
  const far = Array.from({ length: 9 }, (_, f) => [0.7, 0, f * 0.01]).flat();
  expect(flipOf(far, [0, -1, 0], 0.56)).toBeLessThan(0.006);
});
