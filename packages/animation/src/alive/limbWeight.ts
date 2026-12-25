/**
 * The weight of a head, an arm, a leg.
 *
 * Each goes after where the movement has it on a spring of its own, in the world and not in the body: so a trunk that turns leaves
 * its arms behind for a moment, and they come on past it when it stops. On the feet there is a little of it. In the air and on the
 * floor there is a lot, and the springs are slack.
 *
 * It is what a ragdoll is for, without one: the movement is always what it comes back to, so nothing can shake, and it cannot meet
 * the ground or another body either. A body that has to lie on stairs wants a ragdoll.
 */
import type { Joint } from '@driftengine/drft';

import { sizeOf } from '../ikMath.ts';
import type { Pose } from '../pose.ts';
import type { PersonJoints } from './standing.ts';
import {
  awayInto,
  joinInto,
  jointOf,
  standIn,
  turnOfAxis,
  turnOfMatrix,
  turns,
  within,
  withinInto,
} from './standing.ts';

/** Limbs that do just what they are told, added together: the one that strikes, or both arms of somebody who aims. */
export const LIMBS = { leftArm: 1, rightArm: 2, leftLeg: 4, rightLeg: 8, head: 16 } as const;

/** What is known of the body on a frame. One object may be kept and written to again. */
export interface WeightNow {
  /** How much of it there is: 0 is none and leaves the pose alone, 1 is somebody of ordinary weight. */
  readonly amount: number;
  /** How far the body has let go of itself: 0 on its feet, some 0.2 as it is hit, 0.7 as it flies or falls, 1 senseless. */
  readonly loose: number;
  /** Which limbs are held to the movement: see `LIMBS`. */
  readonly firm: number;
}

/**
 * How much of each joint's lag is seen on the feet and let go, and how quick its spring is beside the others'. A head is five kilos
 * on a thin neck: it is later than an arm, and goes on farther. A leg somebody stands on has none.
 */
const SEEN = {
  neck: [0.34, 0.6, 0.74],
  head: [0.58, 0.82, 0.62],
  upperArm: [0.16, 0.62, 1],
  forearm: [0.24, 0.74, 1],
  hand: [0.34, 0.8, 1],
  thigh: [0, 0.3, 1],
  shin: [0, 0.42, 1],
  foot: [0, 0.45, 1],
} as const;
/** How quick a spring is, in turns a second, and how soon it is still: on the feet, and let go. */
const QUICK = [7.5, 3.4] as const;
const DAMPED = [0.8, 0.48] as const;
/** As far as a joint is ever seen to lag, in radians, on the feet, and how much farther let go. */
const MOST = 0.45;
const MORE = 0.75;
/** Past this, in radians, nobody's arm was left behind: the body was put somewhere else. */
const PUT = 2.4;
/** The longest a spring is worked on at once, in seconds, and the longest frame it is worked through at all. */
const STEP = 1 / 120;
const LONGEST = 0.25;

interface Weight {
  readonly joint: number;
  readonly limb: number;
  readonly stands: number;
  readonly hangs: number;
  readonly quick: number;
  /** How much of its lag is shown now. */
  share: number;
}

const body = new Float64Array(4);
const told = new Float64Array(4);
const goal = new Float64Array(4);
const axis = new Float64Array(3);
const turned = new Float64Array(4);

/** The weight of one body’s head and limbs: left behind as it turns, and on past it as it stops. */
export class LimbWeight {
  private readonly weights: readonly Weight[];
  /** By joint: its weight's place in the list, or -1. */
  private readonly of: Int16Array;
  /** Where each weight is turned, where its movement had it last, and how fast it goes round. */
  private readonly at: Float64Array;
  private readonly was: Float64Array;
  private readonly speed: Float64Array;
  /** Each joint's turn from the body once its weight is in it. */
  private readonly now: Float64Array;
  private loose = 0;
  private known = false;

  constructor(
    private readonly joints: readonly Joint[],
    { neck, head, left, right }: PersonJoints,
  ) {
    const list: Weight[] = [];
    const add = (part: keyof typeof SEEN, joint: number | string, limb: number): void => {
      const [stands, hangs, quick] = SEEN[part];
      list.push({ joint: jointOf(joints, joint), limb, stands, hangs, quick, share: 0 });
    };
    add('neck', neck, LIMBS.head);
    add('head', head, LIMBS.head);
    for (const [side, arm, leg] of [
      [left, LIMBS.leftArm, LIMBS.leftLeg],
      [right, LIMBS.rightArm, LIMBS.rightLeg],
    ] as const) {
      for (const part of ['upperArm', 'forearm', 'hand'] as const) add(part, side[part], arm);
      for (const part of ['thigh', 'shin', 'foot'] as const) add(part, side[part], leg);
    }
    this.weights = list;
    this.of = new Int16Array(joints.length).fill(-1);
    list.forEach((one, i) => (this.of[one.joint] = i));
    this.at = new Float64Array(list.length * 4);
    this.was = new Float64Array(list.length * 4);
    this.speed = new Float64Array(list.length * 3);
    this.now = new Float64Array(joints.length * 4);
  }

  /** The body was put somewhere else: every limb is where it is told to be, and still. */
  settle(): void {
    this.known = false;
  }

  /**
   * Put the weight into a pose. `at` is where the body is in the world, as a matrix of one size every way. Answers whether it
   * changed the pose, which it leaves as it was to the last bit with an `amount` of 0.
   */
  step(
    pose: Pose,
    at: ArrayLike<number>,
    dtSec: number,
    { amount, loose, firm }: WeightNow,
  ): boolean {
    if (amount <= 0) {
      this.known = false;
      return false;
    }
    const { joints, weights, now } = this;
    if (dtSec > LONGEST) this.known = false;
    if (!this.known) {
      this.loose = 0;
      for (const one of weights) one.share = 0;
      this.speed.fill(0);
    }
    this.loose +=
      (within(loose, 0, 1) - this.loose) * (1 - Math.exp(-dtSec * (loose > this.loose ? 14 : 11)));
    standIn(joints, pose);
    turnOfMatrix(at, body);
    const slack = this.loose;
    const quick = 2 * Math.PI * (QUICK[0] + (QUICK[1] - QUICK[0]) * slack);
    const still = DAMPED[0] + (DAMPED[1] - DAMPED[0]) * slack;
    const most = MOST + MORE * slack;
    const steps = Math.max(1, Math.ceil(dtSec / STEP - 1e-6));
    let changed = false;
    for (let j = 0; j < joints.length; j += 1) {
      const { parent } = joints[j] as Joint;
      const i = this.of[j] as number;
      if (i < 0) {
        /* Nothing of its own: it goes along with what it hangs from. */
        if (parent < 0)
          for (let c = 0; c < 4; c += 1) now[j * 4 + c] = pose.rotation[j * 4 + c] as number;
        else joinInto(now, j * 4, now, parent * 4, pose.rotation, j * 4);
        continue;
      }
      const one = weights[i] as Weight;
      joinInto(told, 0, body, 0, turns, j * 4);
      this.swing(i, one, quick * one.quick, still * (one.quick < 1 ? 0.82 : 1), dtSec, steps);
      awayInto(axis, 0, told, 0, this.at, i * 4);
      let far = sizeOf(axis[0] as number, axis[1] as number, axis[2] as number);
      if (far > PUT) {
        this.seat(i);
        axis.fill(0);
        far = 0;
      }
      const held = (firm & one.limb) !== 0;
      const wants = held
        ? 0
        : within((one.stands + (one.hangs - one.stands) * slack) * amount, 0, 1);
      one.share += (wants - one.share) * (1 - Math.exp(-dtSec * (held ? 30 : 9)));
      const by = one.share * (far > most ? most / far : 1);
      if (by * far < 1e-5) {
        /* Where it was told to be, whatever became of what it hangs from. */
        for (let c = 0; c < 4; c += 1) now[j * 4 + c] = turns[j * 4 + c] as number;
        if (changed && parent >= 0) withinInto(pose.rotation, j * 4, now, parent * 4, now, j * 4);
        continue;
      }
      /* Its lag told from the body again, since that is what a pose is told from. */
      turnOfAxis(
        turned,
        0,
        (axis[0] as number) * by,
        (axis[1] as number) * by,
        (axis[2] as number) * by,
      );
      joinInto(goal, 0, turned, 0, told, 0);
      withinInto(now, j * 4, body, 0, goal, 0);
      if (parent < 0)
        for (let c = 0; c < 4; c += 1) pose.rotation[j * 4 + c] = now[j * 4 + c] as number;
      else withinInto(pose.rotation, j * 4, now, parent * 4, now, j * 4);
      changed = true;
    }
    this.known = true;
    return changed;
  }

  /** One spring over a frame, after a place that went evenly from where it was to where it is told to be. */
  private swing(
    i: number,
    one: Weight,
    quick: number,
    still: number,
    dtSec: number,
    steps: number,
  ): void {
    const { at, was, speed } = this;
    const o = i * 4;
    if (!this.known) {
      this.seat(i);
      return;
    }
    if (dtSec <= 0) return;
    const h = dtSec / steps;
    const pull = quick * quick;
    const drag = 2 * quick * still;
    let side = 0;
    for (let c = 0; c < 4; c += 1) side += (was[o + c] as number) * (told[c] as number);
    const sign = side < 0 ? -1 : 1;
    for (let n = 1; n <= steps; n += 1) {
      const t = n / steps;
      let size = 0;
      for (let c = 0; c < 4; c += 1) {
        const x = (was[o + c] as number) * (1 - t) + (told[c] as number) * sign * t;
        goal[c] = x;
        size += x * x;
      }
      size = 1 / (Math.sqrt(size) || 1);
      for (let c = 0; c < 4; c += 1) goal[c] = (goal[c] as number) * size;
      awayInto(axis, 0, at, o, goal, 0);
      for (let c = 0; c < 3; c += 1) {
        const v = speed[i * 3 + c] as number;
        speed[i * 3 + c] = v + ((axis[c] as number) * pull - v * drag) * h;
      }
      turnOfAxis(
        turned,
        0,
        (speed[i * 3] as number) * h,
        (speed[i * 3 + 1] as number) * h,
        (speed[i * 3 + 2] as number) * h,
      );
      joinInto(at, o, turned, 0, at, o);
    }
    let size = 0;
    for (let c = 0; c < 4; c += 1) size += (at[o + c] as number) ** 2;
    size = 1 / (Math.sqrt(size) || 1);
    for (let c = 0; c < 4; c += 1) {
      at[o + c] = (at[o + c] as number) * size;
      was[o + c] = told[c] as number;
    }
  }

  /** A weight where it is told to be, and still. */
  private seat(i: number): void {
    for (let c = 0; c < 4; c += 1) this.at[i * 4 + c] = this.was[i * 4 + c] = told[c] as number;
    for (let c = 0; c < 3; c += 1) this.speed[i * 3 + c] = 0;
  }
}
