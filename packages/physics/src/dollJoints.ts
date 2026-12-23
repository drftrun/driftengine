/**
 * A ragdoll's joints from how far a skeleton's go: a knee that is a hinge with a from and a to, a shoulder that goes farther up than back,
 * and a chest that is one chest however many bones hang from it.
 *
 * The limits are the data `@driftengine/animation` keeps a pose to, told here by their shape and imported from nowhere, so that what an
 * animation may do and what a body on the floor may do are one list. Its angles are made into sines once, when the doll is built, with
 * this package's own `exactSin`: they are compared on every tick, and two computers have to compare the same numbers.
 */
import type { BodySet } from './bodies.ts';
import { exactSin } from './exact.ts';
import { JOINT_FIXED, JOINT_REVOLUTE, JOINT_SOCKET } from './joints.ts';
import type { JointDesc } from './joints.ts';
import type { SocketRoom } from './socket.ts';

type Way = readonly [number, number, number];
/** How far one joint goes, in degrees and in its own frame at rest. The same as `JointLimit` of `@driftengine/drft`. */
export type BoneLimit =
  | {
      readonly joint: number;
      readonly kind: 'hinge';
      readonly axis: Way;
      readonly from: number;
      readonly to: number;
    }
  | {
      readonly joint: number;
      readonly kind: 'ball';
      readonly axis: Way;
      readonly about?: Way;
      readonly toward: Way;
      readonly swing: readonly [number, number, number, number];
      readonly twist: readonly [number, number];
      readonly twists?: {
        readonly side: number;
        readonly from: readonly number[];
        readonly to: readonly number[];
      };
    };

type Four = readonly [number, number, number, number];
type Numbers = ArrayLike<number>;

/** What is known of the joint between two bones: which body each is, and how each body lies in the joint that carries it. */
export interface Hinged {
  readonly bodyA: number;
  readonly bodyB: number;
  readonly anchors: Pick<
    JointDesc,
    'anchorAX' | 'anchorAY' | 'anchorAZ' | 'anchorBX' | 'anchorBY' | 'anchorBZ'
  >;
  /** The joint above, and the joint that turns, each as its body has it: `conj(body) joint`. */
  readonly above: Four;
  readonly turns: Four;
  /** How the joint is turned in the one above it at rest. */
  readonly rest: Four;
}

/** The joint that holds one bone to what it hangs from, as far as `limit` says. */
export function limited(limit: BoneLimit, joint: Hinged): JointDesc {
  const { bodyA, bodyB, anchors, above, turns, rest } = joint;
  const inA = times(above, rest);
  if (limit.kind === 'hinge') {
    const [axisX, axisY, axisZ] = turned(inA, unit(limit.axis));
    return {
      type: JOINT_REVOLUTE,
      bodyA,
      bodyB,
      ...anchors,
      axisX,
      axisY,
      axisZ,
      lower: half(limit.from),
      upper: half(limit.to),
      rest: times(inA, back(turns)),
    };
  }
  /* As `JointLimits` works it out: the bone is brought to the middle of its room by the shortest turn, and its axes are told there. */
  const bone = unit(limit.axis);
  const middle = limit.about === undefined ? bone : unit(limit.about);
  const across = unit(less(limit.toward, middle, dot(limit.toward, middle)));
  const axes = framed(middle, across);
  const lift = onto(bone, middle);
  const [a, b, c, d] = limit.swing;
  return {
    type: JOINT_SOCKET,
    bodyA,
    bodyB,
    ...anchors,
    rest: times(inA, back(turns)),
    socket: {
      frameA: times(inA, axes),
      frameB: times(turns, times(back(lift), axes)),
      swing: [half(a), half(b), half(c), half(d)],
      twist: [half(limit.twist[0]), half(limit.twist[1])],
      ...(limit.twists === undefined ? {} : { twists: inSines(limit.twists) }),
    },
  };
}

type Twists = NonNullable<Extract<BoneLimit, { kind: 'ball' }>['twists']>;
/** A grid of twists in sines, and the same one again for the same one again: a crowd of dolls has it once. */
const known = new WeakMap<Twists, NonNullable<SocketRoom['twists']>>();
function inSines(twists: Twists): NonNullable<SocketRoom['twists']> {
  let made = known.get(twists);
  if (made === undefined) {
    const { side, from, to } = twists;
    made = { side, from: from.map(half), to: to.map(half) };
    known.set(twists, made);
  }
  return made;
}

/** Two bones that begin at one joint are one piece of a body, and held as one. */
export const joined = (bodyA: number, bodyB: number, anchors: Hinged['anchors']): JointDesc => ({
  type: JOINT_FIXED,
  bodyA,
  bodyB,
  ...anchors,
});

/** What a bone weighs at least, and how hard it is to turn, beside the heaviest thing that hangs from it. */
const SHARE = 0.2;

/**
 * No bone much lighter than what hangs from it. A pelvis is three short capsules in a doll and weighs a kilogram, with a trunk of thirty on
 * one side of it and a leg of thirteen on the other, and joints between so little and so much give way however they are told: measured, a
 * hip limited to 90 went 200. A pelvis weighs more than a leg does. What this gives up is the weight a bone of that size would have.
 */
export function weighed(bodies: BodySet, parents: Numbers, bodyOf: Int32Array): void {
  const { invMass, invInertia } = bodies;
  /** The hardest to move of all that hangs from each joint: least of the inverses, the heaviest first. */
  const mass = new Float64Array(bodyOf.length).fill(Infinity);
  const turning = new Float64Array(bodyOf.length).fill(Infinity);
  for (let again = 0; again < bodyOf.length; again += 1) {
    let changed = false;
    for (let j = bodyOf.length - 1; j >= 0; j -= 1) {
      const body = bodyOf[j] ?? -1;
      const p = parents[j] ?? -1;
      let m = mass[j] as number;
      let t = turning[j] as number;
      if (body >= 0) {
        const o = body * 6;
        const own = Math.min(invInertia[o] ?? 0, invInertia[o + 1] ?? 0, invInertia[o + 2] ?? 0);
        const most = Math.max(invInertia[o] ?? 0, invInertia[o + 1] ?? 0, invInertia[o + 2] ?? 0);
        /* Its own is made good first, and then it is what whatever is above it is measured by. */
        const by = Math.min(1, m / SHARE / (invMass[body] ?? 0));
        if (by < 1) invMass[body] = (invMass[body] ?? 0) * by;
        const turn = Math.min(1, t / SHARE / most);
        if (turn < 1)
          for (let k = 0; k < 6; k += 1) invInertia[o + k] = (invInertia[o + k] ?? 0) * turn;
        m = Math.min(m, invMass[body] ?? 0);
        t = Math.min(t, own * turn);
      }
      if (p < 0) continue;
      if (m < (mass[p] as number)) {
        mass[p] = m;
        changed = true;
      }
      if (t < (turning[p] as number)) {
        turning[p] = t;
        changed = true;
      }
    }
    if (!changed) break;
  }
}

/** The sine of half an angle in degrees. */
const half = (degrees: number): number => exactSin((degrees * Math.PI) / 360);

const dot = (a: Way, b: Way): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const less = (a: Way, b: Way, by: number): Way => [
  a[0] - b[0] * by,
  a[1] - b[1] * by,
  a[2] - b[2] * by,
];
const cross = (a: Way, b: Way): Way => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Way): Way => {
  const l = Math.sqrt(dot(a, a));
  if (!(l > 1e-9)) throw new Error('ragdollFromBones: a limit has a direction with no length');
  return [a[0] / l, a[1] / l, a[2] / l];
};
const tidy = (q: Four): Four => {
  const l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};
export const back = (q: Four): Four => [-q[0], -q[1], -q[2], q[3]];
export const times = (a: Four, b: Four): Four => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const four = (q: Numbers, at: number): Four => [
  q[at] ?? 0,
  q[at + 1] ?? 0,
  q[at + 2] ?? 0,
  q[at + 3] ?? 1,
];
const turned = (q: Four, v: Way): Way => {
  const u: Way = [q[0], q[1], q[2]];
  const t = cross(u, v);
  const s = cross(u, t);
  return [
    v[0] + 2 * (q[3] * t[0] + s[0]),
    v[1] + 2 * (q[3] * t[1] + s[1]),
    v[2] + 2 * (q[3] * t[2] + s[2]),
  ];
};
/** The shortest turn from one direction onto another. */
function onto(a: Way, b: Way): Four {
  const w = 1 + dot(a, b);
  if (w < 1e-6) {
    const side = unit(cross(a, Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
    return [side[0], side[1], side[2], 0];
  }
  const c = cross(a, b);
  return tidy([c[0], c[1], c[2], w]);
}
/** The turn whose x and y are these two. */
function framed(x: Way, y: Way): Four {
  const z = cross(x, y);
  const t = x[0] + y[1] + z[2];
  if (t > 0) return tidy([y[2] - z[1], z[0] - x[2], x[1] - y[0], 1 + t]);
  if (x[0] > y[1] && x[0] > z[2])
    return tidy([1 + x[0] - y[1] - z[2], y[0] + x[1], z[0] + x[2], y[2] - z[1]]);
  if (y[1] > z[2]) return tidy([y[0] + x[1], 1 + y[1] - x[0] - z[2], z[1] + y[2], z[0] - x[2]]);
  return tidy([z[0] + x[2], z[1] + y[2], 1 + z[2] - x[0] - y[1], x[1] - y[0]]);
}
