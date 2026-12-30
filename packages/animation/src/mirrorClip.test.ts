import { mat4, quat, vec3 } from 'gl-matrix';
import { expect, it } from 'vitest';
import type { AnimationClip, Joint } from '@driftengine/drft';
import { bindPose, invertedMatrix } from './bindPose.ts';
import { sampleClip } from './clip.ts';
import { mirrorClip, otherSides } from './mirrorClip.ts';
import { createPose } from './pose.ts';
import { Skeleton } from './skeleton.ts';

/** Hips, a spine, and two legs of two bones, told by where each joint is. */
const JOINTS: readonly Joint[] = [
  { name: 'hips', parent: -1 },
  { name: 'spine', parent: 0 },
  { name: 'thigh.L', parent: 0 },
  { name: 'thigh.R', parent: 0 },
  { name: 'shin.L', parent: 2 },
  { name: 'shin.R', parent: 3 },
];
const PLACES = [
  [0, 1, 0],
  [0, 1.3, 0],
  [0.1, 0.95, 0],
  [-0.1, 0.95, 0],
  [0.12, 0.5, 0.02],
  [-0.12, 0.5, 0.02],
] as const;
/** Bound with every joint turned as `turns` says, in the model. */
function bound(turns: (joint: number) => quat): Float32Array {
  const out = new Float32Array(JOINTS.length * 16);
  for (const [j, place] of PLACES.entries())
    out.set(
      invertedMatrix(
        mat4.fromRotationTranslation(mat4.create(), turns(j), place as unknown as vec3),
      ),
      j * 16,
    );
  return out;
}
const STRAIGHT = bound(() => quat.create());
/** As a tool exports it that points each bone along itself, with a roll that is no mirror image of the other side's. */
const ROLLED = bound((j) => quat.fromEuler(quat.create(), 170 - j * 13, j * 31, 20 + j * 47));

/** Every joint turned otherwise at each of three moments, and the hips on their way. */
function told(inverseBind: Float32Array): AnimationClip {
  const rest = bindPose(JOINTS, inverseBind);
  const times = new Float32Array([0, 0.4, 1]);
  const turning = JOINTS.map((_, joint) => ({
    joint,
    path: 'rotation' as const,
    times,
    values: new Float32Array(
      [0, 1, 2].flatMap((k) => [
        ...quat.multiply(
          quat.create(),
          rest.rotation.subarray(joint * 4, joint * 4 + 4) as unknown as quat,
          quat.fromEuler(
            quat.create(),
            20 * k + joint * 5,
            11 * joint - 9 * k,
            7 * k * (joint - 2),
          ),
        ),
      ]),
    ),
  }));
  const going = {
    joint: 0,
    path: 'translation' as const,
    times,
    values: new Float32Array([0, 1, 0, 0.2, 0.9, 0.5, 0.5, 1.1, 1]),
  };
  return { name: 'leap', durationSec: 1, tracks: [...turning, going] };
}
/** Where a point that is fast to a joint is in the model at a moment: a little ahead of it and to its left, as it was bound. */
function stand(
  clip: AnimationClip,
  inverseBind: Float32Array,
  time: number,
  aside: number,
): number[][] {
  const skeleton = new Skeleton(JOINTS, inverseBind);
  const pose = createPose(JOINTS.length);
  const rest = bindPose(JOINTS, inverseBind);
  pose.translation.set(rest.translation);
  pose.rotation.set(rest.rotation);
  pose.scale.fill(1);
  sampleClip(clip, time, pose);
  skeleton.applyPose(pose);
  return PLACES.map(([x, y, z], j) => {
    const own = vec3.transformMat4(
      vec3.create(),
      [x + aside, y, z + 0.1],
      inverseBind.subarray(j * 16, j * 16 + 16) as unknown as mat4,
    );
    return [
      ...vec3.transformMat4(
        own,
        own,
        skeleton.world.subarray(j * 16, j * 16 + 16) as unknown as mat4,
      ),
    ];
  });
}

it.each([
  ['bound straight', STRAIGHT],
  ['bound with rolls of their own', ROLLED],
])(
  'THE LEFT DOES WHAT THE RIGHT DID, every part of the body its mirror image, in one %s',
  (_, inverseBind) => {
    const clip = told(inverseBind);
    const other = mirrorClip(clip, JOINTS, inverseBind);
    const sides = [0, 1, 3, 2, 5, 4];
    for (const time of [0, 0.4, 0.7, 0.999]) {
      const was = stand(clip, inverseBind, time, 0.05);
      const is = stand(other, inverseBind, time, -0.05);
      for (const [j, side] of sides.entries()) {
        const [x, y, z] = was[side] as [number, number, number];
        expect(is[j]?.[0], `${JOINTS[j]?.name} at ${time}`).toBeCloseTo(-x, 4);
        expect(is[j]?.[1]).toBeCloseTo(y, 4);
        expect(is[j]?.[2]).toBeCloseTo(z, 4);
      }
    }
    /* The clip itself is as it was, and mirrored twice is itself again. */
    expect(clip.tracks[2]?.joint).toBe(2);
    const again = mirrorClip(other, JOINTS, inverseBind);
    const first = (one: AnimationClip) =>
      [...one.tracks].sort((a, b) => a.joint - b.joint || (a.path < b.path ? -1 : 1));
    for (const [k, track] of first(again).entries())
      for (const [i, value] of track.values.entries())
        expect(value).toBeCloseTo(first(clip)[k]?.values[i] as number, 4);
  },
);

it('OF ONE BOUND STRAIGHT IT IS THE PLAIN SWAP: y and z of a turn the other way, x of the hips', () => {
  const clip = told(STRAIGHT);
  const other = mirrorClip(clip, JOINTS, STRAIGHT);
  const left = other.tracks.find(({ joint, path }) => joint === 2 && path === 'rotation')
    ?.values as Float32Array;
  const right = clip.tracks.find(({ joint, path }) => joint === 3 && path === 'rotation')
    ?.values as Float32Array;
  expect([...left.subarray(4, 8)].map((v) => v.toFixed(5))).toEqual(
    [right[4], -right[5]!, -right[6]!, right[7]].map((v) => v!.toFixed(5)),
  );
  const hips = other.tracks.find(({ path }) => path === 'translation')?.values as Float32Array;
  expect([...hips.subarray(3, 6)].map((v) => +v.toFixed(5))).toEqual([-0.2, 0.9, 0.5]);
});

it("WHICH JOINT IS THE OTHER SIDE'S IS READ FROM ITS NAME, however a tool spells it, and only where there is one", () => {
  const named = (...names: string[]): number[] => [
    ...otherSides(names.map((name, i) => ({ name, parent: i - 1 }))),
  ];
  expect(named('mixamorig:LeftArm', 'mixamorig:RightArm', 'mixamorig:Spine')).toEqual([1, 0, 2]);
  expect(named('thigh_l', 'thigh_r', 'ball_l')).toEqual([1, 0, 2]);
  expect(named('Bip01 L Thigh', 'Bip01 R Thigh', 'leftover')).toEqual([1, 0, 2]);
  expect(
    named('lShldrBend', 'rShldrBend', 'lowerJaw', 'upperarm_twist_01_l', 'upperarm_twist_01_r'),
  ).toEqual([1, 0, 2, 4, 3]);
  expect(named('hand.L.001', 'hand.R.001')).toEqual([1, 0]);
});

it('AND SIDES THAT HANG ON DIFFERENT PARTS ARE REFUSED BY NAME', () => {
  const joints = [
    { name: 'hips', parent: -1 },
    { name: 'chest', parent: 0 },
    { name: 'arm.L', parent: 0 },
    { name: 'arm.R', parent: 1 },
  ];
  const inverseBind = new Float32Array(joints.flatMap(() => [...mat4.create()]));
  expect(() => mirrorClip({ name: 'a', durationSec: 1, tracks: [] }, joints, inverseBind)).toThrow(
    /arm\.L hangs on hips and arm\.R on chest/,
  );
});

it('WHAT RESTS ON THE BODY CHANGES SIDES WITH IT', () => {
  const clip = {
    ...told(STRAIGHT),
    rests: [{ joint: 4, on: [3, 0], from: 0.1, to: 0.5, fingers: [1, 0.5, 0] as const }],
  };
  expect(mirrorClip(clip as never, JOINTS, STRAIGHT).rests).toEqual([
    { joint: 5, on: [2, 0], from: 0.1, to: 0.5, fingers: [-1, 0.5, 0] },
  ]);
});
