import type { AnimationClip } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { JOINTS, PARTS, of, standing } from '../alive/fixture.ts';
import type { V } from '../alive/fixture.ts';
import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { REST, bent, body, clipOf } from './fixture.ts';
import { fitPair } from './fitPair.ts';
import type { PairSide } from './fitPair.ts';
import { sampled } from './search.ts';

const X: V = [1, 0, 0];
const Y: V = [0, 1, 0];

const smooth = (t: number): number => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const PLACE = [0, 0.46, Math.PI] as const;

/** Somebody who has an arm straight out ahead of them and sweeps it across from one side to the other in so many seconds. */
const sweeps = (seconds: number): AnimationClip =>
  clipOf(1.6, (t) => {
    const pose = standing();
    const up = smooth(t / 0.4) * (1 - smooth((t - 1.2) / 0.4));
    bent(pose, 'rightUpperArm', Y, (60 - 120 * smooth((t - 0.8) / seconds)) * up);
    bent(pose, 'rightUpperArm', X, -74 * up);
    return pose;
  });
const stands = (): AnimationClip => clipOf(1.6, () => standing());

const sideOf = (clip: AnimationClip): PairSide => ({
  clip,
  rest: REST,
  person: PARTS,
  ...body({ isRound: true }),
});

/**
 * How deep a forearm of the second is in the chest of the first at a moment, in metres: along its line, by the round the chest is built as (`fixture.ts`) and not by what the fit asks. And where that hand is.
 */
function told(clips: readonly [AnimationClip, AnimationClip], t: number) {
  const [first, second] = clips.map((clip) => {
    const skeleton = new Skeleton(JOINTS, new Float32Array(JOINTS.length * 16));
    skeleton.applyPose(sampled(clip, t, REST) as Pose);
    return (name: string) => [0, 1, 2].map((c) => skeleton.world[of(name) * 16 + 12 + c] as number);
  }) as [(name: string) => number[], (name: string) => number[]];
  const [c, s] = [Math.cos(PLACE[2]), Math.sin(PLACE[2])];
  const there = ([x = 0, y = 0, z = 0]: number[]) => [
    c * x + s * z + PLACE[0],
    y,
    -s * x + c * z + PLACE[1],
  ];
  const [elbow, hand] = [there(second('rightForearm')), there(second('rightHand'))] as [
    number[],
    number[],
  ];
  const chest = first('chest');
  let deep = 0;
  for (let k = 0; k <= 10; k += 1) {
    const [x, y, z] = elbow.map((v, i) => v + ((hand[i]! - v) * k) / 10 - chest[i]!) as [
      number,
      number,
      number,
    ];
    if (Math.abs(y - 0.09) < 0.1)
      deep = Math.max(deep, (1 - Math.hypot(x / 0.15, z / 0.11)) * 0.11);
  }
  return { deep, hand };
}
const TIMES = Array.from({ length: 90 }, (_, f) => f / 60);

describe('an arm that holds nobody', () => {
  it('GOES ROUND WHOM IT WOULD GO THROUGH, and no faster than it went: kept off a picture at a time it was a forearm in a chest', () => {
    const recorded = [stands(), sweeps(0.3)] as const;
    const { clips } = fitPair(sideOf(recorded[0]), sideOf(recorded[1]), { place: PLACE });
    const [was, is] = [recorded, clips].map((two) => TIMES.map((t) => told(two, t))) as [
      ReturnType<typeof told>[],
      ReturnType<typeof told>[],
    ];
    const most = (all: ReturnType<typeof told>[]) => Math.max(...all.map(({ deep }) => deep));
    const fastest = (all: ReturnType<typeof told>[]) =>
      Math.max(
        ...all
          .slice(1)
          .map(({ hand }, k) => Math.hypot(...hand.map((x, c) => x - all[k]!.hand[c]!))),
      );
    expect(most(was)).toBeGreaterThan(0.06);
    /* Pressed in by no more than flesh gives, which is what it is not moved for (`FLESH`). */
    expect(most(is)).toBeLessThan(0.03);
    expect(fastest(is)).toBeLessThan(fastest(was) * 1.3);
  });

  it('ONE THAT SOMEBODY HAS HOLD OF GOES ROUND THEM IN THAT HAND, and not out of it: led round after the hand was put there, it left it in the air', () => {
    const { off, clips } = fitPair(sideOf(stands()), sideOf(sweeps(0.3)), {
      place: PLACE,
      holds: [
        {
          by: 0,
          hand: 'left',
          on: 'rightForearm',
          along: 0.5,
          from: [0, 0, 1],
          starts: 0.5,
          ends: 1.15,
        },
      ],
    });
    expect(off[0]).toBeLessThan(0.012);
    expect(Math.max(...TIMES.map((t) => told(clips, t).deep))).toBeLessThan(0.04);
  });
});
