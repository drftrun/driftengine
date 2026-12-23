/** Four points of many: the ones a body can stand on, and the same ones in every tick. */
import { expect, it } from 'vitest';
import { DEPTH, keepSpread } from './keepSpread.ts';
import { createManifold } from './manifold.ts';

const COUNT = 8;
const ids = Int32Array.from({ length: COUNT }, (_, i) => 10 + i);
/** Eight corners round a middle, a metre from it, as two squares turned on each other meet: 22.5 degrees and every 45 from there. */
const round = Float32Array.from({ length: COUNT * 3 }, (_, i) => {
  const at = ((22.5 + 45 * Math.floor(i / 3)) * Math.PI) / 180;
  return [Math.cos(at), 0, Math.sin(at)][i % 3] as number;
});

function kept(depth: (i: number) => number, count = COUNT, margin = 0.02): number[] {
  const out = createManifold();
  for (let i = 0; i < count; i += 1) DEPTH[i] = depth(i);
  const n = keepSpread(count, margin, round, ids, out);
  return Array.from(out.featureIds.subarray(0, n));
}

it('KEEPS FOUR ON FOUR SIDES where all are as deep, and never the first four, which are on one', () => {
  /* The outermost along (0.8, 0, 0.6), at 36.9 degrees, is the first at 22.5; then what is across from it, and then the two between. */
  expect(kept(() => -0.001)).toEqual([10, 14, 12, 16]);
});

it('keeps the same four when rounding has another a hair deeper', () => {
  for (let deeper = 0; deeper < COUNT; deeper += 1)
    expect(kept((i) => (i === deeper ? -0.00101 : -0.001))).toEqual([10, 14, 12, 16]);
});

it('has the deepest among them, wherever it is', () => {
  for (let deepest = 0; deepest < COUNT; deepest += 1)
    expect(kept((i) => (i === deepest ? -0.01 : -0.001))[0]).toBe(10 + deepest);
});

it('leaves out what is too far to touch, and keeps all of them in their order where there is room', () => {
  expect(kept((i) => (i % 2 === 0 ? -0.001 : 0.05))).toEqual([10, 12, 14, 16]);
  expect(kept(() => -0.001, 3)).toEqual([10, 11, 12]);
  expect(kept(() => 0.05)).toEqual([]);
});
