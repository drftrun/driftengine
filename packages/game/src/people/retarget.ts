/**
 * One body's pose on another's: the library's motions on a character somebody brought, and their clips on a made person.
 *
 * **What is carried is how far each joint has turned from how its body was built, and never the turn itself**, because two
 * tools that build the same arm turn its bone's axes differently. The bodies were also built in different stances, one with
 * its arms straight out and another with them half down, so each limb is first laid along ours and then turned. How long the
 * bones are stays theirs: the ground is found again for their legs, so nobody floats or sinks.
 */
import type { Pose } from '@driftengine/animation';
import type { Joint } from '@driftengine/drft';
import { nameJoints } from './human.ts';
import type { Finger, Named } from './human.ts';
import type { Placed } from './posture.ts';
import { ARM_OUT, JOINTS, LEG_OUT, PARENT, indexOf } from './rig.ts';
import type { JointName, Point, Rig } from './rig.ts';

type Q = [number, number, number, number];
type V = [number, number, number];

const times = (a: ArrayLike<number>, b: ArrayLike<number>): Q => {
  const [ax, ay, az, aw] = [a[0] as number, a[1] as number, a[2] as number, a[3] as number];
  const [bx, by, bz, bw] = [b[0] as number, b[1] as number, b[2] as number, b[3] as number];
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
};
export const back = (q: ArrayLike<number>): Q => [
  -(q[0] as number),
  -(q[1] as number),
  -(q[2] as number),
  q[3] as number,
];
export const by = (q: ArrayLike<number>, v: ArrayLike<number>): V => {
  const r = times(times(q, [v[0] as number, v[1] as number, v[2] as number, 0]), back(q));
  return [r[0], r[1], r[2]];
};
export const less = (a: ArrayLike<number>, b: ArrayLike<number>): V => [
  (a[0] as number) - (b[0] as number),
  (a[1] as number) - (b[1] as number),
  (a[2] as number) - (b[2] as number),
];
const long = (a: V): number => Math.hypot(...a);
export const unit = (a: V): V => {
  const l = long(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normal = (q: Q): Q => {
  const l = Math.hypot(...q) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};
/** The least turn from one way to another. */
const between = (a: V, b: V): Q => {
  const [x, y] = [unit(a), unit(b)];
  const d = x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  if (d < -0.9999) return [0, 0, 1, 0];
  return normal([...cross(x, y), 1 + d]);
};
/** The turn whose columns are three ways at right angles. */
function turnOf(m: ArrayLike<number>, at = 0): Q {
  const col = (i: number): V =>
    unit([m[at + i * 4] as number, m[at + i * 4 + 1] as number, m[at + i * 4 + 2] as number]);
  const [x, y, z] = [col(0), col(1), col(2)];
  const trace = x[0] + y[1] + z[2];
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2;
    return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4];
  }
  if (x[0] > y[1] && x[0] > z[2]) {
    const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2;
    return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s];
  }
  if (y[1] > z[2]) {
    const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2;
    return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s];
  }
  const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2;
  return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
}

export function inverted(m: ArrayLike<number>, at = 0): Float64Array {
  const a = (r: number, c: number): number => m[at + c * 4 + r] as number;
  const out = new Float64Array(16);
  const [a00, a01, a02, a10, a11, a12, a20, a21, a22] = [
    a(0, 0),
    a(0, 1),
    a(0, 2),
    a(1, 0),
    a(1, 1),
    a(1, 2),
    a(2, 0),
    a(2, 1),
    a(2, 2),
  ];
  const [b0, b1, b2] = [a11 * a22 - a12 * a21, a12 * a20 - a10 * a22, a10 * a21 - a11 * a20];
  const d = a00 * b0 + a01 * b1 + a02 * b2 || 1;
  const n = [
    b0,
    a02 * a21 - a01 * a22,
    a01 * a12 - a02 * a11,
    b1,
    a00 * a22 - a02 * a20,
    a02 * a10 - a00 * a12,
    b2,
    a01 * a20 - a00 * a21,
    a00 * a11 - a01 * a10,
  ];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) out[c * 4 + r] = (n[r * 3 + c] as number) / d;
    out[12 + r] =
      -(
        (n[r * 3] as number) * a(0, 3) +
        (n[r * 3 + 1] as number) * a(1, 3) +
        (n[r * 3 + 2] as number) * a(2, 3)
      ) / d;
  }
  out[15] = 1;
  return out;
}
const through = (m: ArrayLike<number>, v: V): V => [
  (m[0] as number) * v[0] + (m[4] as number) * v[1] + (m[8] as number) * v[2] + (m[12] as number),
  (m[1] as number) * v[0] + (m[5] as number) * v[1] + (m[9] as number) * v[2] + (m[13] as number),
  (m[2] as number) * v[0] + (m[6] as number) * v[1] + (m[10] as number) * v[2] + (m[14] as number),
];

/** A skeleton that was understood: everything about how it was built that a pose needs, worked out once. */
export interface Human {
  /** Their body as one of ours: their bones' lengths in our stance, in their own units. */
  readonly rig: Rig;
  readonly named: Named;
  /** From the way their model faces to the way ours does. */
  readonly frame: Q;
  /** How far round they face from ours, in degrees: what a model's `turn` has to undo. */
  readonly faces: number;
  readonly joints: readonly Joint[];
  /** How each of theirs was turned as it was built, in their model's space. */
  readonly bind: readonly Q[];
  readonly rest: Pose;
  /** What lays each of their limbs along ours. */
  readonly align: readonly Q[];
  /** Which of ours each of theirs is, or -1. */
  readonly ours: Int16Array;
  readonly finger: readonly (Finger | undefined)[];
  readonly origin: V;
  readonly above: Float64Array;
}

/** A body is built standing along an axis, with its head a little before its hips: the axis is up, and not the line. */
function upright(way: V): V {
  const k = way.map(Math.abs).indexOf(Math.max(...way.map(Math.abs)));
  const along: V = [0, 0, 0];
  along[k] = Math.sign(way[k] as number) || 1;
  return (way[k] as number) ** 2 > 0.8 * (way[0] ** 2 + way[1] ** 2 + way[2] ** 2)
    ? along
    : unit(way);
}

/** In our body, how high the head's joint is for somebody one tall. */
const HEAD_AT = 0.895;

/**
 * Understand a skeleton, or say what it is short of. `ground` is where its model's feet stand, where that is known.
 */
export function understand(
  joints: readonly Joint[],
  inverseBind: ArrayLike<number>,
  ground?: number,
): Human | { readonly missing: readonly JointName[] } {
  const named = nameJoints(joints);
  if (named.missing.length > 0) return { missing: named.missing };
  const world = joints.map((_, i) => inverted(inverseBind, i * 16));
  const at = (joint: number): V => {
    const m = world[joint] as Float64Array;
    return [m[12] as number, m[13] as number, m[14] as number];
  };
  const theirs = (name: JointName): number => named.theirs[indexOf(name)] as number;
  const bind = world.map((one) => turnOf(one));

  /* Which way they face: up is from the hips to the head, and their left is the side their left leg is on. */
  const up = upright(less(at(theirs('head')), at(theirs('hips'))));
  const aside = less(at(theirs('leftUpperLeg')), at(theirs('rightUpperLeg')));
  const ahead = unit(cross(aside, up));
  const side = cross(up, ahead);
  const frame = back(turnOf([...side, 0, ...up, 0, ...ahead, 0]));
  const forward = by(back(frame), [0, 0, 1]);

  const feet = Math.min(
    ...(['leftFoot', 'rightFoot'] as const).map((name) => by(frame, at(theirs(name)))[1]),
  );
  const headAt = by(frame, at(theirs('head')))[1];
  const floor = ground ?? feet - ((headAt - feet) / (HEAD_AT - 0.042)) * 0.042;
  const tall = (headAt - floor) / HEAD_AT;
  const hipsAt = at(theirs('hips'));
  const level = by(frame, hipsAt);
  const origin = by(back(frame), [level[0], floor, level[2]]);
  const placeOf = (joint: number): V => by(frame, less(at(joint), origin));

  const places: Point[] = [];
  const set = (name: JointName, place: V): V => {
    places[indexOf(name)] = place;
    return place;
  };
  const mean = (a: V, b: V, t: number): V => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
  const known = (name: JointName, otherwise: () => V): V =>
    set(name, theirs(name) === -1 ? otherwise() : placeOf(theirs(name)));
  const hips = known('hips', () => [0, tall * 0.5, 0]);
  const headPlace = known('head', () => [0, headAt, 0]);
  const chest = known('chest', () => mean(hips, headPlace, 0.45));
  known('spine', () => mean(hips, chest, 0.4));
  const neck = known('neck', () => mean(chest, headPlace, 0.74));
  const align: Q[] = JOINTS.map(() => [0, 0, 0, 1]);
  const RAD = Math.PI / 180;
  for (const [sign, name] of [
    [1, 'left'],
    [-1, 'right'],
  ] as const) {
    const lay = (
      joint: JointName,
      child: JointName | null,
      way: V,
      start: V,
      length: number,
    ): V => {
      const next = child === null ? -1 : theirs(child);
      const here = theirs(joint);
      if (here !== -1 && next !== -1) {
        const theirWay = less(placeOf(next), placeOf(here));
        align[indexOf(joint)] = between(theirWay, way);
        length = long(theirWay);
      }
      return [start[0] + way[0] * length, start[1] + way[1] * length, start[2] + way[2] * length];
    };
    const upper = known(`${name}UpperArm`, () => neck);
    known(`${name}Shoulder`, () => mean(neck, upper, 0.2));
    const arm: V = [sign * Math.sin(ARM_OUT * RAD), -Math.cos(ARM_OUT * RAD), 0];
    const elbow = set(`${name}LowerArm`, lay(`${name}UpperArm`, `${name}LowerArm`, arm, upper, 0));
    const wrist = set(`${name}Hand`, lay(`${name}LowerArm`, `${name}Hand`, arm, elbow, 0));
    const middle =
      named.fingers.find(
        (one) =>
          one.side === name &&
          one.along === 1 &&
          !one.thumb &&
          /mid/i.test((joints[one.joint] as Joint).name),
      ) ?? named.fingers.find((one) => one.side === name && one.along === 1 && !one.thumb);
    align[indexOf(`${name}Hand`)] =
      middle === undefined
        ? (align[indexOf(`${name}LowerArm`)] as Q)
        : between(less(placeOf(middle.joint), placeOf(theirs(`${name}Hand`))), arm);
    align[indexOf(`${name}Fingers`)] = align[indexOf(`${name}Hand`)] as Q;
    set(`${name}Fingers`, [
      wrist[0] + arm[0] * 0.05 * tall,
      wrist[1] + arm[1] * 0.05 * tall,
      wrist[2],
    ]);

    const leg: V = [sign * Math.sin(LEG_OUT * RAD), -Math.cos(LEG_OUT * RAD), 0];
    const hip = known(`${name}UpperLeg`, () => hips);
    const knee = set(`${name}LowerLeg`, lay(`${name}UpperLeg`, `${name}LowerLeg`, leg, hip, 0));
    const ankle = set(`${name}Foot`, lay(`${name}LowerLeg`, `${name}Foot`, leg, knee, 0));
    const toe = theirs(`${name}Toe`);
    const foot = toe === -1 ? ([0, 0, 1] as V) : less(placeOf(toe), placeOf(theirs(`${name}Foot`)));
    /* A foot is flat as it was built, whatever way its bone points, so only which way it goes over the ground is ours. */
    align[indexOf(`${name}Foot`)] = between([foot[0], 0, foot[2]], [0, 0, 1]);
    align[indexOf(`${name}Toe`)] = align[indexOf(`${name}Foot`)] as Q;
    set(`${name}Toe`, [ankle[0], ankle[1] + foot[1], ankle[2] + Math.hypot(foot[0], foot[2])]);
  }

  const sole = placeOf(theirs('leftFoot'))[1];
  const ball = long(less(places[indexOf('leftToe')] as V, places[indexOf('leftFoot')] as V));
  const rig: Rig = {
    at: places,
    proportions: { height: tall, shoulders: 1, hips: 1, legs: 1, arms: 1, head: 1 },
    unit: tall,
    inverseBind: new Float32Array(JOINTS.length * 16),
    foot: { sole, ball, tip: ball * 0.55, heel: ball * 0.42 },
  };

  const ours = new Int16Array(joints.length).fill(-1);
  for (const [j, one] of named.theirs.entries()) if (one !== -1) ours[one] = j;
  const finger: (Finger | undefined)[] = joints.map(() => undefined);
  for (const one of named.fingers) finger[one.joint] = one;
  const rest = restOf(joints, inverseBind);
  const above = (joints[theirs('hips')] as Joint).parent;
  return {
    rig,
    named,
    frame,
    joints,
    bind,
    rest,
    align,
    ours,
    finger,
    origin,
    faces: (Math.atan2(forward[0], forward[2]) * 180) / Math.PI,
    above: above === -1 ? inverted(IDENTITY) : inverted(world[above] as Float64Array),
  };
}

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function product(a: ArrayLike<number>, b: ArrayLike<number>): Float64Array {
  const out = new Float64Array(16);
  for (let c = 0; c < 4; c += 1)
    for (let r = 0; r < 4; r += 1)
      for (let k = 0; k < 4; k += 1)
        out[c * 4 + r] =
          (out[c * 4 + r] as number) + (a[k * 4 + r] as number) * (b[c * 4 + k] as number);
  return out;
}

/** The pose a skeleton was built in: where a joint stays that a clip says nothing of. */
export function restOf(joints: readonly Joint[], inverseBind: ArrayLike<number>): Pose {
  const world = joints.map((_, i) => inverted(inverseBind, i * 16));
  const rest: Pose = {
    translation: new Float32Array(joints.length * 3),
    rotation: new Float32Array(joints.length * 4),
    scale: new Float32Array(joints.length * 3),
  };
  for (const [i, one] of joints.entries()) {
    const own = world[i] as Float64Array;
    const local =
      one.parent === -1 ? own : product(inverted(world[one.parent] as Float64Array), own);
    rest.translation.set([local[12] as number, local[13] as number, local[14] as number], i * 3);
    rest.rotation.set(turnOf(local), i * 4);
    for (let k = 0; k < 3; k += 1)
      rest.scale[i * 3 + k] = Math.hypot(
        local[k * 4] as number,
        local[k * 4 + 1] as number,
        local[k * 4 + 2] as number,
      );
  }
  return rest;
}

/** A turn gone through so many times over, where it is a small one. */
function often(q: Q, n: number): Q {
  const half = Math.acos(Math.max(-1, Math.min(1, Math.abs(q[3]))));
  const s = Math.sin(half);
  if (s < 1e-5) return [0, 0, 0, 1];
  const sign = q[3] < 0 ? -1 : 1;
  const k = (Math.sin(half * n) / s) * sign;
  return [q[0] * k, q[1] * k, q[2] * k, Math.cos(half * n)];
}

const own: Q[] = [];

/** Their skeleton's pose for a posture laid on their own body (`applyRow(human.rig, …)`). */
export function poseHuman(human: Human, placed: Placed, out: Pose): Pose {
  const { frame, joints, bind, rest, align, ours, finger } = human;
  const unframe = back(frame);
  out.translation.set(rest.translation);
  out.rotation.set(rest.rotation);
  out.scale.set(rest.scale);
  const turned = (j: number): Q => [
    placed.turn[j * 4] as number,
    placed.turn[j * 4 + 1] as number,
    placed.turn[j * 4 + 2] as number,
    placed.turn[j * 4 + 3] as number,
  ];
  for (const [i, one] of joints.entries()) {
    const j = ours[i] as number;
    const digit = finger[i];
    const parent = one.parent === -1 ? null : (own[one.parent] as Q);
    let turn: Q;
    if (j !== -1 || digit !== undefined) {
      let ahead: Q;
      if (digit === undefined) ahead = times(turned(j), align[j] as Q);
      else {
        /* A finger is the hand's turn and then its share of the curl, each joint as far again as the one before it. */
        const hand = indexOf(`${digit.side}Hand`);
        const curl = times(back(turned(hand)), turned(indexOf(`${digit.side}Fingers`)));
        ahead = times(
          times(turned(hand), often(curl, digit.thumb ? digit.along * 0.22 : digit.along * 0.72)),
          align[hand] as Q,
        );
      }
      turn = times(unframe, times(ahead, times(frame, bind[i] as Q)));
    } else {
      const local = [0, 1, 2, 3].map((k) => rest.rotation[i * 4 + k] as number);
      turn = parent === null ? (local as Q) : times(parent, local);
    }
    own[i] = turn;
    out.rotation.set(normal(parent === null ? turn : times(back(parent), turn)), i * 4);
    if (j === 0) {
      const place = by(unframe, [
        placed.at[0] as number,
        placed.at[1] as number,
        placed.at[2] as number,
      ]);
      out.translation.set(
        through(human.above, [
          place[0] + human.origin[0],
          place[1] + human.origin[1],
          place[2] + human.origin[2],
        ]),
        i * 3,
      );
    }
  }
  return out;
}

const mats: Float64Array[] = [];
function matrixOf(pose: Pose, i: number): Float64Array {
  const q = pose.rotation.subarray(i * 4, i * 4 + 4);
  const out = new Float64Array(16);
  for (let c = 0; c < 3; c += 1) {
    const way = by(q, [c === 0 ? 1 : 0, c === 1 ? 1 : 0, c === 2 ? 1 : 0]);
    for (let r = 0; r < 3; r += 1)
      out[c * 4 + r] = (way[r] as number) * (pose.scale[i * 3 + c] as number);
  }
  for (let r = 0; r < 3; r += 1) out[12 + r] = pose.translation[i * 3 + r] as number;
  out[15] = 1;
  return out;
}

/**
 * Our posture for a pose of their skeleton, to be put on a body of ours or of anybody else's. Where they went over the
 * ground is left out: in a game whoever it is put on is moved by the game.
 */
export function readHuman(human: Human, pose: Pose, rig: Rig, out: Placed, lift = 0): Placed {
  const { frame, joints, bind, align, named } = human;
  const unframe = back(frame);
  for (const [i, one] of joints.entries()) {
    const local = matrixOf(pose, i);
    mats[i] = one.parent === -1 ? local : product(mats[one.parent] as Float64Array, local);
    own[i] =
      one.parent === -1
        ? normal([0, 1, 2, 3].map((k) => pose.rotation[i * 4 + k] as number) as Q)
        : times(
            own[one.parent] as Q,
            [0, 1, 2, 3].map((k) => pose.rotation[i * 4 + k] as number),
          );
  }
  for (let j = 0; j < JOINTS.length; j += 1) {
    const joint = named.theirs[j] as number;
    const up = PARENT[j] as number;
    if (joint === -1) {
      out.turn.copyWithin(j * 4, up * 4, up * 4 + 4);
      continue;
    }
    const turn = times(times(frame, times(own[joint] as Q, back(bind[joint] as Q))), unframe);
    out.turn.set(normal(times(turn, back(align[j] as Q))), j * 4);
  }
  const hips = mats[named.theirs[0] as number] as Float64Array;
  const place = by(
    frame,
    less([hips[12] as number, hips[13] as number, hips[14] as number], human.origin),
  );
  const size = rig.unit / human.rig.unit;
  return stand(
    rig,
    [(rig.at[0] as Point)[0], (place[1] + lift) * size, (rig.at[0] as Point)[2]],
    out,
  );
}

/** Fill in where every joint is, and the pose a skeleton takes, from turns and where the hips are. */
function stand(rig: Rig, hips: V, out: Placed): Placed {
  const { at, turn, pose } = out;
  at.set(hips, 0);
  for (let j = 0; j < JOINTS.length; j += 1) {
    const up = PARENT[j] as number;
    const q = turn.subarray(j * 4, j * 4 + 4);
    if (up === -1) {
      pose.rotation.set(q, 0);
      pose.translation.set(hips, 0);
      continue;
    }
    const bone = less(rig.at[j] as Point, rig.at[up] as Point);
    const over = turn.subarray(up * 4, up * 4 + 4);
    const way = by(over, bone);
    for (let k = 0; k < 3; k += 1) at[j * 3 + k] = (at[up * 3 + k] as number) + (way[k] as number);
    pose.rotation.set(normal(times(back(over), q)), j * 4);
    pose.translation.set(bone, j * 3);
  }
  return out;
}

/** Where a clip puts whoever does it, against where their body was made to stand. */
export interface Standing {
  /** How far up it has to be put, in their units, for them to stand on the ground. */
  readonly lift: number;
  /** Where over the ground it begins, and how far it has travelled by its end: across, and ahead. */
  readonly from: readonly [number, number];
  readonly travels: readonly [number, number];
}

/**
 * Where a clip stands and where it goes. Files hold their mesh around its middle and their skeleton on the ground, or the
 * other way about, and a bought walk walks off: in a game whoever does it is moved by the game, so the travel is measured to
 * be taken out. What sways and comes back is left in.
 *
 * The ground is the lowest joint at any moment of the clip, so one who is in the air from first to last is put on the
 * ground, and there the game lifts them.
 */
export function standingOf(
  joints: readonly Joint[],
  inverseBind: ArrayLike<number>,
  rest: Pose,
  human: Human | null,
  sample: (part: number, out: Pose) => void,
): Standing {
  const upright = (m: ArrayLike<number>): V => {
    const at: V = [m[12] as number, m[13] as number, m[14] as number];
    return human === null ? at : by(human.frame, at);
  };
  const root = human === null ? 0 : (human.named.theirs[0] as number);
  const bound = joints.map((_, i) => upright(inverted(inverseBind, i * 16)));
  const built = Math.min(...bound.map((one) => one[1]));
  const tall = Math.max(...bound.map((one) => one[1])) - built || 1;
  const pose: Pose = {
    translation: new Float32Array(rest.translation),
    rotation: new Float32Array(rest.rotation),
    scale: new Float32Array(rest.scale),
  };
  const world: Float64Array[] = [];
  const seen: V[] = [];
  let low = Infinity;
  const MOMENTS = 17;
  for (let k = 0; k < MOMENTS; k += 1) {
    sample(Math.min(0.999, k / (MOMENTS - 1)), pose);
    for (const [i, one] of joints.entries()) {
      const local = matrixOf(pose, i);
      world[i] = one.parent === -1 ? local : product(world[one.parent] as Float64Array, local);
      low = Math.min(low, upright(world[i] as Float64Array)[1]);
    }
    seen.push(upright(world[root] as Float64Array));
  }
  const [first, last, home] = [seen[0] as V, seen.at(-1) as V, bound[root] as V];
  const lift = built - low;
  const travels: [number, number] = [last[0] - first[0], last[2] - first[2]];
  const from: [number, number] = [first[0] - home[0], first[2] - home[2]];
  const goes = Math.hypot(...travels) > tall * 0.2;
  return {
    lift: Math.abs(lift) < tall * 0.04 ? 0 : lift,
    from: goes || Math.hypot(...from) > tall * 0.4 ? from : [0, 0],
    travels: goes ? travels : [0, 0],
  };
}

/** A step in their model's own space, for one said as people stand: across, up and ahead. */
export const stepIn = (human: Human | null, step: V): V =>
  human === null ? step : by(back(human.frame), step);
