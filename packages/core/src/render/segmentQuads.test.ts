import { expect, test } from 'vitest';
import type { BoltSegments } from './boltPool.ts';
import { expandBoltSegments } from './segmentQuads.ts';

/*
 * Two arcs in one pool: A bends at (0, 1, 0.5) between two segments, B is one straight segment
 * well away from it. Corners 0 and 3 sit at a segment's start, 1 and 2 at its end.
 */
const pool: BoltSegments = {
  from: new Float32Array([0, 0, 0, 0, 1, 0.5, 5, 0, 0]),
  to: new Float32Array([0, 1, 0.5, 0, 2, 0, 5, 2, 0]),
  along: new Float32Array([0.25, 0.75, 0.5]),
  fade: new Float32Array([1, 1, 1]),
  seed: new Float32Array([3, 3, 9]),
  brightness: new Float32Array([1, 1, 1]),
  count: 3,
  capacity: 3,
};

function expand(): { beside: Float32Array; arc: Float32Array } {
  const verts = 3 * 4;
  const beside = new Float32Array(verts * 4);
  const arc = new Float32Array(verts * 4);
  const count = expandBoltSegments(
    pool,
    3,
    new Float32Array(verts * 3),
    new Float32Array(verts * 3),
    arc,
    beside,
  );
  expect(count).toBe(3);
  return { beside, arc };
}

const besideOf = (beside: Float32Array, segment: number, corner: number): number[] => [
  ...beside.subarray((segment * 4 + corner) * 4, (segment * 4 + corner) * 4 + 4),
];

test('AN ARC’S SEGMENTS MEET AT A SHARED JOINT, so the bend has no notch on its outside', () => {
  const { beside } = expand();
  /* The end of A's first segment knows where the next one goes, on both of its sides. */
  expect(besideOf(beside, 0, 1)).toEqual([0, 2, 0, 1]);
  expect(besideOf(beside, 0, 2)).toEqual([0, 2, 0, 1]);
  /* And the start of the second knows where the first came from. */
  expect(besideOf(beside, 1, 0)).toEqual([0, 0, 0, 1]);
  expect(besideOf(beside, 1, 3)).toEqual([0, 0, 0, 1]);
});

test('the ends of an arc, and two arcs that do not touch, are not joined', () => {
  const { beside } = expand();
  expect(besideOf(beside, 0, 0)[3]).toBe(0);
  expect(besideOf(beside, 1, 1)[3]).toBe(0);
  expect(besideOf(beside, 2, 0)[3]).toBe(0);
  expect(besideOf(beside, 2, 1)[3]).toBe(0);
});

test('the taper runs along the arc without a step at a joint', () => {
  const { arc } = expand();
  const alongAt = (segment: number, corner: number): number =>
    arc[(segment * 4 + corner) * 4] as number;
  /* A: from its start through the joint to its tip, half-way between the segments' middles. */
  expect(alongAt(0, 0)).toBeCloseTo(0, 6);
  expect(alongAt(0, 1)).toBeCloseTo(0.5, 6);
  expect(alongAt(1, 0)).toBeCloseTo(0.5, 6);
  expect(alongAt(1, 1)).toBeCloseTo(1, 6);
  /* B is one segment, with nothing to say how far one step is: its middle, end to end. */
  expect(alongAt(2, 0)).toBeCloseTo(0.5, 6);
  expect(alongAt(2, 1)).toBeCloseTo(0.5, 6);
});
