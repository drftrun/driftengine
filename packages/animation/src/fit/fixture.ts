/** Somebody solid with legs, for the tests of what a whole clip is fitted by: the person `alive/fixture` stands, in boxes, as broad as a test likes. */
import type { AnimationClip, BodySolid, MeshData } from '@driftengine/drft';
import { mat4, vec3 } from 'gl-matrix';

import { JOINTS, PARTS, about, copy, of, standing } from '../alive/fixture.ts';
import type { Q } from '../alive/fixture.ts';
import { personLimits } from '../personLimits.ts';
import { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import { Skeleton } from '../skeleton.ts';
import { BodyTouch } from '../touch/bodyTouch.ts';
import { boxes } from '../touch/fixture.ts';
import { personHands } from '../touch/personHands.ts';
import { bakeSolid } from '../touch/solid.ts';
import { wornThings } from '../touch/wornThings.ts';
import type { WornThing } from '../touch/wornThings.ts';

/** Their places as they stand with their arms down, which the boxes are told in. */
const DOWN = new Skeleton(JOINTS, new Float32Array(JOINTS.length * 16));
DOWN.applyPose(standing());
const AT = Float32Array.from(
  JOINTS.flatMap((_, j) => [...DOWN.world.subarray(j * 16 + 12, j * 16 + 15)]),
);
/** How they were built: their arms held out, as people are, so that no hand is in a hip before anything has moved. */
export const REST = standing();
bent(REST, 'leftUpperArm', [0, 0, 1], 45);
bent(REST, 'rightUpperArm', [0, 0, 1], -45);
const BUILT = new Skeleton(JOINTS, new Float32Array(JOINTS.length * 16));
BUILT.applyPose(REST);
const BIND = new Float32Array(JOINTS.length * 16);
JOINTS.forEach((_, j) => {
  const m = mat4.create();
  for (let i = 0; i < 16; i += 1) m[i] = BUILT.world[j * 16 + i] as number;
  BIND.set(mat4.invert(m, m) as mat4, j * 16);
});
/** Boxes told with the arms down, as they are with them out. */
function built(mesh: MeshData): MeshData {
  const { positions, normals, joints } = mesh;
  if (joints === undefined) return mesh;
  const m = mat4.create();
  const v = vec3.create();
  for (let i = 0; i < positions.length / 3; i += 1) {
    const j = joints[i * 4] as number;
    for (let k = 0; k < 16; k += 1) m[k] = BUILT.world[j * 16 + k] as number;
    /* Both stand with every joint unturned, so what is under one is only as far from it as it was. */
    vec3.set(
      v,
      ...([0, 1, 2].map((c) => (positions[i * 3 + c] as number) - (AT[j * 3 + c] as number)) as [
        number,
        number,
        number,
      ]),
    );
    positions.set(vec3.transformMat4(v, v, m), i * 3);
    for (let c = 0; c < 3; c += 1) m[12 + c] = 0;
    vec3.set(
      v,
      ...([0, 1, 2].map((c) => normals[i * 3 + c] as number) as [number, number, number]),
    );
    normals.set(vec3.transformMat4(v, v, m), i * 3);
  }
  return mesh;
}

/** Them, with hips and thighs so much of a metre from the middle to each side, a belly so far ahead, a chest so wide to each side and so deep, and the inside of each thigh so far from the middle: less than nought where they are built in each other. `isRound` has a trunk without corners, for whoever has an arm round it. */
const SOLIDS = new Map<string, BodySolid>();
export function body({
  hips = 0.15,
  belly = 0.11,
  chest = [0.15, 0.11],
  apart = 0.04,
  isRound = false,
  wears = [],
  hasFingers = false,
}: {
  hips?: number;
  belly?: number;
  chest?: readonly [wide: number, deep: number];
  apart?: number;
  isRound?: boolean;
  wears?: readonly WornThing[];
  /** Whether their fingers have a body. A hand ends at its knuckles unless said. */
  hasFingers?: boolean;
} = {}) {
  const between = (a: string, b: string, wide: number, deep: number, share = 0.5): Box => {
    const [p, q] = [a, b].map((name) => AT.subarray(of(name) * 3, of(name) * 3 + 3)) as [
      Float32Array,
      Float32Array,
    ];
    return [
      [0, 1, 2].map((c) => (p[c] as number) + ((q[c] as number) - (p[c] as number)) * share),
      [wide, Math.abs((q[1] as number) - (p[1] as number)) / 2, deep],
      of(a),
    ];
  };
  /* As wide as that and as deep, and at both at once only as a round thing is. */
  const rounded = ([middle, [wide, high, deep], joint]: Box): Box[] =>
    isRound
      ? [15, 35, 55, 75].map((a) => [
          middle,
          [
            wide! * Math.cos((a * Math.PI) / 180) * 1.035,
            high!,
            deep! * Math.sin((a * Math.PI) / 180) * 1.035,
          ],
          joint,
        ])
      : [[middle, [wide!, high!, deep!], joint]];
  const mesh = boxes(
    [
      ...rounded([[0, 0.93, 0], [hips, 0.09, 0.11], of('hips')]),
      ...rounded([[0, 1.1, (belly - 0.1) / 2], [0.14, 0.09, (belly + 0.1) / 2], of('spine')]),
      ...rounded([[0, 1.29, 0], [chest[0], 0.1, chest[1]], of('chest')]),
      [[0, 1.6, 0.02], [0.08, 0.1, 0.09], of('head')],
      ...(['left', 'right'] as const).flatMap((side): Box[] => {
        const s = side === 'left' ? 1 : -1;
        return [
          between(`${side}UpperArm`, `${side}Forearm`, 0.035, 0.04, 0.55),
          between(`${side}Forearm`, `${side}Hand`, 0.03, 0.03),
          between(`${side}Hand`, `${side}Fingers`, 0.015, 0.04),
          ...(hasFingers ? [fingersOf(side)] : []),
          [
            [((hips + apart) / 2) * s, 0.67, 0.025],
            [(hips - apart) / 2, 0.19, 0.075],
            of(`${side}Thigh`),
          ],
          between(`${side}Shin`, `${side}Foot`, 0.045, 0.05),
          [[0.11 * s, 0.04, 0.04], [0.04, 0.04, 0.11], of(`${side}Foot`)],
        ];
      }),
    ],
    0.02,
  );
  const skeleton = new Skeleton(JOINTS, BIND);
  const limits = new JointLimits(JOINTS, REST, personLimits(JOINTS, REST, PARTS));
  /* Baked once for each build there is, and a touch of their own for everybody: it remembers how their hands lie. */
  const key = JSON.stringify([hips, belly, chest, apart, isRound, wears, hasFingers]);
  const solid =
    SOLIDS.get(key) ??
    bakeSolid([built(mesh), ...(wears.length > 0 ? [wornThings(JOINTS, REST, wears)] : [])], {
      cell: 0.01,
    });
  SOLIDS.set(key, solid);
  const touch = new BodyTouch(skeleton, solid, personHands(JOINTS, REST, PARTS), { limits });
  return { skeleton, touch, limits };
}

type Box = readonly [middle: readonly number[], half: readonly number[], joint: number];
/** Eight centimetres of fingers on from a hand that hangs, all four as one. */
const fingersOf = (side: 'left' | 'right'): Box => {
  const j = of(`${side}Fingers`);
  const [x = 0, y = 0, z = 0] = AT.subarray(j * 3, j * 3 + 3);
  return [[x, y - 0.04, z], [0.009, 0.04, 0.035], j];
};

/** A clip of poses that somebody works out, so many a second. */
export function clipOf(
  seconds: number,
  poseAt: (t: number) => Pose,
  more: Partial<AnimationClip> = {},
  rate = 30,
): AnimationClip {
  const n = Math.round(seconds * rate);
  const poses = Array.from({ length: n + 1 }, (_, f) => copy(poseAt(f / rate)));
  const times = Float32Array.from(poses, (_, f) => f / rate);
  return {
    name: 'told',
    durationSec: seconds,
    tracks: [
      {
        joint: of('hips'),
        path: 'translation',
        times,
        values: Float32Array.from(
          poses.flatMap(({ translation }) => [...translation.subarray(0, 3)]),
        ),
      },
      ...JOINTS.map((_, joint) => ({
        joint,
        path: 'rotation' as const,
        times,
        values: Float32Array.from(
          poses.flatMap(({ rotation }) => [...rotation.subarray(joint * 4, joint * 4 + 4)]),
        ),
      })),
    ],
    ...more,
  };
}

/** One joint of a pose turned on by so many degrees about a line of its own. */
export function bent(
  pose: Pose,
  name: string,
  axis: [number, number, number],
  degrees: number,
): Pose {
  const o = of(name) * 4;
  const [ax, ay, az, aw] = pose.rotation.subarray(o, o + 4) as unknown as Q;
  const [bx, by, bz, bw] = about(axis, (degrees * Math.PI) / 180);
  pose.rotation.set(
    [
      aw * bx + ax * bw + ay * bz - az * by,
      aw * by - ax * bz + ay * bw + az * bx,
      aw * bz + ax * by - ay * bx + az * bw,
      aw * bw - ax * bx - ay * by - az * bz,
    ],
    o,
  );
  return pose;
}

/** When the left hand of `lands` is on what it lands on, in seconds: a sixth of a second before it is there until it lets go. */
export const LANDS = { from: 0.4, to: 0.75 };
/** Somebody who puts their left hand on something ahead of the middle of their chest, and takes it back: across a broader chest its elbow and its forearm are in it. */
export const lands = (across = 35, reach = 55): AnimationClip =>
  clipOf(1.2, (t) => {
    const pose = standing();
    const s = (x: number): number => {
      const u = Math.max(0, Math.min(1, x));
      return u * u * (3 - 2 * u);
    };
    const out = s((t - 0.2) / 0.35) * (1 - s((t - 0.75) / 0.35));
    bent(pose, 'leftUpperArm', [0, 1, 0], -20 * out);
    bent(pose, 'leftUpperArm', [1, 0, 0], -35 * out);
    bent(pose, 'leftUpperArm', [0, 0, 1], 6 * (1 - out));
    bent(pose, 'leftForearm', [1, 0, 0], -10 - reach * out);
    bent(pose, 'leftForearm', [0, 0, 1], -across * out);
    bent(pose, 'rightUpperArm', [0, 0, 1], -12);
    return pose;
  });
