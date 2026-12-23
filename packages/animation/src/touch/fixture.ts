/** Meshes for the tests of what touches: a box held by one joint, or by more along it, which is all that a limb is to them. */
import type { MeshData } from '@driftengine/drft';

import { bindPose } from '../bindPose.ts';
import { JointLimits } from '../limits.ts';
import { createPose, restPose } from '../pose.ts';
import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { BodyTouch } from './bodyTouch.ts';
import type { TouchLimb } from './bodyTouch.ts';
import { bakeSolid } from './solid.ts';

/** Boxes, each `[middle, half its size, joint]`, as one mesh, every face in squares so that no triangle is longer than `fine`. */
export function boxes(
  all: readonly (readonly [middle: readonly number[], half: readonly number[], joint: number])[],
  fine = 0.03,
): MeshData {
  const positions: number[] = [];
  const normals: number[] = [];
  const joints: number[] = [];
  const indices: number[] = [];
  for (const [middle, half, joint] of all)
    for (let axis = 0; axis < 3; axis += 1)
      for (const side of [-1, 1]) {
        const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
        const [nu, nv] = [u, v].map((k) => Math.max(1, Math.ceil((2 * (half[k] ?? 0)) / fine))) as [
          number,
          number,
        ];
        const first = positions.length / 3;
        for (let i = 0; i <= nu; i += 1)
          for (let j = 0; j <= nv; j += 1) {
            const p = [0, 0, 0];
            p[axis] = (middle[axis] ?? 0) + side * (half[axis] ?? 0);
            p[u] = (middle[u] ?? 0) + (half[u] ?? 0) * ((2 * i) / nu - 1);
            p[v] = (middle[v] ?? 0) + (half[v] ?? 0) * ((2 * j) / nv - 1);
            positions.push(...p);
            normals.push(...[0, 1, 2].map((k) => (k === axis ? side : 0)));
            joints.push(joint, 0, 0, 0);
          }
        for (let i = 0; i < nu; i += 1)
          for (let j = 0; j < nv; j += 1) {
            const a = first + i * (nv + 1) + j;
            const [b, c, d] = [a + nv + 1, a + nv + 2, a + 1];
            if (side > 0) indices.push(a, b, c, a, c, d);
            else indices.push(a, c, b, a, d, c);
          }
      }
  const n = positions.length / 3;
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(n * 3).fill(1),
    emissive: new Float32Array(n),
    joints: new Float32Array(joints),
    weights: new Float32Array(n * 4).map((_, i) => (i % 4 === 0 ? 1 : 0)),
    indices: new Uint32Array(indices),
  };
}

/**
 * Somebody made of boxes who looks along +z, with an arm down at each side, palms to their thighs: a joint, what it hangs from and where it is.
 * Two fingers a hand, of two joints each.
 */
const PERSON = [
  ['hips', -1, 0, 1, 0],
  ['chest', 0, 0, 1.2, 0],
  ['upperArm', 1, 0.26, 1.45, 0],
  ['forearm', 2, 0.26, 1.17, 0],
  ['hand', 3, 0.26, 0.9, 0],
  ['fore1', 4, 0.26, 0.81, 0.02],
  ['fore2', 5, 0.26, 0.77, 0.02],
  ['ring1', 4, 0.26, 0.81, -0.02],
  ['ring2', 7, 0.26, 0.77, -0.02],
  ['otherArm', 1, -0.26, 1.45, 0],
  ['otherForearm', 9, -0.26, 1.17, 0],
  ['otherHand', 10, -0.26, 0.9, 0],
] as const;
export type Name = (typeof PERSON)[number][0];
const N = PERSON.length;
export const at = (name: Name): number => PERSON.findIndex(([n]) => n === name);
export const JOINTS = PERSON.map(([name, parent]) => ({ name, parent }));
export const BIND = new Float32Array(N * 16);
PERSON.forEach(([, , x, y, z], j) =>
  BIND.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1], j * 16),
);
export const REST = bindPose(JOINTS, BIND);
const MESH = boxes(
  [
    [[0, 0.9, 0], [0.17, 0.2, 0.11], at('hips')],
    [[0, 1.3, 0], [0.18, 0.24, 0.12], at('chest')],
    ...([1, -1] as const).flatMap((side) => {
      const [a, b, c] = side === 1 ? ([2, 3, 4] as const) : ([9, 10, 11] as const);
      return [
        [[side * 0.26, 1.31, 0], [0.04, 0.15, 0.04], a],
        [[side * 0.26, 1.03, 0], [0.016, 0.13, 0.02], b],
        [[side * 0.26, 0.855, 0], [0.012, 0.05, 0.04], c],
      ] as const;
    }),
    ...([5, 6, 7, 8] as const).map(
      (j) =>
        [
          [0.26, j % 2 === 1 ? 0.79 : 0.75, j < 7 ? 0.02 : -0.02],
          [0.005, 0.022, 0.009],
          j,
        ] as const,
    ),
  ],
  0.015,
);
export const SOLID = bakeSolid([MESH]);
const curl = (joint: Name) =>
  ({ joint: at(joint), kind: 'hinge', axis: [0, 0, 1], from: 0, to: -90 }) as const;
export const LIMITS = new JointLimits(JOINTS, REST, [
  { joint: at('forearm'), kind: 'hinge', axis: [1, 0, 0], from: -150, to: 0 },
  {
    joint: at('hand'),
    kind: 'ball',
    axis: [0, 1, 0],
    toward: [0, 0, 1],
    swing: [80, 80, 80, 80],
    twist: [-90, 90],
  },
  { ...curl('fore1'), from: -90, to: 0 },
  { ...curl('fore2'), from: -90, to: 0 },
  { ...curl('ring1'), from: -90, to: 0 },
  { ...curl('ring2'), from: -90, to: 0 },
]);
LIMITS.setMode('hard');
export const ARM: TouchLimb = {
  root: 'upperArm',
  mid: 'forearm',
  tip: 'hand',
  pole: [0, 0, -1],
  palm: [-1, 0, 0],
  fingers: [
    ['fore1', 'fore2'],
    ['ring1', 'ring2'],
  ],
};
export function somebody() {
  const skeleton = new Skeleton(JOINTS, BIND);
  const touch = new BodyTouch(
    skeleton,
    SOLID,
    {
      arm: ARM,
      other: { root: 'otherArm', mid: 'otherForearm', tip: 'otherHand', pole: [0, 0, -1] },
    },
    { limits: LIMITS },
  );
  return { skeleton, touch };
}
export const posed = (
  turns: Partial<Record<Name, readonly [axis: readonly number[], degrees: number]>>,
): Pose => {
  const pose = createPose(N);
  restPose(N, pose);
  pose.translation.set(REST.translation);
  for (const [name, [axis, degrees]] of Object.entries(turns)) {
    const half = (degrees * Math.PI) / 360;
    pose.rotation.set(
      [...axis.map((x) => x * Math.sin(half)), Math.cos(half)],
      at(name as Name) * 4,
    );
  }
  return pose;
};
