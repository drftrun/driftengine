/**
 * A head that is awake.
 *
 * Somebody who waits is never quite still above the shoulders: the head goes a little aside and back, dips, tips over, and all the
 * while it comes back to what it looks at. And it goes after whoever matters to it, up as they jump and down as they drop, as far as
 * a neck does without the body.
 *
 * Measured on people who box: beside their own chest a head usually turns ten degrees, tips six and nods four. An `awake` of 1 gives
 * about half of that, since a movement and its weight have the rest. More than that is a nodding toy. And it goes there slowly over a body
 * that stands still, some three degrees in half a second, and twice as fast over one that is moving about, as people were seen to.
 *
 * Somebody whose neck is not upright is left alone, whatever is asked: a head that looks about by itself is right for whoever
 * stands or sits, and horrible on whoever lies there. What would make that wrong is somebody awake in a bed, whom a movement of
 * their own has to say it for.
 */
import type { Joint } from '@driftengine/drft';

import { sizeOf } from '../ikMath.ts';
import type { Pose } from '../pose.ts';
import type { PersonJoints } from './standing.ts';
import {
  aboutInto,
  awayInto,
  joinInto,
  jointOf,
  places,
  standIn,
  turnInto,
  turnOfMatrix,
  turns,
  within,
  withinInto,
  wrapped,
} from './standing.ts';

const RAD = Math.PI / 180;
/** How far it goes by itself, in radians: round, over to a side, and down. */
const ROUND = 7 * RAD;
const OVER = 6.2 * RAD;
const DOWN = 4 * RAD;
/** And how far after somebody: round, and up or down. Whoever is farther round than `BESIDE` is behind them and not looked at. */
const AFTER = 13 * RAD;
const UP = 15 * RAD;
const BESIDE = 1.2;
/** How much of where it goes the neck does; and of going over to a side, where the head turns back over it: it is moved and not only leant. */
const NECK = 0.5;
const LEANS = 0.8;
const LEANT = 0.67;
/** How fast its own looks go over a chest that is still, and over one that turns: slower than `SLOW` it is still, in radians a second. */
const PACE = [0.7, 1.9] as const;
const SLOW = 8 * RAD;
const FAST = 26 * RAD;

/** What is known of the body on a frame. One object may be kept and written to again. */
export interface HeadNow {
  /** How much it does by itself, 0 to 1 and a little over. */
  readonly awake: number;
  /** How much of it goes after what it looks at, 0 to 1. */
  readonly follows: number;
  /** What it looks at, a place in the world, or null. */
  readonly to: ArrayLike<number> | null;
}

const body = new Float64Array(4);
const way = new Float64Array(3);
const lean = new Float64Array(4);
const whole = new Float64Array(4);
const one = new Float64Array(4);
const neckNow = new Float64Array(4);
const headNow = new Float64Array(4);
const gone = new Float64Array(3);

/** Something that wanders and never comes round the same way twice. */
const drift = (t: number, k: number): number =>
  0.62 * Math.sin(t * 2.3 + k * 1.7) * Math.cos(t * 0.71 + k) + 0.38 * Math.sin(t * 4.1 + k * 2.9);
const held = (x: number, most: number): number => most * Math.tanh(x / most);

/** The head of one body: small looks of its own, and a turn after whatever it is told to look at. */
export class AwakeHead {
  private readonly neck: number;
  private readonly head: number;
  private time: number;
  private awake = 0;
  private yaw = 0;
  private pitch = 0;
  /** How what the neck hangs from was turned in the world last, whether that is known, and how much of a body in motion it is on. */
  private readonly was = new Float64Array(4);
  private known = false;
  private stirs = 0;

  /** `seed` is any number of whoever this is, so that two beside each other do not nod together. */
  constructor(
    private readonly joints: readonly Joint[],
    { neck, head }: Pick<PersonJoints, 'neck' | 'head'>,
    seed = 0,
  ) {
    this.neck = jointOf(joints, neck);
    this.head = jointOf(joints, head);
    if ((joints[this.head] as Joint).parent !== this.neck)
      throw new Error('AwakeHead: the head does not hang from the neck');
    this.time = seed * 37.7;
  }

  /** The body was put somewhere else, or is somebody else: it looks nowhere yet. */
  settle(): void {
    this.awake = this.yaw = this.pitch = this.stirs = 0;
    this.known = false;
  }

  /**
   * Put it into a pose. `at` is where the body is in the world, as a matrix of one size every way. Answers whether it changed the
   * pose, which it leaves as it was to the last bit once it is asked for nothing and has come home.
   */
  step(pose: Pose, at: ArrayLike<number>, dtSec: number, { awake, follows, to }: HeadNow): boolean {
    this.time += dtSec * (PACE[0] + (PACE[1] - PACE[0]) * this.stirs);
    const asleep = awake <= 0 && (follows <= 0 || to === null);
    if (asleep && this.awake + Math.abs(this.yaw) + Math.abs(this.pitch) < 1e-3) {
      this.awake = this.yaw = this.pitch = 0;
      this.known = false;
      return false;
    }
    const { joints, neck, head } = this;
    standIn(joints, pose);
    const size = turnOfMatrix(at, body);
    const above = (joints[neck] as Joint).parent;

    /* How upright the neck is, from what it hangs from to the head. */
    const from = (above < 0 ? neck : above) * 3;
    turnInto(
      way,
      0,
      body,
      0,
      (places[head * 3] as number) - (places[from] as number),
      (places[head * 3 + 1] as number) - (places[from + 1] as number),
      (places[head * 3 + 2] as number) - (places[from + 2] as number),
    );
    const tall = sizeOf(way[0] as number, way[1] as number, way[2] as number) || 1;
    const upright = within(((way[1] as number) / tall - 0.4) / 0.35, 0, 1);
    this.awake += (awake * upright - this.awake) * (1 - Math.exp(-dtSec * 5));

    if (above < 0) one.set(body);
    else joinInto(one, 0, body, 0, turns, above * 4);
    this.stir(one, dtSec);
    joinInto(neckNow, 0, body, 0, turns, neck * 4);
    joinInto(headNow, 0, body, 0, turns, head * 4);
    /* Which way it looks as the movement has it, and how far that is from what it looks at. */
    turnInto(way, 0, headNow, 0, 0, 0, 1);
    const fx = way[0] as number;
    const fy = way[1] as number;
    const fz = way[2] as number;
    const flat = sizeOf(fx, 0, fz) || 1;
    let aside = 0;
    let up = 0;
    if (to !== null && follows > 0) {
      turnInto(
        way,
        0,
        body,
        0,
        (places[head * 3] as number) * size,
        (places[head * 3 + 1] as number) * size,
        (places[head * 3 + 2] as number) * size,
      );
      const dx = (to[0] as number) - (way[0] as number) - (at[12] as number);
      const dy = (to[1] as number) - (way[1] as number) - (at[13] as number);
      const dz = (to[2] as number) - (way[2] as number) - (at[14] as number);
      const round = wrapped(Math.atan2(dx, dz) - Math.atan2(fx, fz));
      if (Math.abs(round) < BESIDE) {
        aside = held(round * 0.7, AFTER) * follows * upright;
        const high = Math.atan2(dy, Math.max(0.3, sizeOf(dx, 0, dz)));
        up = held((high - Math.asin(within(fy, -1, 1))) * 0.7, UP) * follows * upright;
      }
    }
    const k = 1 - Math.exp(-dtSec * 7);
    this.yaw += (aside - this.yaw) * k;
    this.pitch += (up - this.pitch) * k;

    const t = this.time;
    const wy = drift(t, 0) * ROUND * this.awake;
    const wr = drift(t * 0.9, 3) * OVER * this.awake;
    const wn = (0.5 + 0.5 * drift(t * 0.8, 7)) * DOWN * this.awake;
    /* Round straight up, down about what is across where it looks, and over about where it looks. */
    const ax = fz / flat;
    const az = -fx / flat;
    const px = fx / flat;
    const pz = fz / flat;
    about3(lean, (this.yaw + wy) * NECK, ax, az, wn - this.pitch * NECK, px, pz, wr * LEANS);
    about3(whole, this.yaw + wy, ax, az, wn * 0.5 - this.pitch, px, pz, wr * LEANT);
    joinInto(neckNow, 0, lean, 0, neckNow, 0);
    joinInto(headNow, 0, whole, 0, headNow, 0);
    if (above < 0) joinInto(one, 0, body, 0, IDENTITY, 0);
    else joinInto(one, 0, body, 0, turns, above * 4);
    withinInto(pose.rotation, neck * 4, one, 0, neckNow, 0);
    withinInto(pose.rotation, head * 4, neckNow, 0, headNow, 0);
    return true;
  }

  /** How fast what it is on is turning, which is how lively a head is. Nobody's chest turns about in a frame: they were put there. */
  private stir(now: Float64Array, dtSec: number): void {
    if (this.known && dtSec > 1e-5) {
      awayInto(gone, 0, this.was, 0, now, 0);
      const fast = sizeOf(gone[0] as number, gone[1] as number, gone[2] as number) / dtSec;
      this.stirs +=
        (within((fast - SLOW) / (FAST - SLOW), 0, 1) - this.stirs) * (1 - Math.exp(-dtSec * 2));
    }
    this.was.set(now);
    this.known = true;
  }
}
const IDENTITY = new Float64Array([0, 0, 0, 1]);

/** Round straight up, then about one level axis, then about the other. */
function about3(
  out: Float64Array,
  round: number,
  ax: number,
  az: number,
  down: number,
  px: number,
  pz: number,
  over: number,
): void {
  aboutInto(out, 0, 0, 1, 0, round);
  aboutInto(one, 0, ax, 0, az, down);
  joinInto(out, 0, one, 0, out, 0);
  aboutInto(one, 0, px, 0, pz, over);
  joinInto(out, 0, one, 0, out, 0);
}
