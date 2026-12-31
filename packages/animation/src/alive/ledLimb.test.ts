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

  it('AN ARM THAT IS ALL BUT STRAIGHT FOLDS THE WAY AN ELBOW DOES, whichever side of straight it was recorded on', () => {
    /* Straight down from its shoulder but for a third of a degree, to its left or to its right. */
    const along = (() => {
      const pose = standing();
      standIn(JOINTS, pose);
      const p = (name: string): V => [0, 1, 2].map((c) => places[of(name) * 3 + c]!) as V;
      const [a, b, c] = [p('leftUpperArm'), p('leftForearm'), p('leftHand')];
      const unit = (v: V): V => v.map((x) => x / Math.hypot(...v)) as V;
      const [u, l] = [
        unit([0, 1, 2].map((k) => b[k]! - a[k]!) as V),
        unit([0, 1, 2].map((k) => c[k]! - b[k]!) as V),
      ];
      const axis: V = [
        l[1] * u[2] - l[2] * u[1],
        l[2] * u[0] - l[0] * u[2],
        l[0] * u[1] - l[1] * u[0],
      ];
      const s = Math.hypot(...axis);
      return { axis: axis.map((x) => x / s) as V, by: Math.asin(s) };
    })();
    const nearly = (side: number): Pose => {
      const [x, y, z, w] = about(along.axis, along.by);
      const [a, b] = [Math.sin((side * 0.3) / DEG / 2), Math.cos((side * 0.3) / DEG / 2)];
      /* A little about the line ahead after it. */
      return turned(standing(), 'leftForearm', [
        b * x - a * y,
        b * y + a * x,
        b * z + a * w,
        b * w - a * z,
      ]);
    };
    const elbow = (side: number, fold?: V): V => {
      const one = new LedLimb(new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16)), {
        root: 'leftUpperArm',
        mid: 'leftForearm',
        tip: 'leftHand',
        ...(fold === undefined ? {} : { fold }),
      });
      const [from, hangs] = [
        seenAt(nearly(side), M, 'leftHand'),
        seenAt(nearly(side), M, 'leftUpperArm'),
      ];
      /* A quarter of the way back up to its shoulder. */
      const to = from.map((x, c) => x + (hangs[c]! - x) * 0.25) as V;
      let pose = nearly(side);
      for (let k = 0; k < 60; k += 1)
        one.step((pose = nearly(side)), { joint: 'leftHand', at: WRIST, to, weight: 1 }, FRAME);
      return seenAt(pose, M, 'leftForearm');
    };
    expect(far(elbow(1), elbow(-1))).toBeGreaterThan(0.15);
    const [one, other] = [elbow(1, [0, 0, -1]), elbow(-1, [0, 0, -1])];
    expect(far(one, other)).toBeLessThan(0.02);
    /* Behind the line from shoulder to hand. */
    expect(one[2]).toBeLessThan(-0.08);
  });
});
