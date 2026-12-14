import { expect, it } from 'vitest';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { latticeOf } from './lattice.ts';

const block = (x: number, z: number, size: [number, number, number] = [1, 1, 1]): Thing =>
  ({
    home: new Float32Array([x, 0, z]),
    components: new Map([['shape', {}]]),
    triple: () => size,
  }) as unknown as Thing;
const played = (at: [number, number, number] | null): Play =>
  ({
    tagged: () => (at === null ? [] : [{ home: new Float32Array(at) }]),
  }) as unknown as Play;

it('A ROOM IS PHOTOGRAPHED FROM WITHIN IT, at the height of whoever plays, and never from more places than asked', () => {
  const floor = block(0, 0, [20, 0.2, 10]);
  const { origin, spacing, counts } = latticeOf(played([2, 0, 1]), [floor], 16);
  expect(counts).toEqual([4, 1, 2]);
  expect(spacing).toEqual([5, 1, 5]);
  /* Places in the middles of equal parts of the floor, from -10 to 10 and from -5 to 5. */
  expect(origin).toEqual([-7.5, 1.5, -2.5]);
  const few = latticeOf(played([2, 0, 1]), [floor], 3).counts;
  expect(few[0] * few[2]).toBeLessThanOrEqual(3);
});

it('something far away does not drag the places off what is played in', () => {
  const { origin, spacing, counts } = latticeOf(
    played([0, 0, 0]),
    [block(0, 0), block(900, 0)],
    16,
  );
  const last = origin[0] + spacing[0] * (counts[0] - 1);
  expect(last).toBeLessThanOrEqual(24);
  expect(origin[0]).toBeGreaterThanOrEqual(-1);
});

it('a scene nobody plays yet is photographed from the middle of what stands in it, and an empty one from its origin', () => {
  expect(latticeOf(played(null), [], 16)).toEqual({
    origin: [0, 1.5, 0],
    spacing: [1, 1, 1],
    counts: [1, 1, 1],
  });
  expect(latticeOf(played(null), [block(4, 4), block(5, 4), block(6, 4)], 1).origin[0]).toBeCloseTo(
    5,
    1,
  );
});
