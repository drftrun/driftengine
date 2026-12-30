/**
 * What a limb that reaches does about how far its joints go: its middle folds about its own line, its first joint is swung round
 * the way to the target until it is somewhere it may be, and what is at its end is turned only so far.
 */
import { quat, vec3 } from 'gl-matrix';

import { parentTurn } from './ikMath.ts';
import type { JointLimits } from './limits.ts';
import type { Pose } from './pose.ts';
import type { Skeleton } from './skeleton.ts';

const DEG = 180 / Math.PI;
/** How far apart the ways are that a limb is tried in, in degrees, and how often the edge between two of them is halved. */
const STEP = 6;
const HALVES = 14;

/**
 * Fold the middle joint of a limb until its end is `ratio` of its first bone from where the limb begins. False where the joint is not
 * kept to anything, and nothing was done.
 *
 * How far apart the ends are is `k + a cos + b sin` of how far it is folded, whatever the bones and however they were bound, so
 * three folds tell all of them. Of the two that would do, the one on the side that has more room: a leg that is nearly straight is
 * not bent the wrong way because it may be, by a little.
 */
export function foldTo(
  limits: JointLimits | undefined,
  pose: Pose,
  mid: number,
  tip: number,
  ratio: number,
): boolean {
  if (limits === undefined || !limits.keeps(mid)) return false;
  const { translation: t, scale: s, rotation } = pose;
  for (let c = 0; c < 3; c += 1) {
    BONE[c] = t[mid * 3 + c] as number;
    END[c] = (t[tip * 3 + c] as number) * (s[mid * 3 + c] as number);
  }
  const none = spanAt(limits, mid, rotation, 0);
  const over = spanAt(limits, mid, rotation, 180);
  const k = (none + over) / 2;
  const a = (none - over) / 2;
  const b = spanAt(limits, mid, rotation, 90) - k;
  const far = Math.sqrt(a * a + b * b);
  const want = vec3.squaredLength(BONE) * ratio * ratio;
  const middle = Math.atan2(b, a) * DEG;
  const off = far < 1e-12 ? 0 : Math.acos(Math.max(-1, Math.min(1, (want - k) / far))) * DEG;
  const least = limits.foldsFrom(mid);
  const most = limits.foldsTo(mid);
  const roomy = most >= -least ? 1 : -1;
  let fold = within(middle + off * roomy, least, most);
  if (Number.isNaN(fold)) fold = within(middle - off * roomy, least, most);
  if (Number.isNaN(fold)) {
    /* Neither is a way this joint goes: as near to that far as either of its ends is. */
    const low = spanAt(limits, mid, rotation, least);
    const high = spanAt(limits, mid, rotation, most);
    fold = Math.abs(low - want) < Math.abs(high - want) ? least : most;
  }
  limits.fold(mid, fold, rotation, mid * 4);
  return true;
}

/** How far a place is out of what a limb reaches, in metres: for it out straight, and for it folded as far as it folds. Both are nought where it can be there. */
export interface ReachLacks {
  tooFar: number;
  tooNear: number;
}
/**
 * How far a target `far` from where a limb begins is out of its reach, into `out`. Its bones are `upper` and `lower` long.
 *
 * **What is near is as much out of reach as what is far.** An arm of 27 and 22 centimetres whose elbow stops forty degrees short of shut has its hand nowhere nearer to its shoulder than seventeen, and folded as far as it goes it is somewhere else and says nothing. Without limits only the bones say what is near.
 */
export function reachLacks(
  far: number,
  upper: number,
  lower: number,
  limits: JointLimits | undefined,
  pose: Pose,
  mid: number,
  tip: number,
  out: ReachLacks,
): void {
  let [least, most] = [Math.abs(upper - lower), upper + lower];
  if (limits !== undefined && limits.keeps(mid)) {
    const { translation: t, scale: s, rotation } = pose;
    for (let c = 0; c < 3; c += 1) {
      BONE[c] = t[mid * 3 + c] as number;
      END[c] = (t[tip * 3 + c] as number) * (s[mid * 3 + c] as number);
    }
    const [from, to] = [limits.foldsFrom(mid), limits.foldsTo(mid)];
    const size = upper / Math.max(1e-9, vec3.length(BONE));
    const [one, two] = [spanAt(limits, mid, rotation, from), spanAt(limits, mid, rotation, to)];
    least = Math.sqrt(Math.min(one, two)) * size;
    /* As long as both bones only where it may be straight. */
    const middle = straightest(limits, mid, rotation);
    if (Number.isNaN(within(middle, from, to))) most = Math.sqrt(Math.max(one, two)) * size;
  }
  out.tooFar = Math.max(0, far - most);
  out.tooNear = Math.max(0, least - far);
}
/** At which fold the two ends of a limb are farthest apart, in degrees. */
function straightest(limits: JointLimits, mid: number, rotation: Float32Array): number {
  const [none, over] = [spanAt(limits, mid, rotation, 0), spanAt(limits, mid, rotation, 180)];
  return Math.atan2(spanAt(limits, mid, rotation, 90) - (none + over) / 2, (none - over) / 2) * DEG;
}

/** How far apart the two ends of a limb are, squared and in its first joint's own measure, with its middle folded so far. */
function spanAt(limits: JointLimits, mid: number, now: Float32Array, degrees: number): number {
  for (let c = 0; c < 4; c += 1) TURN[c] = now[mid * 4 + c] as number;
  limits.fold(mid, degrees, TURN, 0);
  vec3.transformQuat(AWAY, END, TURN);
  return vec3.squaredLength(vec3.add(AWAY, AWAY, BONE));
}

/** An angle told so that it is from one to the other, or not a number where it is not. */
function within(angle: number, least: number, most: number): number {
  const a = angle - 360 * Math.round(angle / 360);
  return a >= least - 1e-6 && a <= most + 1e-6 ? Math.max(least, Math.min(most, a)) : Number.NaN;
}

/**
 * Swing a limb round the line from where it begins to where it ends, which moves neither, until its first joint is somewhere it
 * may be. The way that is asked for is the one it has, and the nearest to that on either side is taken: an elbow is moved as
 * little as it has to be. Where there is none, the best there is, and the joint is stopped there; the end is then not where it was.
 *
 * What it gives up is one frame knowing of another: a pole that is as far from an arm's room on one side as on the other sends
 * the elbow to the one now and the other a moment later. A pole that is not behind somebody's back does not do that.
 */
export function swingClear(
  limits: JointLimits,
  skeleton: Skeleton,
  pose: Pose,
  root: number,
  line: vec3,
): void {
  if (!limits.keeps(root)) return;
  const { rotation } = pose;
  const at = root * 4;
  parentTurn(skeleton, root, PARENT);
  vec3.transformQuat(AXIS, line, quat.conjugate(PARENT, PARENT));
  vec3.normalize(AXIS, AXIS);
  for (let c = 0; c < 4; c += 1) FROM[c] = rotation[at + c] as number;
  let best = pastAt(limits, root, 0);
  if (best === 0) return;
  let by = 0;
  for (let k = 1; k * STEP <= 180 && best > 0; k += 1)
    for (let side = 1; side >= -1; side -= 2) {
      const past = pastAt(limits, root, k * STEP * side);
      if (past >= best) continue;
      best = past;
      by = k * STEP * side;
    }
  if (best === 0) {
    let out = by - Math.sign(by) * STEP;
    for (let i = 0; i < HALVES; i += 1) {
      const half = (by + out) / 2;
      if (pastAt(limits, root, half) === 0) by = half;
      else out = half;
    }
  } else {
    /* The best there is, and between two of those that were tried: taken as it was tried an elbow went round in whole steps of them, and a hand that is short of its place with it. */
    let [low, high] = [by - STEP, by + STEP];
    let [one, two] = [high - GOLDEN * (high - low), low + GOLDEN * (high - low)];
    let [first, second] = [pastAt(limits, root, one), pastAt(limits, root, two)];
    for (let i = 0; i < CLOSER; i += 1)
      if (first <= second) {
        high = two;
        two = one;
        second = first;
        one = high - GOLDEN * (high - low);
        first = pastAt(limits, root, one);
      } else {
        low = one;
        one = two;
        first = second;
        two = low + GOLDEN * (high - low);
        second = pastAt(limits, root, two);
      }
    by = (low + high) / 2;
  }
  pastAt(limits, root, by);
  for (let c = 0; c < 4; c += 1) rotation[at + c] = TURN[c] as number;
  limits.hold(root, rotation, at, 'hard');
}

/** The golden section, by which each look is used twice, and how often it is looked: to within a five hundredth of a degree. */
const GOLDEN = (Math.sqrt(5) - 1) / 2;
const CLOSER = 18;

/** How far the first joint would be past its limit, swung so many degrees round the line. Leaves how it is then turned in `TURN`. */
function pastAt(limits: JointLimits, root: number, degrees: number): number {
  quat.setAxisAngle(TURN, AXIS, degrees / DEG);
  quat.multiply(TURN, TURN, FROM);
  quat.normalize(TURN, TURN);
  return limits.pastOf(root, TURN);
}

/** What is at the end of a limb turned as it is told to be in the model, where it is told, and then only as far as it goes. */
export function keepTip(
  limits: JointLimits | undefined,
  skeleton: Skeleton,
  pose: Pose,
  tip: number,
  turn: ArrayLike<number> | undefined,
): void {
  const at = tip * 4;
  if (turn !== undefined) {
    parentTurn(skeleton, tip, PARENT);
    quat.conjugate(PARENT, PARENT);
    quat.set(TURN, turn[0] as number, turn[1] as number, turn[2] as number, turn[3] as number);
    quat.normalize(TURN, quat.multiply(TURN, PARENT, TURN));
    for (let c = 0; c < 4; c += 1) pose.rotation[at + c] = TURN[c] as number;
  }
  if (limits?.keeps(tip) === true) limits.hold(tip, pose.rotation, at, 'hard');
}

/** A limb as it was before it reached, to go only part of the way from there. One at a time: a solve is not begun inside another. */
export const weighed = {
  joints: new Int32Array(3),
  was: new Float32Array(12),
  keep(pose: Pose, root: number, mid: number, tip: number): void {
    this.joints[0] = root;
    this.joints[1] = mid;
    this.joints[2] = tip;
    for (let i = 0; i < 3; i += 1)
      for (let c = 0; c < 4; c += 1)
        this.was[i * 4 + c] = pose.rotation[(this.joints[i] as number) * 4 + c] as number;
  },
  back(pose: Pose, weight: number, from = 0): void {
    for (let i = from; i < 3; i += 1) {
      const at = (this.joints[i] as number) * 4;
      for (let c = 0; c < 4; c += 1) {
        FROM[c] = this.was[i * 4 + c] as number;
        TURN[c] = pose.rotation[at + c] as number;
      }
      if (weight <= 0) quat.copy(TURN, FROM);
      else quat.slerp(TURN, FROM, TURN, weight);
      for (let c = 0; c < 4; c += 1) pose.rotation[at + c] = TURN[c] as number;
    }
  },
  /** Of a limb that went part of the way itself only what is at the end of it is left to do. */
  tipBack(pose: Pose, weight: number): void {
    this.back(pose, weight, 2);
  },
};

/* Module scope, claimed once: a solve runs per limb per frame. */
const BONE = vec3.create();
const END = vec3.create();
const AWAY = vec3.create();
const AXIS = vec3.create();
const PARENT = quat.create();
const FROM = quat.create();
const TURN = quat.create();
