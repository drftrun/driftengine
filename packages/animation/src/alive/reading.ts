/**
 * A thin thing in a hand turned to whoever reads it: their own eyes over a card, or somebody across a table.
 *
 * It is fast in the hand (`Pinch`) and never turns by itself, so it is the forearm that rolls and the wrist that bends, as far as those go without being asked, and what is left over is read at a slant, as everybody does.
 *
 * **How it stands in the pinch is free, and is chosen for the wrist, once, as the reading begins.** Chosen beforehand it is a wrist wrung past sixty degrees for a card that could have been held a quarter round; chosen anew in
 * each picture it crawls round between the pads. So it is found as `begin` is called and kept until it is called again.
 *
 * What it gives up is where the hand is, which is for whoever moves the arm: a card at a hip is read at a slant however it is turned. What would make it wrong is a thing that only goes one way up in a hand, a mug or a phone
 * in its case: tell it its `angle`.
 */
import type { Joint } from '@driftengine/drft';

import type { Pose } from '../pose.ts';
import { LeastSquares } from './leastSquares.ts';
import type { Pinch } from './pinch.ts';
import { aboutInto, joinInto, places, standIn, turnInto, turns } from './standing.ts';
import type { PersonJoints } from './standing.ts';
import { jointOf } from './standing.ts';
import { HandTurn } from './handTurn.ts';
import { cross, dot, unit } from './threes.ts';

/** How a forearm rolls, a wrist bends and goes aside before it is asked to stop, and how far at most, in degrees: what people do without thinking of it. */
const RAD = Math.PI / 180;
const EASY = [55 * RAD, 16 * RAD, 9 * RAD] as const;
const MOST = [84 * RAD, 58 * RAD, 17 * RAD] as const;
/** What each is worth beside the thing facing whoever reads it. */
const FEELS = [0.45, 0.9, 0.5] as const;
/** From one picture to the next it is hardly anywhere else, so a few steps are all of the way. */
const PASSES = 6;
/** The angles it is tried at, as it begins: a quarter round to either side, by five degrees. */
const TRIES = 18;
const BY = 5 * RAD;
/** What it costs to have it a radian off from straight out of the hand: less than a wrist, and enough to choose between two that are as good. */
const STRAIGHT = 0.25;

const to = new Float64Array(3);
const up = new Float64Array(3);
const along = new Float64Array(3);
const fold = new Float64Array(3);
const palm = new Float64Array(3);
const hinge = new Float64Array(3);
const aside = new Float64Array(3);
const q = new Float64Array(4);
const roll = new Float64Array(4);
const bend = new Float64Array(4);
const side = new Float64Array(4);
const inIt = new Float64Array(4);
const thing = new Float64Array(4);
const tx = new Float64Array(3);
const ty = new Float64Array(3);
const tz = new Float64Array(3);
const spot = new Float64Array(3);
const away = new Float64Array(3);

/** One hand of a skeleton that shows a thing to somebody. */
export class Reading {
  /** How it stands in the pinch, in radians from straight out of the hand, and how far the forearm is rolled and the wrist bent and aside for it, in degrees. */
  angle = 0;
  rolled = 0;
  bent = 0;
  sideways = 0;
  /** How far it is from facing whoever reads it, in degrees. */
  slant = 0;
  private readonly root: number;
  private readonly mid: number;
  private readonly tip: number;
  private readonly s: 1 | -1;
  private readonly turner: HandTurn;
  private readonly at = new Float64Array(3);
  private readonly tried = new Float64Array(3);
  private readonly neutral = new Float64Array(4);
  private readonly search: LeastSquares;
  private pinch: Pinch | null = null;
  /** For a thing that is read from the side of the fingers, by somebody else. */
  private isTurnedAway = false;
  private isNew = true;

  constructor(
    private readonly joints: readonly Joint[],
    rest: Pose,
    person: PersonJoints,
    which: 'left' | 'right',
  ) {
    const arm = person[which];
    this.root = jointOf(joints, arm.upperArm);
    this.mid = jointOf(joints, arm.forearm);
    this.tip = jointOf(joints, arm.hand);
    this.s = which === 'left' ? 1 : -1;
    this.turner = new HandTurn(joints, rest, person, which);
    this.search = new LeastSquares(
      3,
      11,
      (at, out) => this.asks(at, out),
      [1e-4, 1e-4, 1e-4],
      1e-6,
    );
  }

  /** Another reading begins, and with it how the thing stands in the pinch is found anew. */
  begin(): void {
    this.isNew = true;
  }

  /**
   * How the hand is to be turned for `reader`, a place in the body, to read what it has, into `out`, four numbers in the body: for `ArmReach` or `solveTwoBone`. The pose is as the arm is to be, its hand where it is held. `angle` is how it
   * stands in the pinch where that is not to be found; `isTurnedAway` has the side of the fingers be the front.
   */
  turn(
    pose: Pose,
    pinch: Pinch,
    reader: ArrayLike<number>,
    out: Float64Array,
    angle?: number,
    isTurnedAway = false,
  ): Float64Array {
    this.pinch = pinch;
    this.isTurnedAway = isTurnedAway;
    this.read(pose, reader);
    if (angle !== undefined) {
      this.angle = angle;
      if (this.isNew) {
        pinch.turn(angle, inIt);
        this.best(this.at);
      }
    } else if (this.isNew) this.choose();
    this.isNew = false;
    pinch.turn(this.angle, inIt);
    this.search.solve(this.at, PASSES);
    this.handAs(this.at);
    out.set(q);
    this.rolled = (this.at[0] as number) / RAD;
    this.bent = (this.at[1] as number) / RAD;
    this.sideways = (this.at[2] as number) / RAD;
    this.stands();
    this.slant = Math.acos(Math.max(-1, Math.min(1, dot(tz, to)))) / RAD;
    return out;
  }

  /**
   * How this hand is to be turned to have hold of a thing the other one shows, which is turned so: it goes by the thing and not by a way of its own. How it stands in this pinch is found once as well, as the easiest for this wrist.
   */
  joins(pose: Pose, pinch: Pinch, turned: ArrayLike<number>, out: Float64Array): Float64Array {
    this.pinch = pinch;
    this.read(pose, NOWHERE);
    if (this.isNew) {
      let least = Infinity;
      let best = 0;
      for (let k = -2 * TRIES; k < 2 * TRIES; k += 1) {
        const costs = this.asJoined(turned, k * BY);
        if (costs >= least) continue;
        least = costs;
        best = k * BY;
      }
      this.angle = best;
      this.isNew = false;
    }
    this.asJoined(turned, this.angle);
    out.set(q);
    return out;
  }
  /** The hand with the thing at that angle in its pinch, into `q`, and how hard that is for the arm. */
  private asJoined(turned: ArrayLike<number>, angle: number): number {
    (this.pinch as Pinch).turn(angle, inIt);
    for (let c = 0; c < 3; c += 1) inIt[c] = -(inIt[c] as number);
    joinInto(q, 0, turned, 0, inIt, 0);
    /* What of it is a forearm rolled, and what is left for the wrist. */
    for (let c = 0; c < 4; c += 1) bend[c] = (this.neutral[c] as number) * (c < 3 ? -1 : 1);
    joinInto(roll, 0, q, 0, bend, 0);
    const twist = dot(roll, along);
    const rolls = 2 * Math.atan2(twist, roll[3] as number);
    const own = Math.atan2(Math.sin(rolls), Math.cos(rolls));
    const swing = 2 * Math.acos(Math.min(1, Math.hypot(twist, roll[3] as number)));
    this.rolled = (own * this.s) / RAD;
    this.bent = swing / RAD;
    return (Math.abs(own) / (EASY[0] as number)) ** 2 * 0.3 + (swing / (EASY[1] as number)) ** 2;
  }

  /** Where the thing is and how it is turned in a pose, in the body: its middle where it is pinched, into `at`, and four numbers. */
  holds(pose: Pose, pinch: Pinch, at: Float64Array, turned: Float64Array): void {
    standIn(this.joints, pose);
    const j = this.tip;
    turnInto(
      at,
      0,
      turns,
      j * 4,
      pinch.at[0] as number,
      pinch.at[1] as number,
      pinch.at[2] as number,
    );
    for (let c = 0; c < 3; c += 1) at[c] = (at[c] as number) + (places[j * 3 + c] as number);
    pinch.turn(this.angle, inIt);
    joinInto(turned, 0, turns, j * 4, inIt, 0);
  }

  /** The arm as it lies, and the hand on it with its thumb up, from which it is told how far it is rolled. */
  private read(pose: Pose, reader: ArrayLike<number>): void {
    standIn(this.joints, pose);
    const { root, mid, tip } = this;
    for (let c = 0; c < 3; c += 1) {
      along[c] = (places[tip * 3 + c] as number) - (places[mid * 3 + c] as number);
      fold[c] = (places[root * 3 + c] as number) - (places[mid * 3 + c] as number);
      spot[c] = places[tip * 3 + c] as number;
      away[c] = reader[c] as number;
    }
    unit(along);
    const by = dot(fold, along);
    for (let c = 0; c < 3; c += 1) fold[c] = (fold[c] as number) - by * (along[c] as number);
    if (unit(fold) < 1e-3) {
      /* Out straight it does not say which way it folds: up, as an arm that is held out would. */
      const rise = along[1] as number;
      for (let c = 0; c < 3; c += 1) fold[c] = (c === 1 ? 1 : 0) - rise * (along[c] as number);
      unit(fold);
    }
    /* With the thumb up a palm looks across them: along the line the elbow folds about. */
    cross(along, fold, palm);
    for (let c = 0; c < 3; c += 1) palm[c] = (palm[c] as number) * this.s;
    this.turner.turn(palm, along, this.neutral, true);
    /* What a wrist bends about, toward its palm, and what it goes aside about, toward its thumb. */
    cross(along, palm, hinge);
    unit(hinge);
    cross(along, fold, aside);
    unit(aside);
  }

  /** How the hand is turned with the forearm rolled and the wrist bent and aside by so much, into `q`. */
  private handAs(at: Float64Array): void {
    aboutInto(
      roll,
      0,
      along[0] as number,
      along[1] as number,
      along[2] as number,
      (at[0] as number) * this.s,
    );
    aboutInto(bend, 0, hinge[0] as number, hinge[1] as number, hinge[2] as number, at[1] as number);
    aboutInto(side, 0, aside[0] as number, aside[1] as number, aside[2] as number, at[2] as number);
    joinInto(q, 0, bend, 0, side, 0);
    joinInto(q, 0, roll, 0, q, 0);
    joinInto(q, 0, q, 0, this.neutral, 0);
  }
  /** How the thing stands with the hand turned as `q` has it, and which way whoever reads it is from there. */
  private stands(): void {
    const { at } = this.pinch as Pinch;
    joinInto(thing, 0, q, 0, inIt, 0);
    const flip = this.isTurnedAway ? -1 : 1;
    turnInto(tx, 0, thing, 0, flip, 0, 0);
    turnInto(ty, 0, thing, 0, 0, 1, 0);
    turnInto(tz, 0, thing, 0, 0, 0, flip);
    turnInto(to, 0, q, 0, at[0] as number, at[1] as number, at[2] as number);
    for (let c = 0; c < 3; c += 1)
      to[c] = (away[c] as number) - (spot[c] as number) - (to[c] as number);
    unit(to);
    /* Upright as whoever reads it sees it. */
    const rise = to[1] as number;
    for (let c = 0; c < 3; c += 1) up[c] = (c === 1 ? 1 : 0) - rise * (to[c] as number);
    if (unit(up) < 1e-3) up.set(ty);
  }

  /** What is asked of it, each as so much too much of something. */
  private asks(at: Float64Array, out: Float64Array): void {
    this.handAs(at);
    this.stands();
    cross(tz, to, palm);
    for (let c = 0; c < 3; c += 1) {
      out[c] = (palm[c] as number) * 4.6;
      out[3 + c] = ((tz[c] as number) - (to[c] as number)) * 2.4;
    }
    out[6] = dot(tx, up) * 3.4;
    out[7] = (1 - dot(ty, up)) * 2;
    let over = 0;
    for (let c = 0; c < 3; c += 1) {
      const x = at[c] as number;
      out[8 + c] = (x / (EASY[c] as number)) * (FEELS[c] as number);
      over += Math.max(0, Math.abs(x) - (MOST[c] as number)) / RAD / 4;
    }
    /* Past where it goes there is no more to be had, whatever it would be good for. */
    out[8] = (out[8] as number) + over * Math.sign(at[0] as number);
  }

  /**
   * How it stands in the pinch for the arm to have it easiest and be read. Straight out first, from everywhere an arm might begin, and then on to either side, each from where the one before it came to: a turn of five
   * degrees more is a little more of the same, and to look for each from everywhere took four pictures of a game.
   */
  private choose(): void {
    const pinch = this.pinch as Pinch;
    pinch.turn(0, inIt);
    let least = this.best(this.at);
    let best = 0;
    STRAIGHTEST.set(this.at);
    for (const way of [1, -1]) {
      this.tried.set(STRAIGHTEST);
      for (let k = 1; k <= TRIES; k += 1) {
        const angle = way * k * BY;
        pinch.turn(angle, inIt);
        const left = this.search.solve(this.tried, 3) + STRAIGHT * angle * angle;
        if (left >= least) continue;
        least = left;
        best = angle;
        this.at.set(this.tried);
      }
    }
    this.angle = best;
  }
  /** From wherever it comes to the most of it. */
  private best(at: Float64Array): number {
    let least = Infinity;
    for (const rolls of STARTS)
      for (const bends of BENDS) {
        FROM[0] = rolls;
        FROM[1] = bends;
        FROM[2] = 0;
        const left = this.search.solve(FROM, 5);
        if (left >= least) continue;
        least = left;
        at.set(FROM);
      }
    return least;
  }
}
const STRAIGHTEST = new Float64Array(3);
const NOWHERE = [0, 0, 0] as const;
const FROM = new Float64Array(3);
const STARTS = [-70 * RAD, -25 * RAD, 25 * RAD, 70 * RAD] as const;
const BENDS = [-30 * RAD, 20 * RAD] as const;
