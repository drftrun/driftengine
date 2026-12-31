/**
 * An arm or a leg that somebody else has hold of, taken along by the hand that has it: led by the wrist, held back by a sleeve, a kick that was caught.
 *
 * **It goes by the place it is held at and not by its end.** Held near the elbow a hand has farther to go for it than the place that is held; and it is put there by how its two bones bend, on the
 * side its elbow was. It comes there as something with a weight does, and goes back the same way once it is let go of.
 *
 * What it gives up is the body it hangs from: pulled hard somebody steps after their arm, which is a movement of its own. How far it falls short is told, for a grip to give by. The hand that holds is the
 * other's, laid on it by `BodyTouch.rest` with `of`.
 */
import { readTwoBone, solveTwoBone } from '../ik.ts';
import { sizeOf } from '../ikMath.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { settle } from '../settling.ts';
import { kneePole } from './kneePole.ts';
import type { JointRef } from './standing.ts';
import { jointOf, places, standIn, turnInto, turns, within } from './standing.ts';

/** The limb: where it begins, where it bends and where it ends, and how far its joints go. */
export interface LedJoints {
  readonly root: JointRef;
  readonly mid: JointRef;
  readonly tip: JointRef;
  readonly limits?: JointLimits;
  /**
   * Which way it folds, told in its first bone: for an elbow what is behind the upper arm, for a knee what is ahead of the thigh. **While it is all but straight nothing in it says so**: where its middle is then is
   * a hair to one side or the other, and folded by that an arm turned over about its own length from one picture to the next. With this it is asked of the bone, and of where the middle is only as far as it is bent (`kneePole`).
   */
  readonly fold?: ArrayLike<number>;
}
/** Where it is held on a frame. One object may be kept and written to again. */
export interface HeldBy {
  /** The joint whose part is held, the middle one or the end, and where on it, told in that joint. */
  readonly joint: JointRef;
  readonly at: ArrayLike<number>;
  /** Where the hand that has it is, in the model of whoever is held. */
  readonly to: ArrayLike<number>;
  /** How much it has it, 0 to 1. */
  readonly weight: number;
}

/** How soon it is where it is taken, in seconds, and how soon back. */
const [COMES, GOES] = [0.16, 0.3];
/** How often it is looked at again how far the place that is held is from there. */
const LOOKS = 4;
const NOTHING = 1e-6;
/** And so near, in metres, a hand is where it is held for it to be looked at no further. */
const NEAR = 5e-5;

const goal = new Float64Array(3);
const pole = new Float64Array(3);
const from = new Float64Array(3);
const spot = new Float64Array(3);
const wants = new Float64Array(3);
const HOW: { limits?: JointLimits; ease: number; isPosed: boolean } = { ease: 0.03, isPosed: true };

/** An arm or a leg that somebody else has hold of, taken along by the place it is held at. */
export class LedLimb {
  private readonly root: number;
  private readonly mid: number;
  private readonly tip: number;
  private readonly limits: JointLimits | undefined;
  private readonly fold: ArrayLike<number> | undefined;
  /** How far its end is moved, and how fast that goes. */
  private readonly off = new Float64Array(3);
  private readonly fast = new Float64Array(3);

  constructor(
    private readonly skeleton: Skeleton,
    { root, mid, tip, limits, fold }: LedJoints,
  ) {
    const { joints } = skeleton;
    this.root = jointOf(joints, root);
    this.mid = jointOf(joints, mid);
    this.tip = jointOf(joints, tip);
    this.limits = limits;
    this.fold = fold;
  }

  /** It is where it is animated at once. */
  forget(): void {
    this.off.fill(0);
    this.fast.fill(0);
  }

  /** On by `dtSec`, and the limb moved in `pose`. `held` is null for one that nobody has. Answers how far the place that is held is from the hand that has it, in metres. */
  step(pose: Pose, held: HeldBy | null, dtSec: number): number {
    const { skeleton, root, mid, tip, off, fast } = this;
    const { joints } = skeleton;
    HOW.limits = this.limits;
    skeleton.applyPose(pose);
    /* Of a limb that is straight the pole is where its middle is, and it bends there. */
    readTwoBone(skeleton, root, mid, tip, from, pole);
    if (this.fold !== undefined) kneePole(skeleton, root, mid, tip, this.fold, pole);
    wants.fill(0);
    const weight = held === null ? 0 : within(held.weight, 0, 1);
    if (held !== null && weight > 0) {
      const j = jointOf(joints, held.joint);
      for (let c = 0; c < 4; c += 1) {
        KEPT[c] = pose.rotation[root * 4 + c] as number;
        KEPT[c + 4] = pose.rotation[mid * 4 + c] as number;
      }
      for (let look = 0; look < LOOKS; look += 1) {
        this.placed(pose, j, held.at);
        let far = 0;
        for (let c = 0; c < 3; c += 1) {
          const by = (held.to[c] as number) - (spot[c] as number);
          far += by * by;
          wants[c] = (wants[c] as number) + by;
        }
        if (far < NEAR * NEAR) break;
        for (let c = 0; c < 3; c += 1) goal[c] = (from[c] as number) + (wants[c] as number);
        solveTwoBone(skeleton, pose, root, mid, tip, goal, pole, HOW);
      }
      for (let c = 0; c < 4; c += 1) {
        pose.rotation[root * 4 + c] = KEPT[c] as number;
        pose.rotation[mid * 4 + c] = KEPT[c + 4] as number;
      }
      for (let c = 0; c < 3; c += 1) wants[c] = (wants[c] as number) * weight;
    }
    /* As something with a weight goes there, and never past it: worked out for any length of time. */
    const k = 4 / (weight > 0 ? COMES : GOES);
    let much = 0;
    for (let c = 0; c < 3; c += 1) {
      settle(off, fast, c, wants[c] as number, k, dtSec);
      much += Math.abs(off[c] as number);
    }
    if (much > NOTHING) {
      for (let c = 0; c < 3; c += 1) goal[c] = (from[c] as number) + (off[c] as number);
      solveTwoBone(skeleton, pose, root, mid, tip, goal, pole, HOW);
    }
    if (held === null || weight <= 0) return 0;
    this.placed(pose, jointOf(joints, held.joint), held.at);
    return sizeOf(
      (held.to[0] as number) - (spot[0] as number),
      (held.to[1] as number) - (spot[1] as number),
      (held.to[2] as number) - (spot[2] as number),
    );
  }

  /** Where a place told in a joint is, into `spot`. */
  private placed(pose: Pose, j: number, told: ArrayLike<number>): void {
    standIn(this.skeleton.joints, pose);
    turnInto(spot, 0, turns, j * 4, told[0] as number, told[1] as number, told[2] as number);
    for (let c = 0; c < 3; c += 1) spot[c] = (spot[c] as number) + (places[j * 3 + c] as number);
  }
}
const KEPT = new Float32Array(8);
