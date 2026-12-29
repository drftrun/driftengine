import type { AnimationClip } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { JOINTS, PARTS, about, of, standing } from './alive/fixture.ts';
import type { V } from './alive/fixture.ts';
import { places, standIn } from './alive/standing.ts';
import { checkSkin } from './checkSkin.ts';
import { JointFollowers } from './followers.ts';
import { helperJoints } from './helperJoints.ts';
import { Skeleton } from './skeleton.ts';

/* The person as they are bound, and a skin about the left arm and leg: rings of eight, blended over a few centimetres where two joints meet. */
const REST = standing();
standIn(JOINTS, REST);
const PLACES = places.slice(0, JOINTS.length * 3);
const placeOf = (name: string): V => [...PLACES.slice(of(name) * 3, of(name) * 3 + 3)] as V;
const BIND = new Float32Array(JOINTS.length * 16);
JOINTS.forEach((_, j) =>
  BIND.set(
    [
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      -PLACES[j * 3]!,
      -PLACES[j * 3 + 1]!,
      -PLACES[j * 3 + 2]!,
      1,
    ],
    j * 16,
  ),
);
function tube(names: readonly string[], thick: number) {
  const positions: number[] = [];
  const joints: number[] = [];
  const weights: number[] = [];
  for (let b = 1; b + 1 < names.length; b += 1) {
    const [a, e] = [placeOf(names[b]!), placeOf(names[b + 1]!)];
    for (let k = 0; k <= 12; k += 1) {
      const t = k / 12;
      /* Half and half at either end of a bone, and its own a fifth of the way in. */
      const before = Math.max(0, 0.5 - t * 2.5);
      const after = Math.max(0, 0.5 - (1 - t) * 2.5);
      for (let i = 0; i < 8; i += 1) {
        const c = (i / 8) * 2 * Math.PI;
        positions.push(
          a[0] + (e[0] - a[0]) * t + Math.cos(c) * thick,
          a[1] + (e[1] - a[1]) * t,
          a[2] + (e[2] - a[2]) * t + Math.sin(c) * thick,
        );
        joints.push(of(names[b - 1]!), of(names[b]!), of(names[b + 1]!), 0);
        weights.push(before, 1 - before - after, after, 0);
      }
    }
  }
  return {
    positions: new Float32Array(positions),
    joints: new Float32Array(joints),
    weights: new Float32Array(weights),
  };
}
const ARM = tube(['leftCollar', 'leftUpperArm', 'leftForearm', 'leftHand'], 0.045);
const LEG = tube(['hips', 'leftThigh', 'leftShin', 'leftFoot'], 0.07);
/** A clip that turns one joint about an axis, there and back. */
const turns = (name: string, axis: V, degrees: number): AnimationClip => ({
  name: `${name} ${degrees}`,
  durationSec: 1,
  tracks: [
    {
      joint: of(name),
      path: 'rotation',
      times: new Float32Array([0, 1]),
      values: new Float32Array([0, 0, 0, 1, ...about(axis, (degrees * Math.PI) / 180)]),
    },
  ],
});
const unit = (v: V): V => v.map((x) => x / Math.hypot(...v)) as V;
const along = (a: string, b: string): V => unit(placeOf(b).map((x, c) => x - placeOf(a)[c]!) as V);

describe('joints that help a skin', () => {
  const helped = helperJoints({ joints: JOINTS, inverseBind: BIND }, PARTS, [ARM, LEG]);
  const least = (which: 0 | 1, clip: AnimationClip) => {
    const plain =
      checkSkin([ARM, LEG][which]!, new Skeleton([...JOINTS], BIND), REST, [clip], { under: 2 })[0]
        ?.least ?? 1;
    const with_ =
      checkSkin(
        helped.meshes[which]!,
        new Skeleton([...helped.joints], helped.inverseBind),
        helped.rest,
        [clip],
        {
          under: 2,
          followers: new JointFollowers(helped.joints, helped.rest, helped.follows),
        },
      )[0]?.least ?? 1;
    return { plain, helped: with_ };
  };

  it('KEEP A FOREARM ROUND WHOSE HAND IS TURNED RIGHT OVER', () => {
    const { plain, helped: now } = least(
      0,
      turns('leftHand', along('leftForearm', 'leftHand'), 130),
    );
    expect(plain).toBeLessThan(0.45);
    expect(now).toBeGreaterThan(0.8);
  });

  it('AND A SHOULDER THAT IS LIFTED, AN UPPER ARM THAT IS TURNED, AN ELBOW, A HIP AND A KNEE THAT ARE BENT', () => {
    const cases = [
      [0, turns('leftUpperArm', [0, 0, 1], 130), 0.45, 0.8],
      [0, turns('leftUpperArm', along('leftUpperArm', 'leftForearm'), 85), 0.75, 0.9],
      [0, turns('leftForearm', [1, 0, 0], -140), 0.4, 0.75],
      [1, turns('leftThigh', [1, 0, 0], -115), 0.6, 0.8],
      [1, turns('leftShin', [1, 0, 0], 130), 0.45, 0.8],
    ] as const;
    for (const [which, clip, before, after] of cases) {
      const seen = least(which, clip);
      expect(seen.plain, clip.name).toBeLessThan(before);
      expect(seen.helped, clip.name).toBeGreaterThan(after);
    }
  });

  it('LEAVE THE SKIN WHERE IT WAS AS THEY STAND, and every joint there was where it was in the list', () => {
    expect(helped.joints.slice(0, JOINTS.length)).toEqual(JOINTS);
    expect([...helped.inverseBind.slice(0, BIND.length)]).toEqual([...BIND]);
    const skeleton = new Skeleton([...helped.joints], helped.inverseBind);
    const pose = {
      translation: helped.rest.translation.slice(),
      rotation: helped.rest.rotation.slice(),
      scale: helped.rest.scale.slice(),
    };
    new JointFollowers(helped.joints, helped.rest, helped.follows).apply(pose);
    skeleton.applyPose(pose);
    for (let j = 0; j < helped.joints.length; j += 1)
      for (let c = 0; c < 16; c += 1)
        expect(skeleton.palette[j * 16 + c]).toBeCloseTo(c % 5 === 0 ? 1 : 0, 5);
    for (const { weights } of helped.meshes)
      for (let v = 0; v < weights!.length; v += 4)
        expect(weights![v]! + weights![v + 1]! + weights![v + 2]! + weights![v + 3]!).toBeCloseTo(
          1,
          5,
        );
  });

  it('MAKES NONE FOR WHAT NOTHING IS HELD BY', () => {
    const none = helperJoints({ joints: JOINTS, inverseBind: BIND }, PARTS, [LEG]);
    expect(none.joints.length).toBeLessThan(helped.joints.length);
    expect(
      none.joints.some(
        ({ name }) => /Forearm/.test(name) && !JOINTS.some((one) => one.name === name),
      ),
    ).toBe(false);
  });
});
