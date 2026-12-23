import type { AnimationClip, Joint, JointFollow } from '@driftengine/drft';
import { mat4, quat } from 'gl-matrix';
import { describe, expect, it } from 'vitest';

import { checkSkin } from './checkSkin.ts';
import { JointFollowers } from './followers.ts';
import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';
import { Skeleton } from './skeleton.ts';

const DEG = 180 / Math.PI;
type V = readonly [number, number, number];
const turn = (axis: V, degrees: number): quat =>
  quat.setAxisAngle(quat.create(), axis as [number, number, number], degrees / DEG);
const chain = (...turns: quat[]): quat =>
  turns.reduce((a, b) => quat.multiply(quat.create(), a, b), quat.create());
const [X, Y, Z]: readonly [V, V, V] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
/** A chest, a collar bone, an arm on it, a pad beside the arm, and a joint of its own under the pad. */
const JOINTS: readonly Joint[] = [
  { name: 'chest', parent: -1 },
  { name: 'collar', parent: 0 },
  { name: 'arm', parent: 1 },
  { name: 'pad', parent: 0 },
  { name: 'strap', parent: 3 },
];
const [CHEST, COLLAR, ARM, PAD, STRAP] = [0, 1, 2, 3, 4] as const;
const put = (pose: Pose, j: number, q: quat): Pose => {
  pose.rotation.set(q, j * 4);
  return pose;
};
const at = (pose: Pose, j: number): quat =>
  quat.fromValues(
    ...(pose.rotation.subarray(j * 4, j * 4 + 4) as unknown as [number, number, number, number]),
  );
const apart = (a: quat, b: quat): number => {
  const sign = quat.dot(a, b) < 0 ? -1 : 1;
  const line = Math.hypot(...[0, 1, 2, 3].map((c) => (a[c] as number) - (b[c] as number) * sign));
  return 4 * DEG * Math.asin(Math.min(1, line / 2));
};
const followed = (follow: JointFollow, pose: Pose, rest: Pose = createPose(5)): Pose => {
  new JointFollowers(JOINTS, rest, [follow]).apply(pose);
  return pose;
};

describe('a joint that follows another', () => {
  it('GOES HALF AS FAR AS AN ARM GOES IN A CHEST, whatever is between the two', () => {
    const pose = put(put(createPose(5), COLLAR, turn(Z, 20)), ARM, turn(Z, 100));
    expect(
      apart(at(followed({ joint: PAD, of: ARM, in: CHEST }, pose), PAD), turn(Z, 60)),
    ).toBeLessThan(0.01);
    /* In what the arm hangs from, where it is not told in another: along with the collar, and as much of the arm's own as is said. */
    followed({ joint: PAD, of: ARM, share: 0.25 }, pose);
    expect(apart(at(pose, PAD), turn(Z, 20 + 25))).toBeLessThan(0.01);
    followed({ joint: PAD, of: ARM, share: -1 }, pose);
    expect(apart(at(pose, PAD), turn(Z, 20 - 100))).toBeLessThan(0.01);
  });

  it('is told in the joint it is told in, wherever it hangs itself', () => {
    const pose = put(put(createPose(5), PAD, turn(X, 70)), ARM, turn(Y, 80));
    followed({ joint: STRAP, of: ARM, in: CHEST }, pose);
    /* Half of 80 about y in the chest, from under a pad that is turned. */
    expect(apart(chain(at(pose, PAD), at(pose, STRAP)), turn(Y, 40))).toBeLessThan(0.01);
  });

  it('goes from how each of them rests, and rests while the other does', () => {
    const rest = put(put(createPose(5), ARM, chain(turn(Y, 50), turn(X, 30))), PAD, turn(Z, 130));
    const still = put(put(createPose(5), ARM, at(rest, ARM)), PAD, turn(X, 3));
    expect(
      apart(at(followed({ joint: PAD, of: ARM, in: CHEST }, still, rest), PAD), turn(Z, 130)),
    ).toBeLessThan(0.01);
    const moved = put(createPose(5), ARM, chain(turn(Z, 90), at(rest, ARM)));
    followed({ joint: PAD, of: ARM, in: CHEST }, moved, rest);
    expect(apart(at(moved, PAD), chain(turn(Z, 45), turn(Z, 130)))).toBeLessThan(0.01);
  });

  it('TAKES ONLY THE TWIST, OR ONLY WHAT IS NOT, of a hand that is bent and turned over', () => {
    const hand = chain(turn(X, 60), turn(Y, 120));
    const pose = put(createPose(5), ARM, hand);
    followed({ joint: PAD, of: ARM, turn: 'twist', axis: [0, 2, 0], share: 1 / 3 }, pose);
    /* Swung about x after being twisted about y: of the first there is none in it, and a third of the other. */
    expect(apart(at(pose, PAD), turn(Y, 40))).toBeLessThan(0.01);
    followed({ joint: PAD, of: ARM, turn: 'swing', axis: Y }, pose);
    expect(apart(at(pose, PAD), turn(X, 30))).toBeLessThan(0.01);
  });

  it('is told its twist in what it follows as that rests, and takes a turn for what it is whichever way it is written', () => {
    const rest = put(createPose(5), ARM, turn(Z, 90));
    /* The arm's own y is the world's minus x there: turned over about that and nothing else. */
    const over = put(createPose(5), ARM, chain(turn(Z, 90), turn(Y, 90)));
    followed({ joint: PAD, of: ARM, turn: 'twist', axis: Y }, over, rest);
    expect(apart(at(over, PAD), turn([-1, 0, 0], 45))).toBeLessThan(0.01);
    const minus = quat.scale(quat.create(), turn(Z, 100), -1);
    const pose = followed({ joint: PAD, of: ARM }, put(createPose(5), ARM, minus));
    expect(apart(at(pose, PAD), turn(Z, 50))).toBeLessThan(0.01);
  });

  it('refuses what cannot be followed, and says who', () => {
    const make = (follow: JointFollow) => () => new JointFollowers(JOINTS, createPose(5), [follow]);
    expect(make({ joint: PAD, of: 9 })).toThrow(/9/);
    expect(make({ joint: PAD, of: STRAP })).toThrow(/pad.*strap/);
    expect(make({ joint: PAD, of: ARM, in: STRAP })).toThrow(/strap.*arm.*not below/);
    expect(make({ joint: PAD, of: ARM, turn: 'twist' })).toThrow(/pad.*twist/);
  });
});

describe('how much a skin shrinks', () => {
  const skeleton = (): Skeleton => {
    const bind = new Float32Array(5 * 16);
    for (let j = 0; j < 5; j += 1) bind.set(mat4.create(), j * 16);
    return new Skeleton(JOINTS, bind);
  };
  /** An arm that goes up by so many degrees in a second. */
  const lift = (degrees: number): AnimationClip => ({
    name: 'lift',
    durationSec: 1,
    tracks: [
      {
        joint: ARM,
        path: 'rotation',
        times: Float32Array.of(0, 0.5, 1),
        values: Float32Array.from([...quat.create(), ...turn(Z, degrees / 2), ...turn(Z, degrees)]),
      },
    ],
  });
  /** Three vertices: one held by the arm, one by the arm and the collar in halves, one by the pad. */
  const MESH = {
    joints: [ARM, 0, 0, 0, ARM, COLLAR, 0, 0, PAD, 0, 0, 0],
    weights: [1, 0, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0],
  };

  it('IS THE COSINE OF HALF OF WHAT TWO JOINTS ARE APART, in halves, and is said with who holds it and when', () => {
    const found = checkSkin(MESH, skeleton(), createPose(5), [lift(130)]);
    expect(found).toHaveLength(1);
    /* The mean of a turn of nought and one of 130 about z: cos 65 across z. */
    expect(found[0]?.least).toBeCloseTo(Math.cos(65 / DEG), 4);
    expect(found[0]).toMatchObject({ clip: 'lift', seconds: 1, vertex: 1, vertices: 1 });
    expect(found[0]?.held).toEqual([
      ['collar', 0.5],
      ['arm', 0.5],
    ]);
    expect(checkSkin(MESH, skeleton(), createPose(5), [lift(40)])).toEqual([]);
    expect(checkSkin(MESH, skeleton(), createPose(5), [lift(40)], { under: 0.95 })).toHaveLength(1);
  });

  it('and what a follower holds alone is as large as it was made, however far the arm goes', () => {
    const followers = new JointFollowers(JOINTS, createPose(5), [
      { joint: PAD, of: ARM, in: CHEST },
    ]);
    const pad = { joints: MESH.joints.slice(8), weights: MESH.weights.slice(8) };
    expect(checkSkin(pad, skeleton(), createPose(5), [lift(170)], { followers, under: 1 })).toEqual(
      [],
    );
    /* Shared between the pad and the chest it shrinks for half of the turn and not for all of it: cos of a quarter of 130. */
    const half = { joints: [PAD, CHEST, 0, 0], weights: [0.5, 0.5, 0, 0] };
    const [one] = checkSkin(half, skeleton(), createPose(5), [lift(130)], { followers, under: 1 });
    expect(one?.least).toBeCloseTo(Math.cos(32.5 / DEG), 4);
  });
});
