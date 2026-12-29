import { describe, expect, it } from 'vitest';

import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { DEG, FRAME, JOINTS, about, at, far, of, seenAt, standing, turned } from './fixture.ts';
import type { V } from './fixture.ts';
import { LedLimb } from './ledLimb.ts';
import { places, standIn, turnInto, turns } from './standing.ts';

const M = at(0, 0, 0);
const arm = (): LedLimb =>
  new LedLimb(new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16)), {
    root: 'leftUpperArm',
    mid: 'leftForearm',
    tip: 'leftHand',
  });
const hanging = (): Pose => turned(standing(), 'leftForearm', about([1, 0, 0], -0.5));
/** Where a place told in a joint is. */
function spotOf(pose: Pose, joint: string, told: V): V {
  standIn(JOINTS, pose);
  const j = of(joint);
  const out = new Float64Array(3);
  turnInto(out, 0, turns, j * 4, ...told);
  return [0, 1, 2].map((c) => places[j * 3 + c]! + out[c]!) as V;
}
const WRIST: V = [0, 0, 0];
const HALF: V = [0.02, -0.13, 0.03];

describe('a limb that somebody else has hold of', () => {
  it('COMES ALONG WITH THE HAND THAT HOLDS IT, by the place it is held at and not by its end', () => {
    for (const [joint, told] of [
      ['leftHand', WRIST],
      ['leftForearm', HALF],
    ] as const) {
      const from = spotOf(hanging(), joint, told);
      const to: V = [from[0] + 0.04, from[1] + 0.05, from[2] + 0.1];
      const one = arm();
      let pose = hanging();
      let short = 1;
      for (let k = 0; k < 40; k += 1)
        short = one.step((pose = hanging()), { joint, at: told, to, weight: 1 }, FRAME);
      expect(far(spotOf(pose, joint, told), to), joint).toBeLessThan(0.003);
      expect(short).toBeLessThan(0.01);
    }
  });

  it('COMES AND GOES AS AN ARM DOES, and not from one picture to the next', () => {
    const one = arm();
    const from = seenAt(hanging(), M, 'leftHand');
    const to: V = [from[0] + 0.15, from[1] + 0.2, from[2] + 0.15];
    let last = from;
    let most = 0;
    for (let k = 0; k < 60; k += 1) {
      const pose = hanging();
      one.step(pose, k < 30 ? { joint: 'leftHand', at: WRIST, to, weight: 1 } : null, FRAME);
      const now = seenAt(pose, M, 'leftHand');
      most = Math.max(most, far(now, last));
      last = now;
    }
    expect(most).toBeLessThan(0.05);
    expect(most).toBeGreaterThan(0.01);
    expect(far(last, from)).toBeLessThan(0.003);
  });

  it('SAYS HOW FAR IT IS FROM THERE WHERE IT CANNOT COME, for a grip that is to give', () => {
    const one = arm();
    let short = 0;
    for (let k = 0; k < 40; k += 1)
      short = one.step(
        hanging(),
        { joint: 'leftHand', at: WRIST, to: [0.4, 1.3, 1.2], weight: 1 },
        FRAME,
      );
    expect(short).toBeGreaterThan(0.4);
  });

  it('BENDS WHERE IT BENT, its elbow on the side it was', () => {
    const one = arm();
    let pose = hanging();
    const to: V = [0.3, 1.15, 0.3];
    for (let k = 0; k < 40; k += 1)
      one.step((pose = hanging()), { joint: 'leftHand', at: WRIST, to, weight: 1 }, FRAME);
    const [a, b, c] = ['leftUpperArm', 'leftForearm', 'leftHand'].map((name) =>
      seenAt(pose, M, name),
    ) as [V, V, V];
    const middle = a.map((x, k) => (x + c[k]!) / 2) as V;
    /* Behind the line from shoulder to hand, or under it. */
    expect(Math.atan2(b[1] - middle[1], b[2] - middle[2]) * DEG).toBeLessThan(0);
  });
});
