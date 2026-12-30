/** A hand that rests, over time: it lies where it lies, and goes nowhere that nobody sent it. */
import { describe, expect, it } from 'vitest';

import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { at, posed, somebody } from './fixture.ts';

const handOf = (skeleton: Skeleton): number[] => [
  ...skeleton.world.subarray(at('hand') * 16 + 12, at('hand') * 16 + 15),
];
const apart = (a: readonly number[], b: readonly number[]): number =>
  Math.hypot(...a.map((x, k) => x - (b[k] as number)));

/** Somebody who rests a hand on their hip for some frames, in a pose of each: how far it goes between two of them, in millimetres. */
function goes(frames: number, poseAt: (f: number) => Pose, fingers?: readonly number[]) {
  const { touch, skeleton } = somebody();
  const by: number[] = [];
  const shares: number[] = [];
  let was: number[] | null = null;
  for (let f = 0; f < frames; f += 1) {
    const pose = poseAt(f);
    touch.rest('arm', { on: ['hips'], ...(fingers === undefined ? {} : { fingers }) });
    touch.settle(pose, 1 / 60);
    skeleton.applyPose(pose);
    const now = handOf(skeleton);
    if (was !== null) by.push(apart(now, was) * 1000);
    was = now;
    shares.push(touch.share('arm', ['hips']));
  }
  return { by, shares };
}

describe('a hand that rests on somebody', () => {
  /*
   * As it is animated it is off the hip, in it, and turned from it, and it breathes by a third of a degree. Whatever is made of that
   * a hand on a hip does not leap about on it.
   */
  it('STAYS WHERE IT LIES WHILE THEY BREATHE, wherever it was animated', () => {
    for (const [arm, bend, turn] of [
      [25, -8, 0],
      [12, -30, 0],
      [-6, 0, 20],
      [-15, -25, -30],
      [-24, -40, 25],
      [30, -70, 40],
    ] as const) {
      const { by, shares } = goes(
        150,
        (f) => {
          const breath = 0.35 * Math.sin(f / 19);
          return posed({
            upperArm: [[0, 0, 1], arm + breath],
            forearm: [[1, 0, 0], bend + breath],
            hand: [[0, 1, 0], turn],
          });
        },
        [0, -0.9, 0.44],
      );
      const told = `${arm}/${bend}/${turn}`;
      /* Half a second to come to rest in, and then no more than it breathes, which is 2 mm at the end of an arm. */
      expect(Math.max(...by.slice(30)), told).toBeLessThan(2.5);
      expect(Math.min(...shares.slice(30)), told).toBeGreaterThan(0.55);
    }
  });

  /* Whoever leans over to the other leg closes one side of their waist: the hand there lies badly now, and another place is better. */
  it('GOES TO A BETTER PLACE IN ITS OWN TIME ONCE IT HAS LAIN, and does not leap there', () => {
    for (const [from, to] of [
      [
        [12, -30, 0],
        [30, -70, 40],
      ],
      [
        [30, -70, 40],
        [-15, -25, -30],
      ],
      [
        [-24, -40, 25],
        [25, -8, 0],
      ],
    ] as const) {
      const { by, shares } = goes(
        200,
        (f) => {
          const t = Math.max(0, Math.min(1, (f - 80) / 40));
          const [arm, bend, turn] = from.map(
            (x, k) => x + ((to[k] as number) - x) * t * t * (3 - 2 * t),
          ) as [number, number, number];
          return posed({
            upperArm: [[0, 0, 1], arm],
            forearm: [[1, 0, 0], bend],
            hand: [[0, 1, 0], turn],
          });
        },
        [0, -0.9, 0.44],
      );
      const told = `${from.join('/')} to ${to.join('/')}`;
      expect(Math.max(...by.slice(60)), told).toBeLessThan(16);
      expect(shares.at(-1), told).toBeGreaterThan(0.55);
    }
  });

  it('LETS GO AS IT CAME, and not from one frame to the next, when it is not said to rest any more', () => {
    const { touch, skeleton } = somebody();
    const pose = (): Pose => posed({ upperArm: [[0, 0, 1], 25], forearm: [[1, 0, 0], -8] });
    const at_: number[][] = [];
    for (let f = 0; f < 80; f += 1) {
      const now = pose();
      if (f < 40) touch.rest('arm', { on: ['hips'] });
      touch.settle(now, 1 / 60);
      skeleton.applyPose(now);
      at_.push(handOf(skeleton));
    }
    const all = apart(at_[39] as number[], at_[79] as number[]);
    expect(all).toBeGreaterThan(0.1);
    const by = at_.slice(40).map((now, k) => apart(now, at_[39 + k] as number[]));
    expect(Math.max(...by)).toBeLessThan(all * 0.2);
    /* And is where it was animated by then, to the last bit. */
    skeleton.applyPose(pose());
    expect(at_[79]).toEqual(handOf(skeleton));
  });
});
