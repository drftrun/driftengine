import { quat, vec3 } from 'gl-matrix';

import { reachPartly } from './ikPartly.ts';
import { bendTowardPole } from './ikStraight.ts';
import { foldTo, keepTip, reachLacks, swingClear, weighed } from './ikKept.ts';
import type { ReachLacks } from './ikKept.ts';
import {
  EPSILON,
  angleBetween,
  applyWorldRotation,
  clampCosine,
  onto,
  projectOntoPlane,
  rotateJointAboutWorldAxis,
  worldPosition,
} from './ikMath.ts';
import type { JointLimits } from './limits.ts';
import type { Numbers, Pose } from './pose.ts';
import type { Skeleton } from './skeleton.ts';

/**
 * Two-bone inverse kinematics: put a chain's tip on a target, closed form.
 *
 * **Closed form rather than iterative**, because two bones and a target are a triangle and a
 * triangle has an answer. An iterative solver — FABRIK, or gradient descent — earns its keep on
 * longer chains where there is no closed form; spending iterations on a case with an exact
 * solution buys nothing and makes the result depend on how many were run, which a replay cannot
 * tolerate.
 *
 * **It knows nothing of what a knee may do until it is told**: with `limits` the middle joint folds about its own line and no
 * other, and which way it points is looked for among those its first joint allows, from the pole outwards. That is chosen
 * before the limb is put there and not clamped after, since a clamped limb is one whose hand is somewhere else.
 *
 * More than two bones is `solveChain`, which has to go round and round for it.
 */

/** How a limb reaches, beyond where to. */
export interface ReachOptions {
  /** What its joints are kept to while it is worked out. One whose mode is `off` or `report` is free, as one with no limit is. */
  readonly limits?: JointLimits;
  /** How much of it is done: 0 leaves the pose as it was, 1 is all the way there. Each joint goes over in the one above it. */
  readonly weight?: number;
  /** How whatever is at the end of the limb is to be turned in the model, four numbers: a sole flat on a slope. Else it goes along. */
  readonly tipTurn?: ArrayLike<number>;
  /**
   * How much of its full length it is slow to give, 0 to 0.5. A limb pulled straight stops dead at its last millimetre and its
   * joint snaps for it; with 0.05 it only ever comes near, and the end of it stays short of a target that is that far.
   */
  readonly ease?: number;
  /** All but this limb is posed as `pose` has it already, so nothing but the limb is resolved: the second hand of two, or a foot after `applyPose`. */
  readonly isPosed?: boolean;
  /** What remembers which side its middle was on, for a pole that comes to lie along the limb. */
  readonly side?: BendSide;
  /**
   * The line its middle folds about, as a way in the model, three numbers: a right hand whose thumb goes along it curls as the limb folds, and for both knees of somebody who looks along +z that is +x. **A pole says less and less as it comes to lie along the limb**, a foot kicked up behind and a knee asked for ahead, and then nothing: there the knee is where it folds to about that
   * line, and it goes over from the one to the other as the angle between limb and pole closes under sixty degrees. Unlike `side` it needs no picture before this one. A pole that was read off the pose by `kneePole` needs neither.
   */
  readonly hinge?: ArrayLike<number>;
  /**
   * It goes over from how it is posed to the pole as a limb does, folded, swung and rolled by as much as `weight` says, and its joints are not blended (`ikPartly.ts`). **Say it for one that begins to reach with its elbow
   * elsewhere than the pole asks**: without it an arm that is nearly straight can turn half round about itself from one picture to the next, with elbow and hand where they should be and the skin wrung. The same for all of its
   * reach and not from a weight of 1 on: elbow and hand are where they are without it, and the upper arm is turned by how its elbow folds, which is the other way to have it there. With `side` it also knows which way an arm
   * that is all but straight folds, and goes on the way round it began.
   */
  readonly startsPosed?: boolean;
  /**
   * It goes on bending the way it is bent now, and that goes along as the limb is swung: `poleHint` is asked only of one that is quite straight. **Say it rather than give the elbow itself for a pole**, which is a place in the
   * room and may stand on the far side once the limb has been swung to its target: an arm that is hardly bent is folded the other way for it.
   */
  readonly keepsBend?: boolean;
  /** Written to: how far the target is out of its reach, too far for it out straight or too near for it folded as far as it goes. What a check is to fail on, since a limb goes as far as it can and is drawn all the same. */
  readonly lacks?: ReachLacks;
}
/**
 * Which side the middle of a limb was on when it reached last, for a pole that says nothing of it now: one within `WEAK` of the line from where the limb begins to its target is as good to one side as to the other,
 * and a knee that goes by it is on another in every picture. One a limb, kept by whoever has it reach.
 */
export class BendSide {
  /** Whether the pole said nothing the last time, and the side was the one before. */
  isWeak = false;
  /** Which way the middle was off the line, in the model, of length one. */
  readonly toward = new Float64Array(3);
  isKnown = false;
  /** The line its middle folds about, in the first bone's own space, and whether that is known: what an arm that is all but straight has no other way to say. */
  readonly fold = new Float64Array(3);
  hasFold = false;
  /** Which way round it goes from the side it is posed on to the pole's: 1 or -1, and 0 before it has. */
  way = 0;
  /** The limb was put somewhere else: the next pole is believed whatever it is. */
  forget(): void {
    this.isKnown = this.isWeak = this.hasFold = false;
    this.way = 0;
  }
}
/** The sine of twenty degrees. */
const WEAK = 0.342;

const PLAIN: ReachOptions = {};

/**
 * Reach `target` with the chain `root` → `mid` → `tip`, writing the two rotations into `pose`.
 *
 * Returns whether the target was reachable. An unreachable one straightens the chain toward it,
 * which is the behaviour a limb should have: an arm reaching for something too far away extends,
 * it does not give up or fold.
 *
 * `poleHint` decides the one thing the target cannot — which way the joint bends. A world-space
 * point the mid joint should lean toward; without it, a chain that is already straight has no plane
 * to bend in and the elbow would flip unpredictably as a character turned. A chain that is nearly
 * straight is bent toward it where it stands, and turns there only once it is bent: `ikStraight.ts`.
 *
 * The skeleton's world matrices are refreshed as it goes, so they are current when this returns.
 */
export function solveTwoBone(
  skeleton: Skeleton,
  pose: Pose,
  root: number,
  mid: number,
  tip: number,
  target: ArrayLike<number>,
  poleHint: ArrayLike<number>,
  options: ReachOptions = PLAIN,
): boolean {
  const {
    limits,
    weight = 1,
    tipTurn,
    ease = 0,
    isPosed = false,
    side,
    hinge,
    startsPosed = false,
    keepsBend = false,
  } = options;
  const joints = skeleton.joints;
  if (joints[mid]?.parent !== root || joints[tip]?.parent !== mid) {
    throw new Error(
      `solveTwoBone: ${root} → ${mid} → ${tip} is not a parent-to-child chain in this skeleton`,
    );
  }

  skeleton.applyPose(pose, isPosed ? root : 0);
  worldPosition(skeleton, root, ROOT_POS);
  worldPosition(skeleton, mid, MID_POS);
  worldPosition(skeleton, tip, TIP_POS);

  const upper = vec3.distance(ROOT_POS, MID_POS);
  const lower = vec3.distance(MID_POS, TIP_POS);
  vec3.set(TARGET, target[0] as number, target[1] as number, target[2] as number);
  vec3.subtract(TO_TARGET, TARGET, ROOT_POS);
  const reach = vec3.length(TO_TARGET);

  /*
   * A chain with a zero-length bone, or a target sitting exactly on the root, has no triangle at
   * all — every angle below would come from a division by zero. Answered by leaving the pose alone
   * and reporting failure, because no pose is more correct than the one the animation produced.
   */
  if (upper <= EPSILON || lower <= EPSILON || reach <= EPSILON) return false;

  /*
   * The reachable band. Past `upper + lower` the chain cannot stretch; inside `|upper - lower|` it
   * cannot fold that far. Both make the law of cosines take an argument outside [-1, 1], where
   * `Math.acos` answers NaN — and a NaN rotation reaches the palette and takes every vertex the
   * joint touches. Clamped rather than refused, so the chain still points the right way.
   */
  const longest = upper + lower;
  const shortest = Math.abs(upper - lower);
  let reachable = reach <= longest && reach >= shortest;
  const distance = Math.min(
    Math.max(slowed(reach, longest, ease), shortest + EPSILON),
    longest - EPSILON,
  );
  if (options.lacks !== undefined)
    reachLacks(reach, upper, lower, limits, pose, mid, tip, options.lacks);
  if (weight < 1) weighed.keep(pose, root, mid, tip);
  const told = keepsBend && carriedBend(target) ? CARRIED : poleHint;
  const asked = hinge === undefined ? told : hinged(told, hinge, longest);
  const pole = side === undefined ? asked : sided(side, asked, longest);

  if (startsPosed) {
    reachPartly(skeleton, pose, root, mid, tip, TARGET, pole, distance, weight, limits, side);
    vec3.subtract(TO_TARGET, TARGET, ROOT_POS);
    vec3.normalize(TO_TARGET, TO_TARGET);
  } else reachWholly(skeleton, pose, root, mid, tip, pole, distance, upper, lower, limits);
  if (limits !== undefined) {
    swingClear(limits, skeleton, pose, root, TO_TARGET);
    skeleton.applyPose(pose, root);
    worldPosition(skeleton, tip, TIP_POS);
    /* What a joint would not do is told as a hand that is not there. */
    if (vec3.distance(TIP_POS, TARGET) > longest * SHORT) reachable = false;
  }
  if (side !== undefined) seen(side, skeleton, mid);
  if (tipTurn !== undefined || limits !== undefined) keepTip(limits, skeleton, pose, tip, tipTurn);
  if (startsPosed) weighed.tipBack(pose, weight);
  else if (weight < 1) weighed.back(pose, weight);
  if (weight < 1 || tipTurn !== undefined || limits !== undefined) skeleton.applyPose(pose, root);
  return reachable;
}

/** All the way there, in three steps whose order matters. Reads `ROOT_POS`, `MID_POS`, `TIP_POS` and `TARGET`, and leaves `TO_TARGET` as where the limb points. */
function reachWholly(
  skeleton: Skeleton,
  pose: Pose,
  root: number,
  mid: number,
  tip: number,
  pole: ArrayLike<number>,
  distance: number,
  upper: number,
  lower: number,
  limits: JointLimits | undefined,
): void {
  /*
   * **The mid joint first, and the order is the whole of it.** Rotating the root turns its entire
   * subtree, so it changes where the chain *points* and never how long it is — only the mid joint
   * can set `|tip - root|`. Bending the root first, as the obvious reading of the triangle
   * suggests, leaves the tip at whatever length the pose already had and the aim step then puts it
   * on the wrong point of the right ray. Measured as a tip 1.22 units out where 1.00 was wanted.
   */
  if (!foldTo(limits, pose, mid, tip, distance / upper)) {
    bendTowardPole(skeleton, pose, root, mid, tip, TARGET, pole);
    worldPosition(skeleton, mid, MID_POS);
    worldPosition(skeleton, tip, TIP_POS);
    vec3.subtract(TO_ROOT, ROOT_POS, MID_POS);
    vec3.subtract(TO_TIP, TIP_POS, MID_POS);
    const midNow = angleBetween(TO_ROOT, TO_TIP);
    const midWanted = Math.acos(
      clampCosine((upper * upper + lower * lower - distance * distance) / (2 * upper * lower)),
    );
    bendAxis(TO_ROOT, TO_TIP, pole, ROOT_POS, AXIS);
    rotateJointAboutWorldAxis(skeleton, pose, mid, AXIS, midWanted - midNow);
  }
  skeleton.applyPose(pose, root);

  /*
   * Now the chain is the right length, so aiming it puts the tip on the target exactly — where a
   * chain of the wrong length would land on the right ray at the wrong distance.
   */
  worldPosition(skeleton, root, ROOT_POS);
  worldPosition(skeleton, tip, TIP_POS);
  vec3.subtract(CHAIN_DIR, TIP_POS, ROOT_POS);
  vec3.subtract(TO_TARGET, TARGET, ROOT_POS);
  if (vec3.length(CHAIN_DIR) > EPSILON && vec3.length(TO_TARGET) > EPSILON) {
    vec3.normalize(CHAIN_DIR, CHAIN_DIR);
    vec3.normalize(TO_TARGET, TO_TARGET);
    onto(AIM, CHAIN_DIR, TO_TARGET);
    applyWorldRotation(skeleton, pose, root, AIM);
    skeleton.applyPose(pose, root);
  }

  /*
   * **The roll, which is what the pole is actually for.** Aiming leaves the chain free to spin
   * about the line to the target, and every angle of that spin puts the tip in the same place — so
   * nothing above decides which way the elbow points. Without this an elbow flips unpredictably as
   * a character turns, which is the defect a pole hint exists to prevent.
   */
  rollTowardPole(skeleton, pose, root, mid, pole);
  skeleton.applyPose(pose, root);
}

/** Where the middle is once the whole limb was swung toward its target, into `CARRIED`: a pole that has it bend as it does. Not for one that is straight, which has no such way. */
function carriedBend(target: ArrayLike<number>): boolean {
  vec3.subtract(UPPER_DIR, TIP_POS, ROOT_POS);
  vec3.set(CARRIED, target[0] as number, target[1] as number, target[2] as number);
  vec3.subtract(CARRIED, CARRIED, ROOT_POS);
  if (vec3.length(UPPER_DIR) <= EPSILON || vec3.length(CARRIED) <= EPSILON) return false;
  vec3.normalize(UPPER_DIR, UPPER_DIR);
  vec3.normalize(CARRIED, CARRIED);
  const swung = onto(SWUNG, UPPER_DIR, CARRIED);
  vec3.subtract(CARRIED, MID_POS, ROOT_POS);
  const along = vec3.dot(CARRIED, UPPER_DIR);
  if (vec3.squaredLength(CARRIED) - along * along <= EPSILON) return false;
  vec3.transformQuat(CARRIED, CARRIED, swung);
  vec3.add(CARRIED, CARRIED, ROOT_POS);
  return true;
}
const CARRIED = vec3.create();
const SWUNG = quat.create();

/** The pole, and the less it says the more of where the limb folds to about its own line. Reads `ROOT_POS` and `TO_TARGET`. */
function hinged(
  poleHint: ArrayLike<number>,
  hinge: ArrayLike<number>,
  long: number,
): ArrayLike<number> {
  vec3.set(POLE, poleHint[0] as number, poleHint[1] as number, poleHint[2] as number);
  vec3.subtract(POLE, POLE, ROOT_POS);
  vec3.normalize(CHAIN_DIR, TO_TARGET);
  const far = vec3.length(POLE);
  projectOntoPlane(POLE, CHAIN_DIR, POLE_FLAT);
  const off = vec3.length(POLE_FLAT);
  const says = far > EPSILON ? off / far : 0;
  if (says >= CLEAR) return poleHint;
  vec3.set(UPPER_DIR, hinge[0] as number, hinge[1] as number, hinge[2] as number);
  vec3.cross(UPPER_DIR, CHAIN_DIR, UPPER_DIR);
  /* A limb that lies along its own hinge says nothing by that either. */
  if (vec3.length(UPPER_DIR) <= EPSILON) return poleHint;
  vec3.normalize(UPPER_DIR, UPPER_DIR);
  if (off > EPSILON) vec3.scale(POLE_FLAT, POLE_FLAT, 1 / off);
  const share = (says / CLEAR) ** 2 * (3 - (2 * says) / CLEAR);
  /* Where the two are right against each other there is no way between them, and it is the hinge's. */
  const against = vec3.dot(UPPER_DIR, POLE_FLAT) < -0.999;
  for (let c = 0; c < 3; c += 1)
    HINGED[c] =
      (ROOT_POS[c] as number) +
      ((UPPER_DIR[c] as number) * (against ? 1 : 1 - share) +
        (POLE_FLAT[c] as number) * (against ? 0 : share)) *
        long;
  return HINGED;
}
const HINGED = new Float64Array(3);
/** The sine of sixty degrees: a pole that is farther off the limb than that says all there is to say. */
const CLEAR = 0.86;

/** The pole, or where it says nothing as much of the side that was as it says too little. Reads `ROOT_POS` and `TO_TARGET`. */
function sided(side: BendSide, poleHint: ArrayLike<number>, long: number): ArrayLike<number> {
  vec3.set(POLE, poleHint[0] as number, poleHint[1] as number, poleHint[2] as number);
  vec3.subtract(POLE, POLE, ROOT_POS);
  vec3.normalize(CHAIN_DIR, TO_TARGET);
  const far = vec3.length(POLE);
  projectOntoPlane(POLE, CHAIN_DIR, POLE_FLAT);
  const off = vec3.length(POLE_FLAT);
  const says = far > EPSILON ? off / far : 0;
  side.isWeak = says < WEAK;
  if (!side.isWeak || !side.isKnown) return poleHint;
  /* What was, as far as it is off the line now, and a little of what is said. */
  const share = (says / WEAK) ** 2;
  vec3.set(UPPER_DIR, side.toward[0] as number, side.toward[1] as number, side.toward[2] as number);
  projectOntoPlane(UPPER_DIR, CHAIN_DIR, UPPER_DIR);
  if (vec3.length(UPPER_DIR) <= EPSILON) return poleHint;
  vec3.normalize(UPPER_DIR, UPPER_DIR);
  if (off > EPSILON) vec3.scale(POLE_FLAT, POLE_FLAT, 1 / off);
  for (let c = 0; c < 3; c += 1)
    SIDED[c] =
      (ROOT_POS[c] as number) +
      ((UPPER_DIR[c] as number) * (1 - share) + (POLE_FLAT[c] as number) * share) * long;
  return SIDED;
}
/** Which side its middle is on after all, for the next time. */
function seen(side: BendSide, skeleton: Skeleton, mid: number): void {
  worldPosition(skeleton, mid, MID_POS);
  vec3.normalize(CHAIN_DIR, TO_TARGET);
  vec3.subtract(UPPER_DIR, MID_POS, ROOT_POS);
  projectOntoPlane(UPPER_DIR, CHAIN_DIR, UPPER_DIR);
  const off = vec3.length(UPPER_DIR);
  if (off <= EPSILON) return;
  for (let c = 0; c < 3; c += 1) side.toward[c] = (UPPER_DIR[c] as number) / off;
  side.isKnown = true;
}
const SIDED = new Float64Array(3);

/** Under this share of its length from its target, a limb is there: half a millimetre of an arm, and ten times what swinging it round loses. */
const SHORT = 1e-3;

/** A distance as a limb goes it that is slow to give the last of its length. */
function slowed(reach: number, longest: number, ease: number): number {
  const last = longest * Math.min(ease, 0.5);
  const free = longest - last;
  return last <= 0 || reach <= free ? reach : free + last * (1 - Math.exp((free - reach) / last));
}

/**
 * The other way about: where a limb's end is and where its middle points, from a skeleton that is posed. What `solveTwoBone` is
 * given to have the same limb again, for going over from joints that are turned to a hand that is held without a jump.
 *
 * False where the limb is straight, and so lies in no plane: the pole is then only where its middle is.
 */
export function readTwoBone(
  skeleton: Skeleton,
  root: number,
  mid: number,
  tip: number,
  target: Numbers,
  pole: Numbers,
): boolean {
  worldPosition(skeleton, root, ROOT_POS);
  worldPosition(skeleton, mid, MID_POS);
  worldPosition(skeleton, tip, TIP_POS);
  vec3.subtract(CHAIN_DIR, TIP_POS, ROOT_POS);
  vec3.normalize(CHAIN_DIR, CHAIN_DIR);
  vec3.subtract(UPPER_DIR, MID_POS, ROOT_POS);
  projectOntoPlane(UPPER_DIR, CHAIN_DIR, ELBOW_FLAT);
  const out = vec3.length(ELBOW_FLAT);
  const long = vec3.distance(ROOT_POS, MID_POS) + vec3.distance(MID_POS, TIP_POS);
  const bent = out > long * 1e-4;
  for (let c = 0; c < 3; c += 1) {
    target[c] = TIP_POS[c] as number;
    /* As far out again as the limb is long, so that a target that moves does not run past it. */
    pole[c] = (MID_POS[c] as number) + (bent ? ((ELBOW_FLAT[c] as number) / out) * long : 0);
  }
  return bent;
}

/**
 * An axis to bend the mid joint about: **the normal of the chain's own plane**.
 *
 * **Not "anything perpendicular to the bone", which is what this used to say and is what made the
 * solver land short.** The angle asked for above is the interior angle at the mid joint, and
 * rotating by `midWanted - midNow` produces exactly that angle only when the rotation happens *in*
 * the plane the angle is measured in. Any other axis turns the bone out of that plane instead, so
 * the interior angle changes by less than was asked and `|tip - root|` comes out short — after
 * which the aim step lands the tip on the right ray at the wrong distance.
 *
 * The old axis was the bone crossed with the *pole*, and **that is right exactly when the pole lies
 * in the chain's plane** — which is why this survived as long as it did. Every case in `ik.test.ts`
 * put the pole in that plane, and the first test written for the report did too and passed against
 * the unfixed solver. A knee's pole points where the character faces; the plane its leg bends in is
 * wherever the animation left it, and the two coincide only by accident.
 *
 * Reported from outside as a chain reaching its target on the second call and not the first, with
 * the residual falling to zero and staying there — which is a solver converging, and a closed-form
 * solver has nothing to converge. Held now by a leg with a 0.46 m thigh, a 0.44 m shin and a pole
 * off the plane: 0.028 short of its target without this, under a micrometre with it.
 *
 * **The pole is still what decides the bend for a chain with no plane.** A straight chain has
 * `root`, `mid` and `tip` collinear and the cross product below is zero; there is genuinely no
 * plane to bend in, and the pole is the only thing that can choose one. Two non-parallel fallbacks
 * follow it, so a bone parallel to one is not parallel to the other.
 */
function bendAxis(
  toRoot: vec3,
  toTip: vec3,
  poleHint: ArrayLike<number>,
  rootPos: vec3,
  out: vec3,
): void {
  vec3.cross(out, toRoot, toTip);
  if (vec3.length(out) > EPSILON) {
    vec3.normalize(out, out);
    return;
  }
  vec3.set(POLE, poleHint[0] as number, poleHint[1] as number, poleHint[2] as number);
  vec3.subtract(POLE, POLE, rootPos);
  vec3.cross(out, toTip, POLE);
  if (vec3.length(out) > EPSILON) {
    vec3.normalize(out, out);
    return;
  }
  vec3.cross(out, toTip, FALLBACK_POLE);
  if (vec3.length(out) <= EPSILON) vec3.cross(out, toTip, SECOND_FALLBACK);
  vec3.normalize(out, out);
}

/**
 * Spin the chain about the line to the target until the mid joint faces the pole.
 *
 * Both the elbow and the pole are projected onto the plane perpendicular to that line, because the
 * component *along* it is the part the spin cannot change — comparing the unprojected directions
 * would ask for a rotation that does not exist and answer with one that moves the tip.
 */
function rollTowardPole(
  skeleton: Skeleton,
  pose: Pose,
  root: number,
  mid: number,
  poleHint: ArrayLike<number>,
): void {
  worldPosition(skeleton, root, ROOT_POS);
  worldPosition(skeleton, mid, MID_POS);
  worldPosition(skeleton, tipOf(skeleton, mid), TIP_POS);
  vec3.subtract(TO_TARGET, TIP_POS, ROOT_POS);
  if (vec3.length(TO_TARGET) <= EPSILON) return;
  vec3.normalize(TO_TARGET, TO_TARGET);

  vec3.set(POLE, poleHint[0] as number, poleHint[1] as number, poleHint[2] as number);
  vec3.subtract(POLE, POLE, ROOT_POS);
  vec3.subtract(UPPER_DIR, MID_POS, ROOT_POS);

  projectOntoPlane(UPPER_DIR, TO_TARGET, ELBOW_FLAT);
  projectOntoPlane(POLE, TO_TARGET, POLE_FLAT);
  if (vec3.length(ELBOW_FLAT) <= EPSILON || vec3.length(POLE_FLAT) <= EPSILON) return;
  vec3.normalize(ELBOW_FLAT, ELBOW_FLAT);
  vec3.normalize(POLE_FLAT, POLE_FLAT);

  /* Signed about the aim direction, so the roll turns the short way and to the right side. */
  vec3.cross(AXIS, ELBOW_FLAT, POLE_FLAT);
  const angle = Math.atan2(vec3.dot(AXIS, TO_TARGET), vec3.dot(ELBOW_FLAT, POLE_FLAT));
  rotateJointAboutWorldAxis(skeleton, pose, root, TO_TARGET, angle);
}

/** The child of `joint` in this skeleton, which for a two-bone chain is its tip. */
function tipOf(skeleton: Skeleton, joint: number): number {
  for (let j = joint + 1; j < skeleton.jointCount; j++) {
    if (skeleton.joints[j]?.parent === joint) return j;
  }
  return joint;
}

/* Module scope, claimed once: a solve runs per chain per frame. */
const ROOT_POS = vec3.create();
const MID_POS = vec3.create();
const TIP_POS = vec3.create();
const TARGET = vec3.create();
const TO_TARGET = vec3.create();
const UPPER_DIR = vec3.create();
const CHAIN_DIR = vec3.create();
const TO_ROOT = vec3.create();
const TO_TIP = vec3.create();
const AXIS = vec3.create();
const POLE = vec3.create();
const ELBOW_FLAT = vec3.create();
const POLE_FLAT = vec3.create();
const AIM = quat.create();
/* Two non-parallel axes, so a target parallel to one is not parallel to the other. */
const FALLBACK_POLE = vec3.fromValues(0, 0, 1);
const SECOND_FALLBACK = vec3.fromValues(1, 0, 0);
