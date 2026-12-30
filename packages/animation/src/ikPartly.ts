/**
 * A limb part of the way to its target: folded, swung and rolled by as much as `weight` says, instead of all the way there and blended back.
 *
 * **Between an arm that hangs and one that is raised and rolled there are two ways round for every joint**, nearly as short as each other, and which is the shorter changes from one picture to the next: elbow and hand are
 * where they should be and the skin is wrung. How far a limb is folded, where its end points and which side its middle is on are three things that each have one way, so they are what goes over.
 *
 * **An elbow is a hinge, and which way it folds is told in the arm and not in the room.** An arm that is straight to a degree or two has its elbow on either side of the line by noise. So the hinge is kept from when it was
 * bent, and an arm a little past straight is one that is folded the other way about the same hinge.
 *
 * What it gives up is the straight way of the hand: it goes along an arc about the shoulder, as hands do. What would make it wrong is a limb whose target is right behind where it points, which has no nearest way there.
 */
import { quat, vec3 } from 'gl-matrix';
import type { BendSide } from './ik.ts';
import { foldTo } from './ikKept.ts';
import {
  EPSILON,
  applyWorldRotation,
  onto,
  parentTurn,
  projectOntoPlane,
  rotateJointAboutWorldAxis,
  worldPosition,
} from './ikMath.ts';
import type { JointLimits } from './limits.ts';
import type { Pose } from './pose.ts';
import type { Skeleton } from './skeleton.ts';

const DEG = Math.PI / 180;
/** Bent by less than the first its hinge is noise, and by more than the second it is what it shows, whatever it was. */
const NOISE = 4 * DEG;
const BENT = 25 * DEG;
/** From how far round it goes on the way it went: what is nearer than that has a short way. */
const ACROSS = 115 * DEG;

/**
 * `target` is where the end goes when all of it is done, `far` how far from the first joint that is as the limb gets there, and comes back as where the end is now. The skeleton is left in the pose.
 */
export function reachPartly(
  skeleton: Skeleton,
  pose: Pose,
  root: number,
  mid: number,
  tip: number,
  target: vec3,
  pole: ArrayLike<number>,
  far: number,
  weight: number,
  limits: JointLimits | undefined,
  side: BendSide | undefined,
): void {
  read(skeleton, root, mid, tip);
  vec3.subtract(LINE, TIP, ROOT);
  const was = vec3.length(LINE);
  const upper = vec3.distance(MID, ROOT);
  const lower = vec3.distance(TIP, MID);
  vec3.subtract(TO, target, ROOT);
  vec3.normalize(TO, TO);
  vec3.set(POLE, pole[0] as number, pole[1] as number, pole[2] as number);
  vec3.subtract(POLE, POLE, ROOT);
  const long = Math.max(
    Math.abs(upper - lower) + EPSILON,
    Math.min(upper + lower - EPSILON, was + (far - was) * weight),
  );
  if (was <= EPSILON) return;

  /* Folded first, since that is the only thing that says how far off its end is. */
  if (!foldTo(limits, pose, mid, tip, long / upper)) {
    hingeOf(skeleton, mid, side);
    const now = foldAbout(HINGE);
    const wanted =
      Math.PI -
      Math.acos(
        Math.max(
          -1,
          Math.min(1, (upper * upper + lower * lower - long * long) / (2 * upper * lower)),
        ),
      );
    rotateJointAboutWorldAxis(skeleton, pose, mid, HINGE, wanted - now);
    skeleton.applyPose(pose, root);
    read(skeleton, root, mid, tip);
    vec3.subtract(LINE, TIP, ROOT);
    vec3.normalize(LINE, LINE);
    vec3.cross(OUT, LINE, HINGE);
  } else {
    skeleton.applyPose(pose, root);
    read(skeleton, root, mid, tip);
    vec3.subtract(LINE, TIP, ROOT);
    vec3.normalize(LINE, LINE);
    vec3.subtract(OUT, MID, ROOT);
  }
  projectOntoPlane(OUT, LINE, OUT);

  /* Which way round its middle has to go is told where the target is, with its side brought along. */
  let round = 0;
  onto(SWING, LINE, TO);
  vec3.transformQuat(SIDE, OUT, SWING);
  projectOntoPlane(SIDE, TO, SIDE);
  projectOntoPlane(POLE, TO, POLE);
  if (vec3.length(SIDE) > 1e-9 && vec3.length(POLE) > EPSILON) {
    vec3.cross(ACROSS_TO, SIDE, POLE);
    const height = vec3.length(SIDE) * vec3.length(POLE);
    round = Math.atan2(vec3.dot(ACROSS_TO, TO) / height, vec3.dot(SIDE, POLE) / height);
    /* Right across it is as near one way as the other, and the way it went last time is the way it goes. */
    if (side !== undefined) {
      if (side.way !== 0 && Math.abs(round) > ACROSS && Math.sign(round) !== side.way)
        round += side.way * Math.PI * 2;
      side.way = Math.sign(round);
    }
  }
  /* The swing by its share, and the roll by its own about where the limb points then. */
  quat.slerp(SWING, NONE, SWING, weight);
  vec3.transformQuat(TO, LINE, SWING);
  quat.setAxisAngle(ROLL, TO, round * weight);
  quat.multiply(ROLL, ROLL, SWING);
  applyWorldRotation(skeleton, pose, root, ROLL);
  skeleton.applyPose(pose, root);
  vec3.scaleAndAdd(target, ROOT, TO, long);
}

/** The line its middle folds about, in the model, into `HINGE`: as it shows where it is bent, as it was where it is not. */
function hingeOf(skeleton: Skeleton, mid: number, side: BendSide | undefined): void {
  vec3.subtract(UPPER, MID, ROOT);
  vec3.subtract(LOWER, TIP, MID);
  vec3.cross(HINGE, UPPER, LOWER);
  const sine = vec3.length(HINGE) / (vec3.length(UPPER) * vec3.length(LOWER));
  const bent = Math.atan2(sine, vec3.dot(UPPER, LOWER) / (vec3.length(UPPER) * vec3.length(LOWER)));
  parentTurn(skeleton, mid, TURN);
  if (side?.hasFold === true) {
    vec3.set(KEPT, side.fold[0] as number, side.fold[1] as number, side.fold[2] as number);
    vec3.transformQuat(KEPT, KEPT, TURN);
    if (bent < BENT && vec3.dot(HINGE, KEPT) < 0) vec3.negate(HINGE, HINGE);
    if (bent < NOISE) vec3.copy(HINGE, KEPT);
  }
  /* With no bend and nothing kept it folds toward where it is to point. */
  if (vec3.length(HINGE) <= 1e-7) {
    vec3.cross(HINGE, POLE, UPPER);
    if (vec3.length(HINGE) <= 1e-7)
      vec3.cross(HINGE, UPPER, Math.abs(UPPER[1] as number) < 0.9 * vec3.length(UPPER) ? Y : X);
    vec3.negate(HINGE, HINGE);
  }
  vec3.normalize(HINGE, HINGE);
  if (side === undefined) return;
  vec3.transformQuat(KEPT, HINGE, quat.conjugate(TURN, TURN));
  side.fold[0] = KEPT[0] as number;
  side.fold[1] = KEPT[1] as number;
  side.fold[2] = KEPT[2] as number;
  side.hasFold = true;
}

/** How far it is folded about a line: less than nought past straight. */
function foldAbout(hinge: vec3): number {
  vec3.cross(ACROSS_TO, UPPER, LOWER);
  return Math.atan2(vec3.dot(ACROSS_TO, hinge), vec3.dot(UPPER, LOWER));
}
function read(skeleton: Skeleton, root: number, mid: number, tip: number): void {
  worldPosition(skeleton, root, ROOT);
  worldPosition(skeleton, mid, MID);
  worldPosition(skeleton, tip, TIP);
}

/* Module scope, claimed once: a solve runs per limb per frame. */
const [ROOT, MID, TIP, LINE, TO, OUT, SIDE, POLE, UPPER, LOWER, HINGE, KEPT, ACROSS_TO] =
  Array.from({ length: 13 }, () => vec3.create()) as [
    vec3,
    vec3,
    vec3,
    vec3,
    vec3,
    vec3,
    vec3,
    vec3,
    vec3,
    vec3,
    vec3,
    vec3,
    vec3,
  ];
const [SWING, ROLL, TURN, NONE] = [quat.create(), quat.create(), quat.create(), quat.create()];
const [X, Y] = [vec3.fromValues(1, 0, 0), vec3.fromValues(0, 1, 0)];
