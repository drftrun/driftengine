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
 * **A bend the pole agrees with is meant**, however small it is, from a degree or two on. A game that wants an elbow kept as it is gives
 * the elbow itself for a pole, and once the target has swung that pole round the limb it may well stand on the far side: bent back through
 * straight, such an arm folded the other way. So the pole is looked at where the limb is now as well.
 *
 * What it gives up is a limb whose bend of a few degrees was meant and whose pole says otherwise: the pole is believed. What would make it
 * wrong is a limb with a joint that says how it folds (`JointLimits`), and that never comes here.
 */

const DEGREE = Math.PI / 180;
/** Bent by so little, it is only a place to bend from; by so much, it is bent. */
const NEARLY = 5 * DEGREE;
const BENT = 25 * DEGREE;
/** By so much more each where it is bent right away from its pole, and from how far round and how far on that comes: see `turned`. */
const AWAY = 20 * DEGREE;
const AWAY_FROM = 90 * DEGREE;
const AWAY_WHOLLY = 160 * DEGREE;
/** From here on a bend is meant where the pole agrees with it, and from the second for all it is worth. */
const MEANT = 1 * DEGREE;
const MEANT_WHOLLY = 3 * DEGREE;
/** So near the pole the bend is said to agree with it: the cosine of 45 degrees, and of 60, where none of it counts. */
const AGREES = 0.7071;
const DISAGREES = 0.5;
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
  if (bent >= BENT + AWAY) return;
  vec3.subtract(ALONG, TIP, ROOT);
  const long = vec3.length(ALONG);
  vec3.subtract(TO, target, ROOT);
  if (long <= EPSILON || vec3.length(TO) <= EPSILON) return;
  vec3.scale(ALONG, ALONG, 1 / long);
  vec3.normalize(TO, TO);

  /* The pole as it stands to the limb once that has been swung to its target, which is where it is to point. */
  vec3.set(POLE, poleHint[0] as number, poleHint[1] as number, poleHint[2] as number);
  vec3.subtract(POLE, POLE, ROOT);
  projectOntoPlane(UPPER, ALONG, OUT);
  const out = vec3.length(OUT);
  projectOntoPlane(POLE, ALONG, HERE);
  const away = vec3.length(HERE) * out;
  const agrees = away > EPSILON * EPSILON ? vec3.dot(HERE, OUT) / away : 0;
  const meant =
    eased((bent - MEANT) / (MEANT_WHOLLY - MEANT)) *
    eased((agrees - DISAGREES) / (AGREES - DISAGREES));
  quat.conjugate(BACK, onto(SWING, ALONG, TO));
  vec3.transformQuat(POLE, POLE, BACK);
  projectOntoPlane(POLE, ALONG, POLE);
  if (vec3.length(POLE) <= EPSILON) return;
  vec3.normalize(POLE, POLE);

  if (out <= long * EPSILON) vec3.copy(OUT, POLE);
  else vec3.scale(OUT, OUT, 1 / out);
  vec3.cross(ACROSS, OUT, POLE);
  const angle = Math.atan2(vec3.dot(ACROSS, ALONG), clampCosine(vec3.dot(OUT, POLE)));
  const turn = turned(bent, angle, meant);
  quat.setAxisAngle(SWING, ALONG, angle - turn);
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

/**
 * How much of the way to its pole a limb turns about itself, where the rest of it is bent there through straight.
 *
 * None of it for one that is nearly straight and all of it for one that is bent, and between the two as the sum of both ways points. **There is always one bend at which a limb that is bent right
 * away from its pole goes over from the one to the other**: round a limb that turns there is a whole turn, and round one that does not there is none, so somewhere two pictures that are next to each
 * other are far apart. Where that is, is all there is to choose. At fifteen degrees, halfway, it was where an arm is that climbs with its elbow a little past straight, and that arm turned by a
 * hundred and seventy degrees in one picture. It is at thirty-five now, right opposite of the pole and nowhere else, where no joint of a body is: it would be broken.
 *
 * Told by how far from the pole it was, a hundred degrees and whatever the bend, every limb bent by five to twenty-five turned by a quarter and more in the picture it went past that. What would
 * settle it for good is to remember which way it was, and that is `BendSide`.
 */
function turned(bent: number, angle: number, meant: number): number {
  const later = AWAY * eased((Math.abs(angle) - AWAY_FROM) / (AWAY_WHOLLY - AWAY_FROM));
  const share = Math.max(meant, eased((bent - NEARLY - later) / (BENT - NEARLY)));
  return Math.atan2(share * Math.sin(angle), 1 - share + share * Math.cos(angle));
}

/** From 0 to 1 with nothing sudden at either end. */
const eased = (t: number): number => {
  const share = Math.min(1, Math.max(0, t));
  return share * share * (3 - 2 * share);
};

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
const HERE = vec3.create();
const OUT = vec3.create();
const ACROSS = vec3.create();
const WANTED = vec3.create();
const SWING = quat.create();
const BACK = quat.create();
