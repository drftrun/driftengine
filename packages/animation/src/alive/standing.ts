/**
 * A pose as a body stands in it: where each joint is and how it is turned, from the body and not from the joint above, and what
 * the three parts of a body that is alive share of the sums done on that.
 *
 * Read into numbers that belong to this file and are good until the next pose is read, so that nothing is made while a game runs.
 * Each part reads the pose again for itself, which is some twenty joints and a microsecond, and is why any of them is of use
 * without the others. What would make that wrong is a rig of hundreds of joints with all three on it.
 */
import { MAX_JOINTS } from '@driftengine/core';
import type { Joint } from '@driftengine/drft';

import { sizeOf } from '../ikMath.ts';
import type { Pose } from '../pose.ts';

/** A joint by its place in the skeleton or by its name. */
export type JointRef = number | string;

/** The joints of one side of a person. */
export interface SideJoints {
  readonly upperArm: JointRef;
  readonly forearm: JointRef;
  readonly hand: JointRef;
  readonly thigh: JointRef;
  readonly shin: JointRef;
  readonly foot: JointRef;
  /** The ball of the foot, where its toes begin. */
  readonly toe: JointRef;
}

/** Which joint of a skeleton is which part of a person. */
export interface PersonJoints {
  readonly neck: JointRef;
  readonly head: JointRef;
  readonly left: SideJoints;
  readonly right: SideJoints;
}

/** A joint's place in a skeleton. Throws where there is none, with what was asked for. */
export function jointOf(joints: readonly Joint[], ref: JointRef): number {
  const j = typeof ref === 'number' ? ref : joints.findIndex((one) => one.name === ref);
  if (joints[j] === undefined)
    throw new Error(`no joint of this skeleton is ${JSON.stringify(ref)}, of ${joints.length}`);
  return j;
}

/** The hips of a person, which have both legs and the neck on them, and the joints from there up to the neck, the last of them the chest. */
export function trunkOf(
  joints: readonly Joint[],
  person: PersonJoints,
): { readonly hips: number; readonly trunk: readonly number[] } {
  const above = (joint: number): number[] => {
    const out: number[] = [];
    for (let j = (joints[joint] as Joint).parent; j >= 0; j = (joints[j] as Joint).parent)
      out.push(j);
    return out;
  };
  const legs = [person.left, person.right].map((side) => above(jointOf(joints, side.thigh)));
  const spine = above(jointOf(joints, person.neck));
  const hips = spine.find((j) => legs.every((one) => one.includes(j))) ?? -1;
  if (hips < 0) throw new Error('no joint of this skeleton has both legs and the neck on it');
  return { hips, trunk: spine.slice(0, spine.indexOf(hips)).reverse() };
}

/** Each joint's turn from the body, four numbers a joint, its place, three, and how large it is: of the pose last read. */
export const turns = new Float64Array(MAX_JOINTS * 4);
export const places = new Float64Array(MAX_JOINTS * 3);
const sizes = new Float64Array(MAX_JOINTS);

export type Numbers = Float64Array | Float32Array;

/** Where each joint of a pose is and how it is turned, into `turns` and `places`. A scale is taken to be the same every way. */
export function standIn(joints: readonly Joint[], pose: Pose): void {
  const { translation: t, rotation: r, scale } = pose;
  for (let j = 0; j < joints.length; j += 1) {
    const { parent } = joints[j] as Joint;
    const size = scale[j * 3] as number;
    if (parent < 0) {
      for (let c = 0; c < 4; c += 1) turns[j * 4 + c] = r[j * 4 + c] as number;
      for (let c = 0; c < 3; c += 1) places[j * 3 + c] = t[j * 3 + c] as number;
      sizes[j] = size;
      continue;
    }
    const up = sizes[parent] as number;
    sizes[j] = up * size;
    joinInto(turns, j * 4, turns, parent * 4, r, j * 4);
    turnInto(
      places,
      j * 3,
      turns,
      parent * 4,
      (t[j * 3] as number) * up,
      (t[j * 3 + 1] as number) * up,
      (t[j * 3 + 2] as number) * up,
    );
    for (let c = 0; c < 3; c += 1)
      places[j * 3 + c] = (places[j * 3 + c] as number) + (places[parent * 3 + c] as number);
  }
}

/** A joint of the pose that was read last moved by so much, told from the body. */
export function moveInto(
  pose: Pose,
  joints: readonly Joint[],
  joint: number,
  x: number,
  y: number,
  z: number,
): void {
  const { parent } = joints[joint] as Joint;
  undone.set(UNTURNED);
  if (parent >= 0) {
    for (let c = 0; c < 3; c += 1) undone[c] = -(turns[parent * 4 + c] as number);
    undone[3] = turns[parent * 4 + 3] as number;
  }
  turnInto(moved, 0, undone, 0, x, y, z);
  for (let c = 0; c < 3; c += 1)
    pose.translation[joint * 3 + c] =
      (pose.translation[joint * 3 + c] as number) + (moved[c] as number);
}
const UNTURNED = [0, 0, 0, 1];
const undone = new Float64Array(4);
const moved = new Float64Array(3);

/** First `b` and then `a`, into `out`, which may be either. */
export function joinInto(
  out: Numbers,
  o: number,
  a: ArrayLike<number>,
  i: number,
  b: ArrayLike<number>,
  k: number,
): void {
  const ax = a[i] as number;
  const ay = a[i + 1] as number;
  const az = a[i + 2] as number;
  const aw = a[i + 3] as number;
  const bx = b[k] as number;
  const by = b[k + 1] as number;
  const bz = b[k + 2] as number;
  const bw = b[k + 3] as number;
  out[o] = aw * bx + ax * bw + ay * bz - az * by;
  out[o + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[o + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

/** `b` as whatever is turned by `a` sees it: the turn that has to be done in `a` to come to `b`. */
export function withinInto(
  out: Numbers,
  o: number,
  a: ArrayLike<number>,
  i: number,
  b: ArrayLike<number>,
  k: number,
): void {
  const ax = -(a[i] as number);
  const ay = -(a[i + 1] as number);
  const az = -(a[i + 2] as number);
  const aw = a[i + 3] as number;
  const bx = b[k] as number;
  const by = b[k + 1] as number;
  const bz = b[k + 2] as number;
  const bw = b[k + 3] as number;
  out[o] = aw * bx + ax * bw + ay * bz - az * by;
  out[o + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[o + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

/** A direction turned. */
export function turnInto(
  out: Numbers,
  o: number,
  q: ArrayLike<number>,
  i: number,
  x: number,
  y: number,
  z: number,
): void {
  const qx = q[i] as number;
  const qy = q[i + 1] as number;
  const qz = q[i + 2] as number;
  const qw = q[i + 3] as number;
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  out[o] = x + qw * tx + qy * tz - qz * ty;
  out[o + 1] = y + qw * ty + qz * tx - qx * tz;
  out[o + 2] = z + qw * tz + qx * ty - qy * tx;
}

/** A turn of so much round an axis of length one. */
export function aboutInto(
  out: Numbers,
  o: number,
  x: number,
  y: number,
  z: number,
  by: number,
): void {
  const s = Math.sin(by / 2);
  out[o] = x * s;
  out[o + 1] = y * s;
  out[o + 2] = z * s;
  out[o + 3] = Math.cos(by / 2);
}

/** The shortest turn from one direction to another, of any length. */
export function ontoInto(
  out: Numbers,
  o: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
): void {
  const k = Math.sqrt((ax * ax + ay * ay + az * az) * (bx * bx + by * by + bz * bz));
  const x = ay * bz - az * by;
  const y = az * bx - ax * bz;
  const z = ax * by - ay * bx;
  const w = k + ax * bx + ay * by + az * bz;
  const size = Math.sqrt(x * x + y * y + z * z + w * w);
  /* Straight back has no shortest way, and nothing at all has no way: neither is turned. */
  if (size < 1e-9) {
    out[o] = out[o + 1] = out[o + 2] = 0;
    out[o + 3] = 1;
    return;
  }
  out[o] = x / size;
  out[o + 1] = y / size;
  out[o + 2] = z / size;
  out[o + 3] = w / size;
}

/** The turn in a world matrix of one size every way, and that size answered. */
export function turnOfMatrix(m: ArrayLike<number>, out: Numbers): number {
  const size = sizeOf(m[0] as number, m[1] as number, m[2] as number) || 1;
  const a = (m[0] as number) / size;
  const b = (m[1] as number) / size;
  const c = (m[2] as number) / size;
  const d = (m[4] as number) / size;
  const e = (m[5] as number) / size;
  const f = (m[6] as number) / size;
  const g = (m[8] as number) / size;
  const h = (m[9] as number) / size;
  const i = (m[10] as number) / size;
  const t = a + e + i;
  let x = g + c;
  let y = f + h;
  let z = 1 + i - a - e;
  let w = b - d;
  if (t > 0) {
    x = f - h;
    y = g - c;
    z = b - d;
    w = 1 + t;
  } else if (a > e && a > i) {
    x = 1 + a - e - i;
    y = b + d;
    w = f - h;
    z = g + c;
  } else if (e > i) {
    x = b + d;
    y = 1 + e - a - i;
    z = f + h;
    w = g - c;
  }
  const k = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1);
  out[0] = x * k;
  out[1] = y * k;
  out[2] = z * k;
  out[3] = w * k;
  return size;
}

/** The short way between two turns, as an axis as long as its angle: what takes `from` to `to`. */
export function awayInto(
  out: Numbers,
  o: number,
  from: ArrayLike<number>,
  i: number,
  to: ArrayLike<number>,
  k: number,
): void {
  const ax = to[k] as number;
  const ay = to[k + 1] as number;
  const az = to[k + 2] as number;
  const aw = to[k + 3] as number;
  const bx = -(from[i] as number);
  const by = -(from[i + 1] as number);
  const bz = -(from[i + 2] as number);
  const bw = from[i + 3] as number;
  let x = aw * bx + ax * bw + ay * bz - az * by;
  let y = aw * by - ax * bz + ay * bw + az * bx;
  let z = aw * bz + ax * by - ay * bx + az * bw;
  let w = aw * bw - ax * bx - ay * by - az * bz;
  if (w < 0) {
    x = -x;
    y = -y;
    z = -z;
    w = -w;
  }
  const size = Math.sqrt(x * x + y * y + z * z);
  const by_ = size < 1e-9 ? 2 : (2 * Math.atan2(size, w)) / size;
  out[o] = x * by_;
  out[o + 1] = y * by_;
  out[o + 2] = z * by_;
}

/** And the other way about: the turn an axis as long as its angle says. */
export function turnOfAxis(out: Numbers, o: number, x: number, y: number, z: number): void {
  const angle = Math.sqrt(x * x + y * y + z * z);
  const k = angle < 1e-9 ? 0.5 : Math.sin(angle / 2) / angle;
  out[o] = x * k;
  out[o + 1] = y * k;
  out[o + 2] = z * k;
  out[o + 3] = Math.cos(angle / 2);
}

/** An angle brought to between minus and plus half a turn. */
export const wrapped = (a: number): number => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
export const within = (x: number, least: number, most: number): number =>
  x < least ? least : x > most ? most : x;
