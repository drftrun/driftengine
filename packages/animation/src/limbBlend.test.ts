import { expect, it } from 'vitest';
import {
  JOINTS,
  about,
  apart,
  at,
  copy,
  far,
  of,
  seenAt,
  standing,
  turned,
} from './alive/fixture.ts';
import type { Q, V } from './alive/fixture.ts';
import { blendPoses } from './blend.ts';
import { LimbBlend } from './limbBlend.ts';
import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';
import { Skeleton } from './skeleton.ts';

const X: V = [1, 0, 0];
const Y: V = [0, 1, 0];
const Z: V = [0, 0, 1];
const M = at(0, 0, 0);
const both = (a: Q, b: Q): Q => {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
};
/** A hand before the belly, and the same one behind the hip with its elbow out. */
const folded = (): Pose =>
  turned(
    turned(standing(), 'leftUpperArm', both(about(X, -0.5), about(Y, -0.7))),
    'leftForearm',
    about(X, -1.4),
  );
const behind = (): Pose =>
  turned(
    turned(standing(), 'leftUpperArm', both(about(X, 0.7), about(Z, 0.5))),
    'leftForearm',
    both(about(Y, 0.9), about(X, -0.9)),
  );
const LIMB = { root: of('leftUpperArm'), mid: of('leftForearm'), tip: of('leftHand') };

it('HAND AND ELBOW GO THE STRAIGHT WAY from one pose into the other, where joints blended by themselves take them round in a bow', () => {
  const skeleton = new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16));
  const arm = new LimbBlend(skeleton, LIMB);
  const [a, b, pose] = [folded(), behind(), createPose(JOINTS.length)];
  const line = (joint: string, t: number): V => {
    const [p, q] = [seenAt(a, M, joint), seenAt(b, M, joint)];
    return p.map((x, c) => x + (q[c]! - x) * t) as V;
  };
  const off = { joints: 0, places: 0 };
  let elbow = 0;
  let last = seenAt(a, M, 'leftForearm');
  for (let t = 0.05; t < 1; t += 0.05) {
    blendPoses(a, b, t, pose);
    off.joints = Math.max(off.joints, far(seenAt(pose, M, 'leftHand'), line('leftHand', t)));
    const others = copy(pose);
    arm.blend(pose, a, b, t);
    off.places = Math.max(off.places, far(seenAt(pose, M, 'leftHand'), line('leftHand', t)));
    elbow = Math.max(elbow, far(seenAt(pose, M, 'leftForearm'), line('leftForearm', t)));
    /* And never from one side to the other. */
    expect(far(seenAt(pose, M, 'leftForearm'), last)).toBeLessThan(0.05);
    last = seenAt(pose, M, 'leftForearm');
    for (const joint of JOINTS.keys())
      if (![LIMB.root, LIMB.mid, LIMB.tip].includes(joint))
        for (let c = 0; c < 4; c += 1)
          expect(pose.rotation[joint * 4 + c]).toBe(others.rotation[joint * 4 + c]);
  }
  expect(off.places).toBeLessThan(0.002);
  /* As near its own way as two bones have it whose hand is on the straight one: that is shorter than they are. */
  expect(elbow).toBeLessThan(0.14);
  expect(off.joints).toBeGreaterThan(0.05);
});

it('AT EITHER END IT IS THAT POSE, and close to it there is no step', () => {
  const skeleton = new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16));
  const arm = new LimbBlend(skeleton, LIMB);
  const [a, b, pose] = [folded(), behind(), createPose(JOINTS.length)];
  for (const [t, end] of [
    [0, a],
    [1, b],
    [0.001, a],
    [0.999, b],
  ] as const) {
    blendPoses(a, b, t, pose);
    arm.blend(pose, a, b, t);
    for (const joint of Object.values(LIMB)) {
      const turn = (of_: Pose): Q =>
        Array.from(of_.rotation.subarray(joint * 4, joint * 4 + 4)) as Q;
      expect(apart(turn(pose), turn(end)), `${joint} at ${t}`).toBeLessThan(0.6);
    }
  }
});

it('AN ELBOW THAT IS TO COME OUT ON THE OTHER SIDE OF ITS ARM GOES ROUND IT, a little in every picture: straight across, it was there in one', () => {
  const skeleton = new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16));
  const arm = new LimbBlend(skeleton, LIMB);
  const a = folded();
  const [shoulder, hand] = [seenAt(a, M, 'leftUpperArm'), seenAt(a, M, 'leftHand')];
  const line = hand.map((x, c) => x - shoulder[c]!) as V;
  const long = Math.hypot(...line);
  /* The same arm swung about the line from its shoulder to its hand, so that hand is where it was. */
  const swung = (by: number): Pose => {
    const q = about(line.map((x) => x / long) as V, by);
    const pose = copy(a);
    const o = LIMB.root * 4;
    pose.rotation.set(both(q, Array.from(pose.rotation.subarray(o, o + 4)) as Q), o);
    return pose;
  };
  const pose = createPose(JOINTS.length);
  const PICTURES = 24;
  /* And the pose it goes to is a movement too: first a little short of opposite, and then a little past it. */
  for (const drift of [0, 0.12, -0.12]) {
    arm.forget();
    let last = seenAt(a, M, 'leftForearm');
    let [most, all] = [0, 0];
    for (let f = 1; f < PICTURES; f += 1) {
      const t = f / PICTURES;
      const b = swung(Math.PI + drift * (t - 0.5));
      blendPoses(a, b, t, pose);
      arm.blend(pose, a, b, t);
      const is = seenAt(pose, M, 'leftForearm');
      most = Math.max(most, far(is, last));
      all += far(is, last);
      last = is;
      expect(far(seenAt(pose, M, 'leftHand'), hand), `hand ${f}`).toBeLessThan(0.002);
    }
    /* Evenly it is a twenty-fourth of the way in each: no picture has more than twice that. */
    expect(most, `drift ${drift}`).toBeLessThan((2 * all) / PICTURES);
    expect(all, `drift ${drift}`).toBeGreaterThan(0.2);
  }
});
