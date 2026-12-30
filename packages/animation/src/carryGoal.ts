/**
 * A hand that is told another goal goes on from where it is: its place, how it is turned, and which side its elbow is on.
 *
 * `CarryOver` does it for joints, where one movement goes on into the next. A limb that is bent onto something (`solveTwoBone`) goes by a goal instead, and where that is another from one picture to the next the hand is there in that picture: a weapon is drawn, a door handle is let go of, a pole swings past the arm's own line,
 * and a hand is thirty centimetres and an elbow half a turn somewhere else. So what lies between the old goal and the new one is told once, with the speed the hand had, and dies away while the new one is already gone after.
 *
 * **A goal that only moves is followed to the hair and at once.** A hand on a rail of a cart that drives is on it in every picture: what is held against a goal is how it goes otherwise than it went, and not how fast it goes.
 *
 * What it gives up is the picture in which the goal changes: for a few tenths of a second the hand is not yet there. What would make it wrong is a goal that is another one in every picture, which is noise and is wanted smooth from the beginning.
 */
import { allowed } from './alive/watchPlaces.ts';
import { sizeOf } from './ikMath.ts';
import type { Numbers } from './pose.ts';
import { settle } from './settling.ts';

/** When a goal is another one, and how soon the hand is there. */
export interface CarryGoalOptions {
  /** How much farther than it was going a goal is in the next picture to be another, in metres. 0.035 where absent. */
  readonly leaps?: number;
  /** How much farther it is turned, in radians. 0.6 where absent. */
  readonly turns?: number;
  /** How soon the hand is there: 17 a second where absent, which has it all but there in a quarter of a second. */
  readonly haste?: number;
}
/** What a limb is told in one picture beside where its end goes. */
export interface GoalNow {
  /** How the end of it is to be turned: `ReachOptions.tipTurn`. */
  readonly turn?: ArrayLike<number>;
  /** Where the limb begins and what its middle points to, for its elbow to go on as well. */
  readonly root?: ArrayLike<number>;
  readonly pole?: ArrayLike<number>;
}

const LEAPS = 0.035;
const TURNS = 0.6;
const HASTE = 17;
/** An elbow goes round no faster than it can: fewer a second than the hand. */
const ROUND = 12;
/** So far from one picture to the next, in radians, an elbow's side is another, and not the same on its way. */
const ASIDE = 0.2;
/** Not told of for so long, in seconds, it begins anew where it is told. */
const FORGETS = 0.12;

/** One limb's goal, gone on from. `see` it each picture and reach for `at`, `turn` and `pole`. */
export class CarryGoal {
  /** Where the limb is to reach for in this picture, how its end is to be turned, and what its middle is to point to. */
  readonly at = new Float64Array(3);
  readonly turn = new Float64Array([0, 0, 0, 1]);
  readonly pole = new Float64Array(3);
  private readonly told = new Float64Array(3);
  private readonly toldTurn = new Float64Array([0, 0, 0, 1]);
  /** How fast the goal went, and how fast the hand does, in metres a second. */
  private readonly goes = new Float64Array(3);
  private readonly went = new Float64Array(3);
  /** What is between the goal and the hand: a place and its speed; a turn, as a line whose length is how far, and its speed. */
  private readonly off = new Float64Array(3);
  private readonly offGoes = new Float64Array(3);
  private readonly aside = new Float64Array(3);
  private readonly asideGoes = new Float64Array(3);
  /** The side the pole said, square to the limb, and how far round from it the elbow is. */
  private readonly side = new Float64Array(3);
  private round = 0;
  private roundGoes = 0;
  private hasSide = false;
  private hasTurn = false;
  private isKnown = false;
  /** The goal became another in the picture before, and how fast the new one goes by itself is known now. */
  private isNew = false;
  private isSped = false;
  private lasted = 0;

  constructor(private readonly options: CarryGoalOptions = {}) {}

  /** Whether the hand is still on its way from another goal. */
  get isGoing(): boolean {
    return (
      sizeOf(this.off[0]!, this.off[1]!, this.off[2]!) > 1e-4 ||
      sizeOf(this.aside[0]!, this.aside[1]!, this.aside[2]!) > 1e-3 ||
      Math.abs(this.round) > 1e-3
    );
  }

  /** The limb was put somewhere else, or let go: the next goal is where it is. */
  forget(): void {
    this.isKnown = this.hasSide = this.hasTurn = false;
  }

  /** Once a picture, with where the limb is told to go in it, `dtSec` after the last time. */
  see(to: ArrayLike<number>, dtSec: number, { turn, root, pole }: GoalNow = {}): void {
    const { at, told, goes, went, off, offGoes, options } = this;
    if (dtSec > FORGETS) this.forget();
    const dt = Math.max(dtSec, 1e-6);
    if (!this.isKnown) {
      for (const one of [goes, went, off, offGoes, this.aside, this.asideGoes]) one.fill(0);
      this.round = this.roundGoes = 0;
      this.isNew = this.isSped = false;
    } else if (dtSec > 0) {
      const [x, y, z] = [to[0]! - told[0]!, to[1]! - told[1]!, to[2]! - told[2]!];
      const far = (options.leaps ?? LEAPS) * allowed(dt, this.lasted);
      /* How fast a goal goes is known from its second picture on, and one that is new is taken as it goes. */
      const leaps =
        this.isSped &&
        sizeOf(x - goes[0]! * dt, y - goes[1]! * dt, z - goes[2]! * dt) > far &&
        sizeOf(x, y, z) > far;
      if (leaps) {
        /* As far on as it was going, and with the speed it had. */
        for (let c = 0; c < 3; c += 1) {
          off[c] = at[c]! + went[c]! * dt - to[c]!;
          offGoes[c] = went[c]!;
          goes[c] = 0;
        }
      } else {
        for (let c = 0; c < 3; c += 1) {
          const speed = (to[c]! - told[c]!) / dt;
          if (this.isNew) offGoes[c]! -= speed;
          goes[c] = speed;
        }
        for (let c = 0; c < 3; c += 1) settle(off, offGoes, c, 0, options.haste ?? HASTE, dt);
      }
      this.isNew = leaps;
      this.isSped = !leaps;
      this.lasted = dt;
    }
    for (let c = 0; c < 3; c += 1) {
      const now = to[c]! + off[c]!;
      went[c] = this.isKnown && dtSec > 0 ? (now - at[c]!) / dt : went[c]!;
      at[c] = now;
      told[c] = to[c]!;
    }
    if (turn !== undefined) this.turned(turn, dt);
    if (root !== undefined && pole !== undefined) this.pointed(root, pole, dt);
    this.isKnown = true;
  }

  private turned(to: ArrayLike<number>, dt: number): void {
    const { turn, toldTurn, aside, asideGoes, options } = this;
    if (this.hasTurn) {
      between(toldTurn, to, LINE);
      if (sizeOf(LINE[0]!, LINE[1]!, LINE[2]!) > (options.turns ?? TURNS)) {
        between(to, turn, aside);
        asideGoes.fill(0);
      } else
        for (let c = 0; c < 3; c += 1) settle(aside, asideGoes, c, 0, options.haste ?? HASTE, dt);
    }
    by(aside, to, turn);
    for (let c = 0; c < 4; c += 1) toldTurn[c] = to[c]!;
    this.hasTurn = true;
  }

  /** The elbow, as one angle about the line from where the limb begins to where its end is. */
  private pointed(root: ArrayLike<number>, pole: ArrayLike<number>, dt: number): void {
    const { at, side } = this;
    for (let c = 0; c < 3; c += 1) {
      ALONG[c] = at[c]! - root[c]!;
      TOWARD[c] = pole[c]! - root[c]!;
    }
    const long = sizeOf(ALONG[0]!, ALONG[1]!, ALONG[2]!);
    if (long < 1e-6) return;
    for (let c = 0; c < 3; c += 1) ALONG[c]! /= long;
    /* A pole along the limb says nothing of a side, and the one there was stands. */
    if (!square(TOWARD, ALONG)) {
      if (!this.hasSide) return;
      for (let c = 0; c < 3; c += 1) TOWARD[c] = side[c]!;
      square(TOWARD, ALONG);
    }
    if (this.hasSide && square(side, ALONG)) {
      const went = Math.atan2(
        ALONG[0]! * (side[1]! * TOWARD[2]! - side[2]! * TOWARD[1]!) +
          ALONG[1]! * (side[2]! * TOWARD[0]! - side[0]! * TOWARD[2]!) +
          ALONG[2]! * (side[0]! * TOWARD[1]! - side[1]! * TOWARD[0]!),
        side[0]! * TOWARD[0]! + side[1]! * TOWARD[1]! + side[2]! * TOWARD[2]!,
      );
      ROUNDED[0] = this.round;
      SPED[0] = this.roundGoes;
      if (Math.abs(went) > ASIDE) {
        /* Where it is, told from the new side: no farther round than half. */
        ROUNDED[0] = this.round - went;
        ROUNDED[0]! -= 2 * Math.PI * Math.round(ROUNDED[0]! / (2 * Math.PI));
      } else settle(ROUNDED, SPED, 0, 0, ROUND, dt);
      this.round = ROUNDED[0]!;
      this.roundGoes = SPED[0]!;
    }
    for (let c = 0; c < 3; c += 1) side[c] = TOWARD[c]!;
    this.hasSide = true;
    const [cos, sin] = [Math.cos(this.round), Math.sin(this.round)];
    /* As far out as the limb is long and a little, so that a target that comes nearer does not run past it. */
    const out = long + 0.2;
    for (let c = 0; c < 3; c += 1) {
      const across =
        ALONG[(c + 1) % 3]! * TOWARD[(c + 2) % 3]! - ALONG[(c + 2) % 3]! * TOWARD[(c + 1) % 3]!;
      this.pole[c] = root[c]! + ALONG[c]! * long * 0.5 + (TOWARD[c]! * cos + across * sin) * out;
    }
  }
}

/** A direction with what of it is along another taken out, of length one. False where nothing is left. */
function square(v: Float64Array, along: Float64Array): boolean {
  const on = v[0]! * along[0]! + v[1]! * along[1]! + v[2]! * along[2]!;
  const was = sizeOf(v[0]!, v[1]!, v[2]!);
  for (let c = 0; c < 3; c += 1) v[c]! -= along[c]! * on;
  const long = sizeOf(v[0]!, v[1]!, v[2]!);
  if (long < 1e-9 || long < was * 0.02) return false;
  for (let c = 0; c < 3; c += 1) v[c]! /= long;
  return true;
}
/** The turn that takes `from` to `to`, the short way, as a line whose length is how far: `to` is that over `from`. */
function between(from: ArrayLike<number>, to: ArrayLike<number>, out: Float64Array): void {
  const [ax, ay, az, aw] = [-from[0]!, -from[1]!, -from[2]!, from[3]!];
  const [bx, by_, bz, bw] = [to[0]!, to[1]!, to[2]!, to[3]!];
  let w = bw * aw - bx * ax - by_ * ay - bz * az;
  const way = w < 0 ? -1 : 1;
  const x = (bw * ax + bx * aw + by_ * az - bz * ay) * way;
  const y = (bw * ay - bx * az + by_ * aw + bz * ax) * way;
  const z = (bw * az + bx * ay - by_ * ax + bz * aw) * way;
  w *= way;
  const size = sizeOf(x, y, z);
  const per = size < 1e-9 ? 2 : (2 * Math.atan2(size, w)) / size;
  out[0] = x * per;
  out[1] = y * per;
  out[2] = z * per;
}
/** A turn told as a line, over another. */
function by(line: Float64Array, over: ArrayLike<number>, out: Float64Array): void {
  const angle = sizeOf(line[0]!, line[1]!, line[2]!);
  const s = angle < 1e-9 ? 0.5 : Math.sin(angle / 2) / angle;
  const [ax, ay, az, aw] = [line[0]! * s, line[1]! * s, line[2]! * s, Math.cos(angle / 2)];
  const [bx, by_, bz, bw] = [over[0]!, over[1]!, over[2]!, over[3]!];
  out[0] = aw * bx + ax * bw + ay * bz - az * by_;
  out[1] = aw * by_ - ax * bz + ay * bw + az * bx;
  out[2] = aw * bz + ax * by_ - ay * bx + az * bw;
  out[3] = aw * bw - ax * bx - ay * by_ - az * bz;
}

/* Module scope, claimed once. */
const LINE: Numbers & Float64Array = new Float64Array(3);
const ALONG = new Float64Array(3);
const TOWARD = new Float64Array(3);
const ROUNDED = new Float64Array(1);
const SPED = new Float64Array(1);
