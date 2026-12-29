/**
 * What somebody has between their fingers, and how both arms go about it: the hand that shows a thing to whoever reads it, and the other one at its corner.
 *
 * **It is decided on the arm as it will be, and not as it is.** A hand on its way up from a hip would choose how a card stands in it by a wrist that hangs, and have it a quarter round once it is up. So an arm nobody sees goes
 * there first, all of the way, and the one that is drawn comes after it by as much as it is told.
 *
 * The second hand goes by the thing: where its corner is once the first hand has it, turned as that has it, and with its own angle in the pinch free for its own wrist.
 */
import { quat } from 'gl-matrix';

import { placedTurn } from '../ikMath.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import type { Skeleton } from '../skeleton.ts';
import { ArmReach } from './armReach.ts';
import { inBody, spot, standAt } from './bodyPlace.ts';
import { LIMBS } from './limbWeight.ts';
import type { Pinch } from './pinch.ts';
import { Reading } from './reading.ts';
import type { PersonJoints } from './standing.ts';
import { jointOf, turnInto } from './standing.ts';

/** How a hand has a thin thing for a frame: see `PersonBody.holds`. */
export interface HowToHold {
  /** Who reads it: a place in the world, or `eyes`, their own. Left out the hand is turned as the movement has it. */
  readonly reads?: ArrayLike<number> | 'eyes';
  /** Where it is held, in the world. Where the movement has the hand unless said. */
  readonly at?: ArrayLike<number>;
  /** How much of it, 0 to 1: let it come and go over a quarter of a second. */
  readonly weight?: number;
  /** How much the trunk helps with that. Not at all unless said. */
  readonly trunk?: number;
  /** How it stands in the pinch, in radians from straight out of the hand, for a thing that goes only one way. Found for the wrist unless said. */
  readonly angle?: number;
  /** It is read from the side of the fingers, by somebody it is shown to. */
  readonly isTurnedAway?: boolean;
  /** The other hand has it as well, so far to the right and up on it from where this one has, as whoever reads it sees that. */
  readonly other?: { readonly pinch: Pinch; readonly x: number; readonly y: number };
}

type Side = 'left' | 'right';
interface Hand {
  readonly joint: number;
  readonly bit: number;
  readonly reading: Reading;
  /** The arm that is drawn, and the one that goes ahead. */
  readonly arm: ArmReach;
  readonly ahead: ArmReach;
  /** How the hand is to be turned, as it was last. */
  readonly turn: Float64Array;
  pinch: Pinch | null;
  how: HowToHold;
  asked: boolean;
  was: boolean;
  isNew: boolean;
}

/** Where somebody's eyes are from the joint of their head, up and ahead, in metres. */
const EYES_UP = 0.09;
const EYES_AHEAD = 0.08;
/** How often an arm goes ahead before how a thing stands in the pinch is settled: what is easiest for the wrist moves the elbow, and that is easier again. */
const AHEAD = 3;
/**
 * Elbows hang in whoever reads, and go nowhere for the wrist: how the thing stands in the pinch has spared it already, and an elbow out like a wing is the first thing anybody sees. The forearm does half of what the hand is turned over, as
 * its two bones do.
 */
const ARMS = { spares: 0, forearm: 0.5 } as const;

const goal = new Float64Array(3);
const place = new Float64Array(3);
const axis = new Float64Array(3);
const sees = new Float64Array(3);
const thing = new Float64Array(4);
const wanted = new Float64Array(4);
const seen = new Float32Array(16);
const seenTurn = quat.create();
const HOW: { weight: number; trunk: number; turn: ArrayLike<number> | undefined } = {
  weight: 1,
  trunk: 0,
  turn: undefined,
};
const SIDES = ['left', 'right'] as const;

/** Both hands of somebody and what is between their fingers. `PersonBody` has one. */
export class Holding {
  private readonly hands: Readonly<Record<Side, Hand>>;
  private readonly head: number;
  private readonly trial: Pose;

  constructor(
    private readonly skeleton: Skeleton,
    person: PersonJoints,
    rest: Pose,
    limits?: JointLimits,
  ) {
    const { joints } = skeleton;
    this.head = jointOf(joints, person.head);
    this.trial = createPose(joints.length);
    const kept = limits === undefined ? {} : { limits };
    const hand = (side: Side): Hand => ({
      joint: jointOf(joints, person[side].hand),
      bit: side === 'left' ? LIMBS.leftArm : LIMBS.rightArm,
      reading: new Reading(joints, rest, person, side),
      arm: new ArmReach(skeleton, person, side, rest, { ...kept, ...ARMS }),
      ahead: new ArmReach(skeleton, person, side, rest, { ...kept, ...ARMS }),
      turn: new Float64Array(4),
      pinch: null,
      how: {},
      asked: false,
      was: false,
      isNew: true,
    });
    this.hands = { left: hand('left'), right: hand('right') };
  }

  /** How a hand shows what it has: how far from facing its reader, and what the arm does for it. */
  readingOf(side: Side): Reading {
    return this.hands[side].reading;
  }

  /** Have a hand hold a thing in the next `apply`, and in that one alone. */
  holds(side: Side, pinch: Pinch, how: HowToHold): void {
    const one = this.hands[side];
    if (!one.was || one.pinch !== pinch) one.isNew = true;
    one.pinch = pinch;
    one.how = how;
    one.asked = true;
    if (how.other === undefined) return;
    const second = this.hands[side === 'left' ? 'right' : 'left'];
    if (one.isNew || second.pinch !== how.other.pinch) second.isNew = true;
    second.pinch = how.other.pinch;
  }

  /** Where whoever holds a thing to read it themselves has it, in the world, into `out`: what their head is turned to. How much of it, and 0 where nobody reads anything. */
  looksAt(shown: Pose, model: ArrayLike<number>, out: Float64Array): number {
    for (const side of SIDES) {
      const { asked, was, how } = this.hands[side];
      if (!asked || how.reads !== 'eyes') continue;
      if (how.at !== undefined) for (let c = 0; c < 3; c += 1) out[c] = how.at[c] as number;
      else if (was) {
        this.thingIn(shown, side, place, thing);
        for (let c = 0; c < 3; c += 1)
          out[c] =
            (model[c] as number) * (place[0] as number) +
            (model[4 + c] as number) * (place[1] as number) +
            (model[8 + c] as number) * (place[2] as number) +
            (model[12 + c] as number);
      } else continue;
      return how.weight ?? 1;
    }
    return 0;
  }

  /** Nothing of where their arms were is left. */
  forget(): void {
    for (const side of SIDES) {
      const one = this.hands[side];
      one.isNew = true;
      one.arm.forget();
      one.ahead.forget();
    }
  }

  /** All that was asked for, in a pose that is finished but for this. The skeleton is left in it. `model` is where they stand. Answers which arms were sent somewhere, of `LIMBS`. */
  apply(pose: Pose, model: ArrayLike<number>, dtSec: number): number {
    let sent = 0;
    for (const side of SIDES) {
      const one = this.hands[side];
      const { asked } = one;
      one.asked = false;
      one.was = asked;
      if (asked)
        sent |= this.shows(pose, model, dtSec, one, this.hands[side === 'left' ? 'right' : 'left']);
    }
    return sent;
  }

  /** Where the thing in a hand is in a pose and how it is turned, in the body. */
  thingIn(pose: Pose, side: Side, at: Float64Array, turned: Float64Array): void {
    const { pinch, reading } = this.hands[side];
    if (pinch === null) throw new Error(`the ${side} hand holds nothing`);
    reading.holds(pose, pinch, at, turned);
  }

  /**
   * Once more by how the hand came to be turned, which is as far as an arm does and not always as it was told: three degrees short of that a thing between the fingertips is most of a centimetre beside its place.
   */
  private again(pose: Pose, one: Hand, wrist: () => void): void {
    const { skeleton } = this;
    for (let i = 0; i < 16; i += 1) seen[i] = skeleton.world[one.joint * 16 + i] as number;
    placedTurn(seenTurn, seen);
    /* Mostly it is turned as it was told, and then it is there already. */
    let same = 0;
    for (let c = 0; c < 4; c += 1) same += (one.turn[c] as number) * (seenTurn[c] as number);
    if (Math.abs(same) > 1 - 1e-6) return;
    wanted.set(one.turn);
    for (let c = 0; c < 4; c += 1) one.turn[c] = seenTurn[c] as number;
    wrist();
    one.arm.reach(pose, goal, 0, HOW);
    one.turn.set(wanted);
  }

  private shows(
    pose: Pose,
    model: ArrayLike<number>,
    dtSec: number,
    one: Hand,
    second: Hand,
  ): number {
    const { skeleton, trial } = this;
    const { reads, at, weight = 1, trunk = 0, angle, isTurnedAway = false, other } = one.how;
    const pinch = one.pinch as Pinch;
    pinch.grip.apply(pose, weight);
    let sent = 0;
    if (reads !== undefined || at !== undefined) {
      sent |= one.bit;
      skeleton.applyPose(pose);
      const { world } = skeleton;
      standAt(model);
      if (reads === 'eyes') {
        const h = this.head * 16 + 12;
        for (let c = 0; c < 3; c += 1)
          sees[c] = (world[h + c] as number) + (c === 1 ? EYES_UP : c === 2 ? EYES_AHEAD : 0);
      } else if (reads !== undefined) {
        inBody(reads);
        sees.set(spot);
      }
      for (let i = 0; i < 16; i += 1) seen[i] = world[one.joint * 16 + i] as number;
      placedTurn(seenTurn, seen);
      if (at !== undefined) inBody(at);
      /* Where the wrist is for the thing to be there, with the hand turned so. */
      const wrist = (): void => {
        for (let c = 0; c < 3; c += 1)
          goal[c] = at === undefined ? (seen[12 + c] as number) : (place[c] as number);
        if (at === undefined) return;
        turnInto(
          axis,
          0,
          one.turn,
          0,
          pinch.at[0] as number,
          pinch.at[1] as number,
          pinch.at[2] as number,
        );
        for (let c = 0; c < 3; c += 1) goal[c] = (goal[c] as number) - (axis[c] as number);
      };
      if (at !== undefined) place.set(spot);
      if (one.isNew || reads === undefined)
        for (let c = 0; c < 4; c += 1) one.turn[c] = seenTurn[c] as number;
      if (reads !== undefined)
        for (let k = one.isNew ? AHEAD : 1; k > 0; k -= 1) {
          copy(pose, trial);
          wrist();
          HOW.weight = 1;
          HOW.trunk = trunk;
          HOW.turn = one.turn;
          one.ahead.reach(trial, goal, one.isNew ? 1 : dtSec, HOW);
          if (one.isNew) one.reading.begin();
          one.reading.turn(trial, pinch, sees, one.turn, angle, isTurnedAway);
        }
      wrist();
      HOW.weight = weight;
      HOW.trunk = trunk;
      HOW.turn = one.turn;
      one.arm.reach(pose, goal, dtSec, HOW);
      if (at !== undefined) this.again(pose, one, wrist);
    }
    one.isNew = false;
    if (other === undefined) return sent;

    /* Where its corner is once the first hand has it there, which is what this one decides by, and where it is in this picture, which is where it is put. */
    const corner = (from: Pose): void => {
      one.reading.holds(from, pinch, place, thing);
      turnInto(axis, 0, thing, 0, other.x, other.y, 0);
      for (let c = 0; c < 3; c += 1) place[c] = (place[c] as number) + (axis[c] as number);
    };
    const wrist = (): void => {
      const { at: held } = other.pinch;
      turnInto(axis, 0, second.turn, 0, held[0] as number, held[1] as number, held[2] as number);
      for (let c = 0; c < 3; c += 1) goal[c] = (place[c] as number) - (axis[c] as number);
    };
    corner(reads === undefined ? pose : trial);
    if (second.isNew) {
      skeleton.applyPose(pose);
      for (let i = 0; i < 16; i += 1) seen[i] = skeleton.world[second.joint * 16 + i] as number;
      placedTurn(seenTurn, seen);
      for (let c = 0; c < 4; c += 1) second.turn[c] = seenTurn[c] as number;
    }
    for (let k = second.isNew ? AHEAD : 1; k > 0; k -= 1) {
      copy(pose, trial);
      wrist();
      HOW.weight = 1;
      HOW.trunk = 0;
      HOW.turn = second.turn;
      second.ahead.reach(trial, goal, second.isNew ? 1 : dtSec, HOW);
      if (second.isNew) second.reading.begin();
      second.reading.joins(trial, other.pinch, thing, second.turn);
    }
    second.isNew = false;
    other.pinch.grip.apply(pose, weight);
    corner(pose);
    second.reading.joins(trial, other.pinch, thing, second.turn);
    wrist();
    HOW.weight = weight;
    HOW.turn = second.turn;
    second.arm.reach(pose, goal, dtSec, HOW);
    this.again(pose, second, wrist);
    return sent | second.bit;
  }
}

function copy(from: Pose, to: Pose): void {
  to.translation.set(from.translation);
  to.rotation.set(from.rotation);
  to.scale.set(from.scale);
}
