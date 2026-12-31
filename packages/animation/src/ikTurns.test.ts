import { describe, expect, it } from 'vitest';

import { solveTwoBone } from './ik.ts';
import { createPose } from './pose.ts';
import { Skeleton } from './skeleton.ts';

const DEGREE = Math.PI / 180;
const [UPPER, LOWER] = [0.27, 0.22];
const joint = (name: string, parent: number) => ({
  name,
  parent,
  translation: [0, 0, 0] as const,
  rotation: [0, 0, 0, 1] as const,
  scale: [1, 1, 1] as const,
});
const arm = [joint('upper', -1), joint('lower', 0), joint('hand', 1)];

/** An arm along x that is bent by so much, its elbow up, solved for a place beside its hand with a pole that is so far round it from the elbow. */
function solved(bent: number, off: number): Float32Array {
  const skeleton = new Skeleton(arm, new Float32Array(48));
  const pose = createPose(3);
  pose.translation[3] = UPPER;
  pose.translation[6] = LOWER;
  /* The upper bone up by its share and the lower one down, so that the hand stays on x. */
  const long = Math.hypot(UPPER + LOWER * Math.cos(bent), LOWER * Math.sin(bent));
  const up = Math.asin((LOWER * Math.sin(bent)) / long);
  pose.rotation.set([0, 0, Math.sin(up / 2), Math.cos(up / 2)], 0);
  pose.rotation.set([0, 0, -Math.sin(bent / 2), Math.cos(bent / 2)], 4);
  pose.rotation.set([0, 0, 0, 1], 8);
  const pole = [long / 2, Math.cos(off), Math.sin(off)];
  solveTwoBone(skeleton, pose, 0, 1, 2, [long, 0.02, 0], pole, { weight: 0.5, ease: 0.14 });
  return pose.rotation.slice(0, 4);
}
/** By how much the upper arm turns at the most from one step to the next, in degrees, while both go evenly from the one to the other. */
function leaps(
  bent: readonly [number, number],
  off: readonly [number, number],
  steps = 40,
): number {
  let most = 0;
  let last: Float32Array | null = null;
  for (let k = 0; k <= steps; k += 1) {
    const t = k / steps;
    const now = solved(
      (bent[0] + (bent[1] - bent[0]) * t) * DEGREE,
      (off[0] + (off[1] - off[0]) * t) * DEGREE,
    );
    if (last !== null) {
      const dot = Math.abs(now.reduce((sum, x, i) => sum + x * (last as Float32Array)[i]!, 0));
      most = Math.max(most, (2 * Math.acos(Math.min(1, dot))) / DEGREE);
    }
    last = now;
  }
  return most;
}

describe('an arm that is a little bent, and its pole on the other side of it', () => {
  it.each([
    ['bent from 10 to 20, its pole nearly opposite', [10, 20], [170, 170], 1],
    ['bent by 15, its pole going past the other side', [15, 15], [170, 190], 1],
    ['both at once', [10, 20], [160, 200], 1.5],
    ['bent from 8 to 24, its pole a good way round', [8, 24], [120, 120], 4],
    ['bent by 15, its pole from beside it to behind it', [15, 15], [60, 180], 4],
    /* Nine degrees a step, and the arm half as fast again. */
    ['bent by 10, its pole all the way round', [10, 10], [-180, 180], 14],
  ] as const)(
    'DOES NOT TURN ABOUT ITSELF FROM ONE PICTURE TO THE NEXT: %s',
    (_, bent, off, most) => {
      expect(leaps(bent, off)).toBeLessThan(most);
    },
  );
});
