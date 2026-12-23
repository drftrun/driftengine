/**
 * The one skeleton every made person has, and where its joints are for a body of given proportions.
 *
 * **Every joint is turned by nothing where it was bound**, so a joint's turn is always "from how the body was built", and
 * carrying a pose from this skeleton to another is one multiplication a joint (`retarget.ts`).
 *
 * A person faces +z with y up, so their left is +x. They are built with the arms half raised, because a body built with
 * its arms down has no skin between the arm and the side to lift.
 */
import type { Joint } from '@driftengine/drft';
import type { Support } from './support.ts';

/** The bones every made person has, by name, each after the one it hangs from. */
export const JOINTS = [
  'hips',
  'spine',
  'chest',
  'neck',
  'head',
  'leftShoulder',
  'leftUpperArm',
  'leftLowerArm',
  'leftHand',
  'leftFingers',
  'rightShoulder',
  'rightUpperArm',
  'rightLowerArm',
  'rightHand',
  'rightFingers',
  'leftUpperLeg',
  'leftLowerLeg',
  'leftFoot',
  'leftToe',
  'rightUpperLeg',
  'rightLowerLeg',
  'rightFoot',
  'rightToe',
] as const;
export type JointName = (typeof JOINTS)[number];

const PARENTS: Readonly<Record<JointName, JointName | null>> = {
  hips: null,
  spine: 'hips',
  chest: 'spine',
  neck: 'chest',
  head: 'neck',
  leftShoulder: 'chest',
  leftUpperArm: 'leftShoulder',
  leftLowerArm: 'leftUpperArm',
  leftHand: 'leftLowerArm',
  leftFingers: 'leftHand',
  rightShoulder: 'chest',
  rightUpperArm: 'rightShoulder',
  rightLowerArm: 'rightUpperArm',
  rightHand: 'rightLowerArm',
  rightFingers: 'rightHand',
  leftUpperLeg: 'hips',
  leftLowerLeg: 'leftUpperLeg',
  leftFoot: 'leftLowerLeg',
  leftToe: 'leftFoot',
  rightUpperLeg: 'hips',
  rightLowerLeg: 'rightUpperLeg',
  rightFoot: 'rightLowerLeg',
  rightToe: 'rightFoot',
};

export const indexOf = (name: JointName): number => JOINTS.indexOf(name);
/** The place in `JOINTS` of the bone each hangs from, and -1 for the hips. */
export const PARENT: readonly number[] = JOINTS.map((name) => {
  const up = PARENTS[name];
  return up === null ? -1 : JOINTS.indexOf(up);
});
/** A person's joints as a skeleton takes them: each with its name and what it hangs from. */
export const SKELETON_JOINTS: readonly Joint[] = JOINTS.map((name, i) => ({
  name,
  parent: PARENT[i] as number,
}));

/** How far out from the body the arms and the legs are while it is built, in degrees. */
export const ARM_OUT = 36;
export const LEG_OUT = 5;

/** What makes one body another. Each is 1 for an ordinary one but the height, which is metres. */
export interface Proportions {
  readonly height: number;
  readonly shoulders: number;
  readonly hips: number;
  readonly legs: number;
  readonly arms: number;
  readonly head: number;
}

export type Point = readonly [number, number, number];

/** Where each joint is in the body as it was built, its feet on the ground at nought. */
export interface Rig {
  readonly at: readonly Point[];
  readonly proportions: Proportions;
  /** A metre of somebody of ordinary height, in this body: what thicknesses are measured in. */
  readonly unit: number;
  readonly inverseBind: Float32Array;
  /** From the ankle down to the sole, forward to the ball of the foot, and from there to the tip. */
  readonly foot: {
    readonly sole: number;
    readonly ball: number;
    readonly tip: number;
    readonly heel: number;
  };
  /** What of them can touch the ground besides their feet, where the body on these joints was made: see `support.ts`. */
  readonly support?: Support | undefined;
}

const RAD = Math.PI / 180;

/** Somebody of ordinary build, whom animations are made on for everybody. */
export const ordinaryRig = (): Rig =>
  makeRig({ height: 1.75, shoulders: 1, hips: 1, legs: 1, arms: 1, head: 1 });

export function makeRig(proportions: Proportions): Rig {
  const { height, shoulders, hips, legs, arms, head } = proportions;
  /* A larger head is taken out of nothing: the body under it keeps its share, and the whole is brought to height. */
  const u = height / (0.87 + 0.13 * head + (legs - 1) * 0.49);
  const leg = 0.49 * legs * u;
  const ankle = 0.042 * u;
  const hipY = ankle + leg;
  const hipX = 0.052 * hips * u;
  const thigh = leg * 0.505;
  const shin = leg * 0.495;
  const out = LEG_OUT * RAD;
  const down = (from: Point, length: number, side: number, angle: number): Point => [
    from[0] + side * Math.sin(angle) * length,
    from[1] - Math.cos(angle) * length,
    from[2],
  ];
  const foot = { sole: ankle, ball: 0.078 * u, tip: 0.045 * u, heel: 0.034 * u };
  const at: Point[] = [];
  const put = (name: JointName, point: Point): Point => {
    at[indexOf(name)] = point;
    return point;
  };
  const pelvis = put('hips', [0, hipY + 0.028 * u, 0]);
  const spine = put('spine', [0, pelvis[1] + 0.062 * u, 0.002 * u]);
  const chest = put('chest', [0, spine[1] + 0.1 * u, 0]);
  const neck = put('neck', [0, chest[1] + 0.128 * u, -0.006 * u]);
  put('head', [0, neck[1] + 0.045 * u, 0.006 * u]);
  for (const [side, name] of [
    [1, 'left'],
    [-1, 'right'],
  ] as const) {
    const collar = put(`${name}Shoulder`, [side * 0.02 * u, chest[1] + 0.1 * u, 0]);
    const shoulder = put(`${name}UpperArm`, [
      side * 0.102 * shoulders * u,
      collar[1] - 0.017 * u,
      -0.004 * u,
    ]);
    const angle = ARM_OUT * RAD;
    const elbow = put(`${name}LowerArm`, down(shoulder, 0.163 * arms * u, side, angle));
    const wrist = put(`${name}Hand`, down(elbow, 0.147 * arms * u, side, angle));
    put(`${name}Fingers`, down(wrist, 0.05 * u, side, angle));
    const hip = put(`${name}UpperLeg`, [side * hipX, hipY, 0]);
    const knee = put(`${name}LowerLeg`, down(hip, thigh, side, out));
    const heel = put(`${name}Foot`, down(knee, shin, side, out));
    put(`${name}Toe`, [heel[0], heel[1] - ankle * 0.72, heel[2] + foot.ball]);
  }
  /* The legs go a little out, so the feet are a little above where they would be: the body is let down onto them. */
  const lift = (at[indexOf('leftFoot')] as Point)[1] - ankle;
  const placed = at.map(([x, y, z]): Point => [x, y - lift, z]);
  const inverseBind = new Float32Array(JOINTS.length * 16);
  placed.forEach(([x, y, z], j) => {
    inverseBind.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1], j * 16);
  });
  return { at: placed, proportions, unit: u, inverseBind, foot };
}
