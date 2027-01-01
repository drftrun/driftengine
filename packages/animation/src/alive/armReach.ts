/**
 * An arm that puts its hand somewhere the way somebody does: with their trunk where the arm alone would not do, with the elbow where the
 * wrist has it easy, and never out straight.
 *
 * `solveTwoBone` puts a hand on a place and knows of nothing but two bones. Reached with that alone, what is a hand's breadth too far is
 * reached for with a stiff arm that ends short of it, a hand that is told how to be held is bent back at the wrist, and nobody
 * hears of either. So this goes first round what is about an arm:
 *
 * - **The trunk leans and turns and the shoulder comes along** as soon as an arm is nearly out, by as much as is missing and no more, and the
 *   head goes on looking where it looked.
 * - **The elbow is looked for** round the line from shoulder to hand, near where elbows hang: where the wrist bends least, not
 *   in the belly, and near where it was a frame ago.
 * - **A hand is turned over by its forearm** past what a wrist does, and bent no farther than `wrist`.
 * - **What is missing is told.** A hand that does not come to a thing holds nothing, and it is for a game to know.
 *
 * What it gives up is the rest of the body: hips stay where they are and so does the other arm, which is laid after this where it holds
 * something as well. What would make it wrong is a belly much larger than the shoulders it hangs from, since it is taken to be that wide.
 */
import { weighed } from '../ikKept.ts';
import { solveTwoBone } from '../ik.ts';
import { sizeOf } from '../ikMath.ts';
import { reachLacks } from '../ikKept.ts';
import type { ReachLacks } from '../ikKept.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { ElbowSwing, elbow, fore, hand, palm, pole, shoulder } from './elbowSwing.ts';
import type { PersonJoints } from './standing.ts';
import {
  aboutInto,
  joinInto,
  jointOf,
  standIn,
  turnInto,
  turns,
  within,
  withinInto,
} from './standing.ts';
import { cross, dot, placed, unit } from './threes.ts';
import { TrunkLean } from './trunkLean.ts';

/** What an arm is held to while it reaches: its limits, how far its hand is bent, and how much the elbow does for that. */
export interface ArmReachOptions {
  /** What the joints are kept to while it is worked out. */
  readonly limits?: JointLimits;
  /** How far a hand is bent from its forearm at most, in degrees, whatever it is told. 65 unless said. */
  readonly wrist?: number;
  /** How much an elbow goes out of its way for the wrist, 0 to 1. 1 unless said. */
  readonly spares?: number;
  /**
   * How much of what a hand is turned over its forearm does from the first, 0 to 1. A forearm has two bones that turn about each other, so half of it is what is seen in anybody. Not at all unless said: then the forearm begins where a
   * wrist has had enough, which is for a skin with joints in between (`helperJoints`).
   */
  readonly forearm?: number;
}
/** How to reach on one frame. One object may be kept and written to again. */
export interface HowToReach {
  /** How the hand is to be turned in the model, four numbers. Else it goes along with the forearm, as the movement has it. */
  readonly turn?: ArrayLike<number> | undefined;
  /** How much of it is done, 0 to 1. */
  readonly weight?: number;
  /** How much the trunk helps, 0 to 1: 0 for somebody who is tied to a chair, or whose trunk a throw needs where it is. */
  readonly trunk?: number;
  /** A place in the model that the elbow is to point at, where it hangs is not good enough. */
  readonly pole?: ArrayLike<number> | undefined;
}

const PLAIN: HowToReach = {};
/** This near, in arms, a hand is there. */
const THERE = 4e-3;
/** How far a hand is turned over by its wrist before its forearm goes with it, in radians, and how far that goes. */
const [OVER, FOREARM] = [0.85, 1.25];
const RAD = Math.PI / 180;

const goal = new Float64Array(3);
const lean = new Float64Array(3);
const tipAt = new Float64Array(3);
const about = new Float64Array(4);
const wanted = new Float64Array(4);

/** One arm of one body. */
export class ArmReach {
  /** How far the hand was from where it was sent the last time, in metres, and how far its wrist would have had to bend for it, in degrees. */
  short = 0;
  bent = 0;
  /** And how far that was out of what the arm reaches, once the trunk had helped. */
  readonly lacks: ReachLacks = { tooFar: 0, tooNear: 0 };
  /** Its joints: where it hangs, its bend and its hand. */
  readonly root: number;
  readonly mid: number;
  readonly tip: number;
  private readonly trunk: TrunkLean;
  private readonly elbow: ElbowSwing;
  private readonly wrist: number;
  private readonly limits: JointLimits | undefined;
  private readonly how: { limits?: JointLimits } = {};

  /** `rest` is the skeleton standing as it was built. */
  private readonly forearm: number;

  constructor(
    readonly skeleton: Skeleton,
    person: PersonJoints,
    side: 'left' | 'right',
    rest: Pose,
    { limits, wrist = 65, spares = 1, forearm = 0 }: ArmReachOptions = {},
  ) {
    const { joints } = skeleton;
    const arm = person[side];
    this.root = jointOf(joints, arm.upperArm);
    this.mid = jointOf(joints, arm.forearm);
    this.tip = jointOf(joints, arm.hand);
    this.wrist = wrist * RAD;
    this.forearm = forearm;
    this.limits = limits;
    if (limits !== undefined) this.how.limits = limits;
    this.trunk = new TrunkLean(joints, person, side, limits);
    this.elbow = new ElbowSwing(joints, person, side, rest, this.wrist, spares);
  }

  /** From shoulder to wrist, stretched, in metres. */
  get long(): number {
    return this.elbow.upper + this.elbow.lower;
  }

  /** Forget where the elbow was: the body was put somewhere else, or the hand lets go of one thing and goes to another far from it. */
  forget(): void {
    this.elbow.forget();
  }

  /**
   * The hand to `target`, in the model, in a pose that is otherwise done. Answers how many metres are missing: 0 where it is there. The
   * skeleton is current when this returns, unless `weight` is 0, which leaves all of it as it was.
   */
  reach(pose: Pose, target: ArrayLike<number>, dtSec: number, how: HowToReach = PLAIN): number {
    const { skeleton, limits, root, mid, tip } = this;
    const { joints } = skeleton;
    const { turn, weight = 1, trunk = 1 } = how;
    this.short = this.bent = this.lacks.tooFar = this.lacks.tooNear = 0;
    if (weight <= 0) return 0;
    for (let c = 0; c < 3; c += 1) goal[c] = target[c] as number;
    standIn(joints, pose);
    const long = this.elbow.upper + this.elbow.lower;
    if (trunk > 0) this.trunk.toward(pose, goal, long, trunk * weight);
    placed(root, shoulder);
    const far = sizeOf(
      (goal[0] as number) - (shoulder[0] as number),
      (goal[1] as number) - (shoulder[1] as number),
      (goal[2] as number) - (shoulder[2] as number),
    );
    reachLacks(far, this.elbow.upper, this.elbow.lower, limits, pose, mid, tip, this.lacks);
    this.elbow.find(goal, turn, how.pole, dtSec);
    weighed.keep(pose, root, mid, tip);
    solveTwoBone(skeleton, pose, root, mid, tip, goal, pole, this.how);
    standIn(joints, pose);
    if (turn !== undefined) this.turned(pose, turn);
    placed(tip, tipAt);
    const off = sizeOf(
      (tipAt[0] as number) - (target[0] as number),
      (tipAt[1] as number) - (target[1] as number),
      (tipAt[2] as number) - (target[2] as number),
    );
    this.short = off < long * THERE ? 0 : off;
    if (limits?.keeps(tip) === true) limits.hold(tip, pose.rotation, tip * 4, 'hard');
    if (weight < 1) weighed.back(pose, weight);
    skeleton.applyPose(pose, root);
    return this.short;
  }

  /** The hand as it was told to be, as far as a wrist goes, and what it is turned over by past that done by its forearm. */
  private turned(pose: Pose, turn: ArrayLike<number>): void {
    const { root, mid, tip } = this;
    placed(root, shoulder);
    placed(mid, elbow);
    placed(tip, fore);
    for (let c = 0; c < 3; c += 1) fore[c] = (fore[c] as number) - (elbow[c] as number);
    unit(fore);
    for (let c = 0; c < 4; c += 1) wanted[c] = turn[c] as number;
    const bend = Math.acos(within(dot(hand, fore), -1, 1));
    this.bent = bend / RAD;
    if (bend > this.wrist) {
      cross(hand, fore, lean);
      if (unit(lean) > 1e-9) {
        aboutInto(
          about,
          0,
          lean[0] as number,
          lean[1] as number,
          lean[2] as number,
          bend - this.wrist,
        );
        joinInto(wanted, 0, about, 0, wanted, 0);
        turnInto(palm, 0, about, 0, palm[0] as number, palm[1] as number, palm[2] as number);
      }
    }
    const over = this.elbow.over();
    /* Right round, where neither way is the shorter, it is not done at all, or it would go from one side to the other in a frame. */
    const round = ((Math.PI - Math.abs(over)) * FOREARM) / (Math.PI - OVER - FOREARM);
    const past =
      Math.min(FOREARM, round, Math.max(this.forearm * Math.abs(over), Math.abs(over) - OVER, 0)) *
      Math.sign(over);
    if (past !== 0) {
      aboutInto(about, 0, fore[0] as number, fore[1] as number, fore[2] as number, past);
      joinInto(turns, mid * 4, about, 0, turns, mid * 4);
      withinInto(pose.rotation, mid * 4, turns, root * 4, turns, mid * 4);
    }
    withinInto(pose.rotation, tip * 4, turns, mid * 4, wanted, 0);
  }
}
