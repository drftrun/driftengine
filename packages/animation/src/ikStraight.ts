import { quat, vec3 } from 'gl-matrix';

import {
  EPSILON,
  angleBetween,
  applyWorldRotation,
  clampCosine,
  onto,
  projectOntoPlane,
  worldPosition,
} from './ikMath.ts';
import type { Pose } from './pose.ts';
import type { Skeleton } from './skeleton.ts';

/**
 * A limb that is nearly straight, bent toward its pole where it is and not turned round until it points there.
 *
 * **Which way such a limb bends is noise.** A recorded leg stands with its knee a hair to either side of straight, and a solver that takes
 * that for the way the knee points turns the whole leg to have it face the pole: by a half turn, foot and all, for a twentieth of a degree.
 * So up to `NEARLY` the middle joint is put out toward the pole by two small swings, neither of which turns a bone about its own length.
 * From there to `BENT` more and more of it is a turn, and past that all of it, since a limb that is properly bent can only point
 * elsewhere by turning.
 *
 * **One that is bent the other way is bent back through straight**, as long as it is no more than `BENT`: no knee goes further past
 * straight than that, and an elbow that does is asked for from behind.
 *
 * What it gives up is a limb whose bend of a few degrees was meant and whose pole says otherwise: the pole is believed. What would make it
 * wrong is a limb with a joint that says how it folds (`JointLimits`), and that never comes here.
 */

const DEGREE = Math.PI / 180;
/** Bent by so little, it is only a place to bend from; by so much, it is bent. */
const NEARLY = 5 * DEGREE;
const BENT = 25 * DEGREE;
/** So far from the pole it is taken to be bent the wrong way. Past a quarter, so that a pole square to the bend is no toss-up. */
const WRONG_WAY = 100 * DEGREE;
/** What a limb with no bend at all is given to have a plane, as a share of its length: nothing anybody sees, and folded further at once. */
const LEAST = 1e-3;

/** Before the limb is folded: puts its middle where it would have been, had it been bent toward the pole. Refreshes the skeleton. */
export function bendTowardPole(
  skeleton: Skeleton,
  pose: Pose,
  root: number,
  mid: number,
  tip: number,
  target: vec3,
  poleHint: ArrayLike<number>,
): void {
  worldPosition(skeleton, root, ROOT);
  worldPosition(skeleton, mid, MID);
  worldPosition(skeleton, tip, TIP);
  vec3.subtract(UPPER, MID, ROOT);
  vec3.subtract(LOWER, TIP, MID);
  const bent = angleBetween(UPPER, LOWER);
  if (bent >= BENT) return;
  vec3.subtract(ALONG, TIP, ROOT);
  const long = vec3.length(ALONG);
  vec3.subtract(TO, target, ROOT);
  if (long <= EPSILON || vec3.length(TO) <= EPSILON) return;
  vec3.scale(ALONG, ALONG, 1 / long);
  vec3.normalize(TO, TO);

  /* The pole as it stands to the limb once that has been swung to its target, which is where it is to point. */
  vec3.set(POLE, poleHint[0] as number, poleHint[1] as number, poleHint[2] as number);
  vec3.subtract(POLE, POLE, ROOT);
  quat.conjugate(BACK, onto(SWING, ALONG, TO));
  vec3.transformQuat(POLE, POLE, BACK);
  projectOntoPlane(POLE, ALONG, POLE);
  if (vec3.length(POLE) <= EPSILON) return;
  vec3.normalize(POLE, POLE);

  projectOntoPlane(UPPER, ALONG, OUT);
  const out = vec3.length(OUT);
  if (out <= long * EPSILON) vec3.copy(OUT, POLE);
  else vec3.scale(OUT, OUT, 1 / out);
  vec3.cross(ACROSS, OUT, POLE);
  let angle = Math.atan2(vec3.dot(ACROSS, ALONG), clampCosine(vec3.dot(OUT, POLE)));
  if (Math.abs(angle) > WRONG_WAY) {
    vec3.negate(OUT, OUT);
    angle -= Math.sign(angle) * Math.PI;
  }
  const share = Math.min(1, Math.max(0, (bent - NEARLY) / (BENT - NEARLY)));
  angle *= 1 - share * share * (3 - 2 * share);
  quat.setAxisAngle(SWING, ALONG, angle);
  vec3.transformQuat(OUT, OUT, SWING);

  /* Its middle in the new place, as far along and as far out as it was: the upper bone swung there, the lower one back to the end. */
  vec3.scaleAndAdd(WANTED, ROOT, ALONG, vec3.dot(UPPER, ALONG));
  vec3.scaleAndAdd(WANTED, WANTED, OUT, Math.max(out, long * LEAST));
  vec3.subtract(TO, WANTED, ROOT);
  swing(skeleton, pose, root, UPPER, TO);
  worldPosition(skeleton, mid, MID);
  worldPosition(skeleton, tip, WANTED);
  vec3.subtract(LOWER, WANTED, MID);
  vec3.subtract(TO, TIP, MID);
  swing(skeleton, pose, mid, LOWER, TO);
}

/** Turns a joint by the least that takes `from` to `to`. */
function swing(skeleton: Skeleton, pose: Pose, joint: number, from: vec3, to: vec3): void {
  if (vec3.length(from) <= EPSILON || vec3.length(to) <= EPSILON) return;
  vec3.normalize(from, from);
  vec3.normalize(to, to);
  applyWorldRotation(skeleton, pose, joint, onto(SWING, from, to));
  skeleton.applyPose(pose, joint);
}

const ROOT = vec3.create();
const MID = vec3.create();
const TIP = vec3.create();
const UPPER = vec3.create();
const LOWER = vec3.create();
const ALONG = vec3.create();
const TO = vec3.create();
const POLE = vec3.create();
const OUT = vec3.create();
const ACROSS = vec3.create();
const WANTED = vec3.create();
const SWING = quat.create();
const BACK = quat.create();
