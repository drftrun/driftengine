/**
 * What the four in Dusk Ring do, as poses: every move of both their sets.
 *
 * Told where things really are: somebody who goes forward as they hit goes forward here, with a foot that steps and one that
 * stays, and what the fight itself carries them by is taken off when it is made (`carried`). The left side leads. Baked into
 * `motions.json` by `node editor/scripts/motions.mjs`, which says what a body could not do of them.
 */
import type { PersonPose } from '@driftengine/animator';
import type { MotionAsked } from '../../animating/animator.ts';

type Pose = PersonPose;
type Poses = NonNullable<MotionAsked['poses']>;
export interface Told {
  readonly poses: Poses;
  readonly lands?: MotionAsked['lands'];
  /** How far the fight itself takes them while they do it, and over how many frames. */
  readonly carried?: { readonly ahead: number; readonly over: number };
  /** How much of it is as people do it, where that is less than all. */
  readonly natural?: number;
  /** It is stayed in as it ends, and goes over into nothing. */
  readonly stays?: boolean;
  /** What of them lies on them, and in which frames. */
  readonly rests?: MotionAsked['rests'];
}

/** The stance everybody here fights from, `z` metres on from where they began. */
const guard = (z = 0): Pose => ({
  hips: [0, 0.8, z],
  pelvis: [-38, 3, -2],
  chest: [-40, 15, -8],
  head: [-3, 11, -6],
  leftHand: { at: [-0.02, 1.23, 0.42 + z], elbow: [0.15, -1, 0], palm: 20, grip: 1, held: 0 },
  rightHand: { at: [-0.17, 1.22, 0.24 + z], elbow: [-0.45, -1, -0.3], palm: 20, grip: 1, held: 0 },
  leftFoot: { at: [-0.03, 0.29 + z], turn: -17, heel: 5, knee: [0, 0, 1] },
  rightFoot: { at: [0.05, -0.42 + z], turn: -76, heel: 29, knee: [-0.85, 0, 0.5] },
});
/** The same low down. */
const low = (z = 0): Pose => ({
  ...guard(z),
  hips: [0, 0.5, z],
  pelvis: [-38, 8, -4],
  chest: [-40, 34, -14],
  head: [-6, 10, -10],
  leftHand: { at: [-0.08, 0.82, 0.5 + z], elbow: [0.3, -1, 0], palm: 20, grip: 1, held: 0 },
  rightHand: { at: [-0.23, 0.84, 0.32 + z], elbow: [-0.4, -1, -0.2], palm: 20, grip: 1, held: 0 },
  leftFoot: { at: [-0.1, 0.28 + z], turn: -20, heel: 8, knee: [0.1, 0, 1] },
  rightFoot: { at: [0.02, -0.06 + z], turn: -57, heel: 34, knee: [-1, 0, 0.4] },
});
const LEFT = 'left hand';
const RIGHT = 'right hand';
const on = (ahead: number, over: number): Pick<Told, 'carried'> => ({ carried: { ahead, over } });

// ---------------------------------------------------------------- once a round is theirs

/** Out of the stance and into a pose that is held, breathing in it, to the end of the time it is said who won. */
const wins = (held: Pose, breathes: Pose, rests: Told['rests'], by = 36): Told => ({
  natural: 0.4,
  stays: true,
  rests,
  poses: [
    { at: 0, pose: guard() },
    { at: by, pose: held },
    { at: 88, pose: breathes },
    { at: 132, pose: held },
    { at: 176, pose: breathes },
  ],
});
const FEET: Pose = {
  leftFoot: { at: [0.14, 0.14], turn: 14, heel: 0, knee: [0.15, 0, 1] },
  rightFoot: { at: [-0.13, 0.04], turn: -22, heel: 0, knee: [-0.2, 0, 1] },
};
/** Both hands on her hips, her weight on one leg, and her chin up. */
const HANDS_ON_HIPS: Pose = {
  ...FEET,
  hips: [-0.045, 0.89, 0],
  pelvis: [-10, 0, 5],
  chest: [-4, -3, -4],
  head: [12, -8, 3],
  leftHand: { at: [0.25, 1.03, -0.06], elbow: [1, 0.2, -0.7], palm: 10, grip: 0.1, held: 0 },
  rightHand: { at: [-0.29, 1.03, -0.06], elbow: [-1, 0.2, -0.7], palm: 10, grip: 0.1, held: 0 },
};
/** Arms crossed, square, and looking down at whoever that was. The hands are brought to where the arms cross, and `rests` has them lie as arms do. */
const ARMS_CROSSED: Pose = {
  leftFoot: { at: [0.2, 0.1], turn: 18, heel: 0, knee: [0.2, 0, 1] },
  rightFoot: { at: [-0.2, 0.08], turn: -18, heel: 0, knee: [-0.2, 0, 1] },
  hips: [0, 0.87, 0],
  pelvis: [0, -2, 0],
  chest: [0, -4, 0],
  head: [0, 12, 0],
  leftHand: { at: [0, 1.13, 0.24], elbow: [0.6, -1, -0.3], palm: 0, grip: 0.4, held: 0 },
  rightHand: { at: [0, 1.05, 0.24], elbow: [-0.6, -1, -0.3], palm: 0, grip: 0.4, held: 0 },
};
/** A hand on his chest, and a small bow over it. */
const BOWS: Pose = {
  leftFoot: { at: [0.07, 0.08], turn: 12, heel: 0, knee: [0.1, 0, 1] },
  rightFoot: { at: [-0.09, 0.02], turn: -16, heel: 0, knee: [-0.1, 0, 1] },
  hips: [0, 0.9, -0.05],
  pelvis: [0, 12, 0],
  chest: [0, 24, 0],
  head: [0, 28, 0],
  rightHand: { at: [0.04, 1.28, 0.24], elbow: [-1, -0.4, 0.1], palm: 10, grip: 0.1, held: 0 },
  leftHand: { fromShoulder: [0.09, -0.52, -0.04], palm: 0, grip: 0.2, held: 0 },
};
/** One fist up over her head, and the other hand on her hip. */
const FIST_UP: Pose = {
  ...FEET,
  hips: [0.03, 0.89, 0],
  pelvis: [6, -2, -3],
  chest: [4, -9, -5],
  head: [-10, -14, 0],
  rightHand: { at: [-0.24, 1.98, 0.08], elbow: [-1, 0, 0.4], palm: 0, grip: 1, held: 0.6 },
  leftHand: { at: [0.25, 1.03, -0.05], elbow: [1, 0.2, -0.7], palm: 10, grip: 0.1, held: 0 },
};

// ---------------------------------------------------------------- everybody's set

const jab: Told = {
  lands: { limb: LEFT, at: 10 },
  ...on(0.12, 12),
  poses: [
    { at: 0, pose: guard() },
    {
      at: 4,
      pose: { hips: [0, 0.79, 0], chest: [-30, 14, -5], leftFoot: { air: [0.01, 0.15, 0.24] } },
    },
    {
      at: 10,
      pose: {
        hips: [0, 0.77, 0.26],
        pelvis: [-56, 8, 0],
        chest: [-84, 18, -2],
        head: [-4, 12, 0],
        leftHand: { at: [0, 1.31, 1.1], elbow: [1, -0.55, 0], palm: 85, held: 1 },
        rightHand: { at: [-0.12, 1.29, 0.32] },
        leftFoot: { at: [-0.02, 0.45], turn: -12, heel: 0 },
      },
    },
    { at: 12, pose: {} },
    {
      at: 19,
      pose: {
        leftHand: { at: [0, 1.28, 0.6], palm: 40, held: 0 },
        rightFoot: { air: [0.12, 0.17, -0.36] },
      },
    },
    { at: 27, pose: guard(0.12) },
  ],
};
const cross: Told = {
  lands: { limb: RIGHT, at: 12 },
  ...on(0.22, 14),
  poses: [
    { at: 0, pose: guard() },
    {
      at: 5,
      pose: {
        hips: [0.01, 0.77, 0.02],
        pelvis: [-44, 4, -2],
        chest: [-52, 14, -8],
        leftFoot: { air: [0, 0.16, 0.28] },
      },
    },
    {
      at: 12,
      pose: {
        hips: [0, 0.73, 0.36],
        pelvis: [26, 12, 0],
        chest: [58, 24, 4],
        head: [-2, 12, 0],
        rightHand: { at: [0.02, 1.3, 1.22], elbow: [-1, -0.55, 0], palm: 85, held: 1 },
        leftHand: { at: [0.16, 1.28, 0.42] },
        leftFoot: { at: [0, 0.5], turn: -4, heel: 0 },
        rightFoot: { turn: -10, heel: 56, knee: [-0.2, 0, 1] },
      },
    },
    { at: 14, pose: {} },
    {
      at: 22,
      pose: {
        pelvis: [-12, 5, 0],
        chest: [-6, 14, -2],
        rightHand: { at: [-0.1, 1.28, 0.62], palm: 40, held: 0 },
        rightFoot: { air: [0.0, 0.18, -0.28], knee: [-0.7, 0, 0.8] },
      },
    },
    { at: 32, pose: guard(0.22) },
  ],
};
const hook = (z: number, at: number, over: number, end: number, heavy = 0): Told => ({
  lands: { limb: LEFT, at },
  ...on(z, over),
  poses: [
    { at: 0, pose: guard() },
    {
      at: Math.round(at * 0.45),
      pose: {
        hips: [0.04, 0.77 - heavy * 0.05, 0.02],
        pelvis: [-16, 8, 4],
        chest: [14 + heavy * 12, 15, 8],
        leftHand: { at: [0.36, 1.2, 0.3], elbow: [1, -0.5, -0.3], palm: 50 },
        leftFoot: { air: [0.03, 0.15, 0.2 + z] },
      },
    },
    {
      at,
      pose: {
        hips: [-0.03, 0.76, 0.18 + z],
        pelvis: [-80, 8, -4],
        chest: [-112, 14, -6],
        head: [-6, 10, -2],
        leftHand: { at: [-0.04, 1.33, 0.78 + z], elbow: [1, 0.05, 0], palm: 80, held: 1 },
        rightHand: { at: [-0.13, 1.3, 0.22 + z] },
        leftFoot: { at: [0, 0.3 + z], turn: -62, heel: 24, knee: [-0.5, 0, 1] },
      },
    },
    { at: at + 3, pose: { chest: [-116, 11, -6], leftHand: { at: [-0.22, 1.38, 0.52 + z] } } },
    {
      at: at + 12,
      pose: {
        hips: [0, 0.79, 0.05 + z],
        pelvis: [-52, 4, -2],
        chest: [-62, 13, -6],
        leftHand: { at: [-0.04, 1.26, 0.46 + z], elbow: [0.4, -1, 0], palm: 30, held: 0 },
        leftFoot: { turn: -30, heel: 8, knee: [0, 0, 1] },
        rightFoot: { air: [0.12, 0.17, -0.42 + z * 0.8] },
      },
    },
    { at: end, pose: guard(z) },
  ],
});
/** To the body, from the left: down first, and up from the floor. */
const bodyLeft: Told = {
  lands: { limb: LEFT, at: 13 },
  ...on(0.2, 16),
  poses: [
    { at: 0, pose: guard() },
    {
      at: 6,
      pose: {
        hips: [0.07, 0.66, 0.06],
        pelvis: [-14, 16, 6],
        chest: [6, 30, 12],
        head: [-4, 10, 2],
        leftHand: { at: [0.3, 0.94, 0.3], elbow: [0.7, -0.6, -0.5], palm: 0 },
        leftFoot: { air: [0.03, 0.14, 0.32] },
      },
    },
    {
      at: 13,
      pose: {
        hips: [0, 0.68, 0.22],
        pelvis: [-62, 14, -2],
        chest: [-80, 24, -4],
        leftHand: { at: [0, 1.02, 1.0], elbow: [0.9, -0.5, 0], palm: 40, held: 1 },
        rightHand: { at: [-0.12, 1.2, 0.36] },
        leftFoot: { at: [0.02, 0.46], turn: -30, heel: 10 },
      },
    },
    { at: 16, pose: {} },
    {
      at: 25,
      pose: {
        hips: [0, 0.75, 0.18],
        pelvis: [-44, 8, -2],
        chest: [-50, 19, -6],
        leftHand: { at: [-0.01, 1.16, 0.6], elbow: [0.3, -1, 0], held: 0 },
        rightFoot: { air: [0.12, 0.17, -0.28] },
      },
    },
    { at: 34, pose: guard(0.2) },
  ],
};
const uppercut = (
  z: number,
  at: number,
  over: number,
  end: number,
  from: (z?: number) => Pose = guard,
): Told => ({
  lands: { limb: RIGHT, at },
  ...on(z, over),
  poses: [
    { at: 0, pose: from() },
    {
      at: Math.round(at * 0.5),
      pose: {
        hips: [0.04, 0.58, 0.04],
        pelvis: [-46, 16, 2],
        chest: [-62, 32, 6],
        head: [-4, 8, 0],
        rightHand: { at: [-0.28, 0.8, 0.2], elbow: [-0.6, -0.5, -0.8], palm: -60 },
        leftFoot: { air: [0.02, 0.15, 0.28 + z * 0.6] },
      },
    },
    {
      at,
      pose: {
        hips: [0, 0.86, 0.22 + z],
        pelvis: [22, -2, 0],
        chest: [38, -8, 2],
        head: [0, -4, 0],
        rightHand: { at: [0.02, 1.52, 0.6 + z], elbow: [-0.2, -1, 0.35], palm: -75, held: 1 },
        leftHand: { at: [0.16, 1.24, 0.36 + z] },
        leftFoot: { at: [0, 0.32 + z], turn: -2, heel: 4 },
        rightFoot: { turn: -16, heel: 54, knee: [-0.2, 0, 1] },
      },
    },
    { at: at + 4, pose: { hips: [0, 0.88, 0.22 + z], rightHand: { at: [0.06, 1.68, 0.46 + z] } } },
    {
      at: at + 16,
      pose: {
        hips: [0, 0.82, 0.1 + z],
        pelvis: [-10, 2, 0],
        chest: [-4, 8, -2],
        rightHand: { at: [-0.1, 1.34, 0.4 + z], elbow: [-0.45, -1, -0.2], palm: 0, held: 0 },
        rightFoot: { air: [0.0, 0.18, -0.4 + z], knee: [-0.7, 0, 0.8] },
      },
    },
    { at: end, pose: guard(z) },
  ],
});
const elbow: Told = {
  lands: { limb: 'right elbow', at: 16 },
  ...on(0.5, 19),
  poses: [
    { at: 0, pose: guard() },
    {
      at: 7,
      pose: {
        hips: [0.02, 0.76, 0.08],
        pelvis: [-48, 6, 0],
        chest: [-66, 14, -4],
        rightHand: { at: [-0.3, 1.3, 0.2], elbow: [-1, 0.1, -0.5] },
        leftFoot: { air: [0, 0.2, 0.42] },
      },
    },
    {
      at: 16,
      pose: {
        hips: [0, 0.78, 0.6],
        pelvis: [40, 8, 0],
        chest: [74, 14, 0],
        head: [2, 10, 0],
        rightHand: { at: [0.16, 1.36, 0.86], elbow: [-0.1, 0.35, 1], palm: 90, held: 1 },
        leftHand: { at: [0.18, 1.26, 0.72] },
        leftFoot: { at: [0, 0.82], turn: 0, heel: 0 },
        rightFoot: { at: [0.02, -0.14], turn: -20, heel: 52, knee: [-0.2, 0, 1] },
      },
    },
    { at: 19, pose: {} },
    {
      at: 30,
      pose: {
        hips: [0, 0.79, 0.55],
        pelvis: [-10, 5, 0],
        chest: [0, 14, -3],
        rightHand: { at: [-0.12, 1.26, 0.78], elbow: [-0.45, -1, -0.2], palm: 30, held: 0 },
        rightFoot: { air: [0.06, 0.18, 0.04], knee: [-0.7, 0, 0.8] },
      },
    },
    { at: 41, pose: guard(0.5) },
  ],
};
/** Both feet off the mark, the fist from over the head down through whoever is there. */
const hammer = (z: number, at: number, over: number, end: number): Told => ({
  lands: { limb: RIGHT, at },
  ...on(z, over),
  poses: [
    { at: 0, pose: guard() },
    {
      at: Math.round(at * 0.5),
      pose: {
        hips: [0, 0.84, 0],
        pelvis: [-56, -6, 0],
        chest: [-84, -14, 4],
        head: [-4, 4, 0],
        rightHand: { at: [-0.32, 1.74, -0.04], elbow: [-1, 0.3, -0.3], palm: 0 },
        leftHand: { at: [0.08, 1.4, 0.46] },
        leftFoot: { air: [0, 0.34, 0.3], hang: 20 },
      },
    },
    {
      at: Math.round(at * 0.76),
      pose: {
        hips: [0, 0.82, 0.12 + z * 0.6],
        chest: [-50, 2, 2],
        rightHand: { at: [-0.2, 1.86, 0.3 + z * 0.5], elbow: [-0.8, 0.6, 0.2] },
        leftFoot: { at: [0.02, 0.36 + z], turn: -6, heel: 0 },
      },
    },
    {
      at,
      pose: {
        hips: [0, 0.66, 0.2 + z],
        pelvis: [16, 22, 0],
        chest: [32, 44, 0],
        head: [0, 12, 0],
        rightHand: { at: [0.02, 1.02, 0.96 + z], elbow: [-0.9, 0.3, 0], palm: 20, held: 1 },
        leftHand: { at: [0.2, 1.0, 0.3 + z] },
        rightFoot: { at: [0.02, -0.42 + z * 0.4], turn: -24, heel: 56, knee: [-0.3, 0, 1] },
      },
    },
    { at: at + 4, pose: { hips: [0, 0.64, 0.2 + z], rightHand: { at: [0.04, 0.86, 0.9 + z] } } },
    {
      at: at + 14,
      pose: {
        hips: [0, 0.76, 0.08 + z],
        pelvis: [-18, 10, 0],
        chest: [-12, 24, -4],
        rightHand: { at: [-0.12, 1.14, 0.4 + z], elbow: [-0.45, -1, -0.2], held: 0 },
        leftHand: { at: [0.02, 1.18, 0.42 + z] },
        rightFoot: { air: [0.05, 0.18, -0.36 + z], knee: [-0.7, 0, 0.8] },
      },
    },
    { at: end, pose: guard(z) },
  ],
});
const lowJab: Told = {
  lands: { limb: LEFT, at: 11 },
  poses: [
    { at: 0, pose: low() },
    { at: 4, pose: { chest: [-18, 30, 0], leftHand: { at: [0.06, 0.9, 0.36] } } },
    {
      at: 11,
      pose: {
        hips: [0, 0.5, 0.06],
        pelvis: [-46, 16, 0],
        chest: [-62, 30, -2],
        leftHand: { at: [0, 0.98, 0.86], elbow: [0.6, -1, 0], palm: 85, held: 1 },
      },
    },
    { at: 13, pose: {} },
    { at: 29, pose: low() },
  ],
};
const frontKick = (
  z: number,
  at: number,
  over: number,
  end: number,
  limb: 'left foot' | 'right foot',
  high = 1,
): Told => {
  const right = limb === 'right foot';
  const foot = right ? 'rightFoot' : 'leftFoot';
  const x = right ? -0.02 : 0.02;
  return {
    lands: { limb, at },
    ...on(z, over),
    poses: [
      { at: 0, pose: guard() },
      {
        at: Math.round(at * 0.55),
        pose: {
          hips: [0, 0.84, 0.02 + z * 0.5],
          pelvis: [right ? -6 : -16, -4, 0],
          chest: [right ? -18 : -14, 10, -4],
          [foot]: { air: [x * 3, 0.72, 0.34 + z * 0.5], knee: [x, 0.8, 1], hang: 10 },
          ...(right
            ? { leftFoot: { turn: 22, heel: 4 } }
            : { rightFoot: { turn: -60, heel: 6, knee: [-0.6, 0, 0.8] } }),
        },
      },
      {
        at,
        pose: {
          hips: [0, 0.85, 0.1 + z],
          pelvis: [right ? 22 : -34, -20, 0],
          chest: [right ? 8 : -26, -4, -2],
          head: [0, 8, 0],
          [foot]: { air: [x, high, 0.98 + z], knee: [x, 0.7, 1], hang: -12 },
          leftHand: { at: [0.12, 1.16, 0.3 + z] },
          rightHand: { at: [-0.2, 1.14, 0.16 + z] },
        },
      },
      { at: at + 3, pose: {} },
      {
        at: at + 10,
        pose: {
          hips: [0, 0.83, 0.04 + z],
          pelvis: [right ? -4 : -22, -4, 0],
          chest: [-22, 8, -4],
          [foot]: { air: [x * 3, 0.6, 0.36 + z], knee: [x, 0.7, 1], hang: 10 },
        },
      },
      { at: end, pose: guard(z) },
    ],
  };
};
/** Round and over, off a standing foot that turns under it. */
const roundKick: Told = {
  lands: { limb: 'right foot', at: 17 },
  ...on(0.15, 20),
  poses: [
    { at: 0, pose: guard() },
    {
      at: 9,
      pose: {
        hips: [0.02, 0.84, 0.04],
        pelvis: [10, -2, -10],
        chest: [-8, 8, -14],
        leftFoot: { turn: 46, heel: 10, knee: [0.6, 0, 0.8] },
        rightFoot: { air: [-0.3, 0.74, 0.16], knee: [-0.6, 0.5, 0.8], hang: 30 },
        leftHand: { at: [0.1, 1.26, 0.4] },
      },
    },
    {
      at: 17,
      pose: {
        hips: [0.04, 0.86, 0.06],
        pelvis: [92, -10, -30],
        chest: [58, -4, -26],
        head: [0, 6, -10],
        leftFoot: { turn: 92, heel: 12, knee: [1, 0, 0.2] },
        rightFoot: { air: [0, 1.4, 0.92], knee: [0.5, 0.5, 0.7], hang: 34 },
        rightHand: { at: [-0.34, 0.98, -0.1], elbow: [-1, -0.4, -0.4] },
        leftHand: { at: [0.2, 1.3, 0.24] },
      },
    },
    { at: 20, pose: { pelvis: [100, -10, -28], rightFoot: { air: [0.14, 1.36, 0.9] } } },
    {
      at: 30,
      pose: {
        hips: [0.02, 0.84, 0.08],
        pelvis: [26, 0, -10],
        chest: [4, 8, -12],
        leftFoot: { turn: 30, heel: 8, knee: [0.4, 0, 1] },
        rightFoot: { air: [-0.2, 0.62, 0.22], knee: [-0.4, 0.4, 0.9] },
        rightHand: { at: [-0.2, 1.18, 0.24], elbow: [-0.45, -1, -0.3] },
      },
    },
    { at: 45, pose: guard(0.15) },
  ],
};
const sideKick: Told = {
  lands: { limb: 'left foot', at: 19 },
  ...on(0.4, 23),
  poses: [
    { at: 0, pose: guard() },
    {
      at: 7,
      pose: {
        hips: [0, 0.8, 0.16],
        pelvis: [-60, 2, 0],
        chest: [-56, 10, -4],
        rightFoot: { air: [-0.04, 0.16, -0.06], knee: [-0.9, 0, 0.4] },
      },
    },
    {
      at: 12,
      pose: {
        hips: [0, 0.85, 0.3],
        pelvis: [-88, 0, 12],
        chest: [-76, 4, 10],
        rightFoot: { at: [-0.04, 0.1], turn: -120, heel: 4, knee: [-1, 0, -0.2] },
        leftFoot: { air: [0.04, 0.8, 0.5], knee: [0.4, 0.7, 0.5], hang: 4 },
      },
    },
    {
      at: 19,
      pose: {
        hips: [0, 0.86, 0.34],
        pelvis: [-100, 2, 34],
        chest: [-92, 2, 30],
        head: [-8, 6, 12],
        leftFoot: { air: [0.02, 1.08, 1.3], knee: [0.7, 0.6, 0.1], hang: -6 },
        leftHand: { at: [0.1, 1.2, 0.5] },
        rightHand: { at: [-0.16, 1.2, 0.06] },
      },
    },
    { at: 23, pose: {} },
    {
      at: 32,
      pose: {
        hips: [0, 0.83, 0.36],
        pelvis: [-72, 2, 8],
        chest: [-64, 8, 4],
        leftFoot: { air: [0.04, 0.62, 0.66], knee: [0.3, 0.5, 0.8] },
        rightFoot: { turn: -90 },
      },
    },
    { at: 47, pose: guard(0.4) },
  ],
};
/** Both hands take hold and bring them down onto it. */
const knee = (z: number, at: number, over: number, end: number): Told => ({
  lands: { limb: 'right knee', at },
  ...on(z, over),
  poses: [
    { at: 0, pose: guard() },
    {
      at: Math.round(at * 0.45),
      pose: {
        hips: [0, 0.78, 0.1 + z * 0.4],
        chest: [-20, 8, 0],
        leftHand: { at: [0.16, 1.46, 0.6 + z * 0.4], palm: 60, grip: 0.5 },
        rightHand: { at: [-0.14, 1.48, 0.6 + z * 0.4], palm: 60, grip: 0.5 },
        leftFoot: { air: [0.03, 0.17, 0.16 + z] },
      },
    },
    {
      at: Math.round(at * 0.7),
      pose: {
        hips: [0, 0.82, 0.14 + z * 0.8],
        leftFoot: { at: [0.04, 0.2 + z], turn: 14, heel: 4 },
        rightFoot: { air: [-0.12, 0.42, -0.1 + z * 0.8], knee: [-0.1, 0.3, 1], hang: 60 },
      },
    },
    {
      at,
      pose: {
        hips: [0, 0.9, 0.3 + z],
        pelvis: [26, -18, 0],
        chest: [10, -8, 0],
        head: [0, 12, 0],
        leftHand: { at: [0.16, 1.14, 0.5 + z], elbow: [0.8, -0.6, -0.2], held: 1 },
        rightHand: { at: [-0.16, 1.14, 0.48 + z], elbow: [-0.8, -0.6, -0.2], held: 1 },
        leftFoot: { turn: 20, heel: 34 },
        rightFoot: { air: [-0.06, 0.62, 0.5 + z], knee: [0, 1, 0.5], hang: 60 },
      },
    },
    { at: at + 3, pose: {} },
    {
      at: at + 12,
      pose: {
        hips: [0, 0.82, 0.12 + z],
        pelvis: [-16, 0, 0],
        chest: [-18, 10, -3],
        leftHand: { at: [0, 1.24, 0.46 + z], elbow: [0.15, -1, 0], grip: 1, held: 0, palm: 20 },
        rightHand: {
          at: [-0.16, 1.22, 0.3 + z],
          elbow: [-0.45, -1, -0.3],
          grip: 1,
          held: 0,
          palm: 20,
        },
        leftFoot: { turn: 0, heel: 6 },
        rightFoot: { air: [-0.02, 0.36, -0.08 + z], knee: [-0.5, 0.2, 1], hang: 40 },
      },
    },
    { at: end, pose: guard(z) },
  ],
});
const lowKick = (from: (z?: number) => Pose, heavy: boolean): Told => ({
  lands: { limb: 'left foot', at: heavy ? 17 : 16 },
  ...(heavy ? {} : on(0.1, 19)),
  poses: [
    { at: 0, pose: from() },
    {
      at: 8,
      pose: {
        hips: [-0.02, 0.76, -0.04],
        pelvis: [-10, 4, 6],
        chest: [-18, 16, 4],
        leftFoot: { air: [0.24, 0.34, 0.1], knee: [0.8, 0.2, 0.8], hang: 20 },
        rightFoot: { turn: -84, heel: 4 },
      },
    },
    {
      at: heavy ? 17 : 16,
      pose: {
        hips: [0, 0.76, 0.02],
        pelvis: [-76, -4, 12],
        chest: [-54, 12, 6],
        leftFoot: { air: [-0.02, 0.32, 0.94], knee: [-0.5, 0.2, 0.8], hang: 22 },
        rightFoot: { turn: -124, heel: 8, knee: [-1, 0, -0.1] },
        rightHand: { at: [-0.16, 1.2, 0.22] },
        leftHand: { at: [0.22, 1.04, 0.12], elbow: [0.8, -0.6, -0.4] },
      },
    },
    { at: heavy ? 20 : 19, pose: { leftFoot: { air: [-0.12, 0.3, 0.82] } } },
    { at: heavy ? 42 : 41, pose: from(heavy ? 0 : 0.1) },
  ],
});
/** Down onto a hand, and the leg all the way round along the floor. */
const sweep = (from: (z?: number) => Pose): Told => ({
  lands: { limb: 'right foot', at: 21 },
  ...on(0.1, 25),
  poses: [
    { at: 0, pose: from() },
    {
      at: 11,
      pose: {
        hips: [0.06, 0.44, 0.02],
        pelvis: [-10, 14, 10],
        chest: [-30, 34, 14],
        leftFoot: { turn: 30, heel: 40, knee: [0.6, 0, 0.8] },
        rightFoot: { air: [-0.36, 0.2, -0.14], knee: [-0.8, 0.3, 0.5], hang: 10 },
        leftHand: { at: [0.28, 0.66, 0.36], elbow: [0.8, -0.2, -0.3], grip: 0.2, palm: 60 },
      },
    },
    {
      at: 21,
      pose: {
        hips: [0.08, 0.4, 0.04],
        pelvis: [72, 10, -6],
        chest: [40, 30, 10],
        head: [0, 4, 0],
        leftFoot: { turn: 70, heel: 46, knee: [0.9, 0, 0.4] },
        rightFoot: { air: [-0.04, 0.12, 0.86], knee: [0.2, 0.9, 0.5], hang: 10 },
        leftHand: { at: [0.46, 0.28, 0.12], held: 1 },
        rightHand: { at: [-0.2, 0.86, 0.1], elbow: [-0.9, -0.4, -0.3] },
      },
    },
    { at: 25, pose: { pelvis: [100, 10, -6], rightFoot: { air: [0.34, 0.12, 0.76] } } },
    /* And home by the front of the one it stands on. */
    {
      at: 33,
      pose: {
        hips: [0.05, 0.48, 0.05],
        pelvis: [46, 12, -2],
        rightFoot: { air: [-0.16, 0.2, 0.56], knee: [-0.3, 0.6, 0.8] },
      },
    },
    {
      at: 42,
      pose: {
        hips: [0.02, 0.56, 0.06],
        pelvis: [0, 14, 0],
        chest: [-10, 26, 0],
        leftFoot: { turn: 10, heel: 14, knee: [0.2, 0, 1] },
        rightFoot: { air: [-0.16, 0.2, -0.1], knee: [-0.6, 0.2, 0.9] },
        leftHand: { at: [0.06, 0.96, 0.42], elbow: [0.2, -1, 0], grip: 1, held: 0, palm: 20 },
        rightHand: { at: [-0.14, 0.98, 0.28], elbow: [-0.5, -1, -0.2] },
      },
    },
    { at: 59, pose: from(0.1) },
  ],
});
/** Back to them and round: the body turns first, and the heel comes after it. */
const spinKick: Told = {
  lands: { limb: 'right foot', at: 26 },
  ...on(0.5, 30),
  poses: [
    { at: 0, pose: guard() },
    {
      at: 9,
      pose: {
        hips: [0, 0.77, 0.1],
        pelvis: [-100, 6, 0],
        chest: [-130, 12, 0],
        leftFoot: { air: [0.02, 0.17, 0.4], knee: [-0.5, 0, 1] },
      },
    },
    {
      at: 14,
      pose: {
        hips: [0, 0.78, 0.26],
        pelvis: [-150, 6, 0],
        chest: [-176, 10, 0],
        head: [-110, 8, 0],
        leftFoot: { at: [0, 0.48], turn: -130, heel: 10, knee: [-0.9, 0, -0.4] },
        rightFoot: { air: [0.1, 0.26, 0.02], knee: [-0.2, 0.2, -1], hang: 20 },
        leftHand: { at: [-0.16, 1.22, 0.3] },
        rightHand: { at: [0.1, 1.2, 0.1] },
      },
    },
    {
      at: 20,
      pose: {
        hips: [0, 0.84, 0.4],
        pelvis: [-214, 4, 0],
        chest: [-222, 8, 0],
        head: [-240, 6, 0],
        leftFoot: { turn: -200, heel: 14, knee: [0.2, 0, -1] },
        rightFoot: { air: [0.22, 0.74, 0.34], knee: [0.8, 0.6, 0.1] },
      },
    },
    {
      at: 26,
      pose: {
        hips: [0, 0.86, 0.46],
        pelvis: [-262, 4, -32],
        chest: [-270, 4, -28],
        head: [-352, 6, -8],
        leftFoot: { turn: -236, heel: 10, knee: [1, 0, -0.4] },
        rightFoot: { air: [0, 1.32, 1.24], knee: [0.6, 0.6, 0.4], hang: 0 },
        leftHand: { at: [0.1, 1.28, 0.5] },
        rightHand: { at: [-0.2, 1.16, 0.4] },
      },
    },
    {
      at: 30,
      pose: {
        pelvis: [-286, 4, -28],
        chest: [-290, 4, -24],
        head: [-358, 6, -6],
        rightFoot: { air: [-0.26, 1.22, 1.16] },
      },
    },
    {
      at: 42,
      pose: {
        hips: [0, 0.82, 0.5],
        pelvis: [-370, 4, 0],
        chest: [-380, 12, -4],
        head: [-362, 10, -4],
        leftFoot: { turn: -330, heel: 14, knee: [0.2, 0, 1] },
        rightFoot: { air: [-0.16, 0.34, 0.2], knee: [-0.7, 0.2, 0.7] },
      },
    },
    {
      at: 58,
      pose: {
        ...guard(0.5),
        pelvis: [-398, 3, -2],
        chest: [-400, 15, -8],
        head: [-363, 11, -6],
        leftFoot: { at: [-0.03, 0.79], turn: -377, heel: 5, knee: [0, 0, 1] },
        rightFoot: { at: [0.05, 0.08], turn: -436, heel: 29, knee: [-0.85, 0, 0.5] },
      },
    },
  ],
};
/** In the air from its first frames to its last: the fight itself lifts whoever does it. */
const flying = (at: number, end: number, from: Pose, back: Pose): Told => ({
  lands: { limb: 'right foot', at },
  poses: [
    { at: 0, pose: from },
    {
      at: Math.max(3, Math.round(at * 0.5)),
      pose: {
        hips: [0, 0.9, 0.02],
        pelvis: [-10, 2, 0],
        chest: [-16, 12, 0],
        leftFoot: { air: [0.06, 0.5, 0.16], knee: [0, 0.8, 1], hang: 40 },
        rightFoot: { air: [-0.1, 0.5, 0.06], knee: [-0.2, 0.7, 1], hang: 30 },
        leftHand: { at: [0.16, 1.28, 0.34] },
        rightHand: { at: [-0.24, 1.24, 0.16] },
      },
    },
    {
      at,
      pose: {
        hips: [0, 0.9, 0.06],
        pelvis: [44, -16, -10],
        chest: [22, 2, -8],
        head: [0, 8, 0],
        leftFoot: { air: [0.08, 0.52, -0.02], knee: [0.5, 0.6, 0.8], hang: 50 },
        rightFoot: { air: [0, 0.98, 0.94], knee: [0.2, 0.8, 0.7], hang: -8 },
        leftHand: { at: [0.28, 1.2, 0.2], elbow: [0.8, -0.6, -0.4] },
        rightHand: { at: [-0.3, 1.06, -0.02], elbow: [-0.9, -0.5, -0.4] },
      },
    },
    { at: at + 6, pose: {} },
    { at: end, pose: back },
  ],
});
const grab = (z: number, at: number, over: number, end: number): Told => ({
  lands: { limb: RIGHT, at },
  ...on(z, over),
  poses: [
    { at: 0, pose: guard() },
    {
      at: 5,
      pose: {
        hips: [0, 0.76, 0.06],
        chest: [-24, 14, 0],
        leftHand: { at: [0.2, 1.24, 0.5], grip: 0, palm: 60 },
        rightHand: { at: [-0.22, 1.24, 0.4], grip: 0, palm: 60 },
        leftFoot: { air: [0, 0.16, 0.3 + z * 0.5] },
      },
    },
    {
      at,
      pose: {
        hips: [0, 0.77, 0.16 + z],
        pelvis: [-14, 10, 0],
        chest: [-4, 20, 0],
        head: [0, 12, 0],
        leftHand: { at: [0.16, 1.32, 0.72 + z], elbow: [0.8, -0.7, 0], grip: 0.8, held: 1 },
        rightHand: { at: [-0.16, 1.32, 0.72 + z], elbow: [-0.8, -0.7, 0], grip: 0.8, held: 1 },
        leftFoot: { at: [0.02, 0.36 + z], turn: -6, heel: 0 },
        rightFoot: { turn: -46, heel: 40, knee: [-0.6, 0, 0.8] },
      },
    },
    { at: at + 2, pose: {} },
    {
      at: at + 12,
      pose: {
        hips: [0, 0.78, 0.08 + z],
        pelvis: [-28, 6, 0],
        chest: [-26, 16, -4],
        leftHand: { at: [0.02, 1.24, 0.48 + z], elbow: [0.2, -1, 0], palm: 20, grip: 1, held: 0 },
        rightHand: {
          at: [-0.16, 1.23, 0.34 + z],
          elbow: [-0.45, -1, -0.3],
          palm: 20,
          grip: 1,
          held: 0,
        },
        rightFoot: { air: [0.06, 0.17, -0.34 + z] },
      },
    },
    { at: end, pose: guard(z) },
  ],
});

/** By the id each is kept under in the game. Frames are the moves' own, so nothing is stretched. */
export const MOVEMENTS: Readonly<Record<string, Told>> = {
  jab,
  cross,
  hook: hook(0.2, 15, 18, 38),
  body: bodyLeft,
  uppercut: uppercut(0.25, 15, 18, 46),
  elbow,
  hammer: hammer(0.35, 24, 27, 51),
  'low-jab': lowJab,
  rising: uppercut(0.25, 14, 17, 47, low),
  'front-kick': frontKick(0.1, 15, 18, 40, 'left foot'),
  'round-kick': roundKick,
  'side-kick': sideKick,
  knee: knee(0.5, 17, 20, 42),
  'low-kick': lowKick(guard, false),
  'low-kick-crouched': lowKick(low, false),
  sweep: sweep(guard),
  /* Nobody who was recorded sweeps from so low: left to them, the leg goes under the one that stands. */
  'sweep-crouched': { ...sweep(low), natural: 0.5 },
  'spin-kick': spinKick,
  'flying-kick': flying(20, 52, guard(), guard()),
  'air-kick': flying(
    8,
    34,
    {
      hips: [0, 0.92, 0],
      leftFoot: { air: [0.08, 0.3, 0], hang: 50 },
      rightFoot: { air: [-0.08, 0.3, -0.04], hang: 50 },
      leftHand: { at: [0.2, 1.2, 0.3], grip: 1 },
      rightHand: { at: [-0.2, 1.2, 0.26], grip: 1 },
    },
    guard(),
  ),
  throw: grab(0.25, 12, 14, 40),
  /* Oso's own: the same blows with more behind them, and later. */
  'heavy-jab': {
    ...jab,
    lands: { limb: LEFT, at: 11 },
    carried: { ahead: 0, over: 14 },
    poses: [
      { at: 0, pose: guard() },
      {
        at: 5,
        pose: {
          hips: [0, 0.78, -0.03],
          chest: [-20, 14, -2],
          leftHand: { at: [0.06, 1.24, 0.34] },
        },
      },
      {
        at: 11,
        pose: {
          hips: [0, 0.76, 0.16],
          pelvis: [-60, 9, 0],
          chest: [-92, 20, -2],
          leftHand: { at: [0, 1.31, 1.02], elbow: [1, -0.55, 0], palm: 85, held: 1 },
          rightHand: { at: [-0.14, 1.28, 0.26] },
        },
      },
      { at: 14, pose: {} },
      { at: 30, pose: guard() },
    ],
  },
  'heavy-hook': hook(0.3, 16, 19, 40, 1),
  'heavy-body': {
    lands: { limb: RIGHT, at: 14 },
    ...on(0.3, 17),
    poses: [
      { at: 0, pose: guard() },
      {
        at: 7,
        pose: {
          hips: [0.04, 0.64, 0.06],
          pelvis: [-50, 16, 2],
          chest: [-66, 30, 6],
          head: [-4, 10, 0],
          rightHand: { at: [-0.32, 0.98, 0.12], elbow: [-0.7, -0.4, -0.8] },
          leftFoot: { air: [0.02, 0.16, 0.42] },
        },
      },
      {
        at: 14,
        pose: {
          hips: [0, 0.66, 0.34],
          pelvis: [20, 18, 0],
          chest: [40, 32, 0],
          head: [0, 12, 0],
          rightHand: { at: [0, 1.0, 1.16], elbow: [-0.9, -0.5, 0], palm: 60, held: 1 },
          leftHand: { at: [0.16, 1.16, 0.56] },
          leftFoot: { at: [0, 0.6], turn: -2, heel: 0 },
          rightFoot: { turn: -18, heel: 52, knee: [-0.3, 0, 1] },
        },
      },
      { at: 17, pose: {} },
      {
        at: 27,
        pose: {
          hips: [0, 0.75, 0.3],
          pelvis: [-14, 8, 0],
          chest: [-10, 20, -3],
          rightHand: { at: [-0.13, 1.14, 0.64], elbow: [-0.45, -1, -0.2], palm: 30, held: 0 },
          rightFoot: { air: [0.02, 0.18, -0.18], knee: [-0.7, 0, 0.8] },
        },
      },
      { at: 37, pose: guard(0.3) },
    ],
  },
  'heavy-uppercut': uppercut(0.3, 17, 20, 51),
  'heavy-hammer': hammer(0.5, 25, 28, 53),
  'shin-kick': lowKick(guard, true),
  boot: frontKick(0.2, 18, 21, 46, 'right foot', 1.04),
  'heavy-knee': knee(0.6, 18, 21, 44),
  'heavy-throw': grab(0.3, 12, 14, 41),
  /* And what each of the four does with a round that is theirs. */
  'wins-hips': wins(
    HANDS_ON_HIPS,
    { hips: [-0.045, 0.892, 0], chest: [-3, -5, -4], head: [16, -7, 3] },
    [
      { hand: 'left', on: 'hip', from: 32, to: 176, fingers: [-0.45, -0.75, 0.5] },
      { hand: 'right', on: 'hip', from: 32, to: 176, fingers: [0.45, -0.75, 0.5] },
    ],
  ),
  'wins-crossed': wins(
    ARMS_CROSSED,
    { hips: [0, 0.872, 0], chest: [0, -6, 0], head: [4, 10, 0] },
    [
      { hand: 'right', on: 'arm', from: 44, to: 176 },
      { hand: 'left', on: 'arm', from: 44, to: 176 },
    ],
    42,
  ),
  'wins-bow': wins(BOWS, { hips: [0, 0.9, -0.05], chest: [0, 22, 0], head: [0, 20, 0] }, [
    { hand: 'right', on: 'chest', from: 34, to: 176, fingers: [1, 0.25, 0] },
  ]),
  'wins-fist': wins(FIST_UP, { hips: [0.03, 0.892, 0], chest: [4, -11, -5], head: [-12, -12, 0] }, [
    { hand: 'left', on: 'hip', from: 32, to: 176, fingers: [-0.45, -0.75, 0.5] },
  ]),
};
