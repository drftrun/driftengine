import { expect, it } from 'vitest';
import { leanOn } from './held.ts';

/** Where a point of what is held is, in the world. */
const put = (m: Float32Array, [x, y, z]: readonly [number, number, number]): number[] =>
  [0, 1, 2].map(
    (r) =>
      (m[r] as number) * x +
      (m[4 + r] as number) * y +
      (m[8 + r] as number) * z +
      (m[12 + r] as number),
  );

/** Somebody at (4, 0, 9) who was turned a quarter to their left. */
const BODY = new Float32Array([0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 4, 0, 9, 1]);
const LOCK = [0.69, 0.6, 0.42] as const;

it('AN OAR GOES FROM THE HAND THROUGH ITS ROWLOCK, wherever the hand is and however it is turned', () => {
  const lock = put(BODY, LOCK);
  for (const hand of [
    [0.24, 0.84, 0.26],
    [0.26, 0.7, 0.51],
  ] as const) {
    const at = put(BODY, hand);
    /* A wrist turned any way at all: what it holds leans on the lock and not on the wrist. */
    const grip = new Float32Array([0.6, 0.8, 0, 0, -0.8, 0.6, 0, 0, 0, 0, 1, 0, ...at, 1]);
    leanOn(grip, BODY, LOCK);
    const far = Math.hypot(...lock.map((one, i) => one - (at[i] as number)));
    put(grip, [0, -far, 0]).forEach((one, i) => expect(one).toBeCloseTo(lock[i] as number, 5));
    for (const c of [0, 4, 8])
      expect(
        Math.hypot(grip[c] as number, grip[c + 1] as number, grip[c + 2] as number),
      ).toBeCloseTo(1, 5);
  }
});
