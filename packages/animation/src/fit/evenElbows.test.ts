import { expect, it } from 'vitest';

import { JOINTS, PARTS, at, far, of, seenAt, standing } from '../alive/fixture.ts';
import type { V } from '../alive/fixture.ts';
import { solveTwoBone } from '../ik.ts';
import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { framesOf } from '../take/frames.ts';
import { evenElbows, evenHands } from './evenElbows.ts';
import { REST, clipOf } from './fixture.ts';

const COUNT = 61;
const HERE = at(0, 0, 0);
const [ROOT, MID, TIP] = ['leftUpperArm', 'leftForearm', 'leftHand'].map(of) as [
  number,
  number,
  number,
];

/** Somebody who stands for a second with their left arm where `arm` puts it in each picture, and where its joints are after `mends`. */
const arms = (
  arm: (skeleton: Skeleton, pose: Pose, f: number) => void,
  mends: (
    whose: Parameters<typeof evenElbows>[0],
    told: Float32Array,
    poses: (f: number) => void,
  ) => void,
): { hand: V; elbow: V }[] => {
  const skeleton = new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16));
  const frames = framesOf(
    clipOf(1, () => standing()),
    REST,
    { rate: 60 },
  );
  const told = frames.turns.slice();
  const n = JOINTS.length * 4;
  const pose = standing();
  for (let f = 0; f < COUNT; f += 1) {
    pose.rotation.set(standing().rotation);
    skeleton.applyPose(pose);
    arm(skeleton, pose, f);
    frames.turns.set(pose.rotation, f * n);
  }
  const poses = (f: number): void => {
    pose.rotation.set(frames.turns.subarray(f * n, (f + 1) * n));
  };
  mends({ skeleton, person: PARTS, pose, frames }, told, poses);
  return Array.from({ length: COUNT }, (_, f) => {
    poses(f);
    return { hand: seenAt(pose, HERE, 'leftHand'), elbow: seenAt(pose, HERE, 'leftForearm') };
  });
};
const leaps = (line: readonly V[]): number =>
  Math.max(
    ...line
      .slice(1, -1)
      .map((p, i) => Math.hypot(...p.map((x, c) => 2 * x - line[i]![c]! - line[i + 2]![c]!))),
  );
/** A hand held out before a chest, with its elbow down, and up from the thirtieth picture on. */
const flips = (skeleton: Skeleton, pose: Pose, f: number): void => {
  const goal: V = [0.18, 1.25, 0.32];
  const pole: V = [0.3, f < 30 ? 0.4 : 2.2, 0.1];
  solveTwoBone(skeleton, pose, ROOT, MID, TIP, goal, pole);
};
const nothing = (): void => undefined;

it('AN ELBOW THAT IS ON THE OTHER SIDE IN THE NEXT PICTURE GOES THERE OVER SOME, and its hand stays where it is in all of them', () => {
  const was = arms(flips, nothing);
  expect(leaps(was.map(({ elbow }) => elbow))).toBeGreaterThan(0.25);
  const is = arms(flips, (whose, told, poses) => evenElbows(whose, told, COUNT, 60, poses));
  expect(leaps(is.map(({ elbow }) => elbow))).toBeLessThan(0.05);
  is.forEach(({ hand, elbow }, f) => {
    expect(far(hand, was[f]!.hand)).toBeLessThan(1e-4);
    /* A quarter of a second from there it is as it was found. */
    if (Math.abs(f - 30) > 15) expect(far(elbow, was[f]!.elbow)).toBeLessThan(1e-4);
  });
});

it('A FREE HAND THAT LEAPS GOES THERE OVER SOME PICTURES, and one that holds stays where it holds', () => {
  const jumps = (skeleton: Skeleton, pose: Pose, f: number): void =>
    void solveTwoBone(
      skeleton,
      pose,
      ROOT,
      MID,
      TIP,
      [0.25, f < 30 ? 1.0 : 1.4, 0.25],
      [0.6, 0.8, -0.4],
    );
  const was = arms(jumps, nothing);
  expect(leaps(was.map(({ hand }) => hand))).toBeGreaterThan(0.3);
  const free = arms(jumps, (whose, told, poses) =>
    evenHands(whose, told, COUNT, 60, poses, () => false),
  );
  expect(leaps(free.map(({ hand }) => hand))).toBeLessThan(0.06);
  const held = arms(jumps, (whose, told, poses) =>
    evenHands(whose, told, COUNT, 60, poses, (side, f) => side === 'left' && f >= 30),
  );
  for (let f = 30; f < COUNT; f += 1) expect(far(held[f]!.hand, was[f]!.hand)).toBeLessThan(1e-4);
});

it('what goes evenly is left as it was, to the last bit', () => {
  const goes = (skeleton: Skeleton, pose: Pose, f: number): void =>
    void solveTwoBone(skeleton, pose, ROOT, MID, TIP, [0.2, 1.1 + f * 0.004, 0.3], [0.6, 0.6, 0]);
  const was = arms(goes, nothing);
  const is = arms(goes, (whose, told, poses) => {
    evenHands(whose, told, COUNT, 60, poses, () => false);
    evenElbows(whose, told, COUNT, 60, poses);
  });
  expect(is).toEqual(was);
});
