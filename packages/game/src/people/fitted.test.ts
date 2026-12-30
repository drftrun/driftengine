/** A whole clip fitted to one of the people made here, as heavy as they come and in a jacket: a real body, where `fitClip`'s own tests have boxes. */
import {
  BodyTouch,
  Skeleton,
  checkTouch,
  createPose,
  fitClip,
  personHands,
  sampleClip,
} from '@driftengine/animation';
import type { AnimationClip } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { figureOf } from './figure.ts';
import { PERSON_PARTS, bodyLimits, restOfRig } from './limits.ts';
import { personLook } from './look.ts';
import { motionNamed } from './motions.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from './rig.ts';
import type { JointName } from './rig.ts';
import { solidOf } from './solid.ts';

const figure = figureOf(personLook({ build: 1, top: 'jacket', bottoms: 'trousers' }));
const { rig } = figure;
const rest = restOfRig(rig);
const limits = bodyLimits(rig);
const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
const touch = new BodyTouch(
  skeleton,
  solidOf(figure),
  personHands(SKELETON_JOINTS, rest, PERSON_PARTS),
  { limits },
);

/** One of the engine's own motions on them, as a clip of sixty pictures a second. */
function clipOf(name: string): AnimationClip {
  const { seconds } = motionNamed(name) ?? { seconds: 1 };
  const placed = createPlaced(createPose(JOINTS.length));
  const count = Math.ceil(seconds * 60 - 1e-4) + 1;
  const times = Float32Array.from({ length: count }, (_, f) => Math.min(seconds, f / 60));
  const at = new Float32Array(count * 3);
  const turns = JOINTS.map(() => new Float32Array(count * 4));
  times.forEach((t, f) => {
    playMotion(rig, name, Math.min(t, seconds - 1e-4), placed);
    at.set(placed.pose.translation.subarray(0, 3), f * 3);
    turns.forEach((values, j) =>
      values.set(placed.pose.rotation.subarray(j * 4, j * 4 + 4), f * 4),
    );
  });
  return {
    name,
    durationSec: seconds,
    tracks: [
      { joint: 0, path: 'translation', times, values: at },
      ...turns.map((values, joint) => ({ joint, path: 'rotation' as const, times, values })),
    ],
  };
}
/** Where a joint is in every picture of a clip. */
function seen(clip: AnimationClip, name: JointName): number[][] {
  const pose = createPose(JOINTS.length);
  const count = Math.floor(clip.durationSec * 60);
  return Array.from({ length: count }, (_, f) => {
    pose.translation.set(rest.translation);
    pose.rotation.set(rest.rotation);
    pose.scale.set(rest.scale);
    sampleClip(clip, f / 60, pose);
    skeleton.applyPose(pose);
    const o = indexOf(name) * 16 + 12;
    return [...skeleton.world.subarray(o, o + 3)];
  });
}
const most = (a: readonly number[][], b: readonly number[][]): number =>
  Math.max(...a.map((p, f) => Math.hypot(...p.map((x, c) => x - (b[f]?.[c] ?? 0)))));

describe('a clip on somebody heavy', () => {
  it.each([
    ['walk', 'arms'],
    ['stand', 'arms'],
    ['walk', 'all'],
  ] as const)(
    'THE ARMS COME OUT AND NOTHING ELSE MOVES, though their thighs were built in each other: %s, where %s may give',
    (name, gives) => {
      const clip = clipOf(name);
      expect(checkTouch(clip, touch, { rest }).length).toBeGreaterThan(0);
      const {
        clip: fitted,
        before,
        after,
      } = fitClip(clip, touch, {
        person: PERSON_PARTS,
        rest,
        limits,
        gives,
      });
      expect(checkTouch(fitted, touch, { rest }).map(({ says }) => says)).toEqual([]);
      expect(before).toBeGreaterThan(0.09);
      /* What is left is their thighs, which were built in each other: at their deepest in any picture, and not only in those that were searched. */
      expect(after).toBeLessThan(0.045);
      /* Asked for the top of their thighs as well, which are in each other as they were built, the knees went 9 cm and the hips 4. */
      const moved = (name_: JointName): number => most(seen(clip, name_), seen(fitted, name_));
      /* A back that gives has a head turn round five times in a second of walking, where it did three times. */
      if (gives === 'arms')
        for (const still of ['head', 'chest', 'hips', 'leftFoot', 'rightLowerLeg'] as const)
          expect(moved(still)).toBe(0);
      for (const foot of ['leftFoot', 'rightFoot'] as const) expect(moved(foot)).toBeLessThan(0.02);
      for (const knee of ['leftLowerLeg', 'rightLowerLeg'] as const)
        expect(moved(knee)).toBeLessThan(0.05);
      expect(moved('hips')).toBeLessThan(0.025);
      expect(moved('head')).toBeLessThan(0.035);
    },
  );
});
