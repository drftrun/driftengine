/**
 * A blow, a grab or a kick that lands on what it is for. It was made for somebody of one height who stands in one place, and the one it is meant for is taller, crouches or has stepped aside: the limb
 * is brought over by what it would miss them by, as it goes out, and let go of as it comes back.
 *
 * **What it would miss by is asked of where it lands and not of where it is.** On its way back for a blow a fist is behind a shoulder, and what it lacks from there points somewhere else in every picture. So
 * `begin` is told where the end of the limb is when it lands, which the clip says at that moment of it.
 *
 * It is brought up, down and across, and **not nearer**: how far a blow goes is its reach, and a game's own rules hang on that. And only so far, or it goes round a corner.
 *
 * What it gives up is the body behind it: an arm has the help of the trunk by `ArmReach`, a kick has none. What would make it wrong is a mark that is somewhere else altogether, which wants another blow.
 */
import { solveTwoBone, readTwoBone } from '../ik.ts';
import { placedTurn, sizeOf } from '../ikMath.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { quat } from 'gl-matrix';
import type { ArmReach } from './armReach.ts';
import { smooth } from './footing.ts';
import { kneePole } from './kneePole.ts';
import type { JointRef } from './standing.ts';
import { jointOf } from './standing.ts';

/** What is bent: an arm by its `ArmReach`, or any limb of two bones. */
export type MarkLimb =
  | { readonly arm: ArmReach }
  | {
      readonly skeleton: Skeleton;
      readonly root: JointRef;
      readonly mid: JointRef;
      readonly tip: JointRef;
      readonly limits?: JointLimits;
      /**
       * Which way it folds, told in its first bone: for an elbow what is behind the upper arm, for a knee what is ahead of the thigh. **While it is all but straight nothing in it says so**: where its middle is then is
       * a hair to one side or the other, and folded by that an arm turned over about its own length from one picture to the next. With this it is asked of the bone, and of where the middle is only as far as it is bent (`kneePole`).
       */
      readonly fold?: ArrayLike<number>;
    };
/** What is brought over, how far at the most, and how long before and after it lands. */
export type MarkOptions = MarkLimb & {
  /** As far as it is ever brought over, in metres. 0.27 unless said. */
  readonly most?: number;
  /** For how long before it lands it is brought over, and for how long after that it is let go of, in seconds. 0.2 and 0.18 unless said. */
  readonly takes?: number;
  readonly goes?: number;
};

/** How soon it goes after a mark that moves, a second. */
const AFTER = 26;

const goal = new Float64Array(3);
const pole = new Float64Array(3);
const turn = quat.create();
const HOW: { limits?: JointLimits; tipTurn: quat } = { tipTurn: turn };

/** A blow, a grab or a kick brought over onto whoever it is for, up, down and across. `begin` it, and `step` it each picture. */
export class OntoMark {
  private readonly skeleton: Skeleton;
  private readonly root: number;
  private readonly mid: number;
  private readonly tip: number;
  private readonly arm: ArmReach | null;
  private readonly limits: JointLimits | undefined;
  private readonly fold: ArrayLike<number> | undefined;
  private readonly most: number;
  private readonly takes: number;
  private readonly goes: number;
  private readonly lands = new Float64Array(3);
  private readonly off = new Float64Array(3);
  private isNew = true;

  constructor(options: MarkOptions) {
    const { most = 0.27, takes = 0.2, goes = 0.18 } = options;
    this.most = most;
    this.takes = takes;
    this.goes = goes;
    if ('arm' in options) {
      const { arm } = options;
      this.arm = arm;
      this.skeleton = arm.skeleton;
      this.root = arm.root;
      this.mid = arm.mid;
      this.tip = arm.tip;
    } else {
      this.arm = null;
      this.skeleton = options.skeleton;
      const { joints } = options.skeleton;
      this.root = jointOf(joints, options.root);
      this.mid = jointOf(joints, options.mid);
      this.tip = jointOf(joints, options.tip);
      this.limits = options.limits;
      this.fold = options.fold;
    }
  }

  /** One begins, whose limb's end is at `lands` in the model when it lands. */
  begin(lands: ArrayLike<number>): void {
    for (let c = 0; c < 3; c += 1) this.lands[c] = lands[c] as number;
    this.off.fill(0);
    this.isNew = true;
    this.arm?.forget();
  }

  /**
   * Brings the limb over in `pose`, toward `mark` in the model, `toLanding` seconds before it lands or, less than nothing, after. Once it has landed what is the matter with the mark is none of
   * its business. Answers how much of what it would have missed by it was brought over by, 0 to 1.
   */
  step(pose: Pose, mark: ArrayLike<number>, toLanding: number, dtSec: number): number {
    const { skeleton, lands, off, root, mid, tip } = this;
    const share =
      toLanding >= 0 ? smooth(1 - toLanding / this.takes) : 1 - smooth(-toLanding / this.goes);
    if (toLanding < 0 && share <= 0) return 0;
    skeleton.applyPose(pose);
    if (toLanding >= 0) {
      /* The line it goes along, from where the limb hangs to where it lands: how near is the blow's own to say. */
      const { world } = skeleton;
      let x = (lands[0] as number) - (world[root * 16 + 12] as number);
      let z = (lands[2] as number) - (world[root * 16 + 14] as number);
      const flat = sizeOf(x, 0, z) || 1;
      x /= flat;
      z /= flat;
      for (let c = 0; c < 3; c += 1) goal[c] = (mark[c] as number) - (lands[c] as number);
      const near = (goal[0] as number) * x + (goal[2] as number) * z;
      goal[0] = (goal[0] as number) - near * x;
      goal[2] = (goal[2] as number) - near * z;
      const long = sizeOf(goal[0] as number, goal[1] as number, goal[2] as number);
      const by = long > this.most ? this.most / long : 1;
      const soon = this.isNew ? 1 : 1 - Math.exp(-AFTER * dtSec);
      this.isNew = false;
      for (let c = 0; c < 3; c += 1)
        off[c] = (off[c] as number) + ((goal[c] as number) * by - (off[c] as number)) * soon;
    }
    if (share <= 0) return 0;
    const isBent = readTwoBone(skeleton, root, mid, tip, goal, pole);
    if (this.fold !== undefined) kneePole(skeleton, root, mid, tip, this.fold, pole);
    for (let c = 0; c < 3; c += 1) goal[c] = (goal[c] as number) + (off[c] as number) * share;
    if (this.arm !== null) {
      WITH.pole = isBent ? pole : undefined;
      this.arm.reach(pose, goal, dtSec, WITH);
      return share;
    }
    placedTurn(turn, skeleton.world.subarray(tip * 16, tip * 16 + 16));
    HOW.limits = this.limits;
    solveTwoBone(skeleton, pose, root, mid, tip, goal, pole, HOW);
    return share;
  }
}
const WITH: { pole: Float64Array | undefined } = { pole: undefined };
