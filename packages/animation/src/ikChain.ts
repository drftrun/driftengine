/**
 * More joints than a limb has: a chain of any length whose end goes to a place, and a few joints that look at one between them.
 *
 * Two bones and a target are a triangle and have an answer, which is `solveTwoBone`. Five have any number of them, so these go round:
 * a chain turns all of its joints at once by the least that would do, stops each where it may go no farther, and looks again. How
 * often is fixed and not timed, so that the same pose comes out on every computer that is given the same one.
 */
import { quat, vec3 } from 'gl-matrix';

import { EPSILON, applyWorldRotation, onto, parentTurn, sizeOf, worldPosition } from './ikMath.ts';
import type { JointLimits } from './limits.ts';
import type { Pose } from './pose.ts';
import type { Skeleton } from './skeleton.ts';

/** How a chain goes to a place. */
export interface ChainOptions {
  /** What its joints are kept to while it is worked out. */
  readonly limits?: JointLimits;
  /** How much of it is done, from 0 to 1. */
  readonly weight?: number;
  /** How many times it is gone over, 24 where absent. It stops at once where it is there. */
  readonly rounds?: number;
  /**
   * How far one joint may turn in one round, in degrees, 12 where absent. Small, all of a tail bends; large, the end of it does and the
   * rest hangs on.
   */
  readonly step?: number;
}

/** How a few joints look at a place. */
export interface AimOptions {
  readonly limits?: JointLimits;
  readonly weight?: number;
  /** How much of the way each of them takes, beside the others. The same where absent. */
  readonly shares?: readonly number[];
}

const PLAIN: ChainOptions & AimOptions = {};
const DEG = 180 / Math.PI;
/** Under this share of its length from where it is sent, a chain is there. */
const THERE = 1e-3;

/**
 * Bring the end of a chain to `target`, writing its joints' turns into `pose`. `chain` is its joints from the first to the end, each
 * hanging from the one before it, and the last is only a place. Answers whether it got there.
 *
 * What it gives up is shape. A chain that goes round a corner to its target is not found, and one whose limits leave it a single
 * way there may miss it: it is a tail that follows and not a robot's arm that plans.
 */
export function solveChain(
  skeleton: Skeleton,
  pose: Pose,
  chain: readonly number[],
  target: ArrayLike<number>,
  { limits, weight = 1, rounds = 24, step = 12 }: ChainOptions = PLAIN,
): boolean {
  const n = chain.length;
  chain.forEach((j, i) => {
    if (i > 0 && skeleton.joints[j]?.parent !== chain[i - 1])
      throw new Error(
        `solveChain: joint ${j} does not hang from ${chain[i - 1]}, the one before it`,
      );
  });
  if (n < 2) throw new Error(`solveChain: a chain has two joints at least, and this has ${n}`);
  skeleton.applyPose(pose);
  room(n);
  vec3.set(TARGET, target[0] as number, target[1] as number, target[2] as number);
  parentTurn(skeleton, chain[0] as number, FIRST);
  let long = 0;
  for (let i = 0; i < n; i += 1) {
    const j = chain[i] as number;
    worldPosition(skeleton, j, AT);
    for (let c = 0; c < 3; c += 1) at[i * 3 + c] = AT[c] as number;
    for (let c = 0; c < 4; c += 1) was[i * 4 + c] = pose.rotation[j * 4 + c] as number;
    if (i > 0) long += lengthOf(i);
  }
  /* What is out of reach is stretched out for: as far toward it as the chain is long, and not at it with all it has. */
  for (let c = 0; c < 3; c += 1) TO_TARGET[c] = (TARGET[c] as number) - (at[c] as number);
  const far = vec3.length(TO_TARGET);
  const within = far <= long;
  if (!within)
    for (let c = 0; c < 3; c += 1)
      TARGET[c] = (at[c] as number) + ((TO_TARGET[c] as number) * long * (1 - THERE)) / far;
  let there = false;
  for (let round = 0; round <= rounds && !there; round += 1) {
    placed(skeleton, pose, chain);
    there = awayFrom(n - 1) <= long * THERE;
    if (there || round === rounds) break;
    if (!pulled(n)) crooked(n, long);
    for (let i = 0; i < n - 1; i += 1) {
      const j = chain[i] as number;
      /* Each turns about what its own arm to the end and the pull on that make between them. */
      vec3.set(TO_END, armOf(i, 0), armOf(i, 1), armOf(i, 2));
      vec3.cross(TO_TARGET, TO_END, PULL);
      const angle = vec3.length(TO_TARGET);
      if (angle < 1e-9) continue;
      vec3.scale(TO_TARGET, TO_TARGET, 1 / angle);
      quat.setAxisAngle(BY, TO_TARGET, Math.min(angle, step / DEG));
      turnIn(pose, j, i);
      if (limits?.keeps(j) === true) limits.hold(j, pose.rotation, j * 4, 'hard');
    }
  }
  if (weight < 1) partly(pose, chain, n - 1, weight);
  skeleton.applyPose(pose, chain[0]);
  return there && within;
}

/**
 * Turn a few joints between them until the last of them looks at `target`: a neck and a head, a spine behind a rifle. `joints` go from
 * the first to the last, and `forward` is which way the last one looks, in its own frame. Answers how many degrees it is still off,
 * which is nought unless something would not turn farther.
 *
 * Each turns by the shortest way there is, so a head that looks up and far to a side leans a little as it does. What would make
 * that wrong is a camera, which has to be level, and is not made of joints.
 */
export function solveAim(
  skeleton: Skeleton,
  pose: Pose,
  joints: readonly number[],
  forward: ArrayLike<number>,
  target: ArrayLike<number>,
  { limits, weight = 1, shares }: AimOptions = PLAIN,
): number {
  const n = joints.length;
  const last = joints[n - 1];
  if (last === undefined) throw new Error('solveAim: there is no joint to turn');
  room(n);
  joints.forEach((j, i) => {
    for (let c = 0; c < 4; c += 1) was[i * 4 + c] = pose.rotation[j * 4 + c] as number;
  });
  vec3.set(TARGET, target[0] as number, target[1] as number, target[2] as number);
  skeleton.applyPose(pose);
  let off = offBy(skeleton, last, forward);
  /* What one of them could not do the others are asked for the next time round. */
  for (let round = 0; round < 6 && off > 0.01; round += 1) {
    let left = 0;
    for (let i = 0; i < n; i += 1) left += shares?.[i] ?? 1;
    for (let i = 0; i < n; i += 1) {
      const j = joints[i] as number;
      const mine = shares?.[i] ?? 1;
      if (mine > 0 && left > 0) {
        quat.slerp(BY, NONE, BY, Math.min(1, mine / left));
        applyWorldRotation(skeleton, pose, j, BY);
        if (limits?.keeps(j) === true) limits.hold(j, pose.rotation, j * 4, 'hard');
        skeleton.applyPose(pose, j);
        off = offBy(skeleton, last, forward);
      }
      left -= mine;
    }
  }
  if (weight < 1) {
    partly(pose, joints, n, weight);
    skeleton.applyPose(pose, joints[0]);
    off = offBy(skeleton, last, forward);
  }
  return off;
}

/** How far a joint that looks along `forward` is from looking at the target, in degrees, and into `BY` the turn that is wanting. */
function offBy(skeleton: Skeleton, joint: number, forward: ArrayLike<number>): number {
  const o = joint * 16;
  const { world } = skeleton;
  const [x, y, z] = [forward[0] as number, forward[1] as number, forward[2] as number];
  for (let c = 0; c < 3; c += 1) {
    TO_END[c] =
      (world[o + c] as number) * x +
      (world[o + 4 + c] as number) * y +
      (world[o + 8 + c] as number) * z;
    TO_TARGET[c] = (TARGET[c] as number) - (world[o + 12 + c] as number);
  }
  if (vec3.length(TO_END) < EPSILON || vec3.length(TO_TARGET) < EPSILON) {
    quat.identity(BY);
    return 0;
  }
  vec3.normalize(TO_END, TO_END);
  vec3.normalize(TO_TARGET, TO_TARGET);
  onto(BY, TO_END, TO_TARGET);
  return 2 * DEG * Math.asin(Math.min(1, vec3.distance(TO_END, TO_TARGET) / 2));
}

/** Where each joint of a chain is, as the pose has them now. */
function placed(skeleton: Skeleton, pose: Pose, chain: readonly number[]): void {
  for (let i = 0; i < chain.length; i += 1) {
    const j = (chain[i] as number) * 4;
    if (i === 0) quat.copy(ABOVE, FIRST);
    else for (let c = 0; c < 4; c += 1) ABOVE[c] = turns[(i - 1) * 4 + c] as number;
    if (i > 0) {
      const t = (chain[i] as number) * 3;
      const s = scaleOf(skeleton, chain[i - 1] as number);
      vec3.set(
        AT,
        (pose.translation[t] as number) * s,
        (pose.translation[t + 1] as number) * s,
        (pose.translation[t + 2] as number) * s,
      );
      vec3.transformQuat(AT, AT, ABOVE);
      for (let c = 0; c < 3; c += 1)
        at[i * 3 + c] = (at[(i - 1) * 3 + c] as number) + (AT[c] as number);
    }
    const r = pose.rotation;
    quat.set(OWN, r[j] as number, r[j + 1] as number, r[j + 2] as number, r[j + 3] as number);
    quat.multiply(ABOVE, ABOVE, OWN);
    for (let c = 0; c < 4; c += 1) turns[i * 4 + c] = ABOVE[c] as number;
  }
}

const armOf = (i: number, c: number): number =>
  (at[(places - 1) * 3 + c] as number) - (at[i * 3 + c] as number);

/**
 * The pull on the end of a chain that would take it where it goes with the least turning there is among all of its joints: into
 * `PULL`, `(J Jt + d)^-1 e`, three equations whatever the length of the chain. All of a tail bends for it, where turning one joint after
 * another curls up its tip. False where there is none, since a chain that is straight cannot be shortened by any small turn.
 */
function pulled(n: number): boolean {
  places = n;
  let xx = 0;
  let yy = 0;
  let zz = 0;
  let xy = 0;
  let xz = 0;
  let yz = 0;
  for (let i = 0; i < n - 1; i += 1) {
    const x = armOf(i, 0);
    const y = armOf(i, 1);
    const z = armOf(i, 2);
    xx += y * y + z * z;
    yy += x * x + z * z;
    zz += x * x + y * y;
    xy -= x * y;
    xz -= x * z;
    yz -= y * z;
  }
  /* A little of it is let go, so that what can hardly be done is not tried with all the might there is. */
  const damp = (xx + yy + zz) * 1e-4;
  xx += damp;
  yy += damp;
  zz += damp;
  const a = yy * zz - yz * yz;
  const b = xz * yz - xy * zz;
  const c = xy * yz - xz * yy;
  const all = xx * a + xy * b + xz * c;
  const ex = (TARGET[0] as number) - (at[n * 3 - 3] as number);
  const ey = (TARGET[1] as number) - (at[n * 3 - 2] as number);
  const ez = (TARGET[2] as number) - (at[n * 3 - 1] as number);
  vec3.set(
    PULL,
    (a * ex + b * ey + c * ez) / all,
    (b * ex + (xx * zz - xz * xz) * ey + (xy * xz - xx * yz) * ez) / all,
    (c * ex + (xy * xz - xx * yz) * ey + (xx * yy - xy * xy) * ez) / all,
  );
  let most = 0;
  for (let i = 0; i < n - 1; i += 1) {
    vec3.set(TO_END, armOf(i, 0), armOf(i, 1), armOf(i, 2));
    most = Math.max(most, vec3.length(vec3.cross(TO_TARGET, TO_END, PULL)));
  }
  return most > 1e-4;
}

/** A straight chain has to leave its line before it can be shorter: a pull to its side, whichever is the farther from it. */
function crooked(n: number, long: number): void {
  vec3.set(TO_END, armOf(0, 0), armOf(0, 1), armOf(0, 2));
  vec3.set(AT, Math.abs(TO_END[0]) < 0.7 * vec3.length(TO_END) ? 1 : 0, 0, 0);
  if (AT[0] === 0) AT[2] = 1;
  vec3.cross(PULL, TO_END, AT);
  vec3.scale(PULL, PULL, 0.4 / (long * Math.max(vec3.length(PULL), EPSILON)) / Math.sqrt(n));
}

/** The `i`-th joint of a chain turned by `BY`, which is told in the world, in the joint above it. */
function turnIn(pose: Pose, joint: number, i: number): void {
  if (i === 0) quat.copy(ABOVE, FIRST);
  else for (let c = 0; c < 4; c += 1) ABOVE[c] = turns[(i - 1) * 4 + c] as number;
  const r = pose.rotation;
  const o = joint * 4;
  quat.set(OWN, r[o] as number, r[o + 1] as number, r[o + 2] as number, r[o + 3] as number);
  quat.multiply(OWN, ABOVE, OWN);
  quat.multiply(OWN, BY, OWN);
  quat.multiply(OWN, quat.conjugate(ABOVE, ABOVE), OWN);
  quat.normalize(OWN, OWN);
  for (let c = 0; c < 4; c += 1) r[o + c] = OWN[c] as number;
}

/** The first `n` joints of a list gone over to where they are by as much as is asked, from what `was` holds of them. */
function partly(pose: Pose, joints: readonly number[], n: number, weight: number): void {
  for (let i = 0; i < n; i += 1) {
    const o = (joints[i] as number) * 4;
    for (let c = 0; c < 4; c += 1) {
      ABOVE[c] = was[i * 4 + c] as number;
      OWN[c] = pose.rotation[o + c] as number;
    }
    if (weight <= 0) quat.copy(OWN, ABOVE);
    else quat.slerp(OWN, ABOVE, OWN, weight);
    for (let c = 0; c < 4; c += 1) pose.rotation[o + c] = OWN[c] as number;
  }
}

/** How much larger than it was made whatever hangs from a joint is. Taken to be the same every way, as `standIn` does. */
const scaleOf = ({ world }: Skeleton, joint: number): number =>
  sizeOf(
    world[joint * 16] as number,
    world[joint * 16 + 1] as number,
    world[joint * 16 + 2] as number,
  );

const lengthOf = (i: number): number =>
  sizeOf(
    (at[i * 3] as number) - (at[i * 3 - 3] as number),
    (at[i * 3 + 1] as number) - (at[i * 3 - 2] as number),
    (at[i * 3 + 2] as number) - (at[i * 3 - 1] as number),
  );
const awayFrom = (i: number): number =>
  sizeOf(
    (at[i * 3] as number) - (TARGET[0] as number),
    (at[i * 3 + 1] as number) - (TARGET[1] as number),
    (at[i * 3 + 2] as number) - (TARGET[2] as number),
  );

/** Room for as many joints as anybody has asked for so far: made when a longer chain first comes, and not again. */
function room(n: number): void {
  if (at.length >= n * 3) return;
  at = new Float64Array(n * 3);
  turns = new Float64Array(n * 4);
  was = new Float32Array(n * 4);
}
let places = 0;
let at = new Float64Array(0);
let turns = new Float64Array(0);
let was = new Float32Array(0);

const TARGET = vec3.create();
const TO_END = vec3.create();
const TO_TARGET = vec3.create();
const AT = vec3.create();
const FIRST = quat.create();
const ABOVE = quat.create();
const OWN = quat.create();
const BY = quat.create();
const NONE = quat.create();
const PULL = vec3.create();
